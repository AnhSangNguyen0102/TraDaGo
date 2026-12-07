// Pure 2D layout helpers for the city diorama (no three.js here).
// Works in the diorama's ground plane: points are [x, z].

export const mulberry32 = (seed) => {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

export const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Centripetal-free uniform Catmull–Rom sampling of a 2D polyline. */
export const sampleCatmull = (pts, perSegment = 16) => {
    const out = [];
    const n = pts.length;
    if (n < 2) return pts.slice();
    for (let i = 0; i < n - 1; i += 1) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(n - 1, i + 2)];
        for (let s = 0; s < perSegment; s += 1) {
            const t = s / perSegment;
            const t2 = t * t;
            const t3 = t2 * t;
            const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
            out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
        }
    }
    out.push(pts[n - 1].slice());
    return out;
};

/** Distance from p to a polyline, plus the closest segment's tangent. */
export const polylineDistance = (p, line) => {
    let best = Infinity;
    for (let i = 0; i < line.length - 1; i += 1) {
        const a = line[i];
        const b = line[i + 1];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const len2 = dx * dx + dz * dz || 1e-9;
        let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len2;
        t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(p[0] - (a[0] + dx * t), p[1] - (a[1] + dz * t));
        if (d < best) best = d;
    }
    return best;
};

export const polylineLength = (line) => {
    let len = 0;
    for (let i = 0; i < line.length - 1; i += 1) len += dist2(line[i], line[i + 1]);
    return len;
};

/** Point + heading at arc-length fraction u (0..1) of a polyline with cumulative lengths. */
export const makePolylineSampler = (line, closed = false) => {
    const pts = closed ? [...line, line[0]] : line;
    const cum = [0];
    for (let i = 1; i < pts.length; i += 1) cum.push(cum[i - 1] + dist2(pts[i - 1], pts[i]));
    const total = cum[cum.length - 1] || 1;
    return {
        total,
        at(u) {
            let d = (closed ? ((u % 1) + 1) % 1 : Math.max(0, Math.min(1, u))) * total;
            let lo = 0;
            let hi = cum.length - 1;
            while (hi - lo > 1) {
                const mid = (lo + hi) >> 1;
                if (cum[mid] <= d) lo = mid; else hi = mid;
            }
            const seg = cum[hi] - cum[lo] || 1e-9;
            const t = (d - cum[lo]) / seg;
            const a = pts[lo];
            const b = pts[hi];
            return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, heading: Math.atan2(b[0] - a[0], b[1] - a[1]) };
        },
    };
};

/** Clip a polyline that runs left→right to minX..maxX, adding the exact edge points. */
export const clipLineX = (line, minX, maxX) => {
    const out = [];
    for (let i = 0; i < line.length; i += 1) {
        const p = line[i];
        const inside = p[0] >= minX && p[0] <= maxX;
        if (i > 0) {
            const a = line[i - 1];
            [minX, maxX].forEach((edge) => {
                if ((a[0] - edge) * (p[0] - edge) < 0) {
                    const t = (edge - a[0]) / (p[0] - a[0]);
                    out.push([edge, a[1] + (p[1] - a[1]) * t]);
                }
            });
        }
        if (inside) out.push(p.slice());
    }
    return out;
};

/**
 * Geometry queries for a scene config: lake, river, sea, mountains, roads, base.
 * Everything that places objects goes through this so nothing overlaps water or streets.
 */
