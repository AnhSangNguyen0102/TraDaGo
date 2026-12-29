// Full-screen 3D island for the trip route map: a round piece of the region resting on a
// brass compass, turned with one finger, zoomed and moved with two.
// three.js is imported lazily (it already ships with the mascot), the scene is
// built procedurally from cityScenes.js, and the component reports
// onUnavailable() when WebGL cannot run so the caller can fall back to 2D.
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { resolveCityScene } from './cityScenes';
import { makeTerrain, placeStops, buildRoute } from './layout';
import { STOP_KINDS, stopKind } from './stopKinds';
import { landmarkOf } from './landmarkModels';
import { useTripWeather, weatherLabel, dayPhase } from './cityWeather';
import { WeatherIcon } from './WeatherBadge';
import StopThumb from './StopThumb';
import GuideMascot from './GuideMascot';
import { pickQuip, selectQuip, weatherQuip, flagQuip } from './guideLines';
import { Check, ChevronRight, Compass, Flag, Gift, MapPin } from 'lucide-react';
import './CityDiorama.css';

// camera tilt from vertical (rad): from above on portrait phones so the disc fills the screen
const polarFor = (aspect) => (aspect < 0.8 ? 0.6 : 0.93);
const POLAR_MIN = 0.52; // 30°
const POLAR_MAX = 0.96; // 55°
const FOV = 30;
const FOG_FROM = 6; // trips with at least this many stops hide the later ones in mist

export const isWebGLAvailable = () => {
    try {
        if (typeof window === 'undefined' || !window.WebGLRenderingContext) return false;
        if (window.localStorage && window.localStorage.getItem('map3dDisabled') === 'true') return false;
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (!gl) return false;
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
        return true;
    } catch (_) {
        return false;
    }
};

const detectQuality = () => {
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 4;
    const low = (mobile && (cores <= 4 || mem <= 3)) || cores <= 2;
    return {
        mobile,
        low,
        maxDpr: low ? 1 : mobile ? 1.5 : 2,
        fpsCap: low ? 30 : 60,
    };
};

const CARDS_H = 100; // height of the horizontal card strip

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    || document.body.getAttribute('data-age-theme') === 'senior';

/** Which stops lie in mist: everything beyond the next two places on long trips. */
const fogOf = (statuses) => {
    const open = statuses.findIndex((st) => st !== 'done');
    return statuses.map((st, i) => statuses.length >= FOG_FROM && open >= 0 && st !== 'done' && i > open + 1);
};

const statusOf = (stops) => {
    const firstOpen = stops.findIndex((s) => s.status !== 'COMPLETED');
    return stops.map((s, i) => {
        if (s.status === 'COMPLETED') return 'done';
        return i === firstOpen ? 'current' : 'upcoming';
    });
};

const GUIDE_W = 250; // approx. guide box (avatar + bubble) used to find a free corner
const GUIDE_H = 96;
const PIN = 36; // round head of a pin
const PIN_TAIL = 9;
const PIN_REACH = 30; // how far a crowded pin may slide from its place
const BASE_R = 10; // island radius, as in cityScenes.js
/** The full turn closest to an angle, so "north up" never spins the long way round. */
const nearestTurn = (az) => Math.round(az / (Math.PI * 2)) * Math.PI * 2;
const FOG_FAIR = 0xfbe9cf;
const FOG_GREY = 0x9aa5b4;

// light by the time of day
const PHASES = {
    day: { sun: 0xfff0d2, sunI: 2.3, sky: 0xeaf6ff, ground: 0xa08f66, hemiI: 1.25, haze: FOG_FAIR, night: 0, cloudTop: 0xfffdf5, cloudBottom: 0xd4e4f2 },
    dusk: { sun: 0xffb070, sunI: 2.1, sky: 0xffdcb8, ground: 0x8f6f5a, hemiI: 1.05, haze: 0xf6c9a0, night: 0.55, cloudTop: 0xfff0da, cloudBottom: 0xdcaea6 },
    night: { sun: 0xa9c0ff, sunI: 1.0, sky: 0x8ea3dc, ground: 0x3a4468, hemiI: 1.0, haze: 0x3a4a74, night: 1, cloudTop: 0xa9b8e0, cloudBottom: 0x4c5c8c },
};
const currentPhase = () => {
    // DEV: ?hour=20 previews another time of day
    const hour = process.env.NODE_ENV === 'development' ? new URLSearchParams(window.location.search).get('hour') : null;
    return dayPhase(hour == null ? new Date() : new Date(Date.UTC(2026, 0, 1, Number(hour) - 7)));
};

/** Small pictures of the 3D models, used on the pins and when a place has no photo. */
const renderThumbs = (THREE, renderer, builder, keys, cache) => {
    const missing = [...new Set(keys)].filter((k) => !cache.has(k));
    if (missing.length) {
        const SIZE = 128;
        const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 });
        const scene = new THREE.Scene();
        const sun = new THREE.DirectionalLight(0xfff0d2, 2.4);
        sun.position.set(-3, 6, 5);
        scene.add(new THREE.HemisphereLight(0xeaf6ff, 0xb09a70, 1.4), sun);
        const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
        const pixels = new Uint8Array(SIZE * SIZE * 4);
        const shadows = renderer.shadowMap.enabled;
        renderer.shadowMap.enabled = false;
        missing.forEach((key) => {
            const model = builder.buildModel(THREE, key);
            model.geometry.computeBoundingSphere();
            const { center, radius } = model.geometry.boundingSphere;
            camera.position.set(center.x + radius * 1.5, center.y + radius * 1.7, center.z + radius * 4);
            camera.lookAt(center);
            scene.add(model);
            renderer.setRenderTarget(target);
            renderer.clear();
            renderer.render(scene, camera);
            renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
            scene.remove(model);
            model.geometry.dispose();
            model.material.dispose();
            const cv = document.createElement('canvas');
            cv.width = SIZE;
            cv.height = SIZE;
            const g = cv.getContext('2d');
            const img = g.createImageData(SIZE, SIZE);
            for (let y = 0; y < SIZE; y += 1) {
                for (let x = 0; x < SIZE; x += 1) {
                    const from = ((SIZE - 1 - y) * SIZE + x) * 4; // rows come bottom first, in linear light
                    const to = (y * SIZE + x) * 4;
                    const a = pixels[from + 3];
                    for (let c = 0; c < 3; c += 1) img.data[to + c] = a ? 255 * Math.min(1, pixels[from + c] / a) ** (1 / 2.2) : 0;
                    img.data[to + 3] = a;
                }
            }
            g.putImageData(img, 0, 0);
            cache.set(key, cv.toDataURL());
        });
        renderer.setRenderTarget(null);
        renderer.shadowMap.enabled = shadows;
        target.dispose();
    }
    return keys.map((k) => cache.get(k));
};

