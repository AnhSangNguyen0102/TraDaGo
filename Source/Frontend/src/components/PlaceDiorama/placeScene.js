// Builds the 3D mini map ("diorama") of the streets around a place from real
// map features (placeData.js): a square slab of land with extruded buildings,
// roads, water, parks, tiny trees and traffic, and a glowing check-in pin at
// the place itself. 1 unit = 10 m. Static geometry is merged by material, so
// the whole board is a handful of draw calls.

export const BOARD_HALF = 20; // half the board side, in units (200 m)
const M = 10; // metres per unit

const ROAD_W = {
    motorway: 2.2, trunk: 2.0, primary: 1.7, secondary: 1.4, tertiary: 1.15,
    minor: 0.85, service: 0.55, track: 0.45, path: 0.32, raceway: 0.8,
};
const DRIVABLE = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor']);

/* ---------------- 2D helpers ---------------- */
const clipSegment = (a, b, h) => {
    // Liang–Barsky against the square [-h, h]²
    let t0 = 0;
    let t1 = 1;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const checks = [[-dx, a[0] + h], [dx, h - a[0]], [-dy, a[1] + h], [dy, h - a[1]]];
    for (const [p, q] of checks) {
        if (p === 0) { if (q < 0) return null; } else {
            const r = q / p;
            if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
        }
    }
    return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]];
};

/** Clip a polyline to the board, returning the pieces inside. */
const clipLine = (line, h) => {
    const out = [];
    let cur = null;
    for (let i = 0; i < line.length - 1; i += 1) {
        const seg = clipSegment(line[i], line[i + 1], h);
        if (!seg) { cur = null; continue; }
        if (!cur || Math.hypot(cur[cur.length - 1][0] - seg[0][0], cur[cur.length - 1][1] - seg[0][1]) > 1e-6) {
            cur = [seg[0]];
            out.push(cur);
        }
        cur.push(seg[1]);
    }
    return out.filter((l) => l.length > 1);
};

/** Sutherland–Hodgman clip of a ring to the board square. */
const clipRing = (ring, h) => {
    let pts = ring.slice(0, -1);
    const edges = [
        (p) => p[0] >= -h, (p) => p[0] <= h, (p) => p[1] >= -h, (p) => p[1] <= h,
    ];
    const cross = [
        (a, b) => { const t = (-h - a[0]) / (b[0] - a[0]); return [-h, a[1] + (b[1] - a[1]) * t]; },
        (a, b) => { const t = (h - a[0]) / (b[0] - a[0]); return [h, a[1] + (b[1] - a[1]) * t]; },
        (a, b) => { const t = (-h - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, -h]; },
        (a, b) => { const t = (h - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, h]; },
    ];
    for (let e = 0; e < 4 && pts.length; e += 1) {
        const inside = edges[e];
        const next = [];
        for (let i = 0; i < pts.length; i += 1) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            const ia = inside(a);
            const ib = inside(b);
            if (ia) next.push(a);
            if (ia !== ib) next.push(cross[e](a, b));
        }
        pts = next;
    }
    return pts.length >= 3 ? pts : null;
};

const pointInRing = (p, ring) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const a = ring[i];
        const b = ring[j];
        if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
};

const lineLength = (l) => l.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);

const sampler = (line) => {
    const cum = [0];
    for (let i = 1; i < line.length; i += 1) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const total = cum[cum.length - 1] || 1;
    return {
        total,
        at(u) {
            const d = Math.max(0, Math.min(1, u)) * total;
            let k = 1;
            while (k < cum.length - 1 && cum[k] < d) k += 1;
            const a = line[k - 1];
            const b = line[k];
            const t = (d - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
            return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, heading: Math.atan2(b[0] - a[0], b[1] - a[1]) };
        },
    };
};

