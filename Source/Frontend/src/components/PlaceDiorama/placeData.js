// Real map data around a place, for the 3D mini map: buildings (with heights),
// roads, water and green areas from OpenFreeMap vector tiles (OpenStreetMap
// data, OpenMapTiles schema, no API key). Tiles are decoded with a small
// Mapbox Vector Tile reader and projected to local metres around the place:
// x → east, z → south (so north is "into" the screen).

const TILEJSON_URL = 'https://tiles.openfreemap.org/planet';
const Z = 14; // highest zoom with buildings in the OpenMapTiles schema
const LAYERS = new Set(['building', 'transportation', 'water', 'waterway', 'park', 'landcover', 'landuse']);

/* ---------------- protobuf / MVT reader ---------------- */
const readVarint = (buf, st) => {
    let v = 0;
    let shift = 0;
    let b;
    do {
        b = buf[st.p];
        st.p += 1;
        v += (b & 0x7f) * 2 ** shift;
        shift += 7;
    } while (b >= 0x80);
    return v;
};
const zz = (n) => ((n % 2) === 1 ? -(n + 1) / 2 : n / 2);
const utf8 = new TextDecoder();

const skip = (buf, st, wire) => {
    if (wire === 0) readVarint(buf, st);
    else if (wire === 1) st.p += 8;
    else if (wire === 2) st.p += readVarint(buf, st);
    else if (wire === 5) st.p += 4;
};

const readValue = (buf, st, end, view) => {
    let val = null;
    while (st.p < end) {
        const key = readVarint(buf, st);
        const f = key >> 3;
        const w = key & 7;
        if (f === 1) { const len = readVarint(buf, st); val = utf8.decode(buf.subarray(st.p, st.p + len)); st.p += len; }
        else if (f === 2) { val = view.getFloat32(st.p, true); st.p += 4; }
        else if (f === 3) { val = view.getFloat64(st.p, true); st.p += 8; }
        else if (f === 4 || f === 5) val = readVarint(buf, st);
        else if (f === 6) val = zz(readVarint(buf, st));
        else if (f === 7) val = readVarint(buf, st) === 1;
        else skip(buf, st, w);
    }
    return val;
};

const readPacked = (buf, st) => {
    const len = readVarint(buf, st); // read first: it moves st.p
    const end = st.p + len;
    const out = [];
    while (st.p < end) out.push(readVarint(buf, st));
    return out;
};

/** Geometry commands → array of rings/lines in tile units. */
const decodeGeometry = (cmds) => {
    const parts = [];
    let cur = null;
    let x = 0;
    let y = 0;
    let i = 0;
    while (i < cmds.length) {
        const c = cmds[i];
        i += 1;
        const id = c & 7;
        const count = c >> 3;
        if (id === 1 || id === 2) {
            for (let k = 0; k < count; k += 1) {
                x += zz(cmds[i]);
                y += zz(cmds[i + 1]);
                i += 2;
                if (id === 1) { cur = []; parts.push(cur); }
                cur.push([x, y]);
            }
        } else if (id === 7 && cur && cur.length) {
            cur.push([cur[0][0], cur[0][1]]);
        }
    }
    return parts;
};

