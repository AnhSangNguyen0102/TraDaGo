// Procedural builder for the 3D trip island.
//
// Draw-call budget: every static solid (island, roads, houses, trees, landmarks,
// bridges) is merged into ONE vertex-coloured mesh; windows, water, waterfalls and
// contact shadows are one mesh each; moving things (cars, boats, clouds, route
// dashes) are InstancedMeshes.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createActors } from './dioramaActors';
import { createZones } from './weatherZones';
import { mulberry32, makePolylineSampler, polylineDistance, clipToRim, rimRadius } from './layout';
import {
    clampToRim, turfGeometry, cliffGeometry, rectOnIsland, seaGeometry, waterfallGeometry, waterfallTexture, patchNoise, CLIFF_BOTTOM,
} from './islandGeometry';
import { LANDMARK_MODELS, makeDrawer } from './landmarkModels';
import { STOP_KINDS } from './stopKinds';

const CAR_COLORS = [0xd9523f, 0xf2c14b, 0x4f8fc4, 0xffffff, 0x6aa86a, 0xe88a4a, 0xeef0f2, 0x3f5f7a];
const HERO_SCALE = 1.22;

// route colours by the state of the leg
const LEG_STYLE = {
    done: { color: 0xd9c08a, size: 0.85 },
    active: { color: 0xffc527, size: 1.2 },
    ahead: { color: 0xfff0b8, size: 0.95 },
};

/* ------------------------------------------------------------------------ */
/* Geometry prototypes                                                       */
/* ------------------------------------------------------------------------ */

const makePrototypes = (THREE) => {
    const prep = (g) => {
        const ng = g.index ? g.toNonIndexed() : g;
        ng.deleteAttribute('uv');
        if (ng.getAttribute('uv1')) ng.deleteAttribute('uv1');
        ng.computeVertexNormals();
        return ng;
    };

    // gable roof: triangular prism, base on y=0, width 1 (x), depth 1 (z), height 1
    const gable = () => {
        const p = [
            // front / back triangles
            -0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5,
            0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5,
            // left slope
            -0.5, 0, -0.5, -0.5, 0, 0.5, 0, 1, 0.5,
            -0.5, 0, -0.5, 0, 1, 0.5, 0, 1, -0.5,
            // right slope
            0.5, 0, 0.5, 0.5, 0, -0.5, 0, 1, -0.5,
            0.5, 0, 0.5, 0, 1, -0.5, 0, 1, 0.5,
            // bottom
            -0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5,
            -0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5,
        ];
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        g.computeVertexNormals();
        return g;
    };

    return {
        box: prep(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)),
        boxC: prep(new THREE.BoxGeometry(1, 1, 1)),
        gable: gable(),
        hip: prep(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0)),
        cyl: prep(new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1).translate(0, 0.5, 0)),
        cyl6: prep(new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1).translate(0, 0.5, 0)),
        cyl12: prep(new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1).translate(0, 0.5, 0)),
        torus: prep(new THREE.TorusGeometry(0.5, 0.08, 6, 18)),
        cone: prep(new THREE.ConeGeometry(0.5, 1, 7, 1).translate(0, 0.5, 0)),
        blob: prep(new THREE.IcosahedronGeometry(0.5, 0)),
        blob1: prep(new THREE.IcosahedronGeometry(0.5, 1)),
        dome: prep(new THREE.SphereGeometry(0.5, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2)),
        quad: prep(new THREE.PlaneGeometry(1, 1)), // faces +z
    };
};

/* ------------------------------------------------------------------------ */
/* Static vertex-coloured batch                                              */
/* ------------------------------------------------------------------------ */

const makeBatch = (THREE) => {
    const parts = [];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Color();

    const paint = (g, color) => {
        const count = g.getAttribute('position').count;
        const arr = new Float32Array(count * 3);
        if (typeof color === 'function') {
            const pos = g.getAttribute('position');
            const nor = g.getAttribute('normal');
            for (let i = 0; i < count; i += 1) {
                c.set(color(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getY(i)));
                arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
            }
        } else {
            c.set(color);
            for (let i = 0; i < count; i += 1) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3));
        return g;
    };

    return {
        /** add(proto, [x,y,z], [sx,sy,sz], [rx,ry,rz], color) */
        add(proto, pos, scale, rot, color) {
            const g = proto.clone();
            e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0);
            q.setFromEuler(e);
            m.compose(v.set(pos[0], pos[1], pos[2]), q, s.set(scale[0], scale[1], scale[2]));
            g.applyMatrix4(m);
            parts.push(paint(g, color));
        },
        /** add a pre-built world-space geometry */
        addGeometry(g, color) {
            const ng = g.index ? g.toNonIndexed() : g;
            ['uv', 'uv1'].forEach((name) => { if (ng.getAttribute(name)) ng.deleteAttribute(name); });
            if (!ng.getAttribute('normal')) ng.computeVertexNormals();
            parts.push(paint(ng, color));
        },
        addMatrix(proto, matrix, color) {
            const g = proto.clone();
            g.applyMatrix4(matrix);
            parts.push(paint(g, color));
        },
        build() {
            if (!parts.length) return null;
            const merged = mergeGeometries(parts, false);
            parts.forEach((p) => p.dispose());
            parts.length = 0;
            return merged;
        },
    };
};

/** Flat ribbon (world-space) along a 2D polyline, with v running across the width. */
const ribbonGeometry = (THREE, line, width, y, closed = false) => {
    const pts = closed ? [...line, line[0]] : line;
    const positions = [];
    const uvs = [];
    const normals = [];
    let along = 0;
    const side = (i) => {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const l = Math.hypot(dx, dz) || 1;
        return [-dz / l, dx / l];
    };
    for (let i = 0; i < pts.length - 1; i += 1) {
        const a = pts[i];
        const b = pts[i + 1];
        const na = side(i);
        const nb = side(i + 1);
        const h = width / 2;
        const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const a1 = [a[0] + na[0] * h, y, a[1] + na[1] * h];
        const a2 = [a[0] - na[0] * h, y, a[1] - na[1] * h];
        const b1 = [b[0] + nb[0] * h, y, b[1] + nb[1] * h];
        const b2 = [b[0] - nb[0] * h, y, b[1] - nb[1] * h];
        const u0 = along;
        const u1 = along + segLen;
        along = u1;
        positions.push(...a1, ...b1, ...a2, ...a2, ...b1, ...b2);
        uvs.push(u0, 0, u1, 0, u0, 1, u0, 1, u1, 0, u1, 1);
        for (let k = 0; k < 6; k += 1) normals.push(0, 1, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return g;
};

const ellipseLine = (cx, cz, rx, rz, n = 72) => {
    const out = [];
    for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2;
        out.push([cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]);
    }
    return out;
};

/* ------------------------------------------------------------------------ */
/* Canvas textures (generated, no image files)                               */
/* ------------------------------------------------------------------------ */

const radialTexture = (THREE, inner = 'rgba(0,0,0,0.55)', outer = 'rgba(0,0,0,0)') => {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 64;
    const ctx = cv.getContext('2d');
    const gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, inner);
    gr.addColorStop(0.55, inner.replace(/[\d.]+\)$/, (m) => `${parseFloat(m) * 0.55})`));
    gr.addColorStop(1, outer);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
};

const stripeTexture = (THREE, vertical = false) => {
    const cv = document.createElement('canvas');
    cv.width = vertical ? 4 : 64;
    cv.height = vertical ? 64 : 4;
    const ctx = cv.getContext('2d');
    const gr = vertical ? ctx.createLinearGradient(0, 64, 0, 0) : ctx.createLinearGradient(0, 0, 64, 0);
    if (vertical) {
        gr.addColorStop(0, 'rgba(255,255,255,0.95)');
        gr.addColorStop(0.35, 'rgba(255,255,255,0.35)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
    } else {
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.5, 'rgba(255,255,255,1)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
    }
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, cv.width, cv.height);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
};

/* ------------------------------------------------------------------------ */
/* Hero models: the places the user picked, in vivid colours                 */
/* ------------------------------------------------------------------------ */

const lighten = (THREE, hex, l) => new THREE.Color(hex).offsetHSL(0, 0, l).getHex();

/** Adds one vivid building for a chosen stop to `b` (a batch) at the origin. Returns its height. */
const buildHero = (THREE, P, b, kind) => {
    const k = STOP_KINDS[kind] || STOP_KINDS.sight;
    const main = k.hex;
    const light = lighten(THREE, main, 0.18);
    const dark = lighten(THREE, main, -0.15);
    const white = 0xfffaf0;
    const gold = 0xffc531;
    switch (kind) {
        case 'food': {
            b.add(P.box, [0, 0.12, -0.05], [0.82, 0.58, 0.62], null, 0xfff1dc);
            b.add(P.box, [0, 0.7, -0.05], [0.9, 0.08, 0.7], null, main);
            for (let i = 0; i < 6; i += 1) {
                b.add(P.boxC, [-0.375 + i * 0.15, 0.6, 0.36], [0.15, 0.04, 0.32], [0.45, 0, 0], i % 2 ? white : main);
            }
            b.add(P.box, [0, 0.78, 0.1], [0.62, 0.24, 0.06], null, light);
            b.add(P.box, [-0.2, 0.12, 0.27], [0.24, 0.34, 0.02], null, 0x6b4a3a);
            b.add(P.box, [0.18, 0.3, 0.27], [0.26, 0.2, 0.02], null, 0xbfe6ff);
            [[-0.45, 0.62], [0.42, 0.62]].forEach(([x, z]) => {
                b.add(P.cyl, [x, 0.12, z], [0.22, 0.18, 0.22], null, white);
                b.add(P.cyl, [x, 0.12, z], [0.03, 0.55, 0.03], null, 0x8b5a3c);
                b.add(P.cone, [x, 0.6, z], [0.42, 0.18, 0.42], null, x < 0 ? main : gold);
            });
            return 1.05;
        }
        case 'fun': {
            b.add(P.cyl12, [0, 0.1, 0], [1.6, 0.06, 1.6], null, light);
            // striped tent
            for (let i = 0; i < 6; i += 1) {
                b.add(P.cone, [-0.38, 0.14, 0.32], [0.62, 0.62, 0.62], [0, (i * Math.PI) / 3, 0], i % 2 ? white : main);
            }
            b.add(P.cone, [-0.38, 0.72, 0.32], [0.06, 0.2, 0.06], null, gold);
            // wheel supports (the wheel itself spins, built separately)
            b.add(P.boxC, [0.22, 0.6, -0.12], [0.06, 1.05, 0.06], [0, 0, 0.32], dark);
            b.add(P.boxC, [0.62, 0.6, -0.12], [0.06, 1.05, 0.06], [0, 0, -0.32], dark);
            return 1.75;
        }
        case 'nature': {
            b.add(P.blob1, [0, 0.0, 0], [1.4, 0.5, 1.2], null, 0x7fd86a);
            b.add(P.cyl6, [-0.3, 0.12, -0.15], [0.12, 0.5, 0.12], null, 0x8b5a3c);
            b.add(P.blob, [-0.3, 0.78, -0.15], [0.75, 0.68, 0.75], [0.3, 0.5, 0], main);
            b.add(P.blob, [-0.12, 1.08, -0.2], [0.48, 0.45, 0.48], [0.2, 0.9, 0], light);
            b.add(P.cyl6, [0.35, 0.12, 0.25], [0.09, 0.35, 0.09], null, 0x8b5a3c);
            b.add(P.blob, [0.35, 0.58, 0.25], [0.5, 0.46, 0.5], [0.1, 0.2, 0], light);
            b.add(P.blob1, [0.4, 0.1, -0.35], [0.36, 0.26, 0.3], null, 0xc9c3b8);
            // viewpoint kiosk
            b.add(P.box, [0.12, 0.12, 0.42], [0.05, 0.36, 0.05], null, 0x8b5a3c);
            b.add(P.box, [-0.22, 0.12, 0.42], [0.05, 0.36, 0.05], null, 0x8b5a3c);
            b.add(P.hip, [-0.05, 0.48, 0.42], [0.5, 0.22, 0.34], null, dark);
            return 1.35;
        }
        case 'stay': {
            b.add(P.box, [0, 0.1, -0.1], [0.72, 1.7, 0.62], null, white);
            for (let y = 0.45; y < 1.7; y += 0.32) b.add(P.box, [0, y, -0.1], [0.78, 0.07, 0.68], null, main);
            for (let y = 0.25; y < 1.6; y += 0.32) {
                [-0.18, 0.18].forEach((x) => b.add(P.box, [x, y, 0.215], [0.18, 0.16, 0.02], null, 0xbfe6ff));
            }
            b.add(P.box, [0, 1.8, -0.1], [0.5, 0.1, 0.45], null, dark);
            b.add(P.box, [0, 1.9, 0.08], [0.46, 0.18, 0.05], null, gold);
            b.add(P.box, [0.05, 0.1, 0.5], [0.7, 0.06, 0.3], null, 0x5fd3f3);
            return 2.15;
        }
        case 'market': {
            const tones = [main, 0xff5a4e, 0xff9f2e];
            [[-0.38, -0.15], [0.38, -0.15], [0, 0.35]].forEach(([x, z], i) => {
                b.add(P.box, [x, 0.12, z], [0.5, 0.36, 0.38], null, 0xfff1dc);
                b.add(P.gable, [x, 0.48, z], [0.62, 0.26, 0.5], null, tones[i]);
                b.add(P.box, [x, 0.12, z + 0.2], [0.44, 0.12, 0.08], null, i === 2 ? 0x7cc44f : 0xffd166);
            });
            for (let i = 0; i < 4; i += 1) b.add(P.blob1, [-0.45 + i * 0.3, 0.86, 0.1], [0.12, 0.15, 0.12], null, 0xff3b30);
            b.add(P.box, [-0.6, 0.12, 0.1], [0.02, 0.76, 0.02], null, 0x8b5a3c);
            b.add(P.box, [0.6, 0.12, 0.1], [0.02, 0.76, 0.02], null, 0x8b5a3c);
            return 1.05;
        }
        case 'sight':
        default: {
            b.add(P.box, [0, 0.1, 0], [1.05, 0.12, 0.9], null, 0xfff4dc);
            b.add(P.box, [0, 0.22, 0], [0.8, 0.42, 0.62], null, 0xffe08a);
            for (let i = -2; i <= 2; i += 1) b.add(P.box, [i * 0.18, 0.22, 0.33], [0.05, 0.42, 0.05], null, 0xe8433a);
            b.add(P.hip, [0, 0.62, 0], [1.12, 0.32, 0.86], null, 0xc9502f);
            b.add(P.box, [0, 0.86, 0], [0.5, 0.26, 0.4], null, 0xffe08a);
            b.add(P.hip, [0, 1.1, 0], [0.74, 0.28, 0.6], null, 0xc9502f);
            b.add(P.cone, [0, 1.34, 0], [0.12, 0.34, 0.12], null, gold);
            [[-0.56, 0.43], [0.56, 0.43], [-0.56, -0.43], [0.56, -0.43]].forEach(([dx, dz]) => {
                b.add(P.cone, [dx, 0.62, dz], [0.07, 0.18, 0.07], [dz > 0 ? 0.6 : -0.6, 0, dx > 0 ? -0.6 : 0.6], 0x9c3a22);
            });
            return 1.6;
        }
    }
};