const CityDiorama = ({
    trip, stops = [], onStopClick, showMascot = true, mascotMessage, onUnavailable,
    topInset = 76, bottomInset = 96, selectedStopId, onSelectStop,
    plantFlagStopId = null, onFlagPlanted, onWeather,
}) => {
    const hostRef = useRef(null);
    const labelRefs = useRef([]);
    const zoneRefs = useRef([]);
    const needleRef = useRef(null);
    const cardRefs = useRef([]);
    const insetsRef = useRef({ top: topInset, bottom: bottomInset + CARDS_H });
    const flashRef = useRef(null);
    insetsRef.current = { top: topInset, bottom: bottomInset + CARDS_H };
    const guideRef = useRef(null);
    const guideBoxRef = useRef(null);
    const guideRectRef = useRef({ x: 0, y: 0, w: 0, h: 0 });
    const ctxRef = useRef(null);
    const unavailableRef = useRef(onUnavailable);
    const [ready, setReady] = useState(false);
    const [thumbs, setThumbs] = useState([]);
    const [phase, setPhase] = useState(currentPhase);

    unavailableRef.current = onUnavailable;

    const statuses = useMemo(() => statusOf(stops), [stops]);
    const kinds = useMemo(() => stops.map(stopKind), [stops]);
    const landmarks = useMemo(() => stops.map(landmarkOf), [stops]);
    const openIndex = statuses.indexOf('current');
    const fogged = useMemo(() => fogOf(statuses), [statuses]);

    // selection: controlled by the parent when it passes selectedStopId, else local
    const [localSel, setLocalSel] = useState(null);
    const selId = selectedStopId !== undefined ? selectedStopId : localSel;
    const selIndex = stops.findIndex((s) => s.stop_id === selId);
    const selIndexRef = useRef(selIndex);
    selIndexRef.current = selIndex;
    // remounting with a selection (back from the place details) flies straight to it
    const flyOnSelectRef = useRef(selIndex >= 0);
    const walkOnSelectRef = useRef(false);
    const select = useCallback((stop, { fly = true } = {}) => {
        flyOnSelectRef.current = fly;
        walkOnSelectRef.current = fly;
        if (onSelectStop) onSelectStop(stop ? stop.stop_id : null);
        else setLocalSel(stop ? stop.stop_id : null);
    }, [onSelectStop]);
    /** First tap selects (camera flies there); tapping the selected place again opens it. */
    const activate = useCallback((stop) => {
        if (!stop) return;
        if (stop.stop_id === selId) { onStopClick && onStopClick(stop); return; }
        select(stop);
    }, [selId, onStopClick, select]);
    const activateRef = useRef(activate);
    activateRef.current = activate;
    const stopsKey = useMemo(() => stops.map((s) => `${s.stop_id}:${s.latitude},${s.longitude}:${s.status}`).join('|'), [stops]);
    const { scene: cfg, anchor, cityName } = useMemo(() => resolveCityScene(trip, stops), [trip?.name, trip?.city_name, stopsKey]); // eslint-disable-line react-hooks/exhaustive-deps
    const mascotIndex = useMemo(() => {
        if (!showMascot || !stops.length) return -1;
        const open = statuses.indexOf('current');
        return open >= 0 ? open : stops.length - 1;
    }, [showMascot, statuses, stops.length]);
    const plantIndex = plantFlagStopId == null ? -1 : stops.findIndex((s) => s.stop_id === plantFlagStopId);
    const plantIndexRef = useRef(plantIndex);
    const plantedRef = useRef(null); // stop id whose flag was already planted
    plantIndexRef.current = plantIndex;
    const { main: weather, regions } = useTripWeather(anchor, stops);
    const weatherOf = (i) => (regions.find((z) => z.stops.includes(i)) || { weather }).weather;
    const say = useCallback((lines, o) => { if (guideRef.current) guideRef.current.say(lines, o); }, []);
    const phaseRef = useRef(phase);
    phaseRef.current = phase;
    // names on the map: the chosen place and the next one to visit
    const openPins = useMemo(() => new Set([selIndex, selIndex === openIndex ? openIndex + 1 : openIndex].filter((i) => i >= 0 && i < stops.length)), [selIndex, openIndex, stops.length]);
    const openPinsRef = useRef(openPins);
    openPinsRef.current = openPins;
    const showMascotRef = useRef(showMascot);
    showMascotRef.current = showMascot;

    /* ---------------- renderer / camera / loop (once) ---------------- */
    useEffect(() => {
        if (!isWebGLAvailable()) {
            unavailableRef.current && unavailableRef.current(new Error('WebGL unavailable'));
            return undefined;
        }
        let disposed = false;
        let cleanup = () => {};

        // three.js + the builder load lazily, outside the main bundle
        Promise.all([import('three'), import('./dioramaBuilder'), import('./compassFrame')]).then(([THREE, builder, compass]) => {
            if (disposed || !hostRef.current) return;
            const host = hostRef.current;
            const q = detectQuality();
            let renderer;
            try {
                renderer = new THREE.WebGLRenderer({ antialias: !q.low, alpha: true, powerPreference: q.mobile ? 'low-power' : 'high-performance' });
            } catch (err) {
                unavailableRef.current && unavailableRef.current(err);
                return;
            }
            let dpr = Math.min(window.devicePixelRatio || 1, q.maxDpr);
            renderer.setPixelRatio(dpr);
            renderer.shadowMap.enabled = !q.low;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            renderer.shadowMap.autoUpdate = false; // refreshed every third frame
            renderer.setClearColor(0x000000, 0);
            const canvas = renderer.domElement;
            canvas.className = 'cd-canvas';
            host.prepend(canvas);

            const scene = new THREE.Scene();
            scene.fog = new THREE.Fog(FOG_FAIR, 40, 90);
            const fogGrey = new THREE.Color(FOG_GREY);
            const skyGrey = new THREE.Color(0xb8c2cf);
            const lightWx = { dark: 0, fog: 0 };
            const startPhase = PHASES[phaseRef.current];
            const light = {
                sun: new THREE.Color(startPhase.sun), sky: new THREE.Color(startPhase.sky), ground: new THREE.Color(startPhase.ground),
                haze: new THREE.Color(startPhase.haze), sunI: startPhase.sunI, hemiI: startPhase.hemiI, night: startPhase.night,
                cloudTop: new THREE.Color(startPhase.cloudTop), cloudBottom: new THREE.Color(startPhase.cloudBottom),
            };
            const mixTo = new THREE.Color();
            const hemi = new THREE.HemisphereLight(startPhase.sky, startPhase.ground, startPhase.hemiI);
            scene.add(hemi);
            const sun = new THREE.DirectionalLight(startPhase.sun, startPhase.sunI);
            sun.position.set(-9, 16, 8);
            sun.castShadow = !q.low;
            sun.shadow.mapSize.set(q.mobile ? 1024 : 2048, q.mobile ? 1024 : 2048);
            Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 46 });
            sun.shadow.bias = -0.0008;
            sun.shadow.normalBias = 0.03;
            sun.shadow.radius = 3;
            scene.add(sun, sun.target);

            // the compass is the same for every trip, so it outlives the island on top of it
            const frame3d = compass.createCompassFrame(THREE, { R: BASE_R, low: q.low, anisotropy: renderer.capabilities.getMaxAnisotropy() });
            scene.add(frame3d.group);

            const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 200);
            const view = { az: 0, polar: 0.7, dist: 40, tx: 0, tz: 0, fit: 40, shift: 0 };
            const goal = { ...view };
            let spin = 0; // rad/s left over from a flick
            let lastInteract = 0;
            let width = 1;
            let height = 1;

            const placeCamera = (cam, v, sway = 0) => {
                const az = v.az + sway;
                // `shift` slides the picture between the HUD bars, whichever way the map is turned
                const slide = (v.shift * v.dist) / v.fit;
                const cx = v.tx + Math.sin(az) * slide;
                const cz = v.tz + Math.cos(az) * slide;
                cam.position.set(
                    cx + Math.sin(az) * Math.sin(v.polar) * v.dist,
                    Math.cos(v.polar) * v.dist,
                    cz + Math.cos(az) * Math.sin(v.polar) * v.dist,
                );
                cam.lookAt(cx, 0, cz);
            };

            /** Smallest distance at which the whole compass fits between the HUD bars. */
            const fitView = () => {
                const aspect = width / height;
                const polar = polarFor(aspect);
                const test = new THREE.PerspectiveCamera(FOV, aspect, 0.5, 300);
                const yTop = 1 - (2 * insetsRef.current.top) / height;
                const yBot = -1 + (2 * insetsRef.current.bottom) / height;
                const pts = [];
                for (let i = 0; i < 24; i += 1) {
                    const a = (i / 24) * Math.PI * 2;
                    const rim = BASE_R * compass.FRAME_RADIUS;
                    pts.push(new THREE.Vector3(Math.cos(a) * rim, -2.2, Math.sin(a) * rim), new THREE.Vector3(Math.cos(a) * BASE_R * 0.8, 1.6, Math.sin(a) * BASE_R * 0.8));
                }
                const project = (d, shift) => {
                    placeCamera(test, { az: 0, polar, dist: d, fit: d, shift, tx: 0, tz: 0 });
                    test.updateMatrixWorld();
                    let minY = Infinity; let maxY = -Infinity; let maxX = 0;
                    pts.forEach((p) => {
                        const c = p.clone().project(test);
                        maxX = Math.max(maxX, Math.abs(c.x));
                        minY = Math.min(minY, c.y); maxY = Math.max(maxY, c.y);
                    });
                    return { ok: maxX <= (aspect < 0.8 ? 1.03 : 0.985) && maxY - minY <= yTop - yBot, minY, maxY };
                };
                let shift = 0;
                let dist = 60;
                for (let pass = 0; pass < 4; pass += 1) {
                    let lo = 8; let hi = 160;
                    for (let i = 0; i < 26; i += 1) {
                        const mid = (lo + hi) / 2;
                        if (project(mid, shift).ok) hi = mid; else lo = mid;
                    }
                    dist = hi;
                    // slide the target so the disc sits centred between the bars
                    const at = project(dist, shift);
                    const off = (at.minY + at.maxY) / 2 - (yTop + yBot) / 2;
                    shift -= (off * dist * Math.tan((FOV * Math.PI) / 360)) / Math.cos(polar);
                }
                return { dist, fit: dist, tx: 0, tz: 0, shift, polar };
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
                const f = fitView();
                Object.assign(goal, f, { az: nearestTurn(view.az) });
                const ctx = ctxRef.current;
                if (ctx) {
                    ctx.home = f;
                    if (!ctx.fitted) { Object.assign(view, goal); ctx.fitted = true; }
                }
            };
            const ro = new ResizeObserver(resize);
            ro.observe(host);

            /* ---------- input: drag to turn and tilt, two fingers to zoom and move, tap to pick ---------- */
            const pointers = new Map();
            let gesture = null;
            const clampGoal = () => {
                goal.dist = Math.max(goal.fit * 0.36, Math.min(goal.fit * 1.12, goal.dist));
                goal.polar = Math.max(POLAR_MIN, Math.min(POLAR_MAX, goal.polar));
                // the closer the camera, the farther it may wander from the centre
                const room = BASE_R * Math.max(0.05, 1 - goal.dist / goal.fit) * 1.35;
                const d = Math.hypot(goal.tx, goal.tz);
                if (d > room) { goal.tx *= room / d; goal.tz *= room / d; }
            };
            const pinch = () => {
                const [a, b] = [...pointers.values()];
                return { span: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            };
            const pan = (dx, dy) => {
                const k = (view.dist * 2 * Math.tan((FOV * Math.PI) / 360)) / height;
                const up = dy / Math.cos(view.polar);
                goal.tx -= (Math.cos(view.az) * dx + Math.sin(view.az) * up) * k;
                goal.tz -= (-Math.sin(view.az) * dx + Math.cos(view.az) * up) * k;
            };
            const onDown = (e) => {
                if (e.target.closest && e.target.closest('.cd-pin, .cd-cards, .cd-bubble, .cd-recenter')) return;
                pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
                lastInteract = performance.now();
                spin = 0;
                if (pointers.size === 1) {
                    const move = e.button === 2 || e.shiftKey; // mouse: right button or Shift moves the map
                    gesture = { type: move ? 'pan' : 'turn', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), last: performance.now(), moved: move };
                } else if (pointers.size === 2) {
                    gesture = { type: 'pinch', dist: goal.dist, ...pinch() };
                }
            };
            const onMove = (e) => {
                if (!pointers.has(e.pointerId)) return;
                pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                const now = performance.now();
                lastInteract = now;
                if (!gesture) return;
                if (gesture.type === 'pinch') {
                    if (pointers.size < 2) return;
                    const p = pinch();
                    goal.dist = gesture.dist * (gesture.span / p.span);
                    pan(p.x - gesture.x, p.y - gesture.y);
                    gesture.x = p.x;
                    gesture.y = p.y;
                    clampGoal();
                    return;
                }
                const dx = e.clientX - gesture.x;
                const dy = e.clientY - gesture.y;
                gesture.x = e.clientX;
                gesture.y = e.clientY;
                if (!gesture.moved && Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy) < 6) return;
                gesture.moved = true;
                if (gesture.type === 'pan') {
                    pan(dx, dy);
                } else {
                    const turn = (-dx / Math.min(width, 520)) * Math.PI;
                    goal.az += turn;
                    goal.polar -= (dy / height) * 1.4;
                    const dt = Math.max(0.008, (now - gesture.last) / 1000);
                    spin = spin * 0.6 + (turn / dt) * 0.4;
                    gesture.last = now;
                }
                clampGoal();
            };
            const onUp = (e) => {
                if (!pointers.has(e.pointerId)) return;
                pointers.delete(e.pointerId);
                if (gesture && !gesture.moved && gesture.type !== 'pinch' && performance.now() - gesture.t < 450) pick(e.clientX, e.clientY);
                // a finger that rested before lifting does not fling the map
                if (!gesture || gesture.type !== 'turn' || performance.now() - gesture.last > 60) spin = 0;
                spin = Math.max(-4, Math.min(4, spin));
                if (pointers.size === 0) gesture = null;
                else if (pointers.size === 1) {
                    const p = [...pointers.values()][0];
                    gesture = { type: 'turn', x: p.x, y: p.y, sx: p.x, sy: p.y, t: 0, last: performance.now(), moved: true };
                }
            };
            const onWheel = (e) => {
                e.preventDefault();
                goal.dist *= Math.exp(e.deltaY * 0.0012);
                clampGoal();
                lastInteract = performance.now();
            };
            canvas.addEventListener('pointerdown', onDown);
            canvas.addEventListener('pointermove', onMove);
            canvas.addEventListener('pointerup', onUp);
            canvas.addEventListener('pointercancel', onUp);
            canvas.addEventListener('wheel', onWheel, { passive: false });
            const noMenu = (e) => e.preventDefault();
            canvas.addEventListener('contextmenu', noMenu);

            const v = new THREE.Vector3();
            const toScreen = (x, y, z) => {
                v.set(x, y, z).project(camera);
                return { x: (v.x * 0.5 + 0.5) * width, y: (-v.y * 0.5 + 0.5) * height, behind: v.z > 1 };
            };
            const pick = (clientX, clientY) => {
                const ctx = ctxRef.current;
                if (!ctx || !ctx.world) return;
                const r = host.getBoundingClientRect();
                const px = clientX - r.left;
                const py = clientY - r.top;
                if (ctx.world.mascotWorld) {
                    const m = ctx.world.mascotWorld;
                    const s = toScreen(m.x, m.y, m.z);
                    if (Math.hypot(s.x - px, s.y - py) < 34) {
                        ctx.world.hopMascot();
                        ctxRef.current.onMascotTap && ctxRef.current.onMascotTap();
                        return;
                    }
                }
                let best = null;
                ctx.world.checkpoints.forEach((c) => {
                    [0.2, c.height * 0.5, c.height].forEach((y) => {
                        const s = toScreen(c.x, y, c.z);
                        const d = Math.hypot(s.x - px, s.y - py);
                        if (d < 42 && (!best || d < best.d)) best = { d, c };
                    });
                });
                if (best) activateRef.current(best.c.stop);
            };

            const onLost = (e) => {
                e.preventDefault();
                unavailableRef.current && unavailableRef.current(new Error('WebGL context lost'));
            };
            canvas.addEventListener('webglcontextlost', onLost);

            /* ---------- loop ---------- */
            const reduced = reducedMotion();
            const t0 = performance.now();
            let last = t0;
            let lastRender = 0;
            let raf = 0;
            let slowFrames = 0;
            let lastCornerCheck = 0;
            let sampled = 0;
            let frameNo = 0;
            const frameMin = 1000 / q.fpsCap - 2;

            /** Shared area of two boxes ({ x, y, w, h }). */
            const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
            const updateOverlays = (now) => {
                const ctx = ctxRef.current;
                if (!ctx || !ctx.world) return;
                // heads stand above their places and nudge each other apart; the one or two names
                // then take the side that covers the fewest heads
                const heads = [];
                ctx.world.checkpoints.forEach((c, i) => {
                    const el = labelRefs.current[i];
                    if (!el) return;
                    const s = toScreen(c.x, c.height + 0.2, c.z);
                    const off = s.behind || s.x < -30 || s.x > width + 30 || s.y < -30 || s.y > height + 30;
                    el.style.opacity = off ? '0' : '';
                    el.style.pointerEvents = off ? 'none' : '';
                    if (!off) heads.push({ i, el, tipX: s.x, tipY: s.y, dx: 0, dy: 0 });
                });
                for (let pass = 0; pass < 8; pass += 1) {
                    for (let a = 0; a < heads.length; a += 1) {
                        for (let b = a + 1; b < heads.length; b += 1) {
                            const p = heads[a];
                            const q = heads[b];
                            let ex = q.tipX + q.dx - p.tipX - p.dx;
                            const ey = q.tipY + q.dy - p.tipY - p.dy;
                            const d = Math.hypot(ex, ey);
                            if (d >= PIN + 3) continue;
                            if (d < 0.5) ex = 1;
                            const push = (PIN + 3 - d) / 2 / (d || 1);
                            p.dx -= ex * push; q.dx += ex * push;
                            p.dy -= ey * push; q.dy += ey * push;
                        }
                    }
                    heads.forEach((p) => {
                        const d = Math.hypot(p.dx, p.dy);
                        if (d > PIN_REACH) { p.dx *= PIN_REACH / d; p.dy *= PIN_REACH / d; }
                    });
                }
                const placedPins = heads.map((p) => ({
                    x: Math.max(4, Math.min(width - PIN - 4, p.tipX + p.dx - PIN / 2)), y: p.tipY + p.dy - PIN - PIN_TAIL, w: PIN, h: PIN,
                }));
                const guideNow = guideBoxRef.current && guideBoxRef.current.querySelector('.is-in') ? [guideRectRef.current] : [];
                heads.forEach((p, k) => {
                    const box = placedPins[k];
                    const { el } = p;
                    el.style.transform = `translate3d(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px, 0)`;
                    // the tail points from the head to the place, wherever the head slid to
                    const tx = p.tipX - box.x - PIN / 2;
                    const ty = p.tipY - box.y - PIN / 2;
                    el.style.setProperty('--tail', `${Math.max(PIN / 2 + 4, Math.hypot(tx, ty)).toFixed(1)}px`);
                    el.style.setProperty('--lean', `${((Math.atan2(-tx, ty) * 180) / Math.PI).toFixed(1)}deg`);
                    if (!openPinsRef.current.has(p.i)) return;
                    const label = el.lastElementChild;
                    const w = label.offsetWidth - 14;
                    const h = label.offsetHeight;
                    const mid = box.y + (PIN - h) / 2;
                    const spots = {
                        right: { x: box.x + PIN, y: mid, w, h },
                        left: { x: box.x - w, y: mid, w, h },
                        top: { x: Math.max(6, Math.min(width - w - 20, box.x + PIN / 2 - w / 2)), y: box.y - h - 3, w: w + 14, h },
                    };
                    const cost = (spot) => {
                        const outside = Math.max(0, 4 - spot.x) + Math.max(0, spot.x + spot.w - width + 4);
                        return placedPins.concat(guideNow).reduce((sum, o, n) => sum + (n === k ? 0 : overlap(spot, o)), outside * h * 2);
                    };
                    const now0 = el.dataset.side || 'right';
                    const best = Object.keys(spots).reduce((a, key) => (cost(spots[key]) < cost(spots[a]) - 60 ? key : a), now0);
                    if (best !== el.dataset.side) el.dataset.side = best;
                    if (best === 'top') label.style.setProperty('--shift', `${(spots.top.x - box.x).toFixed(1)}px`);
                    placedPins.push(spots[best]);
                });
                (ctx.regions || []).forEach((z, i) => {
                    const el = zoneRefs.current[i];
                    if (!el) return;
                    const s = toScreen(z.x, z.weather.cover > 0.12 ? 7 : 3.4, z.z);
                    const w = el.offsetWidth;
                    const box = { x: Math.max(6, Math.min(width - w - 6, s.x - w / 2)), y: s.y - 24, w, h: 26 };
                    // rises above the pins instead of hiding behind them
                    for (let pass = 0; pass < 6; pass += 1) {
                        const hit = placedPins.find((o) => overlap(box, o) > 0);
                        if (!hit) break;
                        box.y = hit.y - box.h - 3;
                    }
                    placedPins.push(box);
                    el.style.transform = `translate3d(${box.x.toFixed(1)}px, ${Math.max(insetsRef.current.top - 4, box.y).toFixed(1)}px, 0)`;
                    el.style.opacity = s.behind ? '0' : '1';
                });
                if (needleRef.current) needleRef.current.style.transform = `rotate(${((view.az * 180) / Math.PI - (ctx.heading || 0)).toFixed(1)}deg)`;
                // the guide mascot sits in the corner that covers the fewest pins
                const g = guideBoxRef.current;
                if (g && now - lastCornerCheck > 300) {
                    lastCornerCheck = now;
                    const gw = Math.min(GUIDE_W, width - 20);
                    const top = insetsRef.current.top + 6;
                    const bottom = height - insetsRef.current.bottom - 54 - GUIDE_H; // above the cards + recenter
                    const rects = {
                        tl: { x: 10, y: top },
                        tr: { x: width - 10 - gw, y: top },
                        bl: { x: 10, y: bottom },
                    };
                    const busy = [...placedPins];
                    if (ctx.world.mascotWorld) {
                        const m = ctx.world.mascotWorld;
                        const s = toScreen(m.x, m.y, m.z);
                        busy.push({ x: s.x - 22, y: s.y - 30, w: 44, h: 56 });
                    }
                    const hits = (r) => busy.reduce((n, o) => n + (
                        r.x < o.x + o.w && r.x + gw > o.x && r.y < o.y + o.h && r.y + GUIDE_H > o.y ? 1 : 0), 0);
                    const score = Object.fromEntries(Object.entries(rects).map(([k, r]) => [k, hits(r)]));
                    const cur = g.dataset.corner || 'tl';
                    const best = Object.keys(score).reduce((a, k) => (score[k] < score[a] ? k : a), cur);
                    const out = !g.firstChild || !g.firstChild.classList.contains('is-in');
                    // move freely while hidden; while talking only for a clearly better spot
                    if (best !== cur && (out || score[cur] > score[best] + 1)) g.dataset.corner = best;
                    guideRectRef.current = { ...rects[g.dataset.corner || 'tl'], w: gw, h: GUIDE_H };
                }
            };

            const frame = (now) => {
                raf = requestAnimationFrame(frame);
                if (document.hidden) { last = now; return; }
                if (now - lastRender < frameMin) return;
                lastRender = now;
                const gap = (now - last) / 1000;
                const dt = Math.min(0.1, gap);
                last = now;
                const t = (now - ((ctxRef.current && ctxRef.current.t0) || t0)) / 1000;

                const k = 1 - Math.exp(-dt * 7);
                view.dist += (goal.dist - view.dist) * k;
                view.fit += (goal.fit - view.fit) * k;
                view.shift += (goal.shift - view.shift) * k;
                view.tx += (goal.tx - view.tx) * k;
                view.tz += (goal.tz - view.tz) * k;
                if (spin && !pointers.size) {
                    goal.az += spin * dt;
                    spin *= Math.exp(-dt * 3.2);
                    if (Math.abs(spin) < 0.02) spin = 0;
                }
                view.az += (goal.az - view.az) * k;
                view.polar += (goal.polar - view.polar) * k;
                const idle = now - lastInteract > 4000 && !reduced;
                placeCamera(camera, view, idle ? Math.sin(t * 0.12) * 0.05 : 0);

                const ctx = ctxRef.current;
                if (ctx && ctx.world) ctx.world.update(t, dt, camera, reduced);
                frame3d.update(t, reduced);

                // weather light: darker, greyer and hazier under heavy cloud, lightning flashes
                const wxT = (ctx && ctx.weather) || null;
                const kk = 1 - Math.exp(-dt * 1.2);
                lightWx.dark += ((wxT ? wxT.dark : 0) - lightWx.dark) * kk;
                lightWx.fog += ((wxT ? wxT.fog : 0) - lightWx.fog) * kk;
                const flash = ctx && ctx.world ? ctx.world.flash : 0;
                const ph = PHASES[phaseRef.current];
                light.sun.lerp(mixTo.set(ph.sun), kk);
                light.sky.lerp(mixTo.set(ph.sky), kk);
                light.ground.lerp(mixTo.set(ph.ground), kk);
                light.haze.lerp(mixTo.set(ph.haze), kk);
                light.cloudTop.lerp(mixTo.set(ph.cloudTop), kk);
                light.cloudBottom.lerp(mixTo.set(ph.cloudBottom), kk);
                light.sunI += (ph.sunI - light.sunI) * kk;
                light.hemiI += (ph.hemiI - light.hemiI) * kk;
                light.night += (ph.night - light.night) * kk;
                sun.color.copy(light.sun);
                sun.intensity = light.sunI * (1 - lightWx.dark * 0.7) + flash * 0.9;
                hemi.color.copy(light.sky).lerp(skyGrey, lightWx.dark * (1 - light.night * 0.6));
                hemi.groundColor.copy(light.ground);
                hemi.intensity = light.hemiI * (1 - lightWx.dark * 0.32) + flash * 1.1;
                if (ctx && ctx.world) {
                    ctx.world.setNight(Math.max(light.night, lightWx.dark * 0.7));
                    ctx.world.setCloudLight(light.cloudTop, light.cloudBottom, light.night);
                }
                scene.fog.color.copy(light.haze).lerp(fogGrey, Math.min(1, lightWx.dark + lightWx.fog * 0.4) * (1 - light.night * 0.6));
                scene.fog.near = view.dist * (0.98 - lightWx.fog * 0.45);
                scene.fog.far = view.dist * (2.3 - lightWx.fog * 0.6);
                if (flashRef.current) flashRef.current.style.opacity = (flash * 0.28).toFixed(3);

                frameNo += 1;
                renderer.shadowMap.needsUpdate = frameNo % 3 === 0;
                renderer.render(scene, camera);
                updateOverlays(now);

                // adaptive quality: drop DPR, then real-time shadows, if frames are slow
                // (gaps of a throttled background tab say nothing about the device)
                sampled += 1;
                if (gap > 0.045 && gap < 0.4) slowFrames += 1;
                if (sampled >= 90) {
                    if (slowFrames > 30) {
                        if (dpr > 1) {
                            dpr = Math.max(1, dpr - 0.5);
                            renderer.setPixelRatio(dpr);
                            renderer.setSize(width, height, false);
                        } else if (renderer.shadowMap.enabled) {
                            renderer.shadowMap.enabled = false;
                            sun.castShadow = false;
                            scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
                        }
                    }
                    sampled = 0;
                    slowFrames = 0;
                }
            };
            raf = requestAnimationFrame(frame);

            ctxRef.current = {
                THREE, builder, renderer, scene, camera, quality: q, world: null, fitted: false, thumbs: new Map(), t0,
                /** Back to the whole island, north side up; from there, onto the chosen place. */
                recenter: () => {
                    const c = ctxRef.current;
                    lastInteract = performance.now();
                    spin = 0;
                    if (!c || !c.home) return;
                    const atHome = Math.abs(goal.dist - c.home.dist) < 0.5 && Math.hypot(goal.tx, goal.tz) < 0.5
                        && Math.abs(goal.az - nearestTurn(goal.az)) < 0.08;
                    const chosen = c.world && c.world.checkpoints[selIndexRef.current];
                    if (atHome && chosen) c.flyTo(chosen.x, chosen.z);
                    else Object.assign(goal, c.home, { az: nearestTurn(goal.az) });
                },
                refit: resize,
                setHeading: (degrees) => { frame3d.setHeading(degrees); ctxRef.current.heading = degrees || 0; },
                /** Smoothly zoom the camera onto a chosen place. */
                flyTo: (x, z, zoom = 0.6) => {
                    spin = 0;
                    goal.dist = goal.fit * zoom;
                    goal.tx = x;
                    goal.tz = z;
                    clampGoal();
                    lastInteract = performance.now();
                },
            };
            if (process.env.NODE_ENV === 'development') window.__cityDiorama = ctxRef.current; // debug: renderer.info
            resize();
            setReady(true);

            cleanup = () => {
                cancelAnimationFrame(raf);
                ro.disconnect();
                canvas.removeEventListener('pointerdown', onDown);
                canvas.removeEventListener('pointermove', onMove);
                canvas.removeEventListener('pointerup', onUp);
                canvas.removeEventListener('pointercancel', onUp);
                canvas.removeEventListener('wheel', onWheel);
                canvas.removeEventListener('contextmenu', noMenu);
                canvas.removeEventListener('webglcontextlost', onLost);
                const ctx = ctxRef.current;
                if (ctx && ctx.world) {
                    scene.remove(ctx.world.root);
                    ctx.world.dispose();
                }
                frame3d.dispose();
                renderer.dispose();
                canvas.remove();
                ctxRef.current = null;
            };
        }).catch((err) => unavailableRef.current && unavailableRef.current(err));

        return () => {
            disposed = true;
            cleanup();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* ---------------- (re)build the world when data changes ---------------- */
    const statusesKey = statuses.join(',');
    useEffect(() => {
        const ctx = ctxRef.current;
        if (!ready || !ctx) return;
        const { THREE, scene, builder } = ctx;
        if (ctx.world) {
            scene.remove(ctx.world.root);
            ctx.world.dispose();
            ctx.world = null;
        }
        try {
            const terrain = makeTerrain(cfg);
            // places the scenery already shows stand next to it (only the first one, if repeated)
            const snap = {};
            landmarks.forEach((id, i) => {
                const at = id && cfg.snaps && cfg.snaps[id];
                if (at && !Object.values(snap).includes(at)) snap[i] = at;
            });
            const placed = placeStops(stops, terrain, snap);
            const route = buildRoute(placed, terrain);
            // the mascot stays where it last walked to (or at the chosen place)
            let mascotStart = -1;
            if (mascotIndex >= 0) {
                const pi = plantIndexRef.current;
                const si = selIndexRef.current;
                if (pi >= 0) mascotStart = pi;
                else if (ctx.mascotAt != null && ctx.mascotAt < stops.length) mascotStart = ctx.mascotAt;
                else mascotStart = si >= 0 ? si : mascotIndex;
                ctx.mascotAt = mascotStart;
            }
            const models = landmarks.map((id, i) => (snap[i] ? 'deck' : id));
            // the mist that lifts now: compare with the trip before the check-in that just happened
            const before = plantIndexRef.current >= 0
                ? fogOf(statuses.map((st, i) => (i === plantIndexRef.current ? 'current' : st))) : ctx.fogged || [];
            const clearing = before.map((was, i) => was && !fogged[i]);
            const world = builder.buildDiorama(THREE, {
                cfg, terrain, placed, route, statuses, kinds, landmarks: models, fogged, clearing, mascotIndex: mascotStart,
                hiddenFlagIndex: plantedRef.current === plantFlagStopId ? -1 : plantIndexRef.current,
                quality: ctx.quality.low ? 'low' : 'high',
            });
            scene.add(world.root);
            ctx.world = world;
            ctx.fogged = fogged;
            ctx.placed = placed;
            ctx.t0 = performance.now(); // animations of the new island start now
            applyWeatherRef.current();
            ctx.setHeading(cfg.heading);
            setThumbs(renderThumbs(THREE, ctx.renderer, builder, landmarks.map((id, i) => id || kinds[i]), ctx.thumbs));
            ctx.mascotIndex = mascotIndex;
            if (!ctx.fitted) ctx.refit();
            world.setSelected(selIndexRef.current);
        } catch (err) {
            // never leave the user without a map
            console.error('City diorama failed to build', err);
            unavailableRef.current && unavailableRef.current(err);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, stopsKey, statusesKey, mascotIndex, cfg]);

    /* ---------------- selection → highlight, camera flight, card scroll ---------------- */
    useEffect(() => {
        const ctx = ctxRef.current;
        if (!ready || !ctx || !ctx.world) return;
        ctx.world.setSelected(selIndex);
        const c = ctx.world.checkpoints[selIndex];
        if (c && flyOnSelectRef.current) ctx.flyTo(c.x, c.z);
        if (c && walkOnSelectRef.current && plantIndexRef.current < 0) {
            ctx.world.walkTo(selIndex);
            ctx.mascotAt = selIndex;
            if (showMascotRef.current) say(selectQuip(stops[selIndex], statuses[selIndex], selIndex), { interrupt: true });
        }
        flyOnSelectRef.current = false;
        walkOnSelectRef.current = false;
        const card = cardRefs.current[selIndex];
        // scroll only the strip (scrollIntoView would also scroll the screen behind the map)
        const strip = card && card.parentElement;
        if (strip) {
            const left = card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2;
            strip.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selIndex, ready, stopsKey]);

    // HUD bars changed (e.g. the action buttons disappear): refit the view
    const insetKey = `${topInset}|${bottomInset}`;
    const lastInsetKey = useRef(insetKey);
    useEffect(() => {
        if (lastInsetKey.current === insetKey) return;
        lastInsetKey.current = insetKey;
        if (ready && ctxRef.current) ctxRef.current.refit();
    }, [ready, insetKey]);

    // default selection: the next place to visit (no camera flight)
    useEffect(() => {
        if (selIndex >= 0 || !stops.length) return;
        const next = statuses.indexOf('current');
        select(stops[next >= 0 ? next : 0], { fly: false });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stopsKey]);

    /* ---------------- check-in → the mascot plants a flag there ---------------- */
    useEffect(() => {
        const ctx = ctxRef.current;
        if (!ready || !ctx || !ctx.world || plantIndex < 0 || plantedRef.current === plantFlagStopId) return undefined;
        plantedRef.current = plantFlagStopId;
        const stop = stops[plantIndex];
        const timers = [];
        // fly there once the map has settled its first fit, then plant
        timers.push(setTimeout(() => {
            const cur = ctxRef.current;
            const c = cur && cur.world && cur.world.checkpoints[plantIndex];
            if (c) cur.flyTo(c.x, c.z, 0.45);
        }, 350));
        timers.push(setTimeout(() => {
            const cur = ctxRef.current;
            const world = cur && cur.world;
            if (!world) { onFlagPlanted && onFlagPlanted(plantFlagStopId); return; }
            cur.mascotAt = plantIndex;
            world.plantFlag(plantIndex, () => {
                if (showMascotRef.current) say(flagQuip(stop), { mood: 'happy' });
                onFlagPlanted && onFlagPlanted(plantFlagStopId);
            });
        }, 1100));
        return () => timers.forEach(clearTimeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, plantIndex, plantFlagStopId, stopsKey]);

    /* ---------------- real city weather ---------------- */
    const toldWeatherRef = useRef(null);
    const applyWeatherRef = useRef(() => {});
    applyWeatherRef.current = () => {
        const ctx = ctxRef.current;
        if (!ctx) return;
        ctx.weather = regions.length ? null : weather;
        ctx.regions = regions.map((z) => {
            const at = z.stops.map((i) => ctx.placed && ctx.placed[i]).filter(Boolean);
            if (!at.length) return null;
            const x = at.reduce((n, p) => n + p.x, 0) / at.length;
            const cz = at.reduce((n, p) => n + p.z, 0) / at.length;
            return { x, z: cz, r: Math.max(1.6, ...at.map((p) => Math.hypot(p.x - x, p.z - cz) + 0.8)), weather: z.weather };
        }).filter(Boolean);
        if (ctx.world) ctx.world.setWeather(weather, ctx.regions);
    };
    useEffect(() => { if (onWeather) onWeather(weather ? { ...weather, night: phase === 'night' } : null); }, [weather, phase, onWeather]);
    useEffect(() => {
        const timer = setInterval(() => setPhase(currentPhase()), 60000);
        return () => clearInterval(timer);
    }, []);
    useEffect(() => {
        const ctx = ctxRef.current;
        if (!ready || !ctx) return;
        applyWeatherRef.current();
        if (weather && showMascotRef.current && toldWeatherRef.current !== weather.kind) {
            toldWeatherRef.current = weather.kind;
            say(weatherQuip(weather, cityName));
        }
    }, [ready, weather, regions, cityName, say]);

    /* ---------------- guide mascot: parent messages, taps, idle chatter ---------------- */
    const messageKey = JSON.stringify(mascotMessage || null);
    useEffect(() => {
        if (!showMascot || !mascotMessage) return;
        say(mascotMessage, { interrupt: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [messageKey, showMascot]);

    useEffect(() => {
        if (!showMascot) {
            if (guideRef.current) guideRef.current.clear();
            return undefined;
        }
        const ctx = ctxRef.current;
        if (ctx) ctx.onMascotTap = () => say(pickQuip('joke'), { interrupt: true, mood: 'happy' });
        const chatter = setInterval(() => {
            if (document.hidden || (guideRef.current && guideRef.current.busy)) return;
            say(pickQuip(Math.random() < 0.5 ? 'joke' : 'tip'));
        }, 48000);
        return () => clearInterval(chatter);
    }, [showMascot, ready, say]);

    return (
        <div ref={hostRef} className="cd-host" data-city={cfg.key} data-phase={phase} data-wx={weather && !regions.length ? weather.kind : undefined}>
            <div className="cd-haze" aria-hidden="true" />
            <div className="cd-sunrays" aria-hidden="true" />
            <div className="cd-wx-tint" aria-hidden="true" />
            <div ref={flashRef} className="cd-flash" aria-hidden="true" />
            <div className="cd-labels">
                {regions.map((z, i) => (
                    <span key={z.stops.join('-')} ref={(el) => { zoneRefs.current[i] = el; }} className="cd-zone">
                        <WeatherIcon weather={z.weather} night={phase === 'night'} size={14} /> {weatherLabel(z.weather, phase === 'night')}
                    </span>
                ))}
                {stops.map((stop, i) => {
                    const open = openPins.has(i);
                    const note = statuses[i] === 'done' ? 'Đã check-in' : statuses[i] === 'current' ? 'Điểm hiện tại' : null;
                    return (
                        <button
                            key={stop.stop_id ?? i}
                            type="button"
                            ref={(el) => { labelRefs.current[i] = el; }}
                            className={`cd-pin cd-pin--${statuses[i]} ${i === selIndex ? 'is-selected' : ''} ${open ? 'is-open' : ''} ${fogged[i] ? 'is-fogged' : ''}`}
                            style={{ zIndex: i === selIndex ? 4 : open ? 3 : 1 }}
                            onClick={() => activate(stop)}
                            title={`${i + 1}. ${stop.location_name} (${STOP_KINDS[kinds[i]].label})`}
                            aria-label={`${i + 1}. ${stop.location_name}${note ? ` (${note})` : ''}`}
                        >
                            <span className="cd-pin__head">
                                {statuses[i] === 'done' && <Flag size={17} strokeWidth={2.6} fill="currentColor" />}
                                {statuses[i] === 'current' && <Compass size={21} strokeWidth={2.3} />}
                                {statuses[i] === 'upcoming' && (thumbs[i] && !fogged[i] ? <img src={thumbs[i]} alt="" /> : <b>{i + 1}</b>)}
                                {statuses[i] === 'done' && <span className="cd-pin__gift"><Gift size={9} strokeWidth={3} /></span>}
                                {!open && !fogged[i] && <span className="cd-pin__num">{i + 1}</span>}
                            </span>
                            {open && (
                                <span className="cd-pin__label">
                                    <span className="cd-pin__name">{i + 1} · {stop.location_name}</span>
                                    {note && <small>({note})</small>}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
            {stops.length > 0 && (
                <div className="cd-cards" style={{ bottom: bottomInset }} role="list">
                    {stops.map((stop, i) => {
                        const isSel = i === selIndex;
                        const sky = weatherOf(i);
                        return (
                            <div
                                key={stop.stop_id ?? i}
                                ref={(el) => { cardRefs.current[i] = el; }}
                                role="listitem"
                                className={`cd-card ${isSel ? 'is-selected' : ''} cd-card--${statuses[i]}`}
                                onClick={() => activate(stop)}
                            >
                                <StopThumb stop={stop} model={thumbs[i]} load={Math.abs(i - Math.max(0, selIndex)) <= 1}>
                                    {statuses[i] === 'done' && <span className="cd-card__done"><Check size={11} strokeWidth={4} /></span>}
                                </StopThumb>
                                <span className="cd-card__body">
                                    <span className="cd-card__name">{stop.location_name}</span>
                                    <span className="cd-card__meta">
                                        <MapPin size={11} strokeWidth={2.6} /> Điểm {i + 1}/{stops.length} · {statuses[i] === 'done' ? 'Đã check-in' : STOP_KINDS[kinds[i]].label}
                                    </span>
                                    {sky && (
                                        <span className="cd-card__sky">
                                            <WeatherIcon weather={sky} night={phase === 'night'} size={13} /> {weatherLabel(sky, phase === 'night')} ({Math.round(sky.temp)}°C)
                                        </span>
                                    )}
                                </span>
                                <button
                                    type="button"
                                    className="cd-card__open"
                                    aria-label={`Xem chi tiết ${stop.location_name}`}
                                    onClick={(e) => { e.stopPropagation(); onStopClick && onStopClick(stop); }}
                                >
                                    <ChevronRight size={18} strokeWidth={2.6} />
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
            {showMascot && (
                <div
                    ref={guideBoxRef}
                    className="cd-guide"
                    data-corner="tl"
                    style={{ '--guide-top': `${topInset + 6}px`, '--guide-bottom': `${bottomInset + CARDS_H + 54}px` }}
                >
                    <GuideMascot
                        ref={guideRef}
                        onTap={() => say(pickQuip(Math.random() < 0.5 ? 'joke' : 'tip'), { interrupt: true })}
                    />
                </div>
            )}
            <button
                type="button"
                className="cd-recenter"
                aria-label="La bàn: xem toàn cảnh"
                title="La bàn: xem toàn cảnh"
                onClick={() => ctxRef.current && ctxRef.current.recenter()}
                style={{ bottom: bottomInset + CARDS_H + 8 }}
            >
                <svg viewBox="-50 -50 100 100" aria-hidden="true">
                    <circle r="47" fill="#b98a43" stroke="#6d4a1c" strokeWidth="3" />
                    <circle r="38" fill="#f7ecd0" stroke="#8a6326" strokeWidth="2.5" />
                    <g ref={needleRef} className="cd-recenter__dial">
                        {[0, 90, 180, 270].map((a) => <path key={a} d="M0-36V-29" transform={`rotate(${a})`} stroke="#6d4a1c" strokeWidth="3" />)}
                        <path d="M0-29L7 0H-7Z" fill="#d6402f" stroke="#8a2418" strokeWidth="1.5" strokeLinejoin="round" />
                        <path d="M0 29L7 0H-7Z" fill="#35506b" stroke="#1f3247" strokeWidth="1.5" strokeLinejoin="round" />
                    </g>
                    <circle r="4.5" fill="#e6c583" stroke="#6d4a1c" strokeWidth="1.5" />
                </svg>
            </button>
        </div>
    );
};

export default CityDiorama;