const decodeTile = (arrayBuffer) => {
    const buf = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    const st = { p: 0 };
    const layers = {};
    while (st.p < buf.length) {
        const key = readVarint(buf, st);
        if ((key >> 3) !== 3) { skip(buf, st, key & 7); continue; }
        const layerLen = readVarint(buf, st);
        const end = st.p + layerLen;
        const layer = { name: '', extent: 4096, keys: [], values: [], raw: [] };
        while (st.p < end) {
            const k = readVarint(buf, st);
            const f = k >> 3;
            if (f === 1) { const len = readVarint(buf, st); layer.name = utf8.decode(buf.subarray(st.p, st.p + len)); st.p += len; }
            else if (f === 2) { const len = readVarint(buf, st); layer.raw.push([st.p, st.p + len]); st.p += len; }
            else if (f === 3) { const len = readVarint(buf, st); layer.keys.push(utf8.decode(buf.subarray(st.p, st.p + len))); st.p += len; }
            else if (f === 4) { const len = readVarint(buf, st); const vEnd = st.p + len; layer.values.push(readValue(buf, st, vEnd, view)); st.p = vEnd; }
            else if (f === 5) layer.extent = readVarint(buf, st);
            else skip(buf, st, k & 7);
        }
        if (!LAYERS.has(layer.name)) continue;
        // decode only the layers we draw
        layer.features = layer.raw.map(([s, e]) => {
            const fst = { p: s };
            const feat = { type: 0, props: {}, geom: [] };
            while (fst.p < e) {
                const k = readVarint(buf, fst);
                const f = k >> 3;
                if (f === 2) {
                    const tags = readPacked(buf, fst);
                    for (let t = 0; t + 1 < tags.length; t += 2) feat.props[layer.keys[tags[t]]] = layer.values[tags[t + 1]];
                } else if (f === 3) feat.type = readVarint(buf, fst);
                else if (f === 4) feat.geom = readPacked(buf, fst);
                else skip(buf, fst, k & 7);
            }
            return feat;
        });
        delete layer.raw;
        layers[layer.name] = layer;
    }
    return layers;
};

/* ---------------- tiles & projection ---------------- */
let tileUrlPromise = null;
const tileUrl = () => {
    if (!tileUrlPromise) {
        tileUrlPromise = fetch(TILEJSON_URL)
            .then((r) => { if (!r.ok) throw new Error(`tilejson ${r.status}`); return r.json(); })
            .then((j) => j.tiles[0])
            .catch((e) => { tileUrlPromise = null; throw e; });
    }
    return tileUrlPromise;
};

const tileCache = new Map();
const fetchTile = async (x, y) => {
    const key = `${x}/${y}`;
    if (!tileCache.has(key)) {
        const p = tileUrl()
            .then((tpl) => fetch(tpl.replace('{z}', Z).replace('{x}', x).replace('{y}', y)))
            .then((r) => { if (!r.ok) throw new Error(`tile ${r.status}`); return r.arrayBuffer(); })
            .then(decodeTile)
            .catch((e) => { tileCache.delete(key); throw e; });
        tileCache.set(key, p);
    }
    return tileCache.get(key);
};

const lonToTileX = (lon) => ((lon + 180) / 360) * 2 ** Z;
const latToTileY = (lat) => {
    const r = (lat * Math.PI) / 180;
    return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** Z;
};
const tileYToLat = (ty) => {
    const n = Math.PI - (2 * Math.PI * ty) / 2 ** Z;
    return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
};

const polygonArea = (ring) => {
    let a = 0;
    for (let i = 0; i < ring.length - 1; i += 1) a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
    return a / 2;
};

/** Split MVT polygon rings into [outer, ...holes] polygons (outer rings have positive area in tile coords). */
const toPolygons = (rings) => {
    const polys = [];
    rings.forEach((r) => {
        if (r.length < 4) return;
        if (polygonArea(r) > 0 || !polys.length) polys.push([r]);
        else polys[polys.length - 1].push(r);
    });
    return polys;
};

/**
 * Map features within `radius` metres of (lat, lng), in local metres.
 * Returns { buildings: [{ rings, height, minHeight }], roads: [{ line, cls, path }],
 *           water: [rings], green: [rings], waterways: [line] }.
 */
