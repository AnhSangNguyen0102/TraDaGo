// Procedural builder for the 3D city diorama.
//
// Draw-call budget: every static solid (base, roads, houses, trees, landmarks,
// bridges) is merged into ONE vertex-coloured mesh; water is one mesh; contact
// shadows are one mesh; moving things (cars, boats, clouds, route dots) are
// InstancedMeshes. The whole map is ~20 draw calls plus the mascot.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createActors } from './dioramaActors';
import { mulberry32, makePolylineSampler, polylineDistance, polylineLength, clipLineX } from './layout';
import { STOP_KINDS } from './stopKinds';

// traffic stays soft too, so it reads as background
const CAR_COLORS = [0xf3c6c0, 0xf5e2b0, 0xbcd7ee, 0xffffff, 0xc8e3c3, 0xf0d2b8, 0xdccdea, 0xeef0f2];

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

const roundedRectShape = (THREE, minX, maxX, minZ, maxZ, r) => {
    const sh = new THREE.Shape();
    // shape lives in XY; we rotate it so Y becomes -Z
    sh.moveTo(minX + r, minZ);
    sh.lineTo(maxX - r, minZ);
    sh.quadraticCurveTo(maxX, minZ, maxX, minZ + r);
    sh.lineTo(maxX, maxZ - r);
    sh.quadraticCurveTo(maxX, maxZ, maxX - r, maxZ);
    sh.lineTo(minX + r, maxZ);
    sh.quadraticCurveTo(minX, maxZ, minX, maxZ - r);
    sh.lineTo(minX, minZ + r);
    sh.quadraticCurveTo(minX, minZ, minX + r, minZ);
    return sh;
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
            b.add(P.hip, [0, 0.62, 0], [1.12, 0.32, 0.86], null, main);
            b.add(P.box, [0, 0.86, 0], [0.5, 0.26, 0.4], null, 0xffe08a);
            b.add(P.hip, [0, 1.1, 0], [0.74, 0.28, 0.6], null, main);
            b.add(P.cone, [0, 1.34, 0], [0.12, 0.34, 0.12], null, gold);
            [[-0.56, 0.43], [0.56, 0.43], [-0.56, -0.43], [0.56, -0.43]].forEach(([dx, dz]) => {
                b.add(P.cone, [dx, 0.62, dz], [0.07, 0.18, 0.07], [dz > 0 ? 0.6 : -0.6, 0, dx > 0 ? -0.6 : 0.6], dark);
            });
            return 1.6;
        }
    }
};

/* ------------------------------------------------------------------------ */
/* Main builder                                                              */
/* ------------------------------------------------------------------------ */

/**
 * @param THREE three.js namespace
 * @param opts { cfg, terrain, placed: [{stop,x,z}], route: [[x,z]...], kinds: ['food'|...],
 *               statuses: ['done'|'current'|'upcoming'], mascotIndex, quality: 'low'|'high' }
 */