const mulberry = (seed) => () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---------------- geometry helpers ---------------- */
/** Concatenate non-indexed geometries with position/normal/color. */
const mergeGeometries = (THREE, geos) => {
    let n = 0;
    geos.forEach((g) => { n += g.getAttribute('position').count; });
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    let o = 0;
    geos.forEach((g) => {
        const c = g.getAttribute('position').count;
        pos.set(g.getAttribute('position').array, o * 3);
        nor.set(g.getAttribute('normal').array, o * 3);
        col.set(g.getAttribute('color').array, o * 3);
        o += c;
        g.dispose();
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return out;
};

const paint = (THREE, geo, fn) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const pos = g.getAttribute('position');
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
        fn(c, pos.getX(i), pos.getY(i), pos.getZ(i), i);
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
};

/** Flat ribbon along a polyline at height y. */
// Push a ground triangle wound counter-clockwise seen from above, so its face
// (and lit normal) always points up; mixed winding shows as grey z-fighting.
const pushUp = (pos, y, a, b, c) => {
    const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (cross > 0) pos.push(a[0], y, a[1], c[0], y, c[1], b[0], y, b[1]);
    else pos.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]);
};

const ribbon = (THREE, line, width, y) => {
    const pos = [];
    const half = width / 2;
    const side = (i) => {
        const p = line[i];
        const a = line[Math.max(0, i - 1)];
        const b = line[Math.min(line.length - 1, i + 1)];
        let dx = b[0] - a[0];
        let dz = b[1] - a[1];
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;
        return [[p[0] - dz * half, p[1] + dx * half], [p[0] + dz * half, p[1] - dx * half]];
    };
    for (let i = 0; i < line.length - 1; i += 1) {
        const [l0, r0] = side(i);
        const [l1, r1] = side(i + 1);
        pushUp(pos, y, l0, r0, l1);
        pushUp(pos, y, r0, r1, l1);
    }
    // round caps so joints and ends look smooth
    [line[0], line[line.length - 1]].forEach((p) => {
        const seg = 8;
        for (let k = 0; k < seg; k += 1) {
            const a0 = (k / seg) * Math.PI * 2;
            const a1 = ((k + 1) / seg) * Math.PI * 2;
            pushUp(pos, y, p, [p[0] + Math.cos(a1) * half, p[1] + Math.sin(a1) * half], [p[0] + Math.cos(a0) * half, p[1] + Math.sin(a0) * half]);
        }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    return g;
};

const flatPolygon = (THREE, rings, y) => {
    const shape = new THREE.Shape(rings[0].map(([x, z]) => new THREE.Vector2(x, -z)));
    rings.slice(1).forEach((h) => shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))));
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    g.translate(0, y, 0);
    return g;
};

const glowTexture = (THREE, inner, outer) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, inner);
    gr.addColorStop(1, outer);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
};

/**
 * @param data   features from loadPlaceFeatures (metres) or null (no data: plain board)
 * @param pal    palette from palettes.js
 * @param opts   { low, reduced, user: [x, z] metres | null }
 */
