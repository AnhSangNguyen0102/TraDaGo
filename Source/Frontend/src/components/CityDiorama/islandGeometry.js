// The round island itself: turf, rocky cliff, and the water that spills over its edge.
// Geometry only; colours are applied by the caller's batch.
import { rimRadius } from './layout';

export const CLIFF_BOTTOM = -1.75;

/** Cheap smooth noise in 0..1 for painterly ground patches. */
export const patchNoise = (x, z) => (
    0.5 + 0.25 * Math.sin(x * 0.83 + 1.3 * Math.sin(z * 0.47)) + 0.25 * Math.sin(z * 0.71 + 1.7 * Math.cos(x * 0.39))
);

const toGeometry = (THREE, positions, uvs) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    if (uvs) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    return g;
};

/** Pull every vertex that hangs over the edge back onto the rim. */
export const clampToRim = (g, R, inset = 0) => {
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i += 1) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const d = Math.hypot(x, z);
        const max = rimRadius(R, Math.atan2(z, x)) - inset;
        if (d > max) {
            pos.setX(i, (x * max) / d);
            pos.setZ(i, (z * max) / d);
        }
    }
    pos.needsUpdate = true;
    return g;
};

/** Surface between concentric outlines: rings[k](angle) → [radius, y]. */
const ringSurface = (THREE, rings, segments) => {
    const positions = [];
    const at = (k, i) => {
        const a = (i / segments) * Math.PI * 2;
        const [r, y] = rings[k](a, i % segments);
        return [Math.cos(a) * r, y, Math.sin(a) * r];
    };
    for (let k = 0; k < rings.length - 1; k += 1) {
        for (let i = 0; i < segments; i += 1) {
            const a = at(k, i);
            const b = at(k, i + 1);
            const c = at(k + 1, i);
            const d = at(k + 1, i + 1);
            positions.push(...a, ...b, ...c, ...b, ...d, ...c);
        }
    }
    return toGeometry(THREE, positions);
};

/** Flat turf with enough vertices to carry colour patches. */
export const turfGeometry = (THREE, R, low) => {
    const steps = low ? 6 : 10;
    const rings = [];
    for (let k = 0; k <= steps; k += 1) rings.push((a) => [(rimRadius(R, a) * k) / steps, 0]);
    return ringSurface(THREE, rings, low ? 60 : 96);
};

/** Grass lip and a jagged cliff that narrows towards the compass plate. */
export const cliffGeometry = (THREE, R, low, rand) => {
    const segments = low ? 60 : 110;
    const jag = [0, 0.05, 0.16, 0.2, 0.26, 0.16].map((amount) => (
        Array.from({ length: segments }, () => (rand(0, 1) - 0.5) * 2 * amount)));
    const profile = [[1, 0], [0.998, -0.2], [0.972, -0.42], [0.984, -0.82], [0.945, -1.25], [0.925, CLIFF_BOTTOM]];
    return ringSurface(THREE, profile.map(([f, y], k) => (a, i) => [
        rimRadius(R, a) * f + jag[k][i],
        y + (k > 1 && k < profile.length - 1 ? jag[k][(i * 7) % segments] * 0.7 : 0),
    ]), segments);
};

/** Rectangle [x0, x1, z0, z1] cut to the island outline, as thin columns. */
export const rectOnIsland = (THREE, rect, R, y, inset) => {
    const [x0, x1, z0, z1] = rect;
    const positions = [];
    const columns = Math.max(2, Math.ceil((x1 - x0) / 0.35));
    const span = (x) => {
        const half = Math.sqrt(Math.max(0, (R * 0.975 - inset) ** 2 - x * x));
        return [Math.max(z0, -half), Math.min(z1, half)];
    };
    for (let i = 0; i < columns; i += 1) {
        const xa = x0 + ((x1 - x0) * i) / columns;
        const xb = x0 + ((x1 - x0) * (i + 1)) / columns;
        const [a0, a1] = span(xa);
        const [b0, b1] = span(xb);
        if (a1 <= a0 || b1 <= b0) continue;
        positions.push(xa, y, a0, xa, y, a1, xb, y, b0, xb, y, b0, xa, y, a1, xb, y, b1);
    }
    return positions.length ? toGeometry(THREE, positions) : null;
};

/** Sea surface from the shore line to the far rim. */
export const seaGeometry = (THREE, terrain, y) => {
    const { R, shoreZ } = terrain;
    const positions = [];
    const n = 90;
    const limit = R * 1.04;
    const row = (x) => {
        const far = -Math.sqrt(Math.max(0, limit * limit - x * x));
        return [far, Math.max(far, Math.min(shoreZ(x), -far))];
    };
    for (let i = 0; i < n; i += 1) {
        const xa = -limit + (2 * limit * i) / n;
        const xb = -limit + (2 * limit * (i + 1)) / n;
        const [a0, a1] = row(xa);
        const [b0, b1] = row(xb);
        positions.push(xa, y, a0, xa, y, a1, xb, y, b0, xb, y, b0, xa, y, a1, xb, y, b1);
    }
    return clampToRim(toGeometry(THREE, positions), R);
};

/** Sheet of water falling over the rim between two angles (a0 < a1, radians). */
export const waterfallGeometry = (THREE, R, a0, a1) => {
    const profile = [[1.0, 0.035, 0], [1.012, -0.1, 0.1], [1.02, -0.55, 0.38], [1.022, -1.1, 0.7], [1.034, CLIFF_BOTTOM + 0.04, 1]];
    const n = Math.max(2, Math.ceil((a1 - a0) / 0.05));
    const positions = [];
    const uvs = [];
    const at = (i, k) => {
        const a = a0 + ((a1 - a0) * i) / n;
        const r = rimRadius(R, a) * profile[k][0];
        return { p: [Math.cos(a) * r, profile[k][1], Math.sin(a) * r], t: [(a * R) / 1.6, 1 - profile[k][2]] };
    };
    for (let i = 0; i < n; i += 1) {
        for (let k = 0; k < profile.length - 1; k += 1) {
            const quad = [at(i, k), at(i + 1, k), at(i, k + 1), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
            quad.forEach((v) => { positions.push(...v.p); uvs.push(...v.t); });
        }
    }
    return toGeometry(THREE, positions, uvs);
};

/** Streaky water for the falls; scrolled by the caller. */
export const waterfallTexture = (THREE, rand) => {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = 'rgba(190, 232, 240, 0.62)';
    g.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 34; i += 1) {
        const x = rand(0, 64);
        const y = rand(0, 128);
        const h = rand(24, 80);
        g.fillStyle = `rgba(255, 255, 255, ${rand(0.25, 0.85).toFixed(2)})`;
        const w = rand(1, 3.4);
        g.fillRect(x, y, w, h);
        g.fillRect(x, y - 128, w, h); // wraps vertically
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
};