export const loadPlaceFeatures = async (lat, lng, radius = 230) => {
    const mPerDegLat = 110574;
    const mPerDegLng = 111320 * Math.cos((lat * Math.PI) / 180);
    const dLat = radius / mPerDegLat;
    const dLng = radius / mPerDegLng;
    const x0 = Math.floor(lonToTileX(lng - dLng));
    const x1 = Math.floor(lonToTileX(lng + dLng));
    const y0 = Math.floor(latToTileY(lat + dLat));
    const y1 = Math.floor(latToTileY(lat - dLat));
    const jobs = [];
    for (let x = x0; x <= x1; x += 1) for (let y = y0; y <= y1; y += 1) jobs.push(fetchTile(x, y).then((layers) => ({ x, y, layers })));
    const tiles = await Promise.all(jobs);

    const out = { buildings: [], roads: [], water: [], green: [], waterways: [] };
    const seenBuildings = new Set();
    const inBox = (p, pad = 0) => Math.abs(p[0]) <= radius + pad && Math.abs(p[1]) <= radius + pad;

    tiles.forEach(({ x, y, layers }) => {
        const toLocal = (extent) => ([px, py]) => {
            const lon = ((x + px / extent) / 2 ** Z) * 360 - 180;
            const la = tileYToLat(y + py / extent);
            return [(lon - lng) * mPerDegLng, (lat - la) * mPerDegLat];
        };
        const each = (name, fn) => {
            const layer = layers[name];
            if (!layer) return;
            const proj = toLocal(layer.extent);
            layer.features.forEach((f) => fn(f, decodeGeometry(f.geom).map((part) => part.map(proj))));
        };

        each('building', (f, rings) => {
            if (f.type !== 3 || f.props.hide_3d) return;
            toPolygons(rings).forEach((poly) => {
                const outer = poly[0];
                const c = outer.reduce((a, p) => [a[0] + p[0] / outer.length, a[1] + p[1] / outer.length], [0, 0]);
                if (!inBox(c, -8)) return;
                // buildings cut by tile borders appear twice: keep one per centroid
                const key = `${Math.round(c[0])},${Math.round(c[1])}`;
                if (seenBuildings.has(key)) return;
                seenBuildings.add(key);
                out.buildings.push({
                    rings: poly,
                    height: Number(f.props.render_height) || 8,
                    minHeight: Number(f.props.render_min_height) || 0,
                });
            });
        });
        each('transportation', (f, lines) => {
            if (f.type !== 2) return;
            const cls = String(f.props.class || 'minor');
            if (['rail', 'transit', 'ferry', 'aerialway', 'busway'].includes(cls) || f.props.brunnel === 'tunnel') return;
            lines.forEach((line) => { if (line.some((p) => inBox(p, 40))) out.roads.push({ line, cls, sub: f.props.subclass }); });
        });
        each('water', (f, rings) => {
            if (f.type !== 3) return;
            toPolygons(rings).forEach((poly) => { if (poly[0].some((p) => inBox(p, 300))) out.water.push(poly); });
        });
        each('waterway', (f, lines) => {
            if (f.type !== 2) return;
            lines.forEach((line) => { if (line.some((p) => inBox(p, 40))) out.waterways.push(line); });
        });
        const greenish = (f) => {
            const c = String(f.props.class || f.props.subclass || '');
            return /park|garden|grass|wood|forest|meadow|pitch|cemetery|recreation|scrub|farmland/.test(c);
        };
        ['park', 'landcover', 'landuse'].forEach((name) => each(name, (f, rings) => {
            if (f.type !== 3 || (name !== 'park' && !greenish(f))) return;
            toPolygons(rings).forEach((poly) => { if (poly[0].some((p) => inBox(p, 300))) out.green.push(poly); });
        }));
    });
    return out;
};

/** Metres between two lat/lng points (equirectangular, fine for "how far am I"). */
export const metresBetween = (a, b) => {
    const mLat = 110574;
    const mLng = 111320 * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
    return Math.hypot((a.lat - b.lat) * mLat, (a.lng - b.lng) * mLng);
};

/** lat/lng → local metres around an origin (same frame as loadPlaceFeatures). */
export const toLocalMetres = (origin, p) => {
    const mLng = 111320 * Math.cos((origin.lat * Math.PI) / 180);
    return [(p.lng - origin.lng) * mLng, (origin.lat - p.lat) * 110574];
};
