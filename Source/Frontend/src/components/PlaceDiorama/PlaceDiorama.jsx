// 3D mini map of the streets around one place, built from real OpenStreetMap
// data (OpenFreeMap vector tiles): extruded buildings, roads, parks, water,
// tiny trees and traffic, with a glowing check-in pin on the place.
// Drag to turn, pinch / wheel / +− to zoom, the locate button shows you or
// re-centres on the place. Falls back to the flat Leaflet map when WebGL or
// the map data is not available, and the player can switch to 2D any time.
import React, { useEffect, useRef, useState } from 'react';
import { Plus, Minus, LocateFixed, Map as MapIcon, Box } from 'lucide-react';
import LocationDetailMap from '../LocationDetailMap/LocationDetailMap';
import { isWebGLAvailable } from '../CityDiorama/CityDiorama';
import { loadPlaceFeatures, metresBetween, toLocalMetres } from './placeData';
import { paletteFor } from './palettes';
import './PlaceDiorama.css';

const FOV = 34;
const ZOOM_MIN = 11;
const ZOOM_MAX = 60;

// eslint-disable-next-line no-console
const warn = (what, err) => { if (process.env.NODE_ENV !== 'production') console.warn(`[PlaceDiorama] ${what} failed`, err); };

const fmtDistance = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0).replace('.', ',')} km`);

const PlaceDiorama = ({ stop, userLocation, theme = 'jungle' }) => {
    const lat = Number(stop?.latitude);
    const lng = Number(stop?.longitude);
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
    const canGL = useRef(isWebGLAvailable()).current;
    const [mode, setMode] = useState(hasCoords && canGL ? '3d' : '2d');
    const [status, setStatus] = useState('loading'); // loading | ready | error
    const hostRef = useRef(null);
    const chipRef = useRef(null);
    const ctxRef = useRef(null);
    const reduced = theme === 'senior' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const userLat = userLocation?.lat;
    const userLng = userLocation?.lng;
    const distance = hasCoords && Number.isFinite(userLat) && Number.isFinite(userLng)
        ? metresBetween({ lat, lng }, { lat: userLat, lng: userLng }) : null;

    useEffect(() => {
        if (mode !== '3d' || !hasCoords) return undefined;
        let disposed = false;
        let cleanup = () => {};
        setStatus('loading');

        Promise.all([import('three'), import('./placeScene'), loadPlaceFeatures(lat, lng, 230).catch((err) => { warn('map data', err); return null; })])
            .then(([THREE, sceneMod, data]) => {
                if (disposed || !hostRef.current) return;
                if (!data || (!data.buildings.length && !data.roads.length)) {
                    setStatus('error');
                    setMode('2d');
                    return;
                }
                const host = hostRef.current;
                const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
                const low = mobile && ((navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3);
                let renderer;
                try {
                    renderer = new THREE.WebGLRenderer({ antialias: !low, alpha: true, powerPreference: 'low-power' });
                } catch (_) {
                    setMode('2d');
                    return;
                }
                renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 2));
                renderer.shadowMap.enabled = !low;
                renderer.shadowMap.type = THREE.PCFSoftShadowMap;
                renderer.setClearColor(0x000000, 0);
                const canvas = renderer.domElement;
                canvas.className = 'pd-canvas';
                host.prepend(canvas);

                const pal = paletteFor(theme);
                const scene = new THREE.Scene();
                const hemi = new THREE.HemisphereLight(pal.light.hemiSky, pal.light.hemiGround, pal.light.hemi);
                const sun = new THREE.DirectionalLight(pal.light.sun, pal.light.sunI);
                sun.position.set(-14, 26, 12);
                sun.castShadow = !low;
                sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
                Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 });
                sun.shadow.bias = -0.0006;
                sun.shadow.normalBias = 0.04;
                scene.add(hemi, sun, sun.target);

                const local = (p) => toLocalMetres({ lat, lng }, p);
                const world = sceneMod.buildPlaceScene(THREE, data, pal, {
                    low, reduced,
                    user: Number.isFinite(userLat) && Number.isFinite(userLng) ? local({ lat: userLat, lng: userLng }) : null,
                });
                scene.add(world.root);

                const camera = new THREE.PerspectiveCamera(FOV, 1, 2, 220);
                const view = { az: -0.62, polar: 0.92, dist: 30, tx: 0, tz: 0 };
                const goal = { ...view };
                let width = 1;
                let height = 1;
                let lastInteract = performance.now();
                const place = () => {
                    camera.position.set(
                        view.tx + Math.sin(view.az) * Math.sin(view.polar) * view.dist,
                        Math.cos(view.polar) * view.dist,
                        view.tz + Math.cos(view.az) * Math.sin(view.polar) * view.dist,
                    );
                    camera.lookAt(view.tx, 0, view.tz);
                };
                const resize = () => {
                    const r = host.getBoundingClientRect();
                    width = Math.max(1, r.width);
                    height = Math.max(1, r.height);
                    renderer.setSize(width, height, false);
                    canvas.style.width = `${width}px`;
                    canvas.style.height = `${height}px`;
                    camera.aspect = width / height;
                    camera.updateProjectionMatrix();
                };
                const ro = new ResizeObserver(resize);
                ro.observe(host);
                resize();

                /* input */
                const pointers = new Map();
                let gesture = null;
                const clamp = () => {
                    goal.dist = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, goal.dist));
                    goal.polar = Math.max(0.42, Math.min(1.12, goal.polar));
                };
                const spanOf = () => {
                    const ps = [...pointers.values()];
                    return Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) || 1;
                };
                const onDown = (e) => {
                    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
                    lastInteract = performance.now();
                    gesture = pointers.size === 2 ? { type: 'pinch', span: spanOf(), dist: goal.dist } : { type: 'turn', x: e.clientX, y: e.clientY };
                };
                const onMove = (e) => {
                    if (!pointers.has(e.pointerId)) return;
                    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                    lastInteract = performance.now();
                    if (!gesture) return;
                    if (gesture.type === 'turn') {
                        goal.az -= (e.clientX - gesture.x) * 0.009;
                        goal.polar -= (e.clientY - gesture.y) * 0.005;
                        gesture.x = e.clientX;
                        gesture.y = e.clientY;
                    } else if (pointers.size >= 2) {
                        goal.dist = gesture.dist * (gesture.span / spanOf());
                    }
                    clamp();
                };
                const onUp = (e) => {
                    pointers.delete(e.pointerId);
                    if (!pointers.size) gesture = null;
                    else if (pointers.size === 1) {
                        const p = [...pointers.values()][0];
                        gesture = { type: 'turn', x: p.x, y: p.y };
                    }
                };
                const onWheel = (e) => {
                    e.preventDefault();
                    goal.dist *= Math.exp(e.deltaY * 0.0012);
                    clamp();
                    lastInteract = performance.now();
                };
                canvas.addEventListener('pointerdown', onDown);
                canvas.addEventListener('pointermove', onMove);
                canvas.addEventListener('pointerup', onUp);
                canvas.addEventListener('pointercancel', onUp);
                canvas.addEventListener('wheel', onWheel, { passive: false });

                /* only animate while the map is on screen */
                let visible = true;
                const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.01 });
                io.observe(host);

                const v = new THREE.Vector3();
                const t0 = performance.now();
                let last = t0;
                let raf = 0;
                const frame = (now) => {
                    raf = requestAnimationFrame(frame);
                    if (!visible || document.hidden) { last = now; return; }
                    const dt = Math.min(0.1, (now - last) / 1000);
                    last = now;
                    const t = (now - t0) / 1000;
                    if (!reduced && now - lastInteract > 3500) goal.az += dt * 0.06; // slow showcase turn
                    const k = 1 - Math.exp(-dt * 6);
                    view.az += (goal.az - view.az) * k;
                    view.polar += (goal.polar - view.polar) * k;
                    view.dist += (goal.dist - view.dist) * k;
                    view.tx += (goal.tx - view.tx) * k;
                    view.tz += (goal.tz - view.tz) * k;
                    place();
                    world.update(t, dt);
                    renderer.render(scene, camera);
                    const chip = chipRef.current;
                    if (chip) {
                        v.copy(world.pinTop);
                        v.y += Math.sin(t * 2.4) * (reduced ? 0 : 0.16);
                        v.project(camera);
                        const x = (v.x * 0.5 + 0.5) * width;
                        const y = (-v.y * 0.5 + 0.5) * height;
                        chip.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
                        chip.style.opacity = v.z < 1 ? '1' : '0';
                    }
                };
                raf = requestAnimationFrame(frame);

                ctxRef.current = {
                    zoom: (f) => { goal.dist *= f; clamp(); lastInteract = performance.now(); },
                    locate: () => {
                        lastInteract = performance.now();
                        const atPin = Math.hypot(goal.tx, goal.tz) < 0.5;
                        if (world.userPos && atPin) {
                            goal.tx = world.userPos.x;
                            goal.tz = world.userPos.z;
                            goal.dist = 18;
                            return 'user';
                        }
                        Object.assign(goal, { tx: 0, tz: 0, dist: 22, polar: 0.92 });
                        return 'pin';
                    },
                    hasUser: !!world.userPos,
                };
                setStatus('ready');

                cleanup = () => {
                    cancelAnimationFrame(raf);
                    ro.disconnect();
                    io.disconnect();
                    canvas.removeEventListener('pointerdown', onDown);
                    canvas.removeEventListener('pointermove', onMove);
                    canvas.removeEventListener('pointerup', onUp);
                    canvas.removeEventListener('pointercancel', onUp);
                    canvas.removeEventListener('wheel', onWheel);
                    scene.remove(world.root);
                    world.dispose();
                    renderer.dispose();
                    renderer.forceContextLoss();
                    canvas.remove();
                    ctxRef.current = null;
                };
            })
            .catch((err) => { warn('scene', err); if (!disposed) { setStatus('error'); setMode('2d'); } });

        return () => { disposed = true; cleanup(); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode, lat, lng, theme, userLat, userLng]);

    const [locateNote, setLocateNote] = useState(null);
    useEffect(() => {
        if (!locateNote) return undefined;
        const t = setTimeout(() => setLocateNote(null), 2600);
        return () => clearTimeout(t);
    }, [locateNote]);

    const onLocate = () => {
        const ctx = ctxRef.current;
        if (!ctx) return;
        const where = ctx.locate();
        if (where === 'pin' && !ctx.hasUser) {
            setLocateNote(distance != null ? `Bạn đang cách đây ${fmtDistance(distance)}` : 'Chưa có vị trí GPS của bạn');
        }
    };

    if (mode === '2d') {
        return (
            <div className="pd pd--2d">
                <LocationDetailMap stop={stop} userLocation={userLocation} />
                {hasCoords && canGL && status !== 'error' && (
                    <button type="button" className="pd-btn pd-mode" onClick={() => setMode('3d')} aria-label="Xem bản đồ 3D" title="Bản đồ 3D">
                        <Box size={18} strokeWidth={2.4} /><span>3D</span>
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className={`pd pd--3d pd--${status}`}>
            <div ref={hostRef} className="pd-host">
                <div ref={chipRef} className="pd-chip" aria-hidden={status !== 'ready'}>
                    <span className="pd-chip__dot" />
                    {stop?.location_name}
                </div>
            </div>
            {status === 'loading' && (
                <div className="pd-loading" role="status">
                    <span className="pd-loading__spin" />
                    Đang dựng bản đồ khu vực…
                </div>
            )}
            <div className="pd-controls">
                <button type="button" className="pd-btn" onClick={() => ctxRef.current && ctxRef.current.zoom(0.75)} aria-label="Phóng to"><Plus size={20} strokeWidth={2.8} /></button>
                <button type="button" className="pd-btn" onClick={() => ctxRef.current && ctxRef.current.zoom(1.33)} aria-label="Thu nhỏ"><Minus size={20} strokeWidth={2.8} /></button>
                <button type="button" className="pd-btn" onClick={onLocate} aria-label="Định vị"><LocateFixed size={19} strokeWidth={2.4} /></button>
            </div>
            <button type="button" className="pd-btn pd-mode" onClick={() => setMode('2d')} aria-label="Xem bản đồ phẳng" title="Bản đồ 2D có tên đường">
                <MapIcon size={18} strokeWidth={2.4} /><span>2D</span>
            </button>
            {locateNote && <div className="pd-note" role="status">{locateNote}</div>}
            <div className="pd-attrib">© OpenStreetMap · OpenFreeMap</div>
        </div>
    );
};

export default PlaceDiorama;