export function buildPlaceScene(THREE, data, pal, opts = {}) {
    const { low = false, reduced = false } = opts;
    const H = BOARD_HALF;
    const rng = mulberry(1337);
    const disposables = [];
    const track = (x) => { disposables.push(x); return x; };
    const root = new THREE.Group();
    const sc = (pts) => pts.map(([x, z]) => [x / M, z / M]);
    const col = new THREE.Color();

    /* ---------- board slab ---------- */
    const r = 1.4;
    const s = new THREE.Shape();
    s.moveTo(-H + r, -H);
    s.lineTo(H - r, -H);
    s.quadraticCurveTo(H, -H, H, -H + r);
    s.lineTo(H, H - r);
    s.quadraticCurveTo(H, H, H - r, H);
    s.lineTo(-H + r, H);
    s.quadraticCurveTo(-H, H, -H, H - r);
    s.lineTo(-H, -H + r);
    s.quadraticCurveTo(-H, -H, -H + r, -H);
    const top = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false, curveSegments: 6 });
    top.rotateX(-Math.PI / 2);
    top.translate(0, -0.35, 0);
    const base = new THREE.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: false, curveSegments: 6 });
    base.rotateX(-Math.PI / 2);
    base.translate(0, -2.25, 0);
    const slab = mergeGeometries(THREE, [
        paint(THREE, top, (c, x, y) => c.set(y > -0.01 ? pal.ground : pal.groundSide)),
        paint(THREE, base, (c, x, y) => {
            const band = Math.floor((-y - 0.35) / 0.48) % 2;
            c.set(pal.soil).offsetHSL(0, 0, band ? -0.04 : 0);
        }),
    ]);
    const lambert = track(new THREE.MeshLambertMaterial({ vertexColors: true }));
    const slabMesh = new THREE.Mesh(track(slab), lambert);
    slabMesh.receiveShadow = !low;
    root.add(slabMesh);

    const statics = []; // flat things on the ground (merged into one mesh)
    const shadowCasters = [];

    if (data) {
        /* ---------- green & water ---------- */
        const greenRings = [];
        data.green.forEach((poly) => {
            const outer = clipRing(sc(poly[0]), H - 0.05);
            if (!outer) return;
            greenRings.push(outer);
            statics.push(paint(THREE, flatPolygon(THREE, [[...outer, outer[0]]], 0.02), (c) => c.set(pal.grass)));
        });
        data.water.forEach((poly) => {
            const outer = clipRing(sc(poly[0]), H - 0.05);
            if (!outer) return;
            statics.push(paint(THREE, flatPolygon(THREE, [[...outer, outer[0]]], 0.035), (c) => c.set(pal.water)));
        });
        data.waterways.forEach((line) => {
            clipLine(sc(line), H - 0.1).forEach((l) => statics.push(paint(THREE, ribbon(THREE, l, 0.6, 0.04), (c) => c.set(pal.water))));
        });

        /* ---------- roads ---------- */
        const lanes = [];
        const roadLines = [];
        data.roads.forEach((rd) => {
            const w = ROAD_W[rd.cls] || 0.6;
            const isPath = rd.cls === 'path' || rd.cls === 'track';
            clipLine(sc(rd.line), H - 0.1).forEach((l) => {
                if (lineLength(l) < 0.2) return;
                // layers sit a few cm apart so they never z-fight at map distance
                const y = isPath ? 0.065 : 0.075 + (w > 1 ? 0.015 : 0);
                if (!isPath) statics.push(paint(THREE, ribbon(THREE, l, w + 0.22, 0.055), (c) => c.set(pal.curb)));
                statics.push(paint(THREE, ribbon(THREE, l, w, y), (c) => c.set(isPath ? pal.path : pal.road)));
                if (w >= 1.4 && !isPath) {
                    // centre line in dashes
                    const smp = sampler(l);
                    for (let d = 0.4; d < smp.total - 0.4; d += 1.0) {
                        const a = smp.at(d / smp.total);
                        const b = smp.at(Math.min(1, (d + 0.45) / smp.total));
                        statics.push(paint(THREE, ribbon(THREE, [[a.x, a.z], [b.x, b.z]], 0.07, y + 0.012), (c) => c.set(pal.marking)));
                    }
                }
                if (DRIVABLE.has(rd.cls) && lineLength(l) > 3) lanes.push({ line: l, w });
                if (!isPath) roadLines.push({ line: l, w, cls: rd.cls });
            });
        });

        /* ---------- buildings ---------- */
        const footprints = [];
        const walls = [];
        data.buildings.forEach((b) => {
            const outer = sc(b.rings[0]);
            if (outer.some(([x, z]) => Math.abs(x) > H - 0.15 || Math.abs(z) > H - 0.15)) return;
            const holes = b.rings.slice(1).map(sc);
            const shape = new THREE.Shape(outer.map(([x, z]) => new THREE.Vector2(x, -z)));
            holes.forEach((h) => shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))));
            const minH = b.minHeight / M;
            const h = Math.max(0.55, Math.min(12, (b.height / M) * 1.15) - minH);
            let geo;
            try {
                geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 1 });
            } catch (_) { return; }
            geo.rotateX(-Math.PI / 2);
            geo.translate(0, minH, 0);
            const wall = new THREE.Color(pal.walls[Math.floor(rng() * pal.walls.length)]);
            const roof = new THREE.Color(pal.roofs[Math.floor(rng() * pal.roofs.length)]);
            const top = minH + h;
            walls.push(paint(THREE, geo, (c, x, y, z, i) => {
                const isCap = Math.abs(geo.getAttribute('normal').getY(i)) > 0.5;
                if (isCap) c.copy(roof);
                else c.copy(wall).multiplyScalar(0.72 + 0.28 * Math.min(1, (y - minH) / Math.max(0.6, top - minH)));
            }));
            footprints.push({ ring: outer, minX: Math.min(...outer.map((p) => p[0])), maxX: Math.max(...outer.map((p) => p[0])), minZ: Math.min(...outer.map((p) => p[1])), maxZ: Math.max(...outer.map((p) => p[1])) });
        });
        if (walls.length) {
            const mesh = new THREE.Mesh(track(mergeGeometries(THREE, walls)), lambert);
            mesh.castShadow = !low;
            mesh.receiveShadow = !low;
            shadowCasters.push(mesh);
            root.add(mesh);
        }
        const inBuilding = (x, z, pad = 0.2) => footprints.some((f) => x > f.minX - pad && x < f.maxX + pad && z > f.minZ - pad && z < f.maxZ + pad
            && (pad > 0 ? true : pointInRing([x, z], f.ring)));

        /* ---------- trees: parks plus a few along the streets ---------- */
        const trees = [];
        const maxTrees = low ? 120 : 260;
        greenRings.forEach((ring) => {
            const xs = ring.map((p) => p[0]);
            const zs = ring.map((p) => p[1]);
            const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
            const n = Math.min(60, Math.ceil(((x1 - x0) * (z1 - z0)) / 2.2));
            for (let k = 0; k < n * 3 && trees.length < maxTrees; k += 1) {
                const p = [x0 + rng() * (x1 - x0), z0 + rng() * (z1 - z0)];
                if (pointInRing(p, ring) && !inBuilding(p[0], p[1], 0.3)) trees.push({ x: p[0], z: p[1], s: 0.7 + rng() * 0.6 });
            }
        });
        roadLines.filter((rl) => rl.w >= 0.85).forEach((rl) => {
            const smp = sampler(rl.line);
            for (let d = 1; d < smp.total && trees.length < maxTrees; d += 2.6 + rng() * 1.5) {
                const p = smp.at(d / smp.total);
                const side = rng() < 0.5 ? -1 : 1;
                const off = rl.w / 2 + 0.38;
                const x = p.x + Math.cos(p.heading) * off * side;
                const z = p.z - Math.sin(p.heading) * off * side;
                if (Math.abs(x) < H - 0.4 && Math.abs(z) < H - 0.4 && !inBuilding(x, z, 0.25) && Math.hypot(x, z) > 1.2) trees.push({ x, z, s: 0.55 + rng() * 0.3 });
            }
        });
        if (trees.length) {
            const crown = track(new THREE.IcosahedronGeometry(0.42, 0).translate(0, 0.78, 0));
            const trunk = track(new THREE.CylinderGeometry(0.06, 0.08, 0.45, 5).translate(0, 0.22, 0));
            const crownMat = track(new THREE.MeshLambertMaterial({ flatShading: true }));
            const trunkMat = track(new THREE.MeshLambertMaterial({ color: pal.trunk }));
            const crowns = new THREE.InstancedMesh(crown, crownMat, trees.length);
            const trunks = new THREE.InstancedMesh(trunk, trunkMat, trees.length);
            const d = new THREE.Object3D();
            trees.forEach((t, i) => {
                d.position.set(t.x, 0, t.z);
                d.rotation.y = rng() * 6;
                d.scale.setScalar(t.s);
                d.updateMatrix();
                crowns.setMatrixAt(i, d.matrix);
                trunks.setMatrixAt(i, d.matrix);
                crowns.setColorAt(i, col.set(pal.trees[i % pal.trees.length]));
            });
            crowns.castShadow = !low;
            root.add(crowns, trunks);
        }

        /* ---------- traffic ---------- */
        if (lanes.length) {
            const count = Math.min(low ? 18 : 34, lanes.length * 4);
            const carGeo = track(new THREE.BoxGeometry(0.22, 0.13, 0.42).translate(0, 0.1, 0));
            const bikeGeo = track(new THREE.BoxGeometry(0.08, 0.16, 0.22).translate(0, 0.1, 0));
            const vMat = track(new THREE.MeshLambertMaterial());
            const cars = new THREE.InstancedMesh(carGeo, vMat, count);
            const bikes = new THREE.InstancedMesh(bikeGeo, vMat, count * 2);
            const movers = [];
            for (let i = 0; i < count; i += 1) {
                const lane = lanes[i % lanes.length];
                movers.push({ kind: 'car', i, smp: sampler(lane.line), u: rng(), dir: rng() < 0.5 ? 1 : -1, w: lane.w, v: 0.5 + rng() * 0.4 });
                cars.setColorAt(i, col.set(pal.cars[i % pal.cars.length]));
            }
            for (let i = 0; i < count * 2; i += 1) {
                const lane = lanes[(i * 7) % lanes.length];
                movers.push({ kind: 'bike', i, smp: sampler(lane.line), u: rng(), dir: rng() < 0.5 ? 1 : -1, w: lane.w, v: 0.7 + rng() * 0.5 });
                bikes.setColorAt(i, col.set(pal.cars[(i + 3) % pal.cars.length]));
            }
            cars.frustumCulled = false;
            bikes.frustumCulled = false;
            root.add(cars, bikes);
            root.userData.traffic = { cars, bikes, movers };
        }
    }

    if (statics.length) {
        const flat = new THREE.Mesh(track(mergeGeometries(THREE, statics)), track(new THREE.MeshLambertMaterial({
            vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
        })));
        flat.receiveShadow = !low;
        root.add(flat);
    }

    /* ---------- glowing check-in pin at the place ---------- */
    const pin = new THREE.Group();
    const glowTex = track(glowTexture(THREE, pal.pinGlowInner, 'rgba(255,255,255,0)'));
    const disc = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
        track(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    disc.position.y = 0.12;
    disc.scale.setScalar(4.2);
    const ringGeo = track(new THREE.RingGeometry(0.9, 1.0, 40).rotateX(-Math.PI / 2));
    const ringMat = track(new THREE.MeshBasicMaterial({ color: pal.pinGlow, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    const rings = [0, 1].map(() => { const m = new THREE.Mesh(ringGeo, ringMat.clone()); track(m.material); m.position.y = 0.13; return m; });
    const beamMat = track(new THREE.MeshBasicMaterial({ color: pal.pinGlow, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    const beam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.35, 0.75, 6, 24, 1, true).translate(0, 3, 0)), beamMat);
    const pinMat = track(new THREE.MeshStandardMaterial({ color: pal.pin, emissive: pal.pin, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.2 }));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: pal.pinRim, emissive: pal.pinRim, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.75 }));
    const head = new THREE.Group();
    const sphere = new THREE.Mesh(track(new THREE.SphereGeometry(0.62, 28, 20)), pinMat);
    sphere.position.y = 2.35;
    const tip = new THREE.Mesh(track(new THREE.ConeGeometry(0.45, 1.25, 28).rotateX(Math.PI)), pinMat);
    tip.position.y = 1.55;
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.64, 0.08, 10, 36)), goldMat);
    rim.position.y = 2.35;
    const jewel = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 18, 14)), track(new THREE.MeshBasicMaterial({ color: 0xffffff })));
    jewel.position.set(0, 2.42, 0.48);
    jewel.scale.set(1, 1, 0.5);
    head.add(sphere, tip, rim, jewel);
    [sphere, tip].forEach((m) => { m.castShadow = !low; });
    const light = new THREE.PointLight(pal.pinGlow, low ? 0 : 6, 7, 1.6);
    light.position.y = 1.6;
    pin.add(disc, ...rings, beam, head, light);
    root.add(pin);

    /* ---------- the player, when nearby ---------- */
    let user = null;
    if (opts.user) {
        const [ux, uz] = [opts.user[0] / M, opts.user[1] / M];
        if (Math.abs(ux) < H - 0.5 && Math.abs(uz) < H - 0.5) {
            user = new THREE.Group();
            const uMat = track(new THREE.MeshStandardMaterial({ color: pal.user, emissive: pal.user, emissiveIntensity: 0.5 }));
            const body = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.22, 0.35, 6, 12).translate(0, 0.42, 0)), uMat);
            const halo = new THREE.Mesh(track(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2)),
                track(new THREE.MeshBasicMaterial({ map: track(glowTexture(THREE, 'rgba(80,160,255,0.9)', 'rgba(80,160,255,0)')), transparent: true, depthWrite: false })));
            halo.position.y = 0.12;
            user.add(body, halo);
            user.position.set(ux, 0, uz);
            root.add(user);
        }
    }

    /* ---------- animation ---------- */
    const d = new THREE.Object3D();
    const update = (t, dt) => {
        const k = reduced ? 0 : 1;
        head.position.y = Math.sin(t * 2.4) * 0.16 * k;
        head.rotation.y = t * 0.9 * k;
        disc.scale.setScalar(4.2 + Math.sin(t * 3) * 0.35 * k);
        rings.forEach((m, i) => {
            const ph = reduced ? 0.4 + i * 0.3 : ((t * 0.55) + i * 0.5) % 1;
            m.scale.setScalar(0.6 + ph * 2.6);
            m.material.opacity = (1 - ph) * 0.75;
        });
        beamMat.opacity = 0.18 + Math.sin(t * 2) * 0.06 * k;
        if (user) user.children[0].position.y = Math.abs(Math.sin(t * 3)) * 0.08 * k;

        const tr = root.userData.traffic;
        if (tr && !reduced) {
            tr.movers.forEach((m) => {
                m.u += (m.v * m.dir * dt) / m.smp.total;
                if (m.u > 1) m.u -= 1;
                if (m.u < 0) m.u += 1;
                const p = m.smp.at(m.u);
                const head2 = p.heading + (m.dir < 0 ? Math.PI : 0);
                const off = m.w * (m.kind === 'bike' ? 0.36 : 0.22);
                d.position.set(p.x + Math.cos(head2) * off, 0.09, p.z - Math.sin(head2) * off);
                d.rotation.set(0, head2, 0);
                const fade = Math.min(1, Math.min(m.u, 1 - m.u) / 0.04);
                d.scale.setScalar(Math.max(0.001, fade));
                d.updateMatrix();
                (m.kind === 'car' ? tr.cars : tr.bikes).setMatrixAt(m.i, d.matrix);
            });
            tr.cars.instanceMatrix.needsUpdate = true;
            tr.bikes.instanceMatrix.needsUpdate = true;
        } else if (tr && !tr.placed) {
            tr.placed = true;
            tr.movers.forEach((m) => {
                const p = m.smp.at(m.u);
                d.position.set(p.x, 0.09, p.z);
                d.rotation.set(0, p.heading, 0);
                d.scale.setScalar(1);
                d.updateMatrix();
                (m.kind === 'car' ? tr.cars : tr.bikes).setMatrixAt(m.i, d.matrix);
            });
            tr.cars.instanceMatrix.needsUpdate = true;
            tr.bikes.instanceMatrix.needsUpdate = true;
        }
    };

    return {
        root,
        update,
        pinTop: new THREE.Vector3(0, 3.2, 0),
        userPos: user ? user.position : null,
        dispose: () => disposables.forEach((x) => x && x.dispose && x.dispose()),
    };
}