export const makeTerrain = (cfg) => {
    const { base, lake, river, roads, sea } = cfg;
    const mountains = cfg.mountains || [];
    // the river ends flush with the sides of the land block
    const riverLine = river ? clipLineX(sampleCatmull(river.points, 18), base.minX, base.maxX) : [];
    const shoreLine = sea ? clipLineX(sampleCatmull(sea.shore, 14), base.minX, base.maxX) : [];
    const shoreZ = (x) => {
        if (!sea) return -Infinity;
        for (let i = 0; i < shoreLine.length - 1; i += 1) {
            const a = shoreLine[i];
            const b = shoreLine[i + 1];
            if (x >= a[0] && x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / ((b[0] - a[0]) || 1);
        }
        return x < shoreLine[0][0] ? shoreLine[0][1] : shoreLine[shoreLine.length - 1][1];
    };
    const inSea = (x, z, pad = 0) => !!sea && z < shoreZ(x) + pad;
    const shoreRoadLine = sea && sea.shoreRoad
        ? shoreLine.map(([x, z]) => [x, z + sea.shoreRoad]).filter(([x]) => x > base.minX + 0.4 && x < base.maxX - 0.4)
        : null;
    const mountainAt = (x, z, pad = 0) => mountains.some((m) => Math.hypot(x - m.at[0], z - m.at[1]) < m.r + pad);
    const riverHalf = river ? river.width / 2 : 0;

    const lakeNorm = (x, z, pad = 0) => {
        if (!lake) return Infinity;
        const dx = (x - lake.center[0]) / (lake.rx + pad);
        const dz = (z - lake.center[1]) / (lake.rz + pad);
        return Math.sqrt(dx * dx + dz * dz);
    };
    const inLake = (x, z, pad = 0) => lakeNorm(x, z, pad) < 1;
    const riverDist = (x, z) => (river ? polylineDistance([x, z], riverLine) : Infinity);
    const inRiver = (x, z, pad = 0) => riverDist(x, z) < riverHalf + pad;

    const RING_PAD = 1.3; // centre line of the lakeside ring road
    const ringPoint = (angle, pad = RING_PAD) => [
        lake.center[0] + Math.cos(angle) * (lake.rx + pad),
        lake.center[1] + Math.sin(angle) * (lake.rz + pad),
    ];
    const ringAngle = (x, z) => Math.atan2((z - lake.center[1]) / lake.rz, (x - lake.center[0]) / lake.rx);

    /** z of the river centre line at a given x (for bridges). */
    const riverZAt = (x) => {
        let best = null;
        riverLine.forEach((p) => {
            if (!best || Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p;
        });
        return best ? best[1] : null;
    };

    const roadW = roads ? roads.width : 0.6;
    const roadValid = (x, z) => !inLake(x, z, RING_PAD - 0.05) && !inRiver(x, z, 0.35)
        && !inSea(x, z, (sea && sea.shoreRoad ? sea.shoreRoad : 0) + 0.45) && !mountainAt(x, z, 0.3);
    const onRoad = (x, z, pad = 0) => {
        if (!roads) return false;
        const half = roadW / 2 + pad;
        for (const rz of roads.alongX) if (Math.abs(z - rz) < half && roadValid(x, rz)) return true;
        for (const rx of roads.alongZ) if (Math.abs(x - rx) < half && roadValid(rx, z)) return true;
        if (shoreRoadLine && polylineDistance([x, z], shoreRoadLine) < half) return true;
        if (lake && lake.ringRoad) {
            const n = lakeNorm(x, z, RING_PAD);
            const avgR = (lake.rx + lake.rz) / 2 + RING_PAD;
            if (Math.abs(n - 1) * avgR < half) return true;
        }
        return false;
    };

    const insideBase = (x, z, margin = 0) => (
        x > base.minX + margin && x < base.maxX - margin && z > base.minZ + margin && z < base.maxZ - margin
    );

    return {
        cfg, riverLine, riverHalf, RING_PAD, roadW, shoreLine, shoreRoadLine, mountains,
        lakeNorm, inLake, riverDist, inRiver, ringPoint, ringAngle, riverZAt, onRoad, insideBase, roadValid,
        inSea, shoreZ, mountainAt,
        inWater: (x, z, pad = 0) => inLake(x, z, pad) || inRiver(x, z, pad) || inSea(x, z, pad),
    };
};

const KM_PER_DEG_LAT = 110.57;

const terrainFar = (cfg) => Math.max(...cfg.river.points.map((p) => p[1])) + cfg.river.width / 2 + 1.2;

/**
 * Place each stop on the diorama, keeping real relative geography around the
 * city anchor but compressing distance so near and far stops both fit.
 * Returns [{ stop, x, z }] in stop order.
 */
export const placeStops = (stops, anchor, terrain) => {
    const { cfg } = terrain;
    const { base } = cfg;
    const lakeR = cfg.lake ? Math.max(cfg.lake.rx, cfg.lake.rz) : 0;
    const rMin = cfg.lake ? lakeR + 1.6 : 1.5;
    const rMaxX = Math.min(-base.minX, base.maxX) - 1.3;
    const zNear = base.maxZ - 1.6;
    const zFar = cfg.river ? terrainFar(cfg) : base.minZ + 1.6; // stay on the near bank

    const kmLng = anchor ? KM_PER_DEG_LAT * Math.cos((anchor.lat * Math.PI) / 180) : KM_PER_DEG_LAT;
    const offsets = stops.map((s) => {
        const lat = Number(s.latitude);
        const lng = Number(s.longitude);
        if (!anchor || !Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
        const north = (lat - anchor.lat) * KM_PER_DEG_LAT;
        const east = (lng - anchor.lng) * kmLng;
        // world: +x = south, -z = east
        return { x: -north, z: -east, d: Math.hypot(north, east) };
    });
    const dMax = Math.max(2.5, ...offsets.filter(Boolean).map((o) => o.d));

    const placed = stops.map((stop, i) => {
        const o = offsets[i];
        let x;
        let z;
        if (o && o.d > 0.05) {
            // elliptical rings around the lake: nearest stops hug the shore,
            // the farthest reach the edge of the diorama
            const f = Math.sqrt(o.d / dMax);
            // biomes may stretch the spread (a coast runs north–south, i.e. along x)
            const [sx, sz] = cfg.spread || [1, 1];
            const rx = ((cfg.lake ? cfg.lake.rx + 1.6 : rMin) + f * 3.6) * sx;
            const rz = ((cfg.lake ? cfg.lake.rz + 1.6 : rMin) + f * 6.2) * sz;
            x = (o.x / o.d) * rx;
            z = (o.z / o.d) * rz;
        } else {
            // no coordinates (or right at the anchor): spread around the centre
            const angle = (i / Math.max(1, stops.length)) * Math.PI * 2 + 0.6;
            x = Math.cos(angle) * rMin;
            z = Math.sin(angle) * rMin * 1.1;
        }
        const c = cfg.lake ? cfg.lake.center : cfg.center || [0, 0];
        x += c[0];
        z += c[1];
        return { stop, x, z };
    });

    const clampIn = (p) => {
        p.x = Math.max(-rMaxX, Math.min(rMaxX, p.x));
        p.z = Math.max(zFar, Math.min(zNear, p.z));
    };

    // relax: push out of water and away from each other
    const minSep = stops.length > 8 ? 1.9 : 2.3;
    for (let iter = 0; iter < 60; iter += 1) {
        placed.forEach((p) => {
            if (cfg.lake && terrain.inLake(p.x, p.z, 0.9)) {
                const a = terrain.ringAngle(p.x, p.z);
                const q = terrain.ringPoint(a, 1.0);
                p.x += (q[0] - p.x) * 0.5;
                p.z += (q[1] - p.z) * 0.5;
            }
            if (terrain.inRiver(p.x, p.z, 0.8)) p.z += 0.4;
            if (terrain.inSea(p.x, p.z, 2.4)) p.z += 0.4;
            terrain.mountains.forEach((m) => {
                const dx = p.x - m.at[0];
                const dz = p.z - m.at[1];
                const d = Math.hypot(dx, dz) || 1;
                if (d < m.r + 1.0) { p.x += (dx / d) * 0.4; p.z += (dz / d) * 0.4; }
            });
            clampIn(p);
        });
        for (let a = 0; a < placed.length; a += 1) {
            for (let b = a + 1; b < placed.length; b += 1) {
                const pa = placed[a];
                const pb = placed[b];
                let dx = pb.x - pa.x;
                let dz = pb.z - pa.z;
                let d = Math.hypot(dx, dz);
                if (d < minSep) {
                    if (d < 1e-4) {
                        dx = Math.cos(a + b);
                        dz = Math.sin(a + b);
                        d = 1;
                    }
                    const push = (minSep - d) / 2;
                    pa.x -= (dx / d) * push;
                    pa.z -= (dz / d) * push;
                    pb.x += (dx / d) * push;
                    pb.z += (dz / d) * push;
                }
            }
        }
    }
    placed.forEach(clampIn);
    return placed;
};

/** Count how many samples of a polyline fall into the lake (with pad). */
const lakeHits = (line, terrain, pad, any = false) => {
    if (!terrain.cfg.lake && !any) return 0;
    let hits = 0;
    for (let i = 0; i < line.length - 1; i += 1) {
        const a = line[i];
        const b = line[i + 1];
        const steps = Math.max(2, Math.ceil(dist2(a, b) / 0.25));
        for (let s = 0; s <= steps; s += 1) {
            const t = s / steps;
            const x = a[0] + (b[0] - a[0]) * t;
            const z = a[1] + (b[1] - a[1]) * t;
            if (any ? terrain.inSea(x, z, 1.0) || terrain.inRiver(x, z, 0.3) : terrain.inLake(x, z, pad)) hits += 1;
        }
    }
    return hits;
};

/** Street-like leg from a to b: an L along the grid, or around the lake ring. */
const legBetween = (a, b, terrain) => {
    const viaX = [a, [b[0], a[1]], b];
    const viaZ = [a, [a[0], b[1]], b];
    const hx = lakeHits(viaX, terrain, 0.6);
    const hz = lakeHits(viaZ, terrain, 0.6);
    if (hx === 0 || hz === 0) {
        if (hx === 0 && hz === 0) {
            // prefer the leg that stays on land (sea / river), then the longer-first one
            const wx = lakeHits(viaX, terrain, 0, true);
            const wz = lakeHits(viaZ, terrain, 0, true);
            if (wx !== wz) return wx < wz ? viaX : viaZ;
            return Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? viaX : viaZ;
        }
        return hx === 0 ? viaX : viaZ;
    }
    // detour along the lakeside ring road
    const pad = terrain.RING_PAD;
    let a0 = terrain.ringAngle(a[0], a[1]);
    let a1 = terrain.ringAngle(b[0], b[1]);
    let delta = a1 - a0;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    const steps = Math.max(3, Math.ceil(Math.abs(delta) / 0.25));
    const ring = [];
    for (let s = 0; s <= steps; s += 1) ring.push(terrain.ringPoint(a0 + (delta * s) / steps, pad));
    return [a, ...ring, b];
};

/** Build a smooth, street-following route through the placed checkpoints. */
export const buildRoute = (placed, terrain) => {
    if (placed.length < 2) return placed.map((p) => [p.x, p.z]);
    let poly = [[placed[0].x, placed[0].z]];
    for (let i = 0; i < placed.length - 1; i += 1) {
        const leg = legBetween([placed[i].x, placed[i].z], [placed[i + 1].x, placed[i + 1].z], terrain);
        poly = poly.concat(leg.slice(1));
    }
    // drop near-duplicates
    const clean = [poly[0]];
    poly.forEach((p) => { if (dist2(p, clean[clean.length - 1]) > 0.05) clean.push(p); });

    // round the corners, then densify long legs so the spline stays street-straight
    const rounded = [clean[0]];
    for (let i = 1; i < clean.length - 1; i += 1) {
        const p = clean[i - 1];
        const c = clean[i];
        const n = clean[i + 1];
        const dp = dist2(p, c);
        const dn = dist2(c, n);
        const rp = Math.min(0.8, dp / 2.2);
        const rn = Math.min(0.8, dn / 2.2);
        rounded.push([c[0] + ((p[0] - c[0]) / dp) * rp, c[1] + ((p[1] - c[1]) / dp) * rp]);
        rounded.push([c[0] + ((n[0] - c[0]) / dn) * rn, c[1] + ((n[1] - c[1]) / dn) * rn]);
    }
    rounded.push(clean[clean.length - 1]);

    const dense = [rounded[0]];
    for (let i = 1; i < rounded.length; i += 1) {
        const a = rounded[i - 1];
        const b = rounded[i];
        const steps = Math.max(1, Math.floor(dist2(a, b) / 1.2));
        for (let s = 1; s <= steps; s += 1) dense.push([a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps]);
    }
    return sampleCatmull(dense, 6);
};
