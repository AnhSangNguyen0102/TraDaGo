// Full-screen 3D "city land" diorama for the trip route map.
// three.js is imported lazily (it already ships with the mascot), the scene is
// built procedurally from cityScenes.js, and the component reports
// onUnavailable() when WebGL cannot run so the caller can fall back to 2D.
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { resolveCityScene } from './cityScenes';
import { makeTerrain, placeStops, buildRoute } from './layout';
import { STOP_KINDS, stopKind } from './stopKinds';
import { useCityWeather } from './cityWeather';
import GuideMascot from './GuideMascot';
import { pickQuip, selectQuip, weatherQuip, flagQuip } from './guideLines';
import { Utensils, Landmark, FerrisWheel, Trees, BedDouble, ShoppingBag, Check, ChevronRight } from 'lucide-react';
import './CityDiorama.css';

// camera angle from vertical (rad): steeper on portrait phones so the land fills the screen
const polarFor = (aspect) => (aspect < 0.8 ? 0.74 : 0.93);
const FOV = 30;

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

const KIND_ICONS = { food: Utensils, sight: Landmark, fun: FerrisWheel, nature: Trees, stay: BedDouble, market: ShoppingBag };
const CARDS_H = 92; // height of the horizontal card strip

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    || document.body.getAttribute('data-age-theme') === 'senior';

const statusOf = (stops) => {
    const firstOpen = stops.findIndex((s) => s.status !== 'COMPLETED');
    return stops.map((s, i) => {
        if (s.status === 'COMPLETED') return 'done';
        return i === firstOpen ? 'current' : 'upcoming';
    });
};

const GUIDE_W = 250; // approx. guide box (avatar + bubble) used to find a free corner
const GUIDE_H = 96;
const FOG_FAIR = 0xfbe9cf;
const FOG_GREY = 0x9aa5b4;

