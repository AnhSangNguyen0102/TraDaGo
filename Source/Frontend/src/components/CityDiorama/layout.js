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

/* ---------- the round island ---------- */

/** Rim radius at an angle: a circle with a slightly irregular, natural edge. */
export const rimRadius = (R, angle) => R * (1 + 0.014 * Math.sin(3 * angle + 0.7) + 0.01 * Math.sin(7 * angle + 2.1) + 0.006 * Math.sin(13 * angle));

/** Part of a polyline inside the rim, with exact points where it crosses the edge. */
export const clipToRim = (line, R, inset = 0) => {
    const room = (p) => rimRadius(R, Math.atan2(p[1], p[0])) - inset - Math.hypot(p[0], p[1]);
    const cross = (a, b) => {
        let lo = 0;
        let hi = 1;
        const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const startsInside = room(a) > 0;
        for (let k = 0; k < 24; k += 1) {
            const mid = (lo + hi) / 2;
            if ((room(at(mid)) > 0) === startsInside) lo = mid; else hi = mid;
        }
        return at((lo + hi) / 2);
    };
    const out = [];
    for (let i = 0; i < line.length; i += 1) {
        const inside = room(line[i]) > 0;
        if (i > 0 && inside !== (room(line[i - 1]) > 0)) out.push(cross(line[i - 1], line[i]));
        if (inside) out.push(line[i].slice());
    }
    return out;
};

/**
 * Geometry queries for a scene config: lake, river, canals, sea, mountains, roads, rim.
 * Everything that places objects goes through this so nothing overlaps water or streets.
 */
export const makeTerrain = (cfg) => {
    const { base, lake, river, roads, sea } = cfg;
    const { R } = base;
    const mountains = cfg.mountains || [];
    // *Raw lines run past the edge (their meshes are clamped to the rim); the clipped ones are for logic
    const riverRaw = river ? sampleCatmull(river.points, 18) : [];
    const riverLine = clipToRim(riverRaw, R);
    const canals = (cfg.canals || []).map((c) => {
        const raw = sampleCatmull(c.points, 14);
        return { raw, line: clipToRim(raw, R), half: c.width / 2, width: c.width };
    });
    const shoreRaw = sea ? sampleCatmull(sea.shore, 14) : [];
    const shoreLine = clipToRim(shoreRaw, R);
    const shoreZ = (x) => {
        if (!sea) return -Infinity;
        for (let i = 0; i < shoreRaw.length - 1; i += 1) {
            const a = shoreRaw[i];
            const b = shoreRaw[i + 1];
            if (x >= a[0] && x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / ((b[0] - a[0]) || 1);
        }
        return x < shoreRaw[0][0] ? shoreRaw[0][1] : shoreRaw[shoreRaw.length - 1][1];
    };
    const inSea = (x, z, pad = 0) => !!sea && z < shoreZ(x) + pad;
    const shoreRoadLine = sea && sea.shoreRoad
        ? clipToRim(shoreRaw.map(([x, z]) => [x, z + sea.shoreRoad]), R, 0.5)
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
    const riverDist = (x, z) => (riverRaw.length ? polylineDistance([x, z], riverRaw) : Infinity);
    const inRiver = (x, z, pad = 0) => riverDist(x, z) < riverHalf + pad;
    const inCanal = (x, z, pad = 0) => canals.some((c) => polylineDistance([x, z], c.raw) < c.half + pad);

    const RING_PAD = 1.05; // centre line of the lakeside ring road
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

    const insideBase = (x, z, margin = 0) => Math.hypot(x, z) < rimRadius(R, Math.atan2(z, x)) - margin;

    const roadW = roads ? roads.width : 0.5;
    const roadValid = (x, z) => insideBase(x, z, 0.45) && !inLake(x, z, RING_PAD - 0.05) && !inRiver(x, z, 0.35)
        && !inSea(x, z, (sea && sea.shoreRoad ? sea.shoreRoad : 0) + 0.4) && !mountainAt(x, z, 0.3);
    const onRoad = (x, z, pad = 0) => {
        if (!roads) return false;
        const half = roadW / 2 + pad;
        for (const rz of roads.alongX) if (Math.abs(z - rz) < half && roadValid(x, rz)) return true;
        for (const rx of roads.alongZ) if (Math.abs(x - rx) < half && roadValid(rx, z)) return true;
        if (shoreRoadLine && shoreRoadLine.length > 1 && polylineDistance([x, z], shoreRoadLine) < half) return true;
        if (lake && lake.ringRoad) {
            const n = lakeNorm(x, z, RING_PAD);
            const avgR = (lake.rx + lake.rz) / 2 + RING_PAD;
            if (Math.abs(n - 1) * avgR < half) return true;
        }
        return false;
    };

    /** Height of the walking surface: bridges over the river and canals, else the ground. */
    const groundLift = (x, z) => {
        if (river && inRiver(x, z, 0.35)) return river.width > 1.6 ? 0.42 : 0.28;
        if (canals.length && inCanal(x, z, 0.12)) return 0.16;
        return 0;
    };

    return {
        cfg, R, riverRaw, riverLine, riverHalf, canals, RING_PAD, roadW, shoreRaw, shoreLine, shoreRoadLine, mountains,
        lakeNorm, inLake, riverDist, inRiver, inCanal, ringPoint, ringAngle, riverZAt, onRoad, insideBase, roadValid,
        inSea, shoreZ, mountainAt, groundLift,
        inWater: (x, z, pad = 0) => inLake(x, z, pad) || inRiver(x, z, pad) || inCanal(x, z, pad) || inSea(x, z, pad),
    };
};

/* ---------- places on the island ---------- */

const KM_PER_DEG_LAT = 110.57;

const coordsOf = (stop) => {
    const lat = Number(stop.latitude);
    const lng = Number(stop.longitude);
    return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0) ? { lat, lng } : null;
};