export function buildDiorama(THREE, opts) {
    const { cfg, terrain, placed, route, quality = 'high', statuses = [], kinds = [], mascotIndex = -1, hiddenFlagIndex = -1 } = opts;
    const rng = mulberry32(cfg.seed + placed.length * 7);
    const rand = (a, b) => a + rng() * (b - a);
    const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
    const low = quality === 'low';
    const pal = cfg.palette;
    const LM = pal.landmark;
    const { base } = cfg;

    const disposables = [];
    const track = (x) => { disposables.push(x); return x; };
    const root = new THREE.Group();
    const P = makePrototypes(THREE);
    Object.values(P).forEach(track);
    const batch = makeBatch(THREE);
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
    placed.forEach((p) => reserve(p.x, p.z, 1.3));
    const seaPad = cfg.sea ? (cfg.sea.shoreRoad || 1) + 0.55 : 0;
    const routeClear = (x, z, r) => route.length < 2 || polylineDistance([x, z], route) > r + 0.32;
    const canBuild = (x, z, r) => (
        terrain.insideBase(x, z, r + 0.25)
        && !terrain.inLake(x, z, r + (cfg.lake && cfg.lake.ringRoad ? terrain.RING_PAD + 0.35 : 0.4))
        && !terrain.inRiver(x, z, r + 0.55)
        && !terrain.inSea(x, z, r + seaPad)
        && !terrain.mountainAt(x, z, r + 0.15)
        && !terrain.onRoad(x, z, r + 0.08)
        && routeClear(x, z, r)
        && isFree(x, z, r)
    );

    /* ---------- base slab (slightly rounded corners) ---------- */
    const r = base.corner || 1.3;
    const shapeTop = roundedRectShape(THREE, base.minX, base.maxX, -base.maxZ, -base.minZ, r);
    const topLayer = new THREE.ExtrudeGeometry(shapeTop, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.08, bevelSegments: 1, curveSegments: 5 });
    topLayer.rotateX(-Math.PI / 2);
    topLayer.translate(0, -0.38, 0); // bevel adds 0.06 above the depth
    batch.addGeometry(topLayer, (x, y, z, ny) => (ny > 0.6 ? pal.grass : pal.grassDark));
    const soilShape = roundedRectShape(THREE, base.minX + 0.15, base.maxX - 0.15, -base.maxZ + 0.15, -base.minZ - 0.15, r);
    const soil = new THREE.ExtrudeGeometry(soilShape, { depth: base.thickness, bevelEnabled: false, curveSegments: 5 });
    soil.rotateX(-Math.PI / 2);
    soil.translate(0, -0.3 - base.thickness, 0);
    const soilC = new THREE.Color(pal.soil);
    const soilD = new THREE.Color(pal.soilDark);
    const tmpC = new THREE.Color();
    batch.addGeometry(soil, (x, y) => {
        const t = Math.min(1, Math.max(0, (-y - 0.3) / base.thickness));
        const band = Math.floor(t * 4) % 2 === 0 ? 0 : 0.08;
        return tmpC.copy(soilC).lerp(soilD, Math.min(1, t * 0.9 + band)).getHex();
    });
    topLayer.dispose();
    soil.dispose();

    /* ---------- district ground (paving) ---------- */
    cfg.districts.forEach((d) => {
        if (['park', 'riverbank', 'terraces', 'forest', 'flowers'].includes(d.kind)) return;
        const [x0, x1, z0, z1] = d.rect;
        batch.add(P.boxC, [(x0 + x1) / 2, 0.012, (z0 + z1) / 2], [x1 - x0 - 0.1, 0.03, z1 - z0 - 0.1], null, pal.pavement);
    });

    /* ---------- water ---------- */
    const waterParts = [];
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
    const clipX = (line, inset = 0.02) => clipLineX(line, base.minX + inset, base.maxX - inset);
    if (cfg.lake) {
        const L = cfg.lake;
        const lakeShape = new THREE.Shape();
        lakeShape.absellipse(L.center[0], -L.center[1], L.rx, L.rz, 0, Math.PI * 2, false, 0);
        const lakeGeo = new THREE.ShapeGeometry(lakeShape, 48).rotateX(-Math.PI / 2).translate(0, 0.03, 0);
        waterParts.push(waterColor(lakeGeo.toNonIndexed(), pal.water));
        lakeGeo.dispose();
        waterParts.push(waterColor(ribbonGeometry(THREE, ellipseLine(L.center[0], L.center[1], L.rx - 0.28, L.rz - 0.28, 72), 0.55, 0.035, true), pal.waterShallow));
        const rim = ellipseLine(L.center[0], L.center[1], L.rx + 0.05, L.rz + 0.05, 72);
        for (let i = 0; i < rim.length; i += 1) {
            const a = rim[i];
            const b = rim[(i + 1) % rim.length];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            batch.add(P.box, [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], [0.18, 0.12, len + 0.04], [0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0], pal.stone);
        }
        batch.addGeometry(ribbonGeometry(THREE, ellipseLine(L.center[0], L.center[1], L.rx + 0.62, L.rz + 0.62, 72), 0.62, 0.03, true), pal.pavement);
    }
    if (cfg.river && terrain.riverLine.length > 1) {
        // the river (already clipped to the land block) ends flush with its sides
        const RL = terrain.riverLine;
        const h = cfg.river.width / 2;
        waterParts.push(waterColor(ribbonGeometry(THREE, RL, cfg.river.width, 0.02), pal.water));
        waterParts.push(waterColor(ribbonGeometry(THREE, clipX(offsetLine(RL, h - 0.25)), 0.5, 0.026), pal.waterShallow));
        waterParts.push(waterColor(ribbonGeometry(THREE, clipX(offsetLine(RL, -(h - 0.25))), 0.5, 0.026), pal.waterShallow));
        batch.addGeometry(ribbonGeometry(THREE, clipX(offsetLine(RL, h + 0.3)), 0.62, 0.018), pal.sand);
        batch.addGeometry(ribbonGeometry(THREE, clipX(offsetLine(RL, -(h + 0.3))), 0.62, 0.018), pal.sand);
        // water face on the side walls of the land block
        [RL[0], RL[RL.length - 1]].forEach((p) => {
            batch.add(P.boxC, [p[0] + (p[0] < 0 ? 0.02 : -0.02), -0.16, p[1]], [0.06, 0.34, cfg.river.width], null, pal.water);
        });
    }
    if (cfg.sea) {
        const SL = terrain.shoreLine;
        const sh = new THREE.Shape();
        sh.moveTo(SL[0][0], -SL[0][1]);
        SL.forEach((p) => sh.lineTo(p[0], -p[1]));
        sh.lineTo(base.maxX, -(base.minZ + r));
        sh.quadraticCurveTo(base.maxX, -base.minZ, base.maxX - r, -base.minZ);
        sh.lineTo(base.minX + r, -base.minZ);
        sh.quadraticCurveTo(base.minX, -base.minZ, base.minX, -(base.minZ + r));
        sh.lineTo(SL[0][0], -SL[0][1]);
        const seaGeo = new THREE.ShapeGeometry(sh, 6).rotateX(-Math.PI / 2).translate(0, 0.03, 0);
        waterParts.push(waterColor(seaGeo.toNonIndexed(), pal.water));
        seaGeo.dispose();
        waterParts.push(waterColor(ribbonGeometry(THREE, clipX(SL.map(([x, z]) => [x, z - 0.45])), 0.9, 0.036), pal.waterShallow));
        waterParts.push(waterColor(ribbonGeometry(THREE, clipX(SL.map(([x, z]) => [x, z - 0.06])), 0.14, 0.04), 0xf7fdff));
        const beach = cfg.sea.beach || 1;
        batch.addGeometry(ribbonGeometry(THREE, clipX(SL.map(([x, z]) => [x, z + beach / 2])), beach, 0.02), pal.sand);
        // sea face on the side walls
        batch.add(P.boxC, [base.minX + 0.02, -0.16, (SL[0][1] + base.minZ + r) / 2], [0.06, 0.34, Math.max(0.1, SL[0][1] - base.minZ - r)], null, pal.water);
        batch.add(P.boxC, [base.maxX - 0.02, -0.16, (SL[SL.length - 1][1] + base.minZ + r) / 2], [0.06, 0.34, Math.max(0.1, SL[SL.length - 1][1] - base.minZ - r)], null, pal.water);
        batch.add(P.boxC, [0, -0.16, base.minZ + 0.02], [base.maxX - base.minX - 2 * r, 0.34, 0.06], null, pal.water);
    }
    let waterMat = null;
    if (waterParts.length) {
        const wg = track(mergeGeometries(waterParts.map((g) => (g.index ? g.toNonIndexed() : g)), false));
        waterParts.forEach((g) => g.dispose());
        waterMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.05, emissive: 0x0b3d52, emissiveIntensity: 0.15 }));
        const waterMesh = new THREE.Mesh(wg, waterMat);
        waterMesh.receiveShadow = !low;
        root.add(waterMesh);
    }

    /* ---------- roads ---------- */
    const roadLanes = [];
    const addRoadLine = (fixed, alongX) => {
        const min = alongX ? base.minX + 0.5 : base.minZ + 0.5;
        const max = alongX ? base.maxX - 0.5 : base.maxZ - 0.5;
        let segStart = null;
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
            const ok = terrain.roadValid(x, z);
            if (ok && segStart === null) segStart = t;
            if (!ok && segStart !== null) flush(t - step);
        }
        flush(max);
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
        batch.addGeometry(ribbonGeometry(THREE, terrain.shoreRoadLine, terrain.roadW + 0.1, 0.04), pal.road);
        roadLanes.push(terrain.shoreRoadLine);
    }

    /* ---------- trees ---------- */
    const addTree = (x, z, scale = 1, kind = null) => {
        const k = kind || (rng() < 0.22 ? 'pine' : 'round');
        const trunkH = 0.28 * scale;
        batch.add(P.cyl6, [x, 0.02, z], [0.12 * scale, trunkH + 0.1, 0.12 * scale], null, 0xb39a85);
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
    const addWindowsFront = (x, z, w, d, h, floors) => {
        const cols = Math.max(1, Math.round(w / 0.32));
        for (let f = 0; f < floors; f += 1) {
            const y = 0.18 + f * (h / floors);
            if (y + 0.2 > h) break;
            for (let c = 0; c < cols; c += 1) {
                const wx = x - w / 2 + (w / cols) * (c + 0.5);
                batch.add(P.box, [wx, y, z + d / 2 + 0.005], [Math.min(0.16, (w / cols) * 0.55), 0.17, 0.02], null, pal.windows);
            }
            batch.add(P.box, [x + w / 2 + 0.005, y, z], [0.02, 0.17, Math.min(0.16, d * 0.3)], null, pal.windows);
        }
    };

    const tubeHouse = (x, z) => {
        const w = rand(0.5, 0.68);
        const d = rand(0.75, 1.05);
        const h = rand(0.7, 1.5);
        const wall = pick(pal.walls);
        batch.add(P.box, [x, 0, z], [w, h, d], null, wall);
        if (rng() < 0.72) {
            batch.add(P.gable, [x, h, z], [w + 0.1, rand(0.26, 0.38), d + 0.08], null, pick(pal.roofs));
        } else {
            batch.add(P.box, [x, h, z], [w + 0.04, 0.05, d + 0.04], null, 0xeee8dd);
            batch.add(P.box, [x - w * 0.15, h, z - d * 0.15], [w * 0.5, 0.22, d * 0.4], null, wall);
        }
        addWindowsFront(x, z, w, d, h, Math.max(1, Math.round(h / 0.42)));
        shadowSpots.push([x + 0.1, z + 0.08, w * 0.85, d * 0.8, 0.75]);
        return Math.max(w, d) / 2;
    };

    const villa = (x, z) => {
        const w = rand(0.95, 1.35);
        const d = rand(0.85, 1.2);
        const h = rand(0.8, 1.1);
        batch.add(P.box, [x, 0, z], [w, h, d], null, pick(pal.villaWalls));
        batch.add(P.box, [x, h - 0.06, z], [w + 0.08, 0.06, d + 0.08], null, 0xfbf8f2);
        batch.add(P.hip, [x, h, z], [w * 1.08, rand(0.4, 0.55), d * 1.08], null, pick(pal.roofs));
        addWindowsFront(x, z, w, d, h, 2);
        shadowSpots.push([x + 0.15, z + 0.1, w * 0.85, d * 0.85, 0.75]);
        return Math.max(w, d) / 2;
    };

    const tower = (x, z) => {
        const w = rand(0.95, 1.35);
        const d = rand(0.95, 1.35);
        const h = rand(1.8, 4.0);
        const col = pick(pal.towers);
        batch.add(P.box, [x, 0, z], [w, h, d], null, col);
        const band = lighten(THREE, col, -0.08);
        for (let y = 0.35; y < h - 0.2; y += 0.34) batch.add(P.box, [x, y, z], [w + 0.03, 0.1, d + 0.03], null, band);
        batch.add(P.box, [x, h, z], [w * 0.6, 0.2, d * 0.6], null, 0xf6f7f8);
        shadowSpots.push([x + 0.2, z + 0.15, w * 0.95, d * 0.95, 0.85]);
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
        batch.add(P.blob1, [x, -0.3, z], [m.r * 2.1, m.h * 1.4, m.r * 1.8], [0, rng() * 3, 0], pal.grassDark);
        batch.add(P.blob1, [x - m.r * 0.3, m.h * 0.25, z + 0.2], [m.r * 1.1, m.h * 0.9, m.r], [0, rng() * 3, 0], lighten(THREE, pal.grassDark, -0.04));
        batch.add(P.blob1, [x + m.r * 0.35, m.h * 0.05, z - 0.3], [m.r * 1.2, m.h * 0.7, m.r * 1.1], [0, rng() * 3, 0], pal.grass);
        const n = low ? 5 : 9;
        for (let i = 0; i < n; i += 1) {
            const a = rand(0.3, Math.PI - 0.3);
            const px = x + Math.cos(a) * m.r * rand(0.95, 1.15);
            const pz = z + Math.sin(a) * m.r * 0.9 * rand(0.95, 1.1);
            if (terrain.insideBase(px, pz, 0.4) && !terrain.inWater(px, pz, 0.3)) addTree(px, pz, rand(0.7, 1.0), 'pine');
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
            batch.add(P.blob1, [x, -0.2, z], [3.6, 2.4, 2.8], [0, 0.4, 0], pal.grassDark);
            batch.add(P.blob1, [x + 0.6, 0.2, z + 0.5], [2.2, 1.5, 1.8], [0, 1.1, 0], pal.grass);
            for (let i = 0; i < 7; i += 1) {
                const a = rand(0, Math.PI * 2);
                const px = x + Math.cos(a) * rand(1.4, 1.9);
                const pz = z + Math.sin(a) * rand(1.1, 1.5);
                if (terrain.insideBase(px, pz, 0.3)) addTree(px, pz, rand(0.6, 0.85), 'pine');
            }
            reserve(x, z, 1.9);
            shadowSpots.push([x + 0.4, z + 0.3, 2.0, 1.6, 0.5]);
        },
        lighthouse: ({ at }) => {
            const [x, z] = at;
            batch.add(P.cyl, [x, 0.6, z], [0.5, 0.12, 0.5], null, pal.stone);
            batch.add(P.cyl12, [x, 0.72, z], [0.34, 1.1, 0.34], null, 0xf7f5f0);
            batch.add(P.cyl12, [x, 1.1, z], [0.36, 0.18, 0.36], null, 0xe5a99c);
            batch.add(P.cyl12, [x, 1.82, z], [0.4, 0.06, 0.4], null, 0xdedad2);
            batch.add(P.cyl12, [x, 1.88, z], [0.24, 0.22, 0.24], null, 0xfff3c4);
            batch.add(P.cone, [x, 2.1, z], [0.36, 0.26, 0.36], null, 0xe5a99c);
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
        const half = cfg.river.width / 2 + 0.9;
        const z0 = zc - half;
        const z1 = zc + half;
        const x = br.x;
        const deckY = cfg.river.width > 2 ? 0.42 : 0.28;
        const grey = 0xb8b8b4;
        batch.add(P.boxC, [x, deckY, zc], [0.82, 0.08, z1 - z0], null, grey);
        batch.add(P.boxC, [x, deckY + 0.045, zc], [0.62, 0.02, z1 - z0], null, pal.road);
        batch.add(P.boxC, [x, deckY / 2, z1 + 0.5], [0.82, 0.08, 1.15], [Math.atan2(deckY, 1.1), 0, 0], grey);
        batch.add(P.boxC, [x, deckY / 2, z0 - 0.5], [0.82, 0.08, 1.15], [-Math.atan2(deckY, 1.1), 0, 0], grey);
        for (let pz = z0 + 0.6; pz < z1 - 0.3; pz += 1.1) batch.add(P.cyl, [x, -0.1, pz], [0.22, deckY + 0.1, 0.22], null, 0xd3cfc6);
        if (br.style === 'truss') {
            const rust = 0xa8968a;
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
        } else {
            batch.add(P.boxC, [x - 0.4, deckY + 0.1, zc], [0.04, 0.12, z1 - z0], null, 0xf1ece0);
            batch.add(P.boxC, [x + 0.4, deckY + 0.1, zc], [0.04, 0.12, z1 - z0], null, 0xf1ece0);
        }
        roadLanes.push([[x, z1 + 1.0], [x, z0 - 1.0]]);
        const avenue = (cfg.roads?.alongX || []).filter((rz) => rz > z1).sort((a, b) => a - b)[0];
        if (avenue != null) {
            const len = avenue - (z1 + 1.0);
            if (len > 0.2) {
                batch.add(P.boxC, [x, 0.04, z1 + 1.0 + len / 2], [terrain.roadW, 0.03, len], null, pal.road);
                roadLanes.push([[x, avenue], [x, z1 + 1.0]]);
            }
        }
        if (z0 - 1.0 > base.minZ + 0.5 && !terrain.mountainAt(x, z0 - 1.5, 0)) {
            const len = (z0 - 1.0) - (base.minZ + 0.6);
            batch.add(P.boxC, [x, 0.04, base.minZ + 0.6 + len / 2], [terrain.roadW, 0.03, len], null, pal.road);
        }
        reserve(x, z1 + 0.6, 0.6);
        reserve(x, z0 - 0.6, 0.6);
    });

    /* ---------- lakeside trees ---------- */
    if (cfg.lake && cfg.lake.lakesideTrees) {
        const L = cfg.lake;
        const n = low ? 26 : 40;
        for (let i = 0; i < n; i += 1) {
            const a = (i / n) * Math.PI * 2 + rand(-0.04, 0.04);
            const px = L.center[0] + Math.cos(a) * (L.rx + 0.62);
            const pz = L.center[1] + Math.sin(a) * (L.rz + 0.62);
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
        oldQuarter: { cell: 0.78, make: tubeHouse, tree: 0.06 },
        villas: { cell: 1.55, make: villa, tree: 0.35 },
        modern: { cell: 1.75, make: (x, z) => (rng() < 0.75 ? tower(x, z) : villa(x, z)), tree: 0.2 },
        mixed: { cell: 1.05, make: (x, z) => (rng() < 0.6 ? tubeHouse(x, z) : villa(x, z)), tree: 0.18 },
        park: { cell: 0.9, make: null, tree: 0.75 },
        riverbank: { cell: 1.0, make: (x, z) => tubeHouse(x, z), tree: 0.7 },
        forest: { cell: 0.8, make: null, tree: 0.8, treeKind: 'pine' },
        flowers: { cell: 1.5, make: greenhouse, tree: 0.25 },
        terraces: { cell: 2.6, make: null, tree: 0, terrace: true },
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
                const jx = x + rand(-0.12, 0.12) * spec.cell;
                const jz = z + rand(-0.12, 0.12) * spec.cell;
                if (spec.terrace) {
                    if (canBuild(jx, jz, 1.0)) terraceHill(jx, jz, rand(1.0, 1.25));
                    continue;
                }
                const isTree = !spec.make || rng() < spec.tree;
                const rad = isTree ? 0.32 : spec.cell * 0.42;
                if (!canBuild(jx, jz, rad)) continue;
                if (isTree) {
                    addTree(jx, jz, rand(0.7, 1.15), treeKind(spec));
                    reserve(jx, jz, 0.3);
                } else {
                    const used = spec.make(jx, jz);
                    reserve(jx, jz, used * 0.95);
                }
            }
        }
    });

    /* ---------- checkpoint pads (static) ---------- */
    placed.forEach((p) => {
        batch.add(P.cyl12, [p.x, 0, p.z], [2.3, 0.1, 2.3], null, 0xfbf8f1);
        batch.add(P.cyl12, [p.x, 0.1, p.z], [1.9, 0.035, 1.9], null, 0xf1ebdf);
        shadowSpots.push([p.x + 0.08, p.z + 0.06, 1.2, 1.2, 0.35]);
    });

    /* ---------- build the static background mesh ---------- */
    const staticGeo = track(batch.build());
    const staticMat = track(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    const staticMesh = new THREE.Mesh(staticGeo, staticMat);
    staticMesh.castShadow = !low;
    staticMesh.receiveShadow = !low;
    root.add(staticMesh);

    /* ---------- the chosen places: vivid hero buildings ---------- */
    const heroMat = track(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.06 }));
    const heroes = placed.map((p, i) => {
        const kind = kinds[i] || 'sight';
        const hb = makeBatch(THREE);
        const height = buildHero(THREE, P, hb, kind);
        const g = track(hb.build());
        const mesh = new THREE.Mesh(g, heroMat);
        mesh.position.set(p.x, 0.12, p.z);
        mesh.rotation.y = Math.round(rand(-1, 1)) * 0.25;
        mesh.castShadow = !low;
        mesh.receiveShadow = !low;
        root.add(mesh);
        let wheel = null;
        if (kind === 'fun') {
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
        return { mesh, wheel, height: height + 0.12, kind };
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

    /* ---------- route 1 → 2 → … → n: glowing tube + ground glow + running dots ---------- */
    const routeObjs = {};
    if (route.length >= 2) {
        const pts3 = route.map((p) => new THREE.Vector3(p[0], 0.2, p[1]));
        const curve = new THREE.CatmullRomCurve3(pts3, false, 'centripetal');
        const len = polylineLength(route);
        const segs = Math.min(900, Math.max(60, Math.round(len * 10)));
        const core = new THREE.Mesh(
            track(new THREE.TubeGeometry(curve, segs, 0.06, 6, false)),
            track(new THREE.MeshBasicMaterial({ color: 0xfffbe6 })),
        );
        const glowMat = track(new THREE.MeshBasicMaterial({ color: 0x3fe0ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
        const glow = new THREE.Mesh(track(new THREE.TubeGeometry(curve, segs, 0.18, 8, false)), glowMat);
        const stripe = track(stripeTexture(THREE));
        const groundMat = track(new THREE.MeshBasicMaterial({ map: stripe, color: 0x2fd8ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
        const groundGlow = new THREE.Mesh(track(ribbonGeometry(THREE, route, 1.1, 0.075)), groundMat);
        groundGlow.renderOrder = 2;
        glow.renderOrder = 3;
        root.add(core, glow, groundGlow);

        const sampler = makePolylineSampler(route);
        const dotCount = Math.max(10, Math.min(low ? 40 : 80, Math.round(len * 1.6)));
        const dotGeo = track(new THREE.IcosahedronGeometry(0.075, 1));
        const dotMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
        const dots = new THREE.InstancedMesh(dotGeo, dotMat, dotCount);
        const haloTex = track(radialTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'));
        const haloMat = track(new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        const halos = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(0.55, 0.55)), haloMat, dotCount);
        const cGold = new THREE.Color(0xffd54a);
        const cCyan = new THREE.Color(0x5ff2ff);
        for (let i = 0; i < dotCount; i += 1) {
            const cc = i % 3 === 0 ? cCyan : cGold;
            dots.setColorAt(i, cc);
            halos.setColorAt(i, cc);
        }
        dots.renderOrder = 4;
        halos.renderOrder = 5;
        dots.frustumCulled = false;
        halos.frustumCulled = false;
        root.add(dots, halos);
        Object.assign(routeObjs, { glowMat, groundMat, dots, halos, sampler, dotCount, haloTex });
    }

    /* ---------- glow rings + ground halo per chosen place, beam on the selected one ---------- */
    const cpCount = placed.length;
    const cp = {};
    if (cpCount) {
        const ringMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
        const rings = new THREE.InstancedMesh(track(new THREE.TorusGeometry(0.9, 0.055, 6, 40).rotateX(Math.PI / 2)), ringMat, cpCount * 2);
        const haloMat = track(new THREE.MeshBasicMaterial({ map: routeObjs.haloTex || track(radialTexture(THREE, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)')), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
        const halos = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), haloMat, cpCount);
        const beamTex = track(stripeTexture(THREE, true));
        const beamMat = track(new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        const beam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.75, 0.95, 3.2, 20, 1, true).translate(0, 1.6, 0)), beamMat);
        beam.visible = false;
        beam.renderOrder = 7;
        placed.forEach((p, i) => {
            const cc = new THREE.Color(STOP_KINDS[kinds[i]]?.glow || 0x5ff2ff);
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
                cp.beamMat.color.set(STOP_KINDS[kinds[i]]?.glow || 0x5ff2ff);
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
            boats.push({ sampler: rs, closed: false, u: rng(), dir: i % 2 ? 1 : -1, speed: rand(0.25, 0.4) / rs.total, offset: cfg.river.width > 2 ? (i % 2 ? 0.55 : -0.55) : 0, bob: rng() * 6 });
        }
    }
    if (cfg.sea) {
        const lanesSea = [2.2, 3.6, 5.0]
            .map((d) => clipX(terrain.shoreLine.map(([x, z]) => [x, z - d]), 0.5).filter(([, z]) => z > base.minZ + 0.7))
            .filter((l) => l.length > 3);
        for (let i = 0; i < (cfg.traffic?.boats || 3) && lanesSea.length; i += 1) {
            const ls = makePolylineSampler(lanesSea[i % lanesSea.length]);
            boats.push({ sampler: ls, closed: false, u: rng(), dir: i % 2 ? 1 : -1, speed: rand(0.18, 0.3) / ls.total, offset: 0, bob: rng() * 6, scale: 1.4 });
        }
    }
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
        boatMesh.setColorAt(i, new THREE.Color(pick([0xd8c4b0, 0xe8b4ad, 0xb7cde3, 0xf4ece0])));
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
    const cloudMat = track(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xfff6e8, emissiveIntensity: 0.35, transparent: true, opacity: 0.94 }));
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
        const size = rand(0.8, 1.35);
        for (let k = 0; k < puffsPer; k += 1) {
            puffs.push({ dx: (k - 2) * 0.55 * size + rand(-0.1, 0.1), dy: (k === 2 ? 0.35 : k % 2 ? 0.15 : 0) * size, dz: rand(-0.3, 0.3) * size, s: (k === 2 ? 1.35 : rand(0.8, 1.1)) * size });
        }
        const y = cfg.lowClouds && i % 2 ? rand(3.4, 4.4) : rand(5.2, 7.5);
        // under a heavy sky the clouds sink lower over the land and swell
        clouds.push({ x: rand(base.minX - 4, base.maxX + 4), y, yLow: rand(3.3, 4.8), z: rand(base.minZ + 1, base.maxZ - 1), speed: rand(0.18, 0.32), puffs, size, vis: i < fairClouds ? 1 : 0 });
    }
    const floor = [];
    for (let i = 0; i < lowCloudN; i += 1) {
        const a = (i / lowCloudN) * Math.PI * 2;
        floor.push({ x: Math.cos(a) * (base.maxX + 1.5), y: -base.thickness - rand(0.6, 1.4), z: Math.sin(a) * (base.maxZ + 1.0), s: rand(1.6, 2.4), ph: rng() * 6 });
    }
    cloudMesh.frustumCulled = false;
    cloudShadows.frustumCulled = false;
    root.add(cloudMesh, cloudShadows);

    /* ---------- mascot, flags, confetti, rain & lightning ---------- */
    const actors = createActors(THREE, {
        root, placed, route, terrain, cfg, low, track, statuses, kinds, mascotIndex, hiddenFlagIndex,
    });

    /** Real weather → how many clouds, how dark, rain, lightning. */
    const setWeather = (w) => {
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

        if (routeObjs.dots) {
            const { dots, halos, sampler, dotCount, glowMat, groundMat } = routeObjs;
            glowMat.opacity = 0.42 + Math.sin(t * 3.2) * 0.1;
            groundMat.opacity = 0.6 + Math.sin(t * 2.1 + 1) * 0.15;
            for (let i = 0; i < dotCount; i += 1) {
                const u = (i / dotCount + t * 0.035 * speedK) % 1;
                const p = sampler.at(u);
                const pulse = 0.75 + 0.35 * Math.sin(t * 6 + i * 1.7);
                dummy.position.set(p.x, 0.2 + Math.sin(t * 4 + i) * 0.02, p.z);
                dummy.quaternion.identity();
                dummy.scale.setScalar(pulse);
                dummy.updateMatrix();
                dots.setMatrixAt(i, dummy.matrix);
                dummy.quaternion.copy(camQ);
                dummy.scale.setScalar(pulse * 1.1);
                dummy.updateMatrix();
                halos.setMatrixAt(i, dummy.matrix);
            }
            dots.instanceMatrix.needsUpdate = true;
            halos.instanceMatrix.needsUpdate = true;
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
                hero.mesh.scale.setScalar(i === selected ? 1.12 : 1);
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
            let y = 0.05;
            if (cfg.river && terrain.inRiver(p.x, p.z, 1.0)) y = cfg.river.width > 2 ? 0.47 : 0.33;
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
        const span = base.maxX - base.minX + 10;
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
            cx = (((cx - (base.minX - 5)) % span) + span) % span + (base.minX - 5);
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

        if (waterMat) waterMat.emissiveIntensity = 0.13 + Math.sin(t * 1.3) * 0.05;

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
        get flash() { return actors.flash; },
        stats: { staticVerts: staticGeo ? staticGeo.getAttribute('position').count : 0 },
    };
}