const CityDiorama = ({
    trip, stops = [], onStopClick, showMascot = true, mascotMessage, onUnavailable,
    topInset = 76, bottomInset = 96, selectedStopId, onSelectStop,
    plantFlagStopId = null, onFlagPlanted,
}) => {
    const hostRef = useRef(null);
    const labelRefs = useRef([]);
    const cardRefs = useRef([]);
    const insetsRef = useRef({ top: topInset, bottom: bottomInset + CARDS_H });
    const flashRef = useRef(null);
    insetsRef.current = { top: topInset, bottom: bottomInset + CARDS_H };
    const guideRef = useRef(null);
    const guideBoxRef = useRef(null);
    const ctxRef = useRef(null);
    const unavailableRef = useRef(onUnavailable);
    const [ready, setReady] = useState(false);

    unavailableRef.current = onUnavailable;

    const statuses = useMemo(() => statusOf(stops), [stops]);
    const kinds = useMemo(() => stops.map(stopKind), [stops]);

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
    const weather = useCityWeather(anchor);
    const say = useCallback((lines, o) => { if (guideRef.current) guideRef.current.say(lines, o); }, []);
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
        Promise.all([import('three'), import('./dioramaBuilder')]).then(([THREE, builder]) => {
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
            renderer.setClearColor(0x000000, 0);
            const canvas = renderer.domElement;
            canvas.className = 'cd-canvas';
            host.prepend(canvas);

            const scene = new THREE.Scene();
            scene.fog = new THREE.Fog(FOG_FAIR, 40, 90);
            const fogFair = new THREE.Color(FOG_FAIR);
            const fogGrey = new THREE.Color(FOG_GREY);
            const hemiSkyFair = new THREE.Color(0xeaf6ff);
            const hemiSkyGrey = new THREE.Color(0xb8c2cf);
            const lightWx = { dark: 0, fog: 0 };
            const hemi = new THREE.HemisphereLight(0xeaf6ff, 0xa08f66, 1.25);
            scene.add(hemi);
            const sun = new THREE.DirectionalLight(0xfff0d2, 2.3);
            sun.position.set(-9, 16, 8);
            sun.castShadow = !q.low;
            sun.shadow.mapSize.set(q.mobile ? 1024 : 2048, q.mobile ? 1024 : 2048);
            Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 60 });
            sun.shadow.bias = -0.0008;
            sun.shadow.normalBias = 0.03;
            sun.shadow.radius = 3;
            scene.add(sun, sun.target);

            const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 200);
            const view = { az: 0, polar: 0.93, dist: 40, tx: 0, tz: 0, fit: 40, cx: 0, cz: 0 };
            const goal = { ...view };
            let lastInteract = 0;
            let width = 1;
            let height = 1;

            const placeCamera = (cam, v, sway = 0) => {
                const az = v.az + sway;
                cam.position.set(
                    v.tx + Math.sin(az) * Math.sin(v.polar) * v.dist,
                    Math.cos(v.polar) * v.dist,
                    v.tz + Math.cos(az) * Math.sin(v.polar) * v.dist,
                );
                cam.lookAt(v.tx, 0, v.tz);
            };

            /** Smallest distance at which the whole diorama fits between the HUD bars. */
            const fitView = (bounds) => {
                const aspect = width / height;
                const polar = polarFor(aspect);
                const test = new THREE.PerspectiveCamera(FOV, aspect, 0.5, 300);
                const yTop = 1 - (2 * insetsRef.current.top) / height;
                const yBot = -1 + (2 * insetsRef.current.bottom) / height;
                const pts = [];
                [bounds.minX, bounds.maxX].forEach((x) => [bounds.minZ, bounds.maxZ].forEach((z) => {
                    pts.push(new THREE.Vector3(x, 0.4, z), new THREE.Vector3(x, -bounds.depth, z));
                }));
                const cx = (bounds.minX + bounds.maxX) / 2;
                // shift the target so the slab sits centred between the bars
                const fits = (d, tz) => {
                    placeCamera(test, { az: 0, polar, dist: d, tx: cx, tz });
                    test.updateMatrixWorld();
                    let minY = Infinity; let maxY = -Infinity;
                    for (const p of pts) {
                        const s = p.clone().project(test);
                        if (Math.abs(s.x) > 0.97) return { ok: false };
                        minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
                    }
                    return { ok: maxY <= yTop && minY >= yBot, minY, maxY };
                };
                let tz = (bounds.minZ + bounds.maxZ) / 2;
                let lo = 8; let hi = 160;
                for (let k = 0; k < 3; k += 1) {
                    lo = 8; hi = 160;
                    for (let i = 0; i < 28; i += 1) {
                        const mid = (lo + hi) / 2;
                        if (fits(mid, tz).ok) hi = mid; else lo = mid;
                    }
                    // recentre vertically
                    const r = fits(hi, tz);
                    if (!r.ok) break;
                    const centre = (r.minY + r.maxY) / 2;
                    const want = (yTop + yBot) / 2;
                    tz += (centre - want) * 6;
                }
                return { dist: hi, tx: cx, tz, polar };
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
                const ctx = ctxRef.current;
                if (ctx && ctx.bounds) {
                    const f = fitView(ctx.bounds);
                    Object.assign(goal, { dist: f.dist, tx: f.tx, tz: f.tz, fit: f.dist, cx: f.tx, cz: f.tz, polar: f.polar });
                    view.polar = f.polar;
                    // open slightly zoomed in on the route; pinch out shows the whole land
                    const focus = ctx.focus;
                    if (focus) {
                        goal.dist = f.dist * (width / height < 0.8 ? 0.74 : 0.92);
                        goal.tx = focus.x;
                        goal.tz = focus.z;
                        clampGoal();
                    }
                    goal.az = 0;
                    ctx.home = { dist: goal.dist, tx: goal.tx, tz: goal.tz, az: 0 };
                    if (!ctx.fitted) { Object.assign(view, goal); ctx.fitted = true; }
                }
            };
            const ro = new ResizeObserver(resize);
            ro.observe(host);

            /* ---------- input: drag to pan, pinch / wheel to zoom, tap to pick ---------- */
            const pointers = new Map();
            let gesture = null;
            const clampGoal = () => {
                const b = ctxRef.current?.bounds;
                goal.dist = Math.max(goal.fit * 0.38, Math.min(goal.fit * 1.12, goal.dist));
                if (b) {
                    const slack = Math.max(0, 1 - goal.dist / goal.fit);
                    const spanX = (b.maxX - b.minX) / 2 * (0.15 + slack);
                    const spanZ = (b.maxZ - b.minZ) / 2 * (0.15 + slack);
                    goal.tx = Math.max(goal.cx - spanX, Math.min(goal.cx + spanX, goal.tx));
                    goal.tz = Math.max(goal.cz - spanZ, Math.min(goal.cz + spanZ, goal.tz));
                }
            };
            const span = () => {
                const ps = [...pointers.values()];
                return Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) || 1;
            };
            const onDown = (e) => {
                if (e.target.closest && e.target.closest('.cd-pin, .cd-cards, .cd-bubble, .cd-recenter')) return;
                pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
                lastInteract = performance.now();
                if (pointers.size === 1) {
                    gesture = { type: 'pan', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false };
                } else if (pointers.size === 2) {
                    gesture = { type: 'pinch', span: span(), dist: goal.dist, moved: true };
                }
            };
            const onMove = (e) => {
                if (!pointers.has(e.pointerId)) return;
                pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                lastInteract = performance.now();
                if (!gesture) return;
                if (gesture.type === 'pan') {
                    const dx = e.clientX - gesture.x;
                    const dy = e.clientY - gesture.y;
                    gesture.x = e.clientX;
                    gesture.y = e.clientY;
                    if (Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy) > 6) gesture.moved = true;
                    const k = (view.dist * 2 * Math.tan((FOV * Math.PI) / 360)) / height;
                    const rx = Math.cos(view.az); const rz = -Math.sin(view.az);
                    const fx = -Math.sin(view.az); const fz = -Math.cos(view.az);
                    goal.tx -= (rx * dx - fx * dy / Math.cos(view.polar) * 0.75) * k;
                    goal.tz -= (rz * dx - fz * dy / Math.cos(view.polar) * 0.75) * k;
                    clampGoal();
                } else if (gesture.type === 'pinch' && pointers.size >= 2) {
                    goal.dist = gesture.dist * (gesture.span / span());
                    clampGoal();
                }
            };
            const onUp = (e) => {
                if (!pointers.has(e.pointerId)) return;
                pointers.delete(e.pointerId);
                if (gesture && gesture.type === 'pan' && !gesture.moved && performance.now() - gesture.t < 450) {
                    pick(e.clientX, e.clientY);
                }
                if (pointers.size === 0) gesture = null;
                else if (pointers.size === 1) {
                    const p = [...pointers.values()][0];
                    gesture = { type: 'pan', x: p.x, y: p.y, sx: p.x, sy: p.y, t: 0, moved: true };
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
            const frameMin = 1000 / q.fpsCap - 2;

            const updateOverlays = (now) => {
                const ctx = ctxRef.current;
                if (!ctx || !ctx.world) return;
                // numbered pins float above each chosen place; only the selected one
                // is wide (it carries the name), so text never overlaps
                const placedPins = [];
                ctx.world.checkpoints.forEach((c, i) => {
                    const el = labelRefs.current[i];
                    if (!el) return;
                    const s = toScreen(c.x, c.height + 0.35, c.z);
                    if (s.behind || s.x < -40 || s.x > width + 40 || s.y < -40 || s.y > height + 40) {
                        el.style.opacity = '0';
                        return;
                    }
                    const w = el.offsetWidth || 30;
                    const h = el.offsetHeight || 30;
                    const isSel = i === selIndexRef.current;
                    const lx = isSel ? Math.max(6, Math.min(width - w - 6, s.x - 15)) : s.x - w / 2;
                    let top = s.y - h;
                    // pins (and the selected name chip) never cover each other: stack upwards
                    for (let pass = 0; pass < 3; pass += 1) {
                        let moved = false;
                        for (let k = 0; k < placedPins.length; k += 1) {
                            const o = placedPins[k];
                            if (lx < o.x + o.w + 2 && lx + w > o.x - 2 && top < o.y + o.h + 4 && top + h > o.y - 4) {
                                top = o.y - h - 6;
                                moved = true;
                            }
                        }
                        if (!moved) break;
                    }
                    placedPins.push({ x: lx, y: top, w, h });
                    el.style.opacity = '1';
                    el.style.transform = `translate3d(${lx.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
                    el.style.setProperty('--pin-tip', `${(s.x - lx).toFixed(1)}px`);
                });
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
                }
            };

            const frame = (now) => {
                raf = requestAnimationFrame(frame);
                if (document.hidden) { last = now; return; }
                if (now - lastRender < frameMin) return;
                lastRender = now;
                const dt = Math.min(0.1, (now - last) / 1000);
                last = now;
                const t = (now - t0) / 1000;

                const k = 1 - Math.exp(-dt * 7);
                view.dist += (goal.dist - view.dist) * k;
                view.tx += (goal.tx - view.tx) * k;
                view.tz += (goal.tz - view.tz) * k;
                view.az += ((goal.az || 0) - view.az) * k * 0.8;
                const idle = now - lastInteract > 4000 && !reduced;
                placeCamera(camera, view, idle ? Math.sin(t * 0.12) * 0.05 : 0);

                const ctx = ctxRef.current;
                if (ctx && ctx.world) ctx.world.update(t, dt, camera, reduced);

                // weather light: darker, greyer and hazier under heavy cloud, lightning flashes
                const wxT = (ctx && ctx.weather) || null;
                const kk = 1 - Math.exp(-dt * 1.2);
                lightWx.dark += ((wxT ? wxT.dark : 0) - lightWx.dark) * kk;
                lightWx.fog += ((wxT ? wxT.fog : 0) - lightWx.fog) * kk;
                const flash = ctx && ctx.world ? ctx.world.flash : 0;
                sun.intensity = 2.3 - lightWx.dark * 1.6 + flash * 0.9;
                hemi.intensity = 1.25 - lightWx.dark * 0.45 + flash * 1.1;
                hemi.color.copy(hemiSkyFair).lerp(hemiSkyGrey, lightWx.dark);
                scene.fog.color.copy(fogFair).lerp(fogGrey, Math.min(1, lightWx.dark + lightWx.fog * 0.4));
                scene.fog.near = view.dist * (0.95 - lightWx.fog * 0.45);
                scene.fog.far = view.dist * (2.1 - lightWx.fog * 0.6);
                if (flashRef.current) flashRef.current.style.opacity = (flash * 0.28).toFixed(3);

                renderer.render(scene, camera);
                updateOverlays(now);

                // adaptive quality: drop DPR, then real-time shadows, if frames are slow
                sampled += 1;
                if (dt > 0.045) slowFrames += 1;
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
                THREE, buildDiorama: builder.buildDiorama, renderer, scene, camera, quality: q, world: null, bounds: null, fitted: false,
                recenter: () => {
                    const c = ctxRef.current;
                    // toggle between the route view and the whole land
                    const atHome = c && c.home && Math.abs(goal.dist - c.home.dist) < 0.5 && Math.hypot(goal.tx - c.home.tx, goal.tz - c.home.tz) < 0.5;
                    if (c && c.home && !atHome) Object.assign(goal, c.home);
                    else Object.assign(goal, { dist: goal.fit, tx: goal.cx, tz: goal.cz, az: 0 });
                    lastInteract = performance.now();
                },
                refit: resize,
                /** Smoothly turn + zoom the camera onto a chosen place. */
                flyTo: (x, z, zoom = 0.5) => {
                    const b = ctxRef.current?.bounds;
                    const half = b ? (b.maxX - b.minX) / 2 : 10;
                    goal.dist = goal.fit * zoom;
                    goal.az = Math.max(-0.35, Math.min(0.35, -(x / half) * 0.35));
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
                canvas.removeEventListener('webglcontextlost', onLost);
                const ctx = ctxRef.current;
                if (ctx && ctx.world) {
                    scene.remove(ctx.world.root);
                    ctx.world.dispose();
                }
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
        const { THREE, scene, buildDiorama } = ctx;
        if (ctx.world) {
            scene.remove(ctx.world.root);
            ctx.world.dispose();
            ctx.world = null;
        }
        try {
            const terrain = makeTerrain(cfg);
            const placed = placeStops(stops, anchor, terrain);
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
            const world = buildDiorama(THREE, {
                cfg, terrain, placed, route, statuses, kinds, mascotIndex: mascotStart,
                hiddenFlagIndex: plantedRef.current === plantFlagStopId ? -1 : plantIndexRef.current,
                quality: ctx.quality.low ? 'low' : 'high',
            });
            world.setWeather(ctx.weather || null);
            scene.add(world.root);
            ctx.world = world;
            ctx.mascotIndex = mascotIndex;
            const b = cfg.base;
            ctx.bounds = { minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, depth: b.thickness + 0.4 };
            if (placed.length) {
                const xs = placed.map((p) => p.x);
                const zs = placed.map((p) => p.z);
                ctx.focus = { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
            }
            ctx.fitted = false;
            ctx.refit();
            world.setSelected(selIndexRef.current);
        } catch (err) {
            // never leave the user without a map
            console.error('City diorama failed to build', err);
            unavailableRef.current && unavailableRef.current(err);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, stopsKey, statusesKey, mascotIndex, cfg, anchor]);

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
            if (c) cur.flyTo(c.x, c.z, 0.4);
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
    useEffect(() => {
        const ctx = ctxRef.current;
        if (!ready || !ctx) return;
        ctx.weather = weather;
        if (ctx.world) ctx.world.setWeather(weather);
        if (weather && showMascotRef.current && toldWeatherRef.current !== weather.kind) {
            toldWeatherRef.current = weather.kind;
            say(weatherQuip(weather, cityName));
        }
    }, [ready, weather, cityName, say]);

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
        <div ref={hostRef} className="cd-host" data-city={cfg.key} data-wx={weather ? weather.kind : undefined}>
            <div className="cd-haze" aria-hidden="true" />
            <div className="cd-sunrays" aria-hidden="true" />
            <div className="cd-wx-tint" aria-hidden="true" />
            <div ref={flashRef} className="cd-flash" aria-hidden="true" />
            <div className="cd-labels">
                {stops.map((stop, i) => {
                    const kind = STOP_KINDS[kinds[i]];
                    const Icon = KIND_ICONS[kinds[i]] || Landmark;
                    const isSel = i === selIndex;
                    return (
                        <button
                            key={stop.stop_id ?? i}
                            type="button"
                            ref={(el) => { labelRefs.current[i] = el; }}
                            className={`cd-pin cd-pin--${statuses[i]} ${isSel ? 'is-selected' : ''}`}
                            style={{ '--kind': kind.color, zIndex: isSel ? 3 : 1 }}
                            onClick={() => activate(stop)}
                            title={`${i + 1}. ${stop.location_name} (${kind.label})`}
                            aria-label={`${i + 1}. ${stop.location_name}`}
                        >
                            <span className="cd-pin__num">{i + 1}</span>
                            <span className="cd-pin__icon"><Icon size={9} strokeWidth={3} /></span>
                            {statuses[i] === 'done' && <span className="cd-pin__done"><Check size={8} strokeWidth={4} /></span>}
                            {isSel && <span className="cd-pin__name">{stop.location_name}</span>}
                        </button>
                    );
                })}
            </div>
            {stops.length > 0 && (
                <div className="cd-cards" style={{ bottom: bottomInset }} role="list">
                    {stops.map((stop, i) => {
                        const kind = STOP_KINDS[kinds[i]];
                        const Icon = KIND_ICONS[kinds[i]] || Landmark;
                        const isSel = i === selIndex;
                        const status = statuses[i] === 'done' ? 'Đã check-in' : statuses[i] === 'current' ? 'Điểm tiếp theo' : 'Sắp tới';
                        return (
                            <div
                                key={stop.stop_id ?? i}
                                ref={(el) => { cardRefs.current[i] = el; }}
                                role="listitem"
                                className={`cd-card ${isSel ? 'is-selected' : ''} cd-card--${statuses[i]}`}
                                style={{ '--kind': kind.color }}
                                onClick={() => activate(stop)}
                            >
                                <span className="cd-card__badge"><Icon size={16} strokeWidth={2.4} /><b>{i + 1}</b></span>
                                <span className="cd-card__body">
                                    <span className="cd-card__name">{stop.location_name}</span>
                                    <span className="cd-card__meta">{kind.label} · {status}</span>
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
                aria-label="Xem toàn cảnh"
                title="Xem toàn cảnh"
                onClick={() => ctxRef.current && ctxRef.current.recenter()}
                style={{ bottom: bottomInset + CARDS_H + 8 }}
            >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm-9 3h2.06A7 7 0 0 1 11 5.06V3h2v2.06A7 7 0 0 1 18.94 11H21v2h-2.06A7 7 0 0 1 13 18.94V21h-2v-2.06A7 7 0 0 1 5.06 13H3v-2Zm9-4a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z" /></svg>
            </button>
        </div>
    );
};

export default CityDiorama;