/** One stand-alone model by landmark id or category, for the pin pictures. */
export const buildModel = (THREE, key) => {
    const P = makePrototypes(THREE);
    const b = makeBatch(THREE);
    if (LANDMARK_MODELS[key]) LANDMARK_MODELS[key](makeDrawer(P, b));
    else buildHero(THREE, P, b, key);
    const mesh = new THREE.Mesh(b.build(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    Object.values(P).forEach((g) => g.dispose());
    return mesh;
};

/* ------------------------------------------------------------------------ */
/* Main builder                                                              */
/* ------------------------------------------------------------------------ */

/**
 * @param THREE three.js namespace
 * @param opts { cfg, terrain, placed: [{stop,x,z}], route: { line, legs }, kinds: ['food'|...],
 *               landmarks: [model id | null], statuses: ['done'|'current'|'upcoming'],
 *               fogged: [bool], clearing: [bool] (fog that lifts now), mascotIndex, quality }
 */
export function buildDiorama(THREE, opts) {
    const {
        cfg, terrain, placed, route: { line: route, legs }, quality = 'high', statuses = [], kinds = [], landmarks = [],
        fogged = [], clearing = [], mascotIndex = -1, hiddenFlagIndex = -1,
    } = opts;
    const { R } = terrain;
    const rng = mulberry32(cfg.seed + placed.length * 7);
    const rand = (a, b) => a + rng() * (b - a);
    const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
    const low = quality === 'low';
    const pal = cfg.palette;
    const LM = pal.landmark;
    const disposables = [];
    const track = (x) => { disposables.push(x); return x; };
    const root = new THREE.Group();
    const P = makePrototypes(THREE);
    Object.values(P).forEach(track);
    const batch = makeBatch(THREE);
    const glass = makeBatch(THREE); // windows: they light up at night
    const shadowSpots = []; // [x, z, rx, rz, strength]

    /* ---------- occupancy ---------- */
    const occupied = [];
    const reserve = (x, z, r) => occupied.push([x, z, r]);
    const isFree = (x, z, r) => {
        for (let i = 0; i < occupied.length; i += 1) {
            const o = occupied[i];
            if (Math.hypot(x - o[0], z - o[1]) < r + o[2]) return false;
        }
        return true;
    };
    placed.forEach((p) => reserve(p.x, p.z, 1.12));
    const seaPad = cfg.sea ? (cfg.sea.shoreRoad || 1) + 0.55 : 0;
    const routeClear = (x, z, r) => route.length < 2 || polylineDistance([x, z], route) > r + 0.26;
    const canBuild = (x, z, r) => (
        terrain.insideBase(x, z, r + 0.25)
        && !terrain.inLake(x, z, r + (cfg.lake && cfg.lake.ringRoad ? terrain.RING_PAD + 0.35 : 0.4))
        && !terrain.inRiver(x, z, r + 0.5)
        && !terrain.inCanal(x, z, r + 0.2)
        && !terrain.inSea(x, z, r + seaPad)
        && !terrain.mountainAt(x, z, r + 0.15)
        && !terrain.onRoad(x, z, r + 0.08)
        && routeClear(x, z, r)
        && isFree(x, z, r)
    );

    /* ---------- island: turf and cliff ---------- */
    const mixC = new THREE.Color();
    const grassA = new THREE.Color(pal.grass);
    const grassB = new THREE.Color(pal.grassDark);
    const soilA = new THREE.Color(pal.soil);
    const soilB = new THREE.Color(pal.soilDark);
    const rockC = new THREE.Color(pal.rock);
    batch.addGeometry(turfGeometry(THREE, R, low), (x, y, z) => mixC.copy(grassA).lerp(grassB, patchNoise(x, z) * 0.75).getHex());
    batch.addGeometry(cliffGeometry(THREE, R, low, rand), (x, y, z) => {
        if (y > -0.24) return mixC.copy(grassB).lerp(grassA, 0.25).getHex();
        const t = Math.min(1, -y / -CLIFF_BOTTOM);
        const band = Math.sin(y * 9 + patchNoise(x, z) * 3) > 0.35 ? 0.32 : 0;
        return mixC.copy(soilA).lerp(soilB, t * 0.85).lerp(rockC, band).getHex();
    });

    /* ---------- district ground (paving) ---------- */
    const GREEN_KINDS = ['park', 'riverbank', 'terraces', 'forest', 'flowers', 'orchard', 'paddies', 'stilts'];
    cfg.districts.forEach((d) => {
        if (GREEN_KINDS.includes(d.kind)) return;
        const g = rectOnIsland(THREE, d.rect, R, 0.026, 0.35);
        if (g) batch.addGeometry(g, pal.pavement);
    });

    /* ---------- water ---------- */
    const waterParts = [];
    const falls = []; // [angle0, angle1] where water runs over the rim
    const waterColor = (g, hex) => {
        const cc = new THREE.Color(hex);
        const n = g.getAttribute('position').count;
        const arr = new Float32Array(n * 3);
        for (let i = 0; i < n; i += 1) { arr[i * 3] = cc.r; arr[i * 3 + 1] = cc.g; arr[i * 3 + 2] = cc.b; }
        g.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3));
        if (g.getAttribute('uv')) g.deleteAttribute('uv');
        return g;
    };
    const offsetLine = (line, d) => line.map((p, i) => {
        const a = line[Math.max(0, i - 1)];
        const b = line[Math.min(line.length - 1, i + 1)];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const l = Math.hypot(dx, dz) || 1;
        return [p[0] - (dz / l) * d, p[1] + (dx / l) * d];
    });
    const flatRibbon = (line, width, y) => clampToRim(ribbonGeometry(THREE, line, width, y), R);
    /** Angles between which a channel of half-width h leaves the island, at one end of it. */
    const mouth = (raw, h, atEnd) => {
        const ends = [h, -h].map((d) => clipToRim(offsetLine(raw, d), R)).filter((l) => l.length).map((l) => l[atEnd ? l.length - 1 : 0]);
        if (ends.length < 2) return null;
        const [a, b] = ends.map((p) => Math.atan2(p[1], p[0]));
        const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
        return d > 0 ? [a, a + d] : [a + d, a];
    };
    if (cfg.lake) {
        const L = cfg.lake;
        const lakeShape = new THREE.Shape();
        lakeShape.absellipse(L.center[0], -L.center[1], L.rx, L.rz, 0, Math.PI * 2, false, 0);
        const lakeGeo = new THREE.ShapeGeometry(lakeShape, 48).rotateX(-Math.PI / 2).translate(0, 0.03, 0);
        waterParts.push(waterColor(lakeGeo.toNonIndexed(), pal.water));
        lakeGeo.dispose();
        waterParts.push(waterColor(ribbonGeometry(THREE, ellipseLine(L.center[0], L.center[1], L.rx - 0.24, L.rz - 0.24, 72), 0.48, 0.035, true), pal.waterShallow));
        const rim = ellipseLine(L.center[0], L.center[1], L.rx + 0.05, L.rz + 0.05, 64);
        for (let i = 0; i < rim.length; i += 1) {
            const a = rim[i];
            const b = rim[(i + 1) % rim.length];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            batch.add(P.box, [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], [0.14, 0.11, len + 0.04], [0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0], pal.stone);
        }
        batch.addGeometry(ribbonGeometry(THREE, ellipseLine(L.center[0], L.center[1], L.rx + 0.5, L.rz + 0.5, 72), 0.6, 0.03, true), pal.pavement);
    }
    const channel = (raw, width, bank) => {
        const h = width / 2;
        batch.addGeometry(flatRibbon(raw, width + bank * 2, 0.018), pal.sand);
        waterParts.push(waterColor(flatRibbon(raw, width, 0.032), pal.water));
        const edge = Math.min(0.4, width * 0.2);
        [1, -1].forEach((s) => waterParts.push(waterColor(flatRibbon(offsetLine(raw, s * (h - edge / 2)), edge, 0.038), pal.waterShallow)));
        [false, true].forEach((atEnd) => { const m = mouth(raw, h * 0.94, atEnd); if (m) falls.push(m); });
    };
    if (cfg.river) channel(terrain.riverRaw, cfg.river.width, cfg.river.width > 1.6 ? 0.34 : 0.18);
    terrain.canals.forEach((c) => {
        batch.addGeometry(flatRibbon(c.raw, c.width + 0.3, 0.018), pal.sand);
        waterParts.push(waterColor(flatRibbon(c.raw, c.width, 0.03), pal.water));
        const m = mouth(c.raw, c.half * 0.94, true);
        if (m) falls.push(m);
    });
    if (cfg.sea) {
        const SL = terrain.shoreRaw;
        waterParts.push(waterColor(seaGeometry(THREE, terrain, 0.03), pal.water));
        waterParts.push(waterColor(flatRibbon(SL.map(([x, z]) => [x, z - 0.4]), 0.8, 0.036), pal.waterShallow));
        waterParts.push(waterColor(flatRibbon(SL.map(([x, z]) => [x, z - 0.06]), 0.12, 0.042), 0xf7fdff));
        const beach = cfg.sea.beach || 1;
        batch.addGeometry(flatRibbon(SL.map(([x, z]) => [x, z + beach / 2]), beach, 0.024), pal.sand);
        const shoreEnds = [terrain.shoreLine[0], terrain.shoreLine[terrain.shoreLine.length - 1]].map((p) => Math.atan2(p[1], p[0]));
        falls.push([shoreEnds[0] < 0 ? shoreEnds[0] : shoreEnds[0] - Math.PI * 2, shoreEnds[1]]);
    }
    let waterMat = null;
    if (waterParts.length) {
        const wg = track(mergeGeometries(waterParts.map((g) => (g.index ? g.toNonIndexed() : g)), false));
        waterParts.forEach((g) => g.dispose());
        waterMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.02, emissive: 0x0b4a5a, emissiveIntensity: 0.12 }));
        const waterMesh = new THREE.Mesh(wg, waterMat);
        waterMesh.receiveShadow = !low;
        root.add(waterMesh);
    }

    /* ---------- waterfalls over the rim ---------- */
    let fallTex = null;
    const foam = [];
    if (falls.length) {
        const parts = falls.map(([a0, a1]) => waterfallGeometry(THREE, R, a0, a1));
        const fg = track(mergeGeometries(parts, false));
        parts.forEach((g) => g.dispose());
        fallTex = track(waterfallTexture(THREE, rand));
        const fallMat = track(new THREE.MeshLambertMaterial({ map: fallTex, transparent: true, side: THREE.DoubleSide, emissive: 0xbfe6ee, emissiveIntensity: 0.25, depthWrite: false }));
        const fallMesh = new THREE.Mesh(fg, fallMat);
        fallMesh.renderOrder = 1;
        root.add(fallMesh);
        falls.forEach(([a0, a1]) => {
            const n = Math.max(2, Math.min(low ? 8 : 16, Math.round(((a1 - a0) * R) / 0.55)));
            for (let i = 0; i <= n; i += 1) {
                const a = a0 + ((a1 - a0) * i) / n;
                const rr = rimRadius(R, a) * 1.045;
                foam.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr, s: rand(0.32, 0.6), ph: rng() * 6 });
            }
        });
    }

    /* ---------- roads ---------- */
    const roadLanes = [];
    const addRoadLine = (fixed, alongX) => {
        const min = -R;
        const max = R;
        let segStart = null;
        let gapStart = null; // canal being crossed: a plank bridge fills the gap
        const step = 0.2;
        const flush = (endV) => {
            if (segStart === null || endV - segStart < 0.6) { segStart = null; return; }
            const mid = (segStart + endV) / 2;
            const len = endV - segStart;
            const w = terrain.roadW;
            if (alongX) {
                batch.add(P.boxC, [mid, 0.04, fixed], [len, 0.03, w], null, pal.road);
                for (let d = segStart + 0.3; d < endV - 0.3; d += 0.7) batch.add(P.boxC, [d, 0.058, fixed], [0.32, 0.01, 0.05], null, pal.roadLine);
                roadLanes.push([[segStart, fixed], [endV, fixed]]);
            } else {
                batch.add(P.boxC, [fixed, 0.04, mid], [w, 0.03, len], null, pal.road);
                for (let d = segStart + 0.3; d < endV - 0.3; d += 0.7) batch.add(P.boxC, [fixed, 0.058, d], [0.05, 0.01, 0.32], null, pal.roadLine);
                roadLanes.push([[fixed, segStart], [fixed, endV]]);
            }
            segStart = null;
        };
        for (let t = min; t <= max + 1e-6; t += step) {
            const x = alongX ? t : fixed;
            const z = alongX ? fixed : t;
            const wet = terrain.inCanal(x, z, 0.1);
            const ok = terrain.roadValid(x, z) && !wet;
            if (wet && gapStart === null && segStart !== null) gapStart = t;
            if (ok && gapStart !== null) {
                const mid = (gapStart + t) / 2;
                const len = t - gapStart + 0.5;
                batch.add(P.boxC, alongX ? [mid, 0.13, fixed] : [fixed, 0.13, mid], alongX ? [len, 0.07, terrain.roadW] : [terrain.roadW, 0.07, len], null, 0xb58a56);
                [-1, 1].forEach((s) => {
                    const o = fixed + (s * terrain.roadW) / 2;
                    batch.add(P.boxC, alongX ? [mid, 0.24, o] : [o, 0.24, mid], alongX ? [len, 0.04, 0.04] : [0.04, 0.04, len], null, 0x8a5a34);
                });
                gapStart = null;
            }
            if (ok && segStart === null) segStart = t;
            if (!ok && segStart !== null) flush(t - step);
        }
        if (segStart !== null) flush(max);
    };
    if (cfg.roads) {
        cfg.roads.alongX.forEach((z) => addRoadLine(z, true));
        cfg.roads.alongZ.forEach((x) => addRoadLine(x, false));
    }
    let ringLane = null;
    if (cfg.lake && cfg.lake.ringRoad) {
        const L = cfg.lake;
        const ring = ellipseLine(L.center[0], L.center[1], L.rx + terrain.RING_PAD, L.rz + terrain.RING_PAD, 80);
        batch.addGeometry(ribbonGeometry(THREE, ring, terrain.roadW, 0.04, true), pal.road);
        ringLane = ring;
    }
    if (terrain.shoreRoadLine && terrain.shoreRoadLine.length > 1) {
        batch.addGeometry(ribbonGeometry(THREE, terrain.shoreRoadLine, terrain.roadW, 0.04), pal.road);
        roadLanes.push(terrain.shoreRoadLine);
    }

    /* ---------- trees ---------- */
    const addTree = (x, z, scale = 1, kind = null) => {
        const k = kind || (rng() < 0.22 ? 'pine' : 'round');
        const trunkH = 0.28 * scale;
        batch.add(P.cyl6, [x, 0.02, z], [0.12 * scale, trunkH + 0.1, 0.12 * scale], null, 0x8f6a48);
        if (k === 'pine') {
            const g = pick(pal.pines);
            batch.add(P.cone, [x, trunkH, z], [0.62 * scale, 0.7 * scale, 0.62 * scale], [0, rng() * 3, 0], g);
            batch.add(P.cone, [x, trunkH + 0.38 * scale, z], [0.46 * scale, 0.6 * scale, 0.46 * scale], [0, rng() * 3, 0], g);
        } else if (k === 'palm') {
            let px = x;
            let py = 0.02;
            const lean = rand(-0.5, 0.5);
            for (let i = 0; i < 4; i += 1) {
                batch.add(P.cyl6, [px, py, z], [0.08 * scale, 0.3 * scale, 0.08 * scale], [0, 0, lean * 0.25], 0xc9b49a);
                px -= Math.sin(lean * 0.25) * 0.3 * scale;
                py += 0.29 * scale;
            }
            for (let i = 0; i < 5; i += 1) {
                const a = (i / 5) * Math.PI * 2 + rng();
                batch.add(P.cone, [px + Math.cos(a) * 0.22 * scale, py - 0.05, z + Math.sin(a) * 0.22 * scale], [0.18 * scale, 0.55 * scale, 0.07 * scale], [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9], pick(pal.trees));
            }
        } else {
            const g = pick(pal.trees);
            const s1 = 0.62 * scale * rand(0.9, 1.15);
            batch.add(P.blob, [x, trunkH + s1 * 0.42, z], [s1, s1 * 0.92, s1], [rng() * 3, rng() * 3, 0], g);
            if (rng() < 0.6) {
                const s2 = s1 * 0.62;
                batch.add(P.blob, [x + rand(-0.15, 0.15) * scale, trunkH + s1 * 0.8, z + rand(-0.15, 0.15) * scale], [s2, s2, s2], [rng() * 3, rng() * 3, 0], lighten(THREE, g, 0.05));
            }
        }
        shadowSpots.push([x + 0.12, z + 0.08, 0.42 * scale, 0.36 * scale, 0.6]);
    };

    /* ---------- background buildings (neutral) ---------- */
    const HALF_PI = Math.PI / 2;
    const addWindows = (x, z, w, d, h, floors) => {
        const cols = Math.max(1, Math.round(w / 0.3));
        const deep = Math.max(1, Math.round(d / 0.42));
        for (let f = 0; f < floors; f += 1) {
            const y = 0.26 + f * (h / floors);
            if (y + 0.1 > h) break;
            for (let c = 0; c < cols; c += 1) {
                const wx = x - w / 2 + (w / cols) * (c + 0.5);
                const ww = Math.min(0.15, (w / cols) * 0.55);
                glass.add(P.quad, [wx, y, z + d / 2 + 0.008], [ww, 0.17, 1], null, pal.windows);
                glass.add(P.quad, [wx, y, z - d / 2 - 0.008], [ww, 0.17, 1], [0, Math.PI, 0], pal.windows);
            }
            for (let c = 0; c < deep; c += 1) {
                const wz = z - d / 2 + (d / deep) * (c + 0.5);
                glass.add(P.quad, [x + w / 2 + 0.008, y, wz], [0.14, 0.17, 1], [0, HALF_PI, 0], pal.windows);
                glass.add(P.quad, [x - w / 2 - 0.008, y, wz], [0.14, 0.17, 1], [0, -HALF_PI, 0], pal.windows);
            }
        }
    };

    const tubeHouse = (x, z) => {
        const w = rand(0.44, 0.6);
        const d = rand(0.62, 0.86);
        const h = rand(0.55, 1.15);
        const wall = pick(pal.walls);
        batch.add(P.box, [x, 0, z], [w, h, d], null, wall);
        if (rng() < 0.72) {
            batch.add(P.gable, [x, h, z], [w + 0.1, rand(0.26, 0.38), d + 0.08], null, pick(pal.roofs));
        } else {
            batch.add(P.box, [x, h, z], [w + 0.04, 0.05, d + 0.04], null, 0xeee8dd);
            batch.add(P.box, [x - w * 0.15, h, z - d * 0.15], [w * 0.5, 0.22, d * 0.4], null, wall);
        }
        addWindows(x, z, w, d, h, Math.max(1, Math.round(h / 0.42)));
        shadowSpots.push([x + 0.1, z + 0.08, w * 0.85, d * 0.8, 0.75]);
        return Math.max(w, d) / 2;
    };

    const villa = (x, z) => {
        const w = rand(0.75, 1.05);
        const d = rand(0.7, 0.95);
        const h = rand(0.6, 0.9);
        batch.add(P.box, [x, 0, z], [w, h, d], null, pick(pal.villaWalls));
        batch.add(P.box, [x, h - 0.06, z], [w + 0.08, 0.06, d + 0.08], null, 0xfbf8f2);
        batch.add(P.hip, [x, h, z], [w * 1.08, rand(0.4, 0.55), d * 1.08], null, pick(pal.roofs));
        addWindows(x, z, w, d, h, 2);
        shadowSpots.push([x + 0.15, z + 0.1, w * 0.85, d * 0.85, 0.75]);
        return Math.max(w, d) / 2;
    };

    const tower = (x, z) => {
        const w = rand(0.75, 1.05);
        const d = rand(0.75, 1.05);
        const h = rand(1.4, cfg.biome === 'modern' ? 3.4 : 2.6);
        const col = pick(pal.towers);
        batch.add(P.box, [x, 0, z], [w, h, d], null, col);
        [[0, z + d / 2, w], [Math.PI, z - d / 2, w]].forEach(([ry, zz, ww]) => {
            for (let y = 0.3; y < h - 0.12; y += 0.27) glass.add(P.quad, [x, y, zz + (ry ? -0.008 : 0.008)], [ww * 0.84, 0.14, 1], [0, ry, 0], pal.windows);
        });
        [[HALF_PI, x + w / 2 + 0.008], [-HALF_PI, x - w / 2 - 0.008]].forEach(([ry, xx]) => {
            for (let y = 0.3; y < h - 0.12; y += 0.27) glass.add(P.quad, [xx, y, z], [d * 0.84, 0.14, 1], [0, ry, 0], pal.windows);
        });
        batch.add(P.box, [x, h, z], [w * 0.6, 0.2, d * 0.6], null, 0xf6f7f8);
        shadowSpots.push([x + 0.2, z + 0.15, w * 0.95, d * 0.95, 0.85]);
        return Math.max(w, d) / 2;
    };

    /** Mekong house on posts, with a palm-leaf roof. */
    const stiltHouse = (x, z) => {
        const w = rand(0.7, 0.95);
        const d = rand(0.6, 0.78);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => batch.add(P.box, [x + sx * w * 0.42, 0, z + sz * d * 0.42], [0.06, 0.24, 0.06], null, 0x7a5433));
        batch.add(P.box, [x, 0.22, z], [w * 1.1, 0.05, d * 1.12], null, 0xa87846);
        batch.add(P.box, [x, 0.27, z], [w * 0.92, 0.36, d * 0.86], null, pick(pal.walls));
        batch.add(P.gable, [x, 0.6, z], [d * 1.25, 0.36, w * 1.2], [0, HALF_PI, 0], pick(pal.roofs));
        glass.add(P.quad, [x + w * 0.2, 0.46, z + d * 0.43 + 0.008], [0.15, 0.16, 1], null, pal.windows);
        batch.add(P.box, [x - w * 0.14, 0.27, z + d * 0.43], [0.16, 0.26, 0.02], null, 0x6b4527);
        shadowSpots.push([x + 0.1, z + 0.08, w * 0.7, d * 0.7, 0.6]);
        return Math.max(w, d) / 2;
    };

    const greenhouse = (x, z) => {
        const w = rand(1.0, 1.4);
        batch.add(P.box, [x, 0, z], [w, 0.35, 0.8], null, 0xf4f8f7);
        batch.add(P.gable, [x, 0.35, z], [w, 0.28, 0.8], [0, Math.PI / 2, 0], 0xe9f2f1);
        shadowSpots.push([x + 0.1, z + 0.05, w * 0.7, 0.5, 0.5]);
        return w / 2;
    };

    const hill = (x, z, s) => {
        batch.add(P.blob1, [x, -0.15 * s, z], [2.2 * s, 1.1 * s, 1.8 * s], [0, rng() * 3, 0], pal.grassDark);
        batch.add(P.blob1, [x + 0.4 * s, 0.1 * s, z - 0.2 * s], [1.2 * s, 0.7 * s, 1.0 * s], [0, rng() * 3, 0], pal.grass);
        reserve(x, z, 1.0 * s);
        shadowSpots.push([x + 0.3, z + 0.2, 1.3 * s, 1.0 * s, 0.5]);
    };

    const terraceHill = (x, z, R) => {
        const levels = 4;
        for (let i = 0; i < levels; i += 1) {
            const rr = R * (1 - (i / levels) * 0.78);
            batch.add(P.cyl12, [x + i * 0.08, i * 0.24 - 0.02, z - i * 0.05], [rr * 2, 0.26, rr * 1.7], [0, i * 0.3, 0], pal.terrace ? pal.terrace[i % pal.terrace.length] : pal.grass);
        }
        addTree(x + 0.1, z, 0.7, 'pine');
        reserve(x, z, R * 0.95);
        shadowSpots.push([x + 0.3, z + 0.2, R * 1.1, R, 0.45]);
    };

    /* ---------- mountains (highland) ---------- */
    terrain.mountains.forEach((m) => {
        const [x, z] = m.at;
        const face = lighten(THREE, pal.rock, -0.05);
        batch.add(P.cone, [x, -0.1, z], [m.r * 1.9, m.h, m.r * 1.75], [0, rng() * 3, 0], (px, py, pz, ny) => (py > m.h * 0.66 ? pal.rock : ny > 0.62 ? pal.grassDark : face));
        batch.add(P.cone, [x - m.r * 0.5, -0.1, z + m.r * 0.25], [m.r * 1.2, m.h * 0.66, m.r * 1.2], [0, rng() * 3, 0], pal.grassDark);
        batch.add(P.cone, [x + m.r * 0.5, -0.1, z + m.r * 0.15], [m.r * 1.25, m.h * 0.58, m.r * 1.2], [0, rng() * 3, 0], lighten(THREE, pal.grassDark, -0.04));
        batch.add(P.blob1, [x, -0.25, z], [m.r * 2.1, m.h * 0.45, m.r * 2.0], [0, rng() * 3, 0], pal.grass);
        const n = low ? 5 : 9;
        for (let i = 0; i < n; i += 1) {
            const a = rand(0, Math.PI * 2);
            const px = x + Math.cos(a) * m.r * rand(0.95, 1.15);
            const pz = z + Math.sin(a) * m.r * 0.9 * rand(0.95, 1.1);
            if (terrain.insideBase(px, pz, 0.4) && !terrain.inWater(px, pz, 0.3)) addTree(px, pz, rand(0.65, 0.95), 'pine');
        }
        shadowSpots.push([x + 0.4, z + 0.3, m.r * 1.2, m.r, 0.5]);
    });

    /* ---------- landmarks (muted, part of the background) ---------- */
    const islet = (x, z, rx, rz) => {
        batch.add(P.blob1, [x, -0.05, z], [rx * 2, 0.32, rz * 2], null, pal.grass);
        batch.add(P.cyl, [x, -0.02, z], [rx * 2.05, 0.08, rz * 2.05], null, pal.stone);
    };

    const LANDMARKS = {
        turtleTower: ({ at }) => {
            const [x, z] = at;
            islet(x, z, 0.62, 0.48);
            const stone = 0xeee6d2;
            const arch = 0xa89a86;
            let y = 0.1;
            [[0.62, 0.42, 0.48], [0.46, 0.34, 0.36], [0.32, 0.26, 0.26]].forEach(([w, h, d]) => {
                batch.add(P.box, [x, y, z], [w, h, d], null, stone);
                batch.add(P.box, [x, y + h - 0.04, z], [w + 0.06, 0.05, d + 0.06], null, 0xddd3bd);
                batch.add(P.box, [x, y + 0.04, z + d / 2 + 0.005], [w * 0.32, h * 0.6, 0.02], null, arch);
                batch.add(P.box, [x + w / 2 + 0.005, y + 0.04, z], [0.02, h * 0.6, d * 0.32], null, arch);
                y += h;
            });
            batch.add(P.hip, [x, y, z], [0.36, 0.2, 0.3], null, LM.roof);
            batch.add(P.cyl, [x, y + 0.18, z], [0.05, 0.16, 0.05], null, LM.accent);
            batch.add(P.blob, [x - 0.35, 0.32, z + 0.18], [0.36, 0.34, 0.36], null, pal.trees[0]);
            shadowSpots.push([x + 0.1, z + 0.08, 0.5, 0.4, 0.8]);
        },
        ngocSonTemple: ({ at, bridgeTo }) => {
            const [x, z] = at;
            islet(x, z, 0.95, 0.72);
            batch.add(P.box, [x, 0.08, z], [1.25, 0.1, 0.9], null, pal.stone);
            batch.add(P.box, [x, 0.18, z + 0.08], [0.95, 0.34, 0.5], null, LM.wall);
            for (let i = -2; i <= 2; i += 1) batch.add(P.box, [x + i * 0.2, 0.18, z + 0.34], [0.05, 0.34, 0.05], null, LM.red);
            batch.add(P.hip, [x, 0.5, z + 0.08], [1.25, 0.3, 0.72], null, LM.roof);
            batch.add(P.box, [x, 0.18, z - 0.3], [0.7, 0.4, 0.3], null, LM.wall);
            batch.add(P.hip, [x, 0.56, z - 0.3], [0.95, 0.26, 0.5], null, LM.roof);
            batch.add(P.hip, [x, 0.74, z - 0.3], [0.55, 0.2, 0.3], null, LM.roof);
            [[-0.62, 0.42], [0.62, 0.42], [-0.62, -0.24], [0.62, -0.24]].forEach(([dx, dz]) => {
                batch.add(P.cone, [x + dx, 0.5, z + dz], [0.06, 0.16, 0.06], [dz > 0 ? 0.6 : -0.6, 0, dx > 0 ? -0.6 : 0.6], LM.roof);
            });
            addTree(x - 0.72, z - 0.25, 0.85);
            addTree(x + 0.7, z - 0.38, 0.7);
            shadowSpots.push([x + 0.12, z + 0.1, 0.8, 0.6, 0.8]);

            if (bridgeTo) {
                // Thê Húc: arched bridge from the island to the shore
                const ax = x + (bridgeTo[0] - x) * 0.45;
                const az = z + (bridgeTo[1] - z) * 0.45;
                const bx = bridgeTo[0];
                const bz = bridgeTo[1];
                const len = Math.hypot(bx - ax, bz - az);
                const heading = Math.atan2(bx - ax, bz - az);
                const N = 14;
                const red = LM.red;
                const m4 = new THREE.Matrix4();
                const qq = new THREE.Quaternion();
                const ee = new THREE.Euler();
                for (let i = 0; i < N; i += 1) {
                    const t0 = i / N;
                    const t1 = (i + 1) / N;
                    const y0 = 0.1 + Math.sin(t0 * Math.PI) * 0.42;
                    const y1 = 0.1 + Math.sin(t1 * Math.PI) * 0.42;
                    const px = ax + ((bx - ax) * (t0 + t1)) / 2;
                    const pz = az + ((bz - az) * (t0 + t1)) / 2;
                    const seg = len / N;
                    ee.set(-Math.atan2(y1 - y0, seg), heading, 0, 'YXZ');
                    qq.setFromEuler(ee);
                    m4.compose(new THREE.Vector3(px, (y0 + y1) / 2, pz), qq, new THREE.Vector3(0.36, 0.06, seg * 1.08));
                    batch.addMatrix(P.boxC, m4, red);
                    [-0.17, 0.17].forEach((o) => {
                        const ox = Math.cos(heading) * o;
                        const oz = -Math.sin(heading) * o;
                        m4.compose(new THREE.Vector3(px + ox, (y0 + y1) / 2 + 0.12, pz + oz), qq, new THREE.Vector3(0.03, 0.03, seg * 1.08));
                        batch.addMatrix(P.boxC, m4, red);
                        if (i % 2 === 0) batch.add(P.box, [px + ox, (y0 + y1) / 2, pz + oz], [0.035, 0.13, 0.035], null, red);
                    });
                }
                const gx = bx + Math.sin(heading) * 0.45;
                const gz = bz + Math.cos(heading) * 0.45;
                batch.add(P.box, [gx - Math.cos(heading) * 0.25, 0, gz + Math.sin(heading) * 0.25], [0.08, 0.55, 0.08], null, red);
                batch.add(P.box, [gx + Math.cos(heading) * 0.25, 0, gz - Math.sin(heading) * 0.25], [0.08, 0.55, 0.08], null, red);
                batch.add(P.box, [gx, 0.52, gz], [0.62, 0.08, 0.14], [0, heading + Math.PI / 2, 0], red);
                const tx = gx + Math.sin(heading) * 0.5 + Math.cos(heading) * 0.55;
                const tz = gz + Math.cos(heading) * 0.5 - Math.sin(heading) * 0.55;
                batch.add(P.blob1, [tx, -0.1, tz], [0.9, 0.5, 0.8], null, pal.grassDark);
                batch.add(P.box, [tx, 0.1, tz], [0.22, 0.12, 0.22], null, pal.stone);
                batch.add(P.hip, [tx, 0.22, tz], [0.16, 0.85, 0.16], null, 0xe6dfcf);
                reserve(bx, bz, 0.5);
                reserve(gx, gz, 0.5);
                reserve(tx, tz, 0.55);
            }
        },
        pagoda: ({ at }) => {
            const [x, z] = at;
            if (!canBuild(x, z, 0.9)) return;
            batch.add(P.box, [x, 0, z], [1.5, 0.12, 1.5], null, pal.stone);
            let y = 0.12;
            let s = 0.82;
            for (let i = 0; i < 5; i += 1) {
                const h = 0.3 - i * 0.025;
                batch.add(P.box, [x, y, z], [s * 0.72, h, s * 0.72], null, 0xf6f1e6);
                batch.add(P.hip, [x, y + h - 0.02, z], [s * 1.12, 0.2, s * 1.12], null, LM.roof);
                y += h + 0.12;
                s *= 0.84;
            }
            batch.add(P.cone, [x, y - 0.05, z], [0.1, 0.35, 0.1], null, LM.accent);
            addTree(x - 0.95, z + 0.4, 0.9);
            addTree(x + 0.95, z - 0.3, 0.8, 'pine');
            reserve(x, z, 1.2);
            shadowSpots.push([x + 0.15, z + 0.1, 0.9, 0.9, 0.8]);
        },
        pavilion: ({ at }) => {
            const [x, z] = at;
            islet(x, z, 0.7, 0.55);
            [[-0.28, -0.22], [0.28, -0.22], [-0.28, 0.22], [0.28, 0.22]].forEach(([dx, dz]) => batch.add(P.box, [x + dx, 0.08, z + dz], [0.06, 0.4, 0.06], null, LM.red));
            batch.add(P.box, [x, 0.08, z], [0.7, 0.06, 0.55], null, pal.stone);
            batch.add(P.hip, [x, 0.46, z], [0.95, 0.35, 0.8], null, LM.roof);
            addTree(x - 0.5, z + 0.3, 0.6);
        },
        headland: ({ at }) => {
            // the green hilly peninsula reaching into the sea
            const [x, z] = at;
            batch.add(P.blob1, [x, -0.2, z], [2.8, 1.9, 2.2], [0, 0.4, 0], pal.grassDark);
            batch.add(P.blob1, [x + 0.5, 0.1, z + 0.4], [1.8, 1.2, 1.5], [0, 1.1, 0], pal.grass);
            batch.add(P.blob1, [x - 0.9, -0.1, z - 0.4], [1.2, 1.1, 1.0], [0, 0.7, 0], pal.rock);
            for (let i = 0; i < 7; i += 1) {
                const a = rand(0, Math.PI * 2);
                const px = x + Math.cos(a) * rand(1.1, 1.5);
                const pz = z + Math.sin(a) * rand(0.9, 1.2);
                if (terrain.insideBase(px, pz, 0.3)) addTree(px, pz, rand(0.6, 0.85), 'pine');
            }
            reserve(x, z, 1.6);
            shadowSpots.push([x + 0.3, z + 0.2, 1.6, 1.3, 0.5]);
        },
        lighthouse: ({ at }) => {
            const [x, z] = at;
            batch.add(P.cyl, [x, 0.6, z], [0.5, 0.12, 0.5], null, pal.stone);
            batch.add(P.cyl12, [x, 0.72, z], [0.34, 1.1, 0.34], null, 0xf7f5f0);
            batch.add(P.cyl12, [x, 1.1, z], [0.36, 0.18, 0.36], null, 0xd6402f);
            batch.add(P.cyl12, [x, 1.82, z], [0.4, 0.06, 0.4], null, 0xdedad2);
            batch.add(P.cyl12, [x, 1.88, z], [0.24, 0.22, 0.24], null, 0xfff3c4);
            batch.add(P.cone, [x, 2.1, z], [0.36, 0.26, 0.36], null, 0xd6402f);
        },
        /** limestone islet standing in the sea */
        karst: ({ at, s: k = 1 }) => {
            const [x, z] = at;
            if (!terrain.insideBase(x, z, 0.5)) return;
            [[0, 0, 0.8, 1.7], [0.42, 0.18, 0.6, 1.1], [-0.38, 0.12, 0.56, 1.25]].forEach(([dx, dz, w, h]) => {
                batch.add(P.cyl6, [x + dx * k, -0.02, z + dz * k], [w * k, h * 0.66 * k, w * 0.9 * k], [0, rng() * 3, 0], pal.rock);
                batch.add(P.blob1, [x + dx * k, h * 0.68 * k, z + dz * k], [w * 1.12 * k, h * 0.5 * k, w * 1.02 * k], [0, rng() * 3, 0], pick(pal.trees));
            });
            shadowSpots.push([x + 0.1, z + 0.1, 0.8 * k, 0.6 * k, 0.6]);
        },
        fountain: ({ at }) => {
            const [x, z] = at;
            if (!canBuild(x, z, 0.9)) return;
            batch.add(P.cyl12, [x, 0, z], [2.0, 0.05, 2.0], null, pal.pavement);
            batch.add(P.cyl12, [x, 0.04, z], [1.1, 0.16, 1.1], null, pal.stone);
            batch.add(P.cyl12, [x, 0.08, z], [0.95, 0.13, 0.95], null, pal.waterShallow);
            batch.add(P.cyl, [x, 0.1, z], [0.12, 0.5, 0.12], null, pal.stone);
            batch.add(P.blob1, [x, 0.62, z], [0.3, 0.22, 0.3], null, 0xdff4f8);
            reserve(x, z, 1.0);
        },
    };

    (cfg.landmarks || []).forEach((lm) => {
        const fn = LANDMARKS[lm.type];
        if (fn) fn(lm);
    });

    /* ---------- river bridges ---------- */
    (cfg.river?.bridges || []).forEach((br) => {
        const zc = terrain.riverZAt(br.x);
        if (zc == null) return;
        const half = cfg.river.width / 2 + 0.55;
        const z0 = zc - half;
        const z1 = zc + half;
        const x = br.x;
        const deckY = cfg.river.width > 2 ? 0.42 : 0.28;
        const grey = 0xb8b8b4;
        batch.add(P.boxC, [x, deckY, zc], [0.82, 0.08, z1 - z0], null, grey);
        batch.add(P.boxC, [x, deckY + 0.045, zc], [0.62, 0.02, z1 - z0], null, pal.road);
        batch.add(P.boxC, [x, deckY / 2, z1 + 0.4], [0.82, 0.08, 0.95], [Math.atan2(deckY, 0.85), 0, 0], grey);
        batch.add(P.boxC, [x, deckY / 2, z0 - 0.4], [0.82, 0.08, 0.95], [-Math.atan2(deckY, 0.85), 0, 0], grey);
        for (let pz = z0 + 0.6; pz < z1 - 0.3; pz += 1.1) batch.add(P.cyl, [x, -0.1, pz], [0.22, deckY + 0.1, 0.22], null, 0xd3cfc6);
        if (br.style === 'truss') {
            const rust = 0x8f6248;
            [-0.42, 0.42].forEach((ox) => {
                batch.add(P.boxC, [x + ox, deckY + 0.55, zc], [0.05, 0.05, z1 - z0], null, rust);
                const n = Math.round((z1 - z0) / 0.55);
                for (let i = 0; i < n; i += 1) {
                    const pz = z0 + ((i + 0.5) * (z1 - z0)) / n;
                    batch.add(P.boxC, [x + ox, deckY + 0.28, pz], [0.04, 0.6, 0.04], [i % 2 ? 0.7 : -0.7, 0, 0], rust);
                    batch.add(P.box, [x + ox, deckY, pz - (z1 - z0) / n / 2], [0.045, 0.55, 0.045], null, rust);
                }
            });
            for (let pz = z0; pz <= z1; pz += 1.1) batch.add(P.boxC, [x, deckY + 0.55, pz], [0.86, 0.04, 0.04], null, rust);
        } else if (br.style === 'cable') {
            // cable-stayed: two pylons with fans of cables
            const white = 0xf4f1ea;
            [zc - half * 0.42, zc + half * 0.42].forEach((pz) => {
                [-0.42, 0.42].forEach((ox) => batch.add(P.box, [x + ox, 0, pz], [0.1, deckY + 1.75, 0.12], null, white));
                [deckY + 0.95, deckY + 1.6].forEach((y) => batch.add(P.box, [x, y, pz], [0.84, 0.08, 0.1], null, white));
                [-0.42, 0.42].forEach((ox) => [-1, 1].forEach((side) => [0.35, 0.7, 1.05].forEach((reach, k) => {
                    const top = deckY + 1.2 + k * 0.2;
                    batch.add(P.boxC, [x + ox, (top + deckY) / 2, pz + (side * reach) / 2], [0.02, Math.hypot(reach, top - deckY), 0.02], [side * -Math.atan2(reach, top - deckY), 0, 0], 0xf2d58a);
                })));
            });
        } else {
            batch.add(P.boxC, [x - 0.4, deckY + 0.1, zc], [0.04, 0.12, z1 - z0], null, 0xf1ece0);
            batch.add(P.boxC, [x + 0.4, deckY + 0.1, zc], [0.04, 0.12, z1 - z0], null, 0xf1ece0);
        }
        const foot = z1 + 0.8;
        roadLanes.push([[x, foot], [x, z0 - 0.8]]);
        const avenue = (cfg.roads?.alongX || []).filter((rz) => rz > z1).sort((a, b) => a - b)[0];
        if (avenue != null) {
            const len = avenue - foot;
            if (len > 0.2) {
                batch.add(P.boxC, [x, 0.04, foot + len / 2], [terrain.roadW, 0.03, len], null, pal.road);
                roadLanes.push([[x, avenue], [x, foot]]);
            }
        }
        const farEnd = -Math.sqrt(Math.max(0, R * R - x * x)) + 0.5;
        if (z0 - 0.8 > farEnd && !terrain.mountainAt(x, z0 - 1.2, 0)) {
            const len = z0 - 0.8 - farEnd;
            batch.add(P.boxC, [x, 0.04, farEnd + len / 2], [terrain.roadW, 0.03, len], null, pal.road);
        }
        reserve(x, z1 + 0.6, 0.6);
        reserve(x, z0 - 0.6, 0.6);
    });

    /* ---------- lakeside trees ---------- */
    if (cfg.lake && cfg.lake.lakesideTrees) {
        const L = cfg.lake;
        const n = low ? 20 : 32;
        for (let i = 0; i < n; i += 1) {
            const a = (i / n) * Math.PI * 2 + rand(-0.04, 0.04);
            const px = L.center[0] + Math.cos(a) * (L.rx + 0.46);
            const pz = L.center[1] + Math.sin(a) * (L.rz + 0.46);
            if (!isFree(px, pz, 0.2) || !routeClear(px, pz, 0.1)) continue;
            addTree(px, pz, rand(0.55, 0.75), cfg.biome === 'highland' ? 'pine' : rng() < 0.15 ? 'pine' : 'round');
        }
    }

    /* ---------- beach: palms + umbrellas ---------- */
    if (cfg.sea) {
        const SL = terrain.shoreLine;
        const beach = cfg.sea.beach || 1;
        for (let i = 1; i < SL.length - 1; i += 1) {
            const [x, z] = SL[i];
            if (rng() < 0.55 && terrain.insideBase(x, z + beach * 0.55, 0.4) && isFree(x, z + beach * 0.55, 0.25)) {
                const ux = x + rand(-0.2, 0.2);
                const uz = z + beach * rand(0.35, 0.6);
                batch.add(P.cyl, [ux, 0.02, uz], [0.03, 0.42, 0.03], null, 0xe9e2d6);
                batch.add(P.cone, [ux, 0.38, uz], [0.48, 0.16, 0.48], null, pick([0xf2c6c0, 0xf6e3b4, 0xc8e0f0, 0xffffff]));
            }
            const px = x + rand(-0.3, 0.3);
            const pz = z + (cfg.sea.shoreRoad || 1.5) + 0.6;
            if (i % 2 === 0 && terrain.insideBase(px, pz, 0.4) && !terrain.onRoad(px, pz, 0.15) && routeClear(px, pz, 0.2) && isFree(px, pz, 0.3)) {
                addTree(px, pz, rand(0.8, 1.0), 'palm');
                reserve(px, pz, 0.3);
            }
        }
    }

    /* ---------- districts ---------- */
    const SPEC = {
        oldQuarter: { cell: 0.72, make: tubeHouse, tree: 0.06 },
        villas: { cell: 1.25, make: villa, tree: 0.35 },
        modern: { cell: 1.35, make: (x, z) => (rng() < 0.75 ? tower(x, z) : villa(x, z)), tree: 0.2 },
        mixed: { cell: 0.95, make: (x, z) => (rng() < 0.6 ? tubeHouse(x, z) : villa(x, z)), tree: 0.18 },
        park: { cell: 0.9, make: null, tree: 0.75 },
        riverbank: { cell: 1.0, make: (x, z) => tubeHouse(x, z), tree: 0.7 },
        forest: { cell: 0.8, make: null, tree: 0.8, treeKind: 'pine' },
        flowers: { cell: 1.5, make: greenhouse, tree: 0.25 },
        terraces: { cell: 2.2, make: null, tree: 0, terrace: true },
        stilts: { cell: 1.25, make: stiltHouse, tree: 0.35, treeKind: 'palm' },
        orchard: { cell: 0.74, make: null, tree: 1, orderly: true },
        paddies: { cell: 1.3, paddy: true },
    };
    const lowFactor = low ? 0.62 : 1;
    const treeKind = (spec) => spec.treeKind || (cfg.biome === 'highland' ? (rng() < 0.6 ? 'pine' : 'round') : cfg.biome === 'coastal' && rng() < 0.3 ? 'palm' : null);
    cfg.districts.forEach((d) => {
        const spec = SPEC[d.kind];
        if (!spec) return;
        const [x0, x1, z0, z1] = d.rect;
        if (d.kind === 'park') {
            const area = (x1 - x0) * (z1 - z0);
            if (area > 12) {
                const hx = x0 + (x1 - x0) * 0.35;
                const hz = z0 + (z1 - z0) * 0.7;
                if (canBuild(hx, hz, 1.2)) hill(hx, hz, 1.0);
            }
        }
        if (d.kind === 'flowers') {
            // pastel flower beds between greenhouses
            for (let z = z0 + 0.6; z < z1 - 0.3; z += 0.55) {
                for (let x = x0 + 0.5; x < x1 - 0.5; x += 1.6) {
                    if (canBuild(x, z, 0.3) && rng() < 0.6) batch.add(P.box, [x, 0.01, z], [1.3, 0.08, 0.32], null, pick([0xf3cfe0, 0xe6d7f2, 0xf7eab8, 0xf2d6c8]));
                }
            }
        }
        for (let z = z0 + spec.cell / 2; z < z1; z += spec.cell) {
            for (let x = x0 + spec.cell / 2; x < x1; x += spec.cell) {
                if (rng() > d.density * lowFactor) continue;
                const jitter = spec.orderly || spec.paddy ? 0 : 0.12;
                const jx = x + rand(-jitter, jitter) * spec.cell;
                const jz = z + rand(-jitter, jitter) * spec.cell;
                if (spec.paddy) {
                    // flooded rice fields between low dykes
                    if (!canBuild(jx, jz, 0.6)) continue;
                    batch.add(P.box, [jx, 0.0, jz], [1.24, 0.05, 1.24], null, pal.sand);
                    batch.add(P.box, [jx, 0.01, jz], [1.12, 0.06, 1.12], null, pick(pal.terrace || [pal.grass]));
                    for (let k = -2; k <= 2; k += 1) batch.add(P.box, [jx, 0.05, jz + k * 0.21], [1.0, 0.06, 0.06], null, 0x86b53f);
                    continue;
                }
                if (spec.terrace) {
                    if (canBuild(jx, jz, 0.9)) terraceHill(jx, jz, rand(0.9, 1.1));
                    continue;
                }
                const isTree = !spec.make || rng() < spec.tree;
                const rad = isTree ? 0.3 : spec.cell * 0.37;
                if (!canBuild(jx, jz, rad)) continue;
                if (isTree) {
                    addTree(jx, jz, rand(0.7, 1.15), treeKind(spec));
                    reserve(jx, jz, 0.3);
                } else {
                    const used = spec.make(jx, jz);
                    reserve(jx, jz, used * 0.78);
                }
            }
        }
    });

    /* ---------- fill the gaps: houses on paving, trees on grass ---------- */
    const decor = cfg.decor || {};
    [decor.tent, decor.telescope].forEach((at) => { if (at) reserve(at[0], at[1], 0.75); });
    const paved = cfg.districts.filter((d) => !GREEN_KINDS.includes(d.kind));
    for (let i = 0; i < (low ? 420 : 1100); i += 1) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * R * 0.95;
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        const town = paved.find(({ rect: [x0, x1, z0, z1] }) => x > x0 && x < x1 && z > z0 && z < z1);
        if (town && rng() < 0.62) {
            if (canBuild(x, z, 0.3)) reserve(x, z, tubeHouse(x, z) * 0.78);
        } else if (canBuild(x, z, 0.24)) {
            addTree(x, z, rand(0.5, 0.95), treeKind({}));
            reserve(x, z, 0.24);
        }
    }

    /* ---------- explorer's props ---------- */
    if (decor.tent) {
        const [x, z] = decor.tent;
        batch.add(P.gable, [x, 0.02, z], [0.85, 0.6, 1.0], [0, 0.5, 0], 0xf0dcae);
        batch.add(P.box, [x + 0.24, 0.02, z + 0.45], [0.2, 0.36, 0.03], [0, 0.5, 0], 0x9b7a4c);
        batch.add(P.cyl6, [x + 0.95, 0, z + 0.55], [0.3, 0.05, 0.3], null, 0x8f8a7c);
        batch.add(P.cone, [x + 0.95, 0.04, z + 0.55], [0.16, 0.26, 0.16], null, 0xff9a2e);
        shadowSpots.push([x + 0.1, z + 0.1, 0.7, 0.7, 0.6]);
    }
    if (decor.telescope) {
        const [x, z] = decor.telescope;
        [0, 2.1, 4.2].forEach((a) => batch.add(P.boxC, [x + Math.cos(a) * 0.12, 0.26, z + Math.sin(a) * 0.12], [0.04, 0.56, 0.04], [Math.sin(a) * -0.4, 0, Math.cos(a) * 0.4], 0x7a5433));
        batch.add(P.boxC, [x, 0.6, z], [0.72, 0.16, 0.16], [0, 0.7, 0.35], 0xc9973f);
        batch.add(P.boxC, [x + 0.24, 0.72, z - 0.2], [0.14, 0.22, 0.22], [0, 0.7, 0.35], 0x8a6326);
        shadowSpots.push([x + 0.06, z + 0.06, 0.35, 0.3, 0.6]);
    }

    /* ---------- checkpoint pads (static) ---------- */
    placed.forEach((p) => {
        batch.add(P.cyl12, [p.x, 0, p.z], [2.05, 0.09, 2.05], null, 0xf7eccd);
        batch.add(P.cyl12, [p.x, 0.09, p.z], [1.78, 0.03, 1.78], null, 0xe6cf9a);
        shadowSpots.push([p.x + 0.08, p.z + 0.06, 1.05, 1.05, 0.35]);
    });

    /* ---------- build the static background mesh ---------- */
    const staticGeo = track(batch.build());
    const staticMat = track(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    const staticMesh = new THREE.Mesh(staticGeo, staticMat);
    staticMesh.castShadow = !low;
    staticMesh.receiveShadow = !low;
    root.add(staticMesh);
    const glassGeo = glass.build();
    let glassMat = null;
    if (glassGeo) {
        track(glassGeo);
        glassMat = track(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc766, emissiveIntensity: 0 }));
        root.add(new THREE.Mesh(glassGeo, glassMat));
    }

    /* ---------- the chosen places: vivid hero buildings ---------- */
    const heroMat = track(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.06 }));
    const heroes = placed.map((p, i) => {
        const kind = kinds[i] || 'sight';
        const hb = makeBatch(THREE);
        const model = LANDMARK_MODELS[landmarks[i]];
        const rawHeight = model ? model(makeDrawer(P, hb)) : buildHero(THREE, P, hb, kind);
        const height = rawHeight * HERO_SCALE;
        const g = track(hb.build());
        const mesh = new THREE.Mesh(g, heroMat);
        mesh.position.set(p.x, 0.12, p.z);
        mesh.scale.setScalar(HERO_SCALE);
        mesh.rotation.y = Math.round(rand(-1, 1)) * 0.2;
        mesh.castShadow = !low;
        mesh.receiveShadow = !low;
        root.add(mesh);
        let wheel = null;
        if (kind === 'fun' && !model) {
            const wb = makeBatch(THREE);
            const k = STOP_KINDS.fun;
            wb.add(P.torus, [0, 0, 0], [1.1, 1.1, 1.1], null, k.hex);
            for (let s = 0; s < 6; s += 1) wb.add(P.boxC, [0, 0, 0], [0.03, 1.05, 0.03], [0, 0, (s * Math.PI) / 6], 0xffffff);
            for (let c = 0; c < 8; c += 1) {
                const a = (c / 8) * Math.PI * 2;
                wb.add(P.boxC, [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0], [0.13, 0.13, 0.13], null, [0xffc531, 0x5fd3f3, 0xff5a4e, 0x7cc44f][c % 4]);
            }
            wheel = new THREE.Mesh(track(wb.build()), heroMat);
            wheel.position.set(0.42, 1.12, -0.12);
            mesh.add(wheel);
        }
        return { mesh, wheel, height: height + 0.12, kind, model: !!model };
    });

    /* ---------- contact shadows (one mesh of soft blobs) ---------- */
    const blobTex = track(radialTexture(THREE));
    placed.forEach((p) => shadowSpots.push([p.x + 0.12, p.z + 0.1, 0.75, 0.65, 0.9]));
    {
        const pos = [];
        const uv = [];
        const col = [];
        shadowSpots.forEach(([x, z, rx, rz, a]) => {
            const y = 0.065;
            const x0 = x - rx * 1.2;
            const x1 = x + rx * 1.2;
            const z0 = z - rz * 1.2;
            const z1 = z + rz * 1.2;
            pos.push(x0, y, z0, x0, y, z1, x1, y, z0, x1, y, z0, x0, y, z1, x1, y, z1);
            uv.push(0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1);
            for (let k = 0; k < 6; k += 1) col.push(a, a, a);
        });
        const g = track(new THREE.BufferGeometry());
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        const m = track(new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, vertexColors: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
        m.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <color_fragment>',
                '#include <color_fragment>\n diffuseColor.a *= vColor.r; diffuseColor.rgb = vec3(0.14, 0.17, 0.13);',
            );
        };
        const contact = new THREE.Mesh(g, m);
        contact.renderOrder = 1;
        root.add(contact);
    }

    /* ---------- route 1 → 2 → … → n: golden dashes with arrows ---------- */
    const haloTex = track(radialTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'));
    const legState = (i) => {
        if (statuses[i] === 'done' && statuses[i + 1] === 'done') return 'done';
        return statuses[i + 1] === 'current' || (i === 0 && statuses[0] === 'current') ? 'active' : 'ahead';
    };
    const trail = legs.map((leg, i) => {
        const sampler = makePolylineSampler(leg);
        // start and end at the edge of the pads
        const trim = Math.min(0.42, 1.0 / sampler.total);
        const span = sampler.total * (1 - 2 * trim);
        return { state: legState(i), sampler, trim, count: Math.max(2, Math.round(span / 0.56)) };
    }).filter((l) => l.sampler.total > 0.3);
    let dashes = null;
    let arrows = null;
    let glowMat = null;
    if (trail.length) {
        const total = trail.reduce((n, l) => n + l.count, 0);
        const dashMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
        dashes = new THREE.InstancedMesh(track(new THREE.BoxGeometry(0.15, 0.04, 0.34)), dashMat, total);
        const tri = new THREE.Shape();
        tri.moveTo(0, 0.34);
        tri.lineTo(0.27, -0.18);
        tri.lineTo(0, -0.06);
        tri.lineTo(-0.27, -0.18);
        tri.closePath();
        const arrowGeo = track(new THREE.ExtrudeGeometry(tri, { depth: 0.04, bevelEnabled: false }).rotateX(-Math.PI / 2).rotateY(Math.PI));
        arrows = new THREE.InstancedMesh(arrowGeo, dashMat, trail.length * 2);
        // dark footprint so the gold also reads on pale paving
        const under = new THREE.InstancedMesh(track(new THREE.BoxGeometry(0.23, 0.02, 0.42)), track(new THREE.MeshBasicMaterial({ color: 0x7a5418, transparent: true, opacity: 0.45, depthWrite: false })), total);
        const c = new THREE.Color();
        let k = 0;
        trail.forEach((l, i) => {
            l.first = k;
            for (let n = 0; n < l.count; n += 1) { dashes.setColorAt(k, c.set(LEG_STYLE[l.state].color)); k += 1; }
            [0, 1].forEach((n) => arrows.setColorAt(i * 2 + n, c.set(LEG_STYLE[l.state].color)));
        });
        [under, dashes, arrows].forEach((m) => { m.frustumCulled = false; root.add(m); });
        under.renderOrder = 2;
        trail.under = under;
        // soft golden light under the leg the traveller is on
        const active = trail.find((l) => l.state === 'active');
        if (active) {
            glowMat = track(new THREE.MeshBasicMaterial({ map: track(stripeTexture(THREE)), color: 0xffc445, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
            const line = legs[trail.indexOf(active)] || legs[0];
            const ground = new THREE.Mesh(track(ribbonGeometry(THREE, line, 0.95, 0.075)), glowMat);
            ground.renderOrder = 2;
            root.add(ground);
        }
    }

    /* ---------- glow rings + ground halo per chosen place, beam on the selected one ---------- */
    const cpCount = placed.length;
    const cp = {};
    if (cpCount) {
        const ringMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
        const rings = new THREE.InstancedMesh(track(new THREE.TorusGeometry(0.88, 0.05, 6, 40).rotateX(Math.PI / 2)), ringMat, cpCount * 2);
        const haloMat = track(new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
        const halos = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), haloMat, cpCount);
        const beamTex = track(stripeTexture(THREE, true));
        const beamMat = track(new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        const beam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.72, 0.9, 2.8, 20, 1, true).translate(0, 1.6, 0)), beamMat);
        beam.visible = false;
        beam.renderOrder = 7;
        placed.forEach((p, i) => {
            const cc = new THREE.Color(statuses[i] === 'done' ? 0x58e08c : statuses[i] === 'current' ? 0xffc53a : 0xfff1c8);
            rings.setColorAt(i * 2, cc);
            rings.setColorAt(i * 2 + 1, cc);
            halos.setColorAt(i, cc);
        });
        [rings, halos].forEach((m) => { m.frustumCulled = false; });
        halos.renderOrder = 2;
        rings.renderOrder = 6;
        root.add(halos, rings, beam);
        Object.assign(cp, { rings, halos, beam, beamMat });
    }
    let selected = -1;
    const setSelected = (i) => {
        selected = i;
        if (cp.beam) {
            cp.beam.visible = i >= 0 && !!placed[i];
            if (cp.beam.visible) {
                cp.beam.position.set(placed[i].x, 0.12, placed[i].z);
                cp.beamMat.color.set(statuses[i] === 'done' ? 0x7bf0a6 : 0xffd873);
            }
        }
    };

    /* ---------- traffic: cars & boats ---------- */
    const dummy = new THREE.Object3D();
    const cars = [];
    const lanes = roadLanes.map((l) => makePolylineSampler(l));
    const ringSampler = ringLane ? makePolylineSampler(ringLane, true) : null;
    const carCount = Math.round((cfg.traffic?.cars || 20) * (low ? 0.6 : 1));
    const carGeo = track(new THREE.BoxGeometry(0.2, 0.12, 0.38).translate(0, 0.1, 0));
    const carTopGeo = track(new THREE.BoxGeometry(0.17, 0.09, 0.2).translate(0, 0.2, -0.02));
    const carMat = track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
    const carMesh = new THREE.InstancedMesh(carGeo, carMat, Math.max(1, carCount));
    const carTop = new THREE.InstancedMesh(carTopGeo, carMat, Math.max(1, carCount));
    for (let i = 0; i < carCount; i += 1) {
        const useRing = ringSampler && (i % 3 === 0 || !lanes.length);
        const sampler = useRing ? ringSampler : lanes[i % Math.max(1, lanes.length)];
        if (!sampler) break;
        const col = new THREE.Color(pick(CAR_COLORS));
        carMesh.setColorAt(i, col);
        carTop.setColorAt(i, col.clone().lerp(new THREE.Color(0x6b7280), 0.4));
        cars.push({ sampler, closed: !!useRing, u: rng(), dir: rng() < 0.5 ? 1 : -1, speed: rand(0.55, 1.0) / sampler.total });
    }
    carMesh.castShadow = !low;
    carMesh.frustumCulled = false;
    carTop.frustumCulled = false;
    if (cars.length) root.add(carMesh, carTop);

    const boats = [];
    const boatHull = track(new THREE.CylinderGeometry(0.11, 0.07, 0.5, 6, 1).rotateX(Math.PI / 2).scale(1, 0.55, 1).translate(0, 0.07, 0));
    const boatCabin = track(new THREE.BoxGeometry(0.13, 0.1, 0.18).translate(0, 0.16, -0.02));
    const boatMat = track(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }));
    if (cfg.river && terrain.riverLine.length > 1) {
        const rs = makePolylineSampler(terrain.riverLine);
        for (let i = 0; i < (cfg.traffic?.boats || 3); i += 1) {
            boats.push({ sampler: rs, closed: false, u: rng(), dir: i % 2 ? 1 : -1, speed: rand(0.25, 0.4) / rs.total, offset: cfg.river.width > 1.6 ? (i % 2 ? 0.45 : -0.45) : 0, bob: rng() * 6 });
        }
    }
    if (cfg.sea) {
        const lanesSea = [1.7, 2.9, 4.0]
            .map((d) => clipToRim(terrain.shoreRaw.map(([x, z]) => [x, z - d]), R, 0.8))
            .filter((l) => l.length > 3);
        for (let i = 0; i < (cfg.traffic?.boats || 3) && lanesSea.length; i += 1) {
            const ls = makePolylineSampler(lanesSea[i % lanesSea.length]);
            boats.push({ sampler: ls, closed: false, u: rng(), dir: i % 2 ? 1 : -1, speed: rand(0.18, 0.3) / ls.total, offset: 0, bob: rng() * 6, scale: 1.3 });
        }
    }
    terrain.canals.forEach((c, i) => {
        if (c.line.length < 3) return;
        const cs = makePolylineSampler(c.line);
        for (let k = 0; k < 2; k += 1) boats.push({ sampler: cs, closed: false, u: rng(), dir: (i + k) % 2 ? 1 : -1, speed: 0.2 / cs.total, offset: 0, bob: rng() * 6, scale: 0.9 });
    });
    if (cfg.lake) {
        const L = cfg.lake;
        const ls = makePolylineSampler(ellipseLine(L.center[0], L.center[1], L.rx - 0.75, L.rz - 0.7, 48), true);
        for (let i = 0; i < (cfg.traffic?.lakeBoats || 0); i += 1) {
            boats.push({ sampler: ls, closed: true, u: i * 0.5 + 0.1, dir: 1, speed: 0.15 / ls.total, offset: 0, bob: rng() * 6 });
        }
    }
    const boatCount = boats.length;
    const boatMesh = new THREE.InstancedMesh(boatHull, boatMat, Math.max(1, boatCount));
    const cabinMesh = new THREE.InstancedMesh(boatCabin, boatMat, Math.max(1, boatCount));
    boats.forEach((b, i) => {
        boatMesh.setColorAt(i, new THREE.Color(pick([0xa8764a, 0xc9573a, 0x4f8fc4, 0xf4ece0])));
        cabinMesh.setColorAt(i, new THREE.Color(0xfbf8f2));
    });
    boatMesh.frustumCulled = false;
    cabinMesh.frustumCulled = false;
    if (boatCount) root.add(boatMesh, cabinMesh);

    /* ---------- clouds + their soft shadows ---------- */
    // the pool is sized for an overcast sky; the weather decides how many are out
    const cloudCount = low ? 10 : 16;
    const fairClouds = low ? Math.max(3, (cfg.clouds || 6) - 3) : cfg.clouds || 6;
    const sky = { active: fairClouds, dark: 0, darkNow: 0 };
    const puffsPer = 5;
    const cloudGeo = track(new THREE.IcosahedronGeometry(0.5, low ? 1 : 2));
    const cloudMat = track(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xfff6e8, emissiveIntensity: 0.35, transparent: true, opacity: 0.88 }));
    const cloudWhite = new THREE.Color(0xffffff);
    const cloudGrey = new THREE.Color(0x6f7a89);
    const emitWarm = new THREE.Color(0xfff6e8);
    const emitCool = new THREE.Color(0x3a4452);
    const lowCloudN = low ? 4 : 8;
    const cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount * puffsPer + lowCloudN * 3);
    const cloudShadowMat = track(new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.3, color: 0x000000 }));
    const cloudShadows = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), cloudShadowMat, cloudCount);
    cloudShadows.renderOrder = 1;
    const clouds = [];
    for (let i = 0; i < cloudCount; i += 1) {
        const puffs = [];
        const size = rand(0.7, 1.15);
        const turn = rand(-0.7, 0.7);
        for (let k = 0; k < puffsPer; k += 1) {
            const along = (k - 2) * 0.55 * size;
            puffs.push({ dx: along * Math.cos(turn) + rand(-0.12, 0.12), dy: (k === 2 ? 0.32 : k % 2 ? 0.15 : 0) * size, dz: along * Math.sin(turn) + rand(-0.35, 0.35) * size, s: (k === 2 ? 1.35 : rand(0.8, 1.1)) * size });
        }
        const y = cfg.lowClouds && i % 2 ? rand(3.6, 4.6) : rand(4.8, 6.6);
        // under a heavy sky the clouds sink lower over the land and swell
        clouds.push({ x: rand(-R - 3, R + 3), y, yLow: rand(3.3, 4.6), z: rand(-R, R * 0.7), speed: rand(0.18, 0.32), puffs, size, vis: i < fairClouds ? 1 : 0 });
    }
    // clouds the compass floats on
    const floor = [];
    for (let i = 0; i < lowCloudN; i += 1) {
        const a = ((i + 0.35) / lowCloudN) * Math.PI * 2;
        floor.push({ x: Math.cos(a) * R * rand(1.2, 1.3), y: CLIFF_BOTTOM - rand(0.3, 0.9), z: Math.sin(a) * R * rand(1.2, 1.3), s: rand(1.1, 1.9), ph: rng() * 6 });
    }
    cloudMesh.frustumCulled = false;
    cloudShadows.frustumCulled = false;
    root.add(cloudMesh, cloudShadows);

    /* ---------- fog of war: mist over the places still ahead ---------- */
    const mist = [];
    placed.forEach((p, i) => {
        if (!fogged[i] && !clearing[i]) return;
        const n = low ? 6 : 9;
        for (let k = 0; k < n; k += 1) {
            const a = (k / n) * Math.PI * 2;
            const d = k % 3 === 0 ? 0.35 : 0.95;
            mist.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, y: rand(0.35, 0.8), s: rand(0.95, 1.35), ph: rng() * 6, lift: !!clearing[i], out: a });
        }
    });
    let mistMesh = null;
    if (mist.length) {
        mistMesh = new THREE.InstancedMesh(cloudGeo, track(new THREE.MeshLambertMaterial({ color: 0xf3f6f8, emissive: 0xffffff, emissiveIntensity: 0.28, transparent: true, opacity: 0.8, depthWrite: false })), mist.length);
        mistMesh.frustumCulled = false;
        mistMesh.renderOrder = 8;
        root.add(mistMesh);
    }

    /* ---------- foam at the foot of the waterfalls ---------- */
    let foamMesh = null;
    if (foam.length) {
        foamMesh = new THREE.InstancedMesh(track(new THREE.IcosahedronGeometry(0.5, 1)), track(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdff4f8, emissiveIntensity: 0.3, transparent: true, opacity: 0.85 })), foam.length);
        foamMesh.frustumCulled = false;
        root.add(foamMesh);
    }

    /* ---------- hot-air balloon ---------- */
    let balloon = null;
    if (decor.balloon) {
        const bb = makeBatch(THREE);
        const stripes = [0xf3e2b8, 0xd9683f];
        const skin = new THREE.SphereGeometry(0.62, low ? 10 : 16, low ? 8 : 12);
        skin.scale(1, 1.12, 1);
        bb.addGeometry(skin, (x, y, z) => stripes[Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8) % 2]);
        bb.add(P.cone, [0, -0.98, 0], [0.62, 0.5, 0.62], [Math.PI, 0, 0], 0xb5523a);
        bb.add(P.box, [0, -1.22, 0], [0.26, 0.2, 0.26], null, 0x9a6a3c);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => bb.add(P.box, [sx * 0.12, -1.04, sz * 0.12], [0.015, 0.36, 0.015], null, 0x6b4a2a));
        balloon = new THREE.Mesh(track(bb.build()), staticMat);
        root.add(balloon);
    }

    /* ---------- mascot, flags, confetti, rain & lightning ---------- */
    const actors = createActors(THREE, {
        root, placed, route, terrain, low, track, statuses, mascotIndex, hiddenFlagIndex,
    });

    /* ---------- weather of single regions (long trips) ---------- */
    const zones = createZones(THREE, { root, track, low, cloudGeo, haloTex });

    /** Weather over the whole island, or per region when `regions` ([{ x, z, r, weather }]) is given. */
    let skyKnown = false;
    const setWeather = (w, regions = []) => {
        zones.set(regions);
        setSky(w, regions);
        // the first reading applies at once, later changes blend in
        if (!skyKnown) clouds.forEach((c, k) => { c.vis = k < sky.active ? 1 : 0; });
        skyKnown = skyKnown || !!w || regions.length > 0;
    };
    const setSky = (w, regions) => {
        if (regions.length) {
            // the regions bring their own clouds and rain; the sky above stays quiet
            sky.active = Math.min(2, fairClouds);
            sky.dark = regions.reduce((sum, z) => sum + (z.weather.dark || 0), 0) / regions.length * 0.35;
            actors.setWeather({});
            return;
        }
        if (!w) {
            sky.active = fairClouds;
            sky.dark = 0;
            actors.setWeather({});
            return;
        }
        sky.active = Math.round(cloudCount * Math.max(0, Math.min(1, w.cover ?? 0.4)));
        sky.dark = w.dark || 0;
        actors.setWeather(w);
    };

    /* ---------- animation ---------- */
    const camQ = new THREE.Quaternion();
    const update = (t, dt, camera, reduced) => {
        const step = Math.min(0.05, dt) * 2;
        const speedK = reduced ? 0.35 : 1;
        camera.getWorldQuaternion(camQ);

        if (dashes) {
            trail.forEach((l, i) => {
                const style = LEG_STYLE[l.state];
                const room = 1 - 2 * l.trim;
                // the active leg runs towards the next place, and draws itself in when it opens
                const flow = l.state === 'active' ? (t * 0.55 * speedK) / l.count % (1 / l.count) : 0;
                const drawn = l.state === 'active' && !reduced ? Math.min(1, t / 1.8) : 1;
                for (let n = 0; n < l.count; n += 1) {
                    const f = (n + 0.5) / l.count + flow;
                    const p = l.sampler.at(l.trim + Math.min(1, f) * room);
                    const ends = Math.min(1, Math.min(f, 1 - f) * l.count);
                    dummy.position.set(p.x, 0.1 + terrain.groundLift(p.x, p.z), p.z);
                    dummy.rotation.set(0, p.heading, 0);
                    dummy.scale.setScalar(f <= drawn ? Math.max(0.001, style.size * (l.state === 'active' ? ends : 1)) : 0.001);
                    dummy.updateMatrix();
                    dashes.setMatrixAt(l.first + n, dummy.matrix);
                    dummy.position.y -= 0.02;
                    dummy.updateMatrix();
                    trail.under.setMatrixAt(l.first + n, dummy.matrix);
                }
                [0.5, 0.985].forEach((f, n) => {
                    const p = l.sampler.at(l.trim + f * room);
                    dummy.position.set(p.x, 0.11 + terrain.groundLift(p.x, p.z), p.z);
                    dummy.rotation.set(0, p.heading, 0);
                    const show = f <= drawn && (n === 1 || l.count > 6);
                    dummy.scale.setScalar(show ? style.size * (l.state === 'active' ? 1.15 + Math.sin(t * 4) * 0.08 : 1) : 0.001);
                    dummy.updateMatrix();
                    arrows.setMatrixAt(i * 2 + n, dummy.matrix);
                });
            });
            [dashes, arrows, trail.under].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
            dummy.rotation.set(0, 0, 0);
            if (glowMat) glowMat.opacity = 0.42 + Math.sin(t * 2.4) * 0.14;
        }

        if (cp.rings) {
            dummy.quaternion.identity();
            placed.forEach((p, i) => {
                const hot = i === selected || statuses[i] === 'current';
                for (let k = 0; k < 2; k += 1) {
                    const ph = (t * 0.55 * speedK + k * 0.5 + i * 0.13) % 1;
                    dummy.position.set(p.x, 0.16, p.z);
                    dummy.scale.setScalar(0.92 + ph * (hot ? 0.75 : 0.4));
                    dummy.updateMatrix();
                    cp.rings.setMatrixAt(i * 2 + k, dummy.matrix);
                }
                dummy.position.set(p.x, 0.14, p.z);
                const hs = (i === selected ? 3.6 : 2.7) + Math.sin(t * 2.2 + i) * 0.15;
                dummy.scale.set(hs, 1, hs);
                dummy.updateMatrix();
                cp.halos.setMatrixAt(i, dummy.matrix);
                const hero = heroes[i];
                const bounce = i === selected ? Math.abs(Math.sin(t * 3.2)) * 0.12 : 0;
                hero.mesh.position.y = 0.12 + bounce;
                hero.mesh.scale.setScalar(HERO_SCALE * (i === selected ? 1.1 : 1));
                if (hero.wheel) hero.wheel.rotation.z = t * 0.6 * speedK;
            });
            cp.rings.instanceMatrix.needsUpdate = true;
            cp.halos.instanceMatrix.needsUpdate = true;
            if (cp.beam && cp.beam.visible) cp.beamMat.opacity = 0.45 + Math.sin(t * 3) * 0.12;
        }

        cars.forEach((c, i) => {
            c.u += c.speed * c.dir * step * speedK;
            let fade = 1;
            if (c.closed) {
                c.u = ((c.u % 1) + 1) % 1;
            } else {
                if (c.u > 1) c.u -= 1;
                if (c.u < 0) c.u += 1;
                fade = Math.min(1, Math.min(c.u, 1 - c.u) / 0.06);
            }
            const p = c.sampler.at(c.u);
            const heading = p.heading + (c.dir < 0 ? Math.PI : 0);
            const ox = Math.cos(heading) * 0.14;
            const oz = -Math.sin(heading) * 0.14;
            const lift = terrain.groundLift(p.x, p.z);
            const y = 0.05 + lift;
            dummy.position.set(p.x + ox, y, p.z + oz);
            dummy.rotation.set(0, heading, 0);
            dummy.scale.setScalar(Math.max(0.001, fade));
            dummy.updateMatrix();
            carMesh.setMatrixAt(i, dummy.matrix);
            carTop.setMatrixAt(i, dummy.matrix);
        });
        if (cars.length) {
            carMesh.instanceMatrix.needsUpdate = true;
            carTop.instanceMatrix.needsUpdate = true;
        }
        dummy.rotation.set(0, 0, 0);

        boats.forEach((b, i) => {
            b.u += b.speed * b.dir * step * speedK;
            let fade = 1;
            if (b.closed) b.u = ((b.u % 1) + 1) % 1;
            else {
                if (b.u > 1) b.u -= 1;
                if (b.u < 0) b.u += 1;
                fade = Math.min(1, Math.min(b.u, 1 - b.u) / 0.05);
            }
            const p = b.sampler.at(b.u);
            const heading = p.heading + (b.dir < 0 ? Math.PI : 0);
            dummy.position.set(p.x + Math.cos(heading) * b.offset, 0.02 + Math.sin(t * 2 + b.bob) * 0.015, p.z - Math.sin(heading) * b.offset);
            dummy.rotation.set(Math.sin(t * 1.7 + b.bob) * 0.05, heading, Math.sin(t * 2.1 + b.bob) * 0.06);
            dummy.scale.setScalar(Math.max(0.001, fade) * (b.scale || 1));
            dummy.updateMatrix();
            boatMesh.setMatrixAt(i, dummy.matrix);
            cabinMesh.setMatrixAt(i, dummy.matrix);
        });
        if (boats.length) {
            boatMesh.instanceMatrix.needsUpdate = true;
            cabinMesh.instanceMatrix.needsUpdate = true;
        }
        dummy.rotation.set(0, 0, 0);

        let ci = 0;
        const span = R * 2 + 8;
        sky.darkNow += (sky.dark - sky.darkNow) * (1 - Math.exp(-dt * 1.2));
        cloudMat.color.copy(cloudWhite).lerp(cloudGrey, sky.darkNow);
        cloudMat.emissive.copy(emitWarm).lerp(emitCool, sky.darkNow);
        cloudMat.emissiveIntensity = 0.35 - sky.darkNow * 0.2;
        cloudShadowMat.opacity = 0.3 + sky.darkNow * 0.15;
        clouds.forEach((c, k) => {
            c.vis += ((k < sky.active ? 1 : 0) - c.vis) * (1 - Math.exp(-dt * 0.8));
            const swell = 1 + sky.darkNow * 0.55;
            const vis = (c.vis < 0.01 ? 0.0001 : c.vis) * swell;
            const cy = c.y + (c.yLow - c.y) * Math.min(1, sky.darkNow * 1.4);
            let cx = c.x + t * c.speed * speedK;
            cx = (((cx + R + 4) % span) + span) % span - R - 4;
            const bob = Math.sin(t * 0.5 + k) * 0.15;
            c.puffs.forEach((pf) => {
                dummy.position.set(cx + pf.dx * swell, cy + pf.dy + bob, c.z + pf.dz);
                dummy.scale.set(pf.s * vis, pf.s * 0.78 * vis, pf.s * vis);
                dummy.updateMatrix();
                cloudMesh.setMatrixAt(ci, dummy.matrix);
                ci += 1;
            });
            // shadow follows the sun direction (light from -x, +z, above)
            const sx = cx + cy * 0.56;
            const sz = c.z - cy * 0.5;
            const inside = terrain.insideBase(sx, sz, -0.5) ? vis : 0.001;
            dummy.position.set(sx, 0.07, sz);
            dummy.scale.set(3.4 * c.size * inside, 1, 2.0 * c.size * inside);
            dummy.updateMatrix();
            cloudShadows.setMatrixAt(k, dummy.matrix);
        });
        floor.forEach((f) => {
            for (let k = 0; k < 3; k += 1) {
                dummy.position.set(f.x + (k - 1) * f.s * 0.7, f.y + Math.sin(t * 0.4 + f.ph + k) * 0.12, f.z + (k % 2) * 0.4);
                dummy.scale.set(f.s * (k === 1 ? 1.3 : 1), f.s * 0.6, f.s);
                dummy.updateMatrix();
                cloudMesh.setMatrixAt(ci, dummy.matrix);
                ci += 1;
            }
        });
        cloudMesh.instanceMatrix.needsUpdate = true;
        cloudShadows.instanceMatrix.needsUpdate = true;

        if (waterMat) waterMat.emissiveIntensity = 0.1 + Math.sin(t * 1.3) * 0.04;
        if (fallTex) fallTex.offset.y = (t * 0.55 * speedK) % 1;
        if (foamMesh) {
            foam.forEach((f, k) => {
                dummy.position.set(f.x, CLIFF_BOTTOM + 0.1 + Math.abs(Math.sin(t * 2.2 + f.ph)) * 0.08, f.z);
                dummy.scale.setScalar(f.s * (0.85 + Math.sin(t * 3 + f.ph) * 0.15));
                dummy.updateMatrix();
                foamMesh.setMatrixAt(k, dummy.matrix);
            });
            foamMesh.instanceMatrix.needsUpdate = true;
        }
        if (mistMesh) {
            mist.forEach((m, k) => {
                const gone = m.lift ? Math.min(1, Math.max(0, (t - 0.6) / 2.6)) : 0;
                const drift = Math.sin(t * 0.5 + m.ph) * 0.12;
                dummy.position.set(m.x + drift + Math.cos(m.out) * gone * 1.6, m.y + gone * 1.8, m.z + Math.sin(m.out) * gone * 1.6);
                dummy.scale.set(m.s * (1 - gone) + 0.001, m.s * 0.6 * (1 - gone) + 0.001, m.s * (1 - gone) + 0.001);
                dummy.updateMatrix();
                mistMesh.setMatrixAt(k, dummy.matrix);
            });
            mistMesh.instanceMatrix.needsUpdate = true;
        }
        if (balloon) {
            const [bx, by, bz] = decor.balloon;
            balloon.position.set(bx + Math.sin(t * 0.13) * 1.1, by + Math.sin(t * 0.6) * 0.16, bz + Math.cos(t * 0.11) * 0.7);
            balloon.rotation.y = t * 0.1;
        }
        zones.update(t, dt, camera, reduced);

        actors.update(t, dt, camera, reduced);
    };

    const dispose = () => {
        actors.dispose();
        disposables.forEach((d) => d && d.dispose && d.dispose());
    };

    return {
        root,
        update,
        dispose,
        setSelected,
        checkpoints: placed.map((p, i) => ({ x: p.x, z: p.z, stop: p.stop, kind: heroes[i].kind, height: heroes[i].height })),
        mascotWorld: actors.mascotWorld,
        walkTo: actors.walkTo,
        plantFlag: actors.plantFlag,
        hopMascot: actors.hop,
        setWeather,
        /** 0 = day … 1 = night: windows light up */
        setNight(k) { if (glassMat) glassMat.emissiveIntensity = k * 0.95; },
        heroes: heroes.map((h) => h.mesh),
        get flash() { return actors.flash; },
        stats: { staticVerts: staticGeo.getAttribute('position').count + (glassGeo ? glassGeo.getAttribute('position').count : 0) },
    };
}