/** Great-circle distance in km. */
export const haversineKm = (a, b) => {
    const rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad;
    const dLng = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** Places stay within this share of the island radius, clear of the rim. */
export const CORE = 0.78;

/**
 * Place each stop on the island. Real coordinates are normalised by the bounding box of
 * the trip and fitted into the core of the disc, so a 2 km walk and a 200 km tour both
 * fill the map; only directions and relative distances are kept. Stops are then pushed
 * out of the water and apart from each other so every pin can be tapped.
 *
 * `cfg.heading` is the compass bearing that points away from the default camera (-z).
 * `snap` maps a stop index to a fixed [x, z] for places the scenery already draws.
 * Returns [{ stop, x, z }] in stop order.
 */
export const placeStops = (stops, terrain, snap = {}) => {
    const { cfg, R } = terrain;
    const core = R * CORE;
    const minSep = stops.length > 10 ? 1.75 : stops.length > 6 ? 2.05 : 2.4;

    const coords = stops.map(coordsOf);
    const known = coords.filter(Boolean);
    const lats = known.map((c) => c.lat);
    const lngs = known.map((c) => c.lng);
    const mid = known.length
        ? { lat: (Math.min(...lats) + Math.max(...lats)) / 2, lng: (Math.min(...lngs) + Math.max(...lngs)) / 2 }
        : null;
    const heading = ((cfg.heading || 0) * Math.PI) / 180;
    const offsets = coords.map((c) => {
        if (!c) return null;
        const north = (c.lat - mid.lat) * KM_PER_DEG_LAT;
        const east = (c.lng - mid.lng) * KM_PER_DEG_LAT * Math.cos((mid.lat * Math.PI) / 180);
        return {
            x: east * Math.cos(heading) - north * Math.sin(heading),
            z: -(north * Math.cos(heading) + east * Math.sin(heading)),
            d: Math.hypot(north, east),
        };
    });
    const dMax = Math.max(0.05, ...offsets.filter(Boolean).map((o) => o.d));

    const c0 = cfg.center || [0, 0.6];
    const placed = stops.map((stop, i) => {
        if (snap[i]) return { stop, x: snap[i][0], z: snap[i][1], fixed: true };
        const o = offsets[i];
        if (o && known.length > 1 && o.d > dMax * 0.02) {
            // mild compression: a far outlier must not squash everything else into one spot
            const r = core * 0.96 * (o.d / dMax) ** 0.72;
            return { stop, x: c0[0] + (o.x / o.d) * r, z: c0[1] + (o.z / o.d) * r };
        }
        const a = (i / Math.max(1, stops.length)) * Math.PI * 2 + 0.6;
        return { stop, x: c0[0] + Math.cos(a) * minSep, z: c0[1] + Math.sin(a) * minSep };
    });

    const clampIn = (p) => {
        const d = Math.hypot(p.x, p.z);
        if (d > core) { p.x *= core / d; p.z *= core / d; }
    };
    const pushOut = (p) => {
        if (cfg.lake && terrain.inLake(p.x, p.z, 0.95)) {
            const q = terrain.ringPoint(terrain.ringAngle(p.x, p.z), 1.05);
            p.x += (q[0] - p.x) * 0.5;
            p.z += (q[1] - p.z) * 0.5;
        }
        // the town is on the near bank of the river and the sea
        if (cfg.river && p.z < terrain.riverZAt(p.x) + terrain.riverHalf + 1.15) p.z += 0.35;
        if (terrain.inSea(p.x, p.z, 1.9)) p.z += 0.35;
        terrain.canals.forEach((c) => {
            const d = polylineDistance([p.x, p.z], c.raw);
            if (d < c.half + 0.95) {
                const near = c.raw.reduce((b, q) => (dist2(q, [p.x, p.z]) < dist2(b, [p.x, p.z]) ? q : b));
                p.x += p.x >= near[0] ? 0.3 : -0.3;
            }
        });
        terrain.mountains.forEach((m) => {
            const dx = p.x - m.at[0];
            const dz = p.z - m.at[1];
            const d = Math.hypot(dx, dz) || 1;
            if (d < m.r + 1.0) { p.x += (dx / d) * 0.35; p.z += (dz / d) * 0.35; }
        });
    };

    for (let iter = 0; iter < 160; iter += 1) {
        placed.forEach((p) => { if (!p.fixed) { pushOut(p); clampIn(p); } });
        for (let a = 0; a < placed.length; a += 1) {
            for (let b = a + 1; b < placed.length; b += 1) {
                const pa = placed[a];
                const pb = placed[b];
                let dx = pb.x - pa.x;
                let dz = pb.z - pa.z;
                let d = Math.hypot(dx, dz);
                if (d >= minSep || (pa.fixed && pb.fixed)) continue;
                if (d < 1e-4) { dx = Math.cos(a + b); dz = Math.sin(a + b); d = 1; }
                const push = minSep - Math.min(d, minSep);
                const wa = pa.fixed ? 0 : pb.fixed ? 1 : 0.5;
                pa.x -= (dx / d) * push * wa;
                pa.z -= (dz / d) * push * wa;
                pb.x += (dx / d) * push * (1 - wa);
                pb.z += (dz / d) * push * (1 - wa);
            }
        }
    }
    placed.forEach((p) => { if (!p.fixed) clampIn(p); });
    return placed;
};

/** How bad a leg is: samples in the lake, the sea, a mountain or off the island. */
const legCost = (line, terrain) => {
    let lake = 0;
    let other = 0;
    for (let i = 0; i < line.length - 1; i += 1) {
        const a = line[i];
        const b = line[i + 1];
        const steps = Math.max(2, Math.ceil(dist2(a, b) / 0.25));
        for (let s = 0; s <= steps; s += 1) {
            const x = a[0] + ((b[0] - a[0]) * s) / steps;
            const z = a[1] + ((b[1] - a[1]) * s) / steps;
            if (terrain.inLake(x, z, 0.6)) lake += 1;
            if (terrain.inSea(x, z, 1.0) || terrain.inRiver(x, z, 0.3) || terrain.mountainAt(x, z, 0.1) || !terrain.insideBase(x, z, 0.8)) other += 1;
        }
    }
    return { lake, other };
};

/** Street-like leg from a to b: an L along the grid, or around the lake ring. */
const legBetween = (a, b, terrain) => {
    const longX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
    const viaX = [a, [b[0], a[1]], b];
    const viaZ = [a, [a[0], b[1]], b];
    const options = (longX ? [viaX, viaZ] : [viaZ, viaX]).concat([[a, b]])
        .map((line) => ({ line, ...legCost(line, terrain) }));
    const dry = options.filter((o) => o.lake === 0);
    if (dry.length) return dry.reduce((best, o) => (o.other < best.other ? o : best)).line;
    // detour along the lakeside ring road
    const a0 = terrain.ringAngle(a[0], a[1]);
    let delta = terrain.ringAngle(b[0], b[1]) - a0;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    const steps = Math.max(3, Math.ceil(Math.abs(delta) / 0.25));
    const ring = [];
    for (let s = 0; s <= steps; s += 1) ring.push(terrain.ringPoint(a0 + (delta * s) / steps));
    return [a, ...ring, b];
};

/** Rounded corners + dense points, so the spline stays street-straight. */
const smoothLeg = (leg) => {
    const clean = [leg[0]];
    leg.forEach((p) => { if (dist2(p, clean[clean.length - 1]) > 0.05) clean.push(p); });
    if (clean.length < 2) return clean;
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

/**
 * Street-following route through the placed stops.
 * Returns { line, legs }: the whole polyline, and one polyline per pair of stops.
 */
export const buildRoute = (placed, terrain) => {
    const legs = [];
    for (let i = 0; i < placed.length - 1; i += 1) {
        legs.push(smoothLeg(legBetween([placed[i].x, placed[i].z], [placed[i + 1].x, placed[i + 1].z], terrain)));
    }
    const line = legs.length
        ? legs.reduce((all, leg) => all.concat(all.length ? leg.slice(1) : leg), [])
        : placed.map((p) => [p.x, p.z]);
    return { line, legs };
};
