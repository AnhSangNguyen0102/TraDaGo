// Scene configurations for the 3D island on the trip map.
//
// Instead of one hand-made scene per province, five reusable terrain templates
// ("biomes") cover the country, and a city may add a few overrides (lake size,
// landmarks) on top of its biome:
//   heritage — Đô thị cổ & Di sản       (Hà Nội, Huế, Hội An...)
//   modern   — Đô thị hiện đại          (TP.HCM, Hải Phòng...)
//   coastal  — Biển đảo                 (Đà Nẵng, Nha Trang, Phú Quốc, Hạ Long...)
//   highland — Núi cao & Cao nguyên     (Đà Lạt, Sa Pa, Hà Giang...)
//   delta    — Sông nước                (Cần Thơ, Bến Tre, An Giang...)
//
// The island is a disc of radius BASE.R around (0, 0). Axes seen by the default camera:
//   +x → right, -z → far / top, +y → up
// `heading` is the compass bearing of "far" (0 = north up). Seas and rivers are always
// drawn on the far side, so a city whose coast faces east uses heading 90; the brass
// compass around the island is turned to match.

const BASE = { R: 10 };

const TOWN = {
    walls: [0xfbf1dc, 0xf6e6c8, 0xf3ddba, 0xfaf0e2, 0xf0e6d2, 0xf4ead9],
    roofs: [0xd9683f, 0xc9573a, 0xe27c4c, 0xbd5338, 0xd4734a],
    villaWalls: [0xfae8bd, 0xf7e2ae, 0xfcf0d4],
    towers: [0xe6edf1, 0xd3dfe8, 0xf1f2ee, 0xdfe5e2],
    trees: [0x7db64a, 0x6aa543, 0x93c558, 0x5c9a40],
    pines: [0x4d8f4d, 0x5a9c52, 0x3f7f48],
    windows: 0x7e9aa8,
    rock: 0xa8a08f,
    rockDark: 0x7f786b,
    landmark: { roof: 0xa94c34, wall: 0xf2dca4, red: 0xd6402f, stone: 0xe6dcc6, accent: 0xe0b64c },
    grass: 0xa4c964, grassDark: 0x83ad4d, soil: 0xa9825a, soilDark: 0x6d5138,
    road: 0xc2bcb0, roadLine: 0xf8f4ea, pavement: 0xe4d9c0,
    water: 0x46a9b8, waterShallow: 0x86d0d0, sand: 0xecd9a6, stone: 0xddd3be,
};

const BIOMES = {
    heritage: {
        biome: 'heritage',
        seed: 1010,
        base: BASE,
        palette: TOWN,
        lake: { center: [2.6, 0.2], rx: 2.5, rz: 1.75, ringRoad: true, lakesideTrees: true },
        river: {
            points: [[-14, -4.6], [-8.5, -6.4], [-3, -7.1], [2, -6.3], [7, -7.0], [14, -4.4]],
            width: 2.2,
            bridges: [{ x: 0.6, style: 'arch' }],
        },
        roads: { alongX: [-4.0, 4.3], alongZ: [-6.5, -2.9, 7.3], width: 0.5 },
        districts: [
            { kind: 'oldQuarter', rect: [-6.3, -3.1, -5.2, 4.0], density: 0.95 },
            { kind: 'oldQuarter', rect: [-2.6, 7.0, -5.2, -2.9], density: 0.9 },
            { kind: 'oldQuarter', rect: [-2.6, -1.1, -2.9, 4.0], density: 0.85 },
            { kind: 'villas', rect: [6.3, 9.6, -5.0, 4.0], density: 0.8 },
            { kind: 'park', rect: [-9.6, -6.8, -4.5, 8.0], density: 0.85 },
            { kind: 'park', rect: [-6.3, -0.6, 4.6, 9.6], density: 0.8 },
            { kind: 'modern', rect: [-0.4, 7.2, 4.7, 9.6], density: 0.7 },
            { kind: 'riverbank', rect: [-8, 8, -10, -8.3], density: 0.75 },
        ],
        landmarks: [
            { type: 'pavilion', at: [2.6, 0.2] },
            { type: 'pagoda', at: [-8.3, 1.6] },
        ],
        decor: { tent: [4.2, -8.6], telescope: [8.6, -1.6], balloon: [6.4, 5.6, -6.2] },
        traffic: { cars: 18, boats: 3, lakeBoats: 1 },
        clouds: 4,
    },

    modern: {
        biome: 'modern',
        seed: 3030,
        base: BASE,
        heading: 90,
        center: [0, 0.9],
        palette: {
            ...TOWN,
            roofs: [0xd9683f, 0xcfc6b6, 0xe08a5c, 0xb9c3c6],
            walls: [0xf8f1e2, 0xeef0ec, 0xf3e6cd, 0xe9edf0],
            pavement: 0xded8ca,
        },
        river: {
            points: [[-14, -4.2], [-8.5, -5.6], [-3, -6.4], [2, -5.5], [7, -6.2], [14, -4.0]],
            width: 2.8,
            bridges: [{ x: 1.8, style: 'cable' }],
        },
        roads: { alongX: [-2.6, 1.4, 5.2], alongZ: [-6.0, -1.8, 4.6], width: 0.55 },
        districts: [
            { kind: 'modern', rect: [-1.5, 4.3, -4.2, 1.1], density: 0.95 },
            { kind: 'modern', rect: [4.9, 9.6, -4.0, 5.0], density: 0.75 },
            { kind: 'mixed', rect: [-5.7, -2.1, -4.2, 5.0], density: 0.85 },
            { kind: 'mixed', rect: [-1.5, 4.3, 1.7, 5.0], density: 0.8 },
            { kind: 'park', rect: [-9.6, -6.3, -4.0, 7.0], density: 0.8 },
            { kind: 'modern', rect: [-5.7, 1.0, 5.5, 9.6], density: 0.7 },
            { kind: 'park', rect: [1.0, 7.5, 5.5, 9.6], density: 0.75 },
            { kind: 'riverbank', rect: [-8, 8, -10, -8.0], density: 0.8 },
        ],
        landmarks: [{ type: 'fountain', at: [1.4, 3.3] }],
        decor: { telescope: [8.8, 1.2], balloon: [-6.2, 6.2, -5.6] },
        traffic: { cars: 24, boats: 4, lakeBoats: 0 },
        clouds: 4,
    },

    coastal: {
        biome: 'coastal',
        seed: 2323,
        base: BASE,
        heading: 90,
        center: [0.4, 1.8],
        palette: {
            ...TOWN,
            walls: [0xfdf8ec, 0xf4f1e6, 0xeaf3f3, 0xf9eedb],
            roofs: [0xe08a5c, 0x6fb0c4, 0xd9683f, 0x8cc3cd],
            water: 0x2fb0c4, waterShallow: 0x8ee3dc, sand: 0xf7e3ac,
        },
        // sea covers everything beyond the shoreline (far side)
        sea: {
            shore: [[-14, -5.4], [-8.5, -4.6], [-5.5, -4.9], [-2, -3.8], [2.5, -3.5], [6.5, -4.3], [14, -6.0]],
            beach: 0.95,
            shoreRoad: 1.5,
        },
        roads: { alongX: [1.5, 5.4], alongZ: [-5.6, 0.4, 5.8], width: 0.5 },
        districts: [
            { kind: 'modern', rect: [-5.0, 9.4, -2.4, 1.1], density: 0.7 },
            { kind: 'mixed', rect: [-9.6, -5.9, -2.6, 5.0], density: 0.75 },
            { kind: 'villas', rect: [-5.2, 5.5, 1.8, 5.0], density: 0.75 },
            { kind: 'mixed', rect: [6.1, 9.6, 1.8, 5.0], density: 0.8 },
            { kind: 'park', rect: [-7.5, 0.1, 5.7, 9.6], density: 0.8 },
            { kind: 'mixed', rect: [0.7, 7.5, 5.7, 9.6], density: 0.75 },
        ],
        landmarks: [
            { type: 'headland', at: [-7.0, -5.5] },
            { type: 'lighthouse', at: [-6.6, -6.2] },
            { type: 'karst', at: [2.2, -7.4], s: 1.1 },
            { type: 'karst', at: [4.6, -6.6], s: 0.75 },
            { type: 'karst', at: [-1.4, -8.0], s: 0.85 },
        ],
        decor: { telescope: [8.4, -1.6], balloon: [5.8, 5.8, -3.4] },
        traffic: { cars: 18, boats: 5, lakeBoats: 0 },
        clouds: 4,
    },

    highland: {
        biome: 'highland',
        seed: 7171,
        base: BASE,
        center: [0.4, 1.6],
        palette: {
            ...TOWN,
            roofs: [0xc9573a, 0x8a6a9c, 0xd9834f, 0x5f8f96],
            grass: 0x94c060, grassDark: 0x6d9d4b,
            terrace: [0xd9e27c, 0xb7d264, 0x97bd52],
            water: 0x4fa9b0, waterShallow: 0x93d2cc,
        },
        lake: { center: [1.0, 0.0], rx: 2.3, rz: 1.35, ringRoad: true, lakesideTrees: true },
        river: {
            // a mountain stream
            points: [[-14, -3.0], [-8.5, -3.9], [-4, -4.4], [0.5, -3.7], [5, -4.5], [9, -3.6], [14, -2.6]],
            width: 0.95,
            bridges: [{ x: -2.4, style: 'arch' }],
        },
        mountains: [
            { at: [-5.6, -6.4], r: 1.8, h: 3.0 },
            { at: [-1.9, -7.7], r: 1.75, h: 2.5 },
            { at: [2.2, -7.0], r: 2.1, h: 3.8 },
            { at: [6.0, -6.2], r: 1.7, h: 2.6 },
            { at: [-8.4, 1.0], r: 1.2, h: 1.6 },
        ],
        roads: { alongX: [3.6], alongZ: [-4.0, 5.2], width: 0.46 },
        districts: [
            { kind: 'villas', rect: [-3.6, -1.7, -2.8, 3.2], density: 0.7 },
            { kind: 'mixed', rect: [4.6, 9.4, -2.6, 3.2], density: 0.7 },
            { kind: 'terraces', rect: [-9.4, -4.4, 2.6, 9.2], density: 1 },
            { kind: 'flowers', rect: [-3.6, 1.8, 4.1, 9.4], density: 0.9 },
            { kind: 'forest', rect: [2.0, 8.4, 4.1, 9.4], density: 0.9 },
            { kind: 'forest', rect: [-9.4, -4.4, -3.0, 2.6], density: 0.85 },
            { kind: 'forest', rect: [-9, 9, -10, -5.0], density: 0.7 },
        ],
        landmarks: [{ type: 'pagoda', at: [-6.4, -1.2] }],
        decor: { tent: [7.4, 1.0], telescope: [8.4, 3.0], balloon: [-5.8, 6.2, -2.8] },
        traffic: { cars: 10, boats: 0, lakeBoats: 2 },
        clouds: 5,
        lowClouds: true,
    },

    delta: {
        biome: 'delta',
        seed: 4242,
        base: BASE,
        heading: 45,
        center: [0, 1.4],
        palette: {
            ...TOWN,
            roofs: [0xc98a4a, 0xb8763e, 0xd9683f, 0xd8a45c],
            walls: [0xf3e2bd, 0xe8d3a6, 0xfaf0d8, 0xe4eadb],
            water: 0x7fae8f, waterShallow: 0xb4d2ab, sand: 0xdcc894,
            grass: 0x9fcb57, grassDark: 0x7aac42,
            terrace: [0xcfe06a, 0xb4d257],
        },
        river: {
            points: [[-14, -4.0], [-8.5, -5.4], [-3, -6.0], [2, -5.2], [7, -5.9], [14, -4.0]],
            width: 2.6,
            bridges: [{ x: -0.4, style: 'cable' }],
        },
        canals: [
            { points: [[-4.9, -5.4], [-4.3, -2.6], [-5.4, 1.0], [-4.4, 4.6], [-5.3, 7.6], [-5.0, 12]], width: 0.85 },
            { points: [[4.5, -5.4], [4.0, -2.4], [5.2, 1.2], [4.2, 4.8], [5.0, 7.6], [4.7, 12]], width: 0.85 },
        ],
        roads: { alongX: [-2.2, 3.4], alongZ: [-0.4], width: 0.46 },
        districts: [
            { kind: 'stilts', rect: [-4.0, -0.9, -3.6, 3.0], density: 0.75 },
            { kind: 'stilts', rect: [0.2, 3.8, -3.6, 3.0], density: 0.75 },
            { kind: 'orchard', rect: [-9.6, -5.7, -3.8, 7.4], density: 0.95 },
            { kind: 'orchard', rect: [5.6, 9.6, -3.8, 7.4], density: 0.95 },
            { kind: 'paddies', rect: [-4.0, 3.8, 3.9, 9.4], density: 1 },
            { kind: 'riverbank', rect: [-8, 8, -10, -7.6], density: 0.85 },
        ],
        landmarks: [],
        decor: { telescope: [8.6, -1.0], balloon: [6.0, 5.8, -5.0] },
        traffic: { cars: 8, boats: 8, lakeBoats: 0 },
        clouds: 4,
    },
};

// City-specific touches layered on a biome. `snaps` fixes a famous stop to the scenery that
// already shows it (keys are the ids in landmarkModels.js).
const CITY_OVERRIDES = {
    'ha noi': {
        key: 'hanoi',
        river: {
            points: [[-14, -4.6], [-8.5, -6.4], [-3, -7.1], [2, -6.3], [7, -7.0], [14, -4.4]],
            width: 2.2,
            bridges: [{ x: 1.2, style: 'truss' }],
        },
        landmarks: [
            { type: 'turtleTower', at: [3.3, 0.35] },
            { type: 'ngocSonTemple', at: [1.35, -0.35], bridgeTo: [0.75, -1.35] },
            { type: 'pagoda', at: [-8.3, 1.6] },
        ],
        snaps: { turtleTower: [5.9, 1.55], trussBridge: [1.2, -4.75] },
        traffic: { cars: 18, boats: 4, lakeBoats: 1 },
    },
    'da nang': {
        key: 'danang',
        districts: [
            { kind: 'modern', rect: [-5.0, 9.4, -2.4, 1.1], density: 0.9 },
            { kind: 'modern', rect: [-5.2, 5.5, 1.8, 5.0], density: 0.7 },
            { kind: 'mixed', rect: [-9.6, -5.9, -2.6, 5.0], density: 0.75 },
            { kind: 'mixed', rect: [6.1, 9.6, 1.8, 5.0], density: 0.8 },
            { kind: 'park', rect: [-7.5, 0.1, 5.7, 9.6], density: 0.8 },
            { kind: 'mixed', rect: [0.7, 7.5, 5.7, 9.6], density: 0.75 },
        ],
    },
    'hue': { heading: 180 },
    'hoi an': { heading: 180 },
    'hai phong': { heading: 0 },
    'phu quoc': { heading: 270 },
    'vung tau': { heading: 135 },
    'ha long': { heading: 180 },
    'mui ne': { heading: 180 },
    'phan thiet': { heading: 135 },
};

// Approximate centres of known cities (weather, biome) and their biome.
const CITIES = {
    'ha noi': { lat: 21.0288, lng: 105.8525, name: 'Hà Nội', biome: 'heritage' },
    'hue': { lat: 16.4637, lng: 107.5909, name: 'Huế', biome: 'heritage' },
    'hoi an': { lat: 15.8801, lng: 108.338, name: 'Hội An', biome: 'heritage' },
    'ho chi minh': { lat: 10.7769, lng: 106.7009, name: 'Hồ Chí Minh', biome: 'modern' },
    'sai gon': { lat: 10.7769, lng: 106.7009, name: 'Hồ Chí Minh', biome: 'modern' },
    'hai phong': { lat: 20.8449, lng: 106.6881, name: 'Hải Phòng', biome: 'modern' },
    'da nang': { lat: 16.0544, lng: 108.2022, name: 'Đà Nẵng', biome: 'coastal' },
    'nha trang': { lat: 12.2388, lng: 109.1967, name: 'Nha Trang', biome: 'coastal' },
    'phu quoc': { lat: 10.2899, lng: 103.984, name: 'Phú Quốc', biome: 'coastal' },
    'vung tau': { lat: 10.346, lng: 107.0843, name: 'Vũng Tàu', biome: 'coastal' },
    'quy nhon': { lat: 13.782, lng: 109.2197, name: 'Quy Nhơn', biome: 'coastal' },
    'ha long': { lat: 20.9599, lng: 107.0425, name: 'Hạ Long', biome: 'coastal' },
    'mui ne': { lat: 10.9333, lng: 108.2833, name: 'Mũi Né', biome: 'coastal' },
    'phan thiet': { lat: 10.9289, lng: 108.1021, name: 'Phan Thiết', biome: 'coastal' },
    'da lat': { lat: 11.9404, lng: 108.4583, name: 'Đà Lạt', biome: 'highland' },
    'sa pa': { lat: 22.3364, lng: 103.8438, name: 'Sa Pa', biome: 'highland' },
    'sapa': { lat: 22.3364, lng: 103.8438, name: 'Sa Pa', biome: 'highland' },
    'ninh binh': { lat: 20.2506, lng: 105.9745, name: 'Ninh Bình', biome: 'highland' },
    'ha giang': { lat: 22.8233, lng: 104.9836, name: 'Hà Giang', biome: 'highland' },
    'moc chau': { lat: 20.8466, lng: 104.6381, name: 'Mộc Châu', biome: 'highland' },
    'buon ma thuot': { lat: 12.6667, lng: 108.05, name: 'Buôn Ma Thuột', biome: 'highland' },
    'can tho': { lat: 10.0452, lng: 105.7469, name: 'Cần Thơ', biome: 'delta' },
    'ben tre': { lat: 10.2434, lng: 106.3756, name: 'Bến Tre', biome: 'delta' },
    'my tho': { lat: 10.3600, lng: 106.3600, name: 'Mỹ Tho', biome: 'delta' },
    'vinh long': { lat: 10.2537, lng: 105.9722, name: 'Vĩnh Long', biome: 'delta' },
    'chau doc': { lat: 10.7000, lng: 105.1167, name: 'Châu Đốc', biome: 'delta' },
    'soc trang': { lat: 9.6025, lng: 105.9739, name: 'Sóc Trăng', biome: 'delta' },
    'ca mau': { lat: 9.1769, lng: 105.1524, name: 'Cà Mau', biome: 'delta' },
};

export const normalizeText = (value) => String(value || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/^(thanh pho|tp\.?|tinh)\s+/, '')
    .trim();

/** "Lộ trình Hà Nội" → "Hà Nội" (null when the name has no city part). */
export const cityNameFromTrip = (trip) => {
    const raw = trip?.city_name || trip?.name || '';
    const match = String(raw).match(/^\s*l[ộo]\s*tr[ìi]nh\s+(.+)$/i);
    const city = (match ? match[1] : trip?.city_name || '').trim();
    return city || null;
};

const centroidOf = (stops) => {
    const pts = (stops || [])
        .map((s) => [Number(s.latitude), Number(s.longitude)])
        .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && (a !== 0 || b !== 0));
    if (!pts.length) return null;
    return {
        lat: pts.reduce((sum, p) => sum + p[0], 0) / pts.length,
        lng: pts.reduce((sum, p) => sum + p[1], 0) / pts.length,
    };
};

const nearestCity = (point) => {
    if (!point) return null;
    let best = null;
    Object.entries(CITIES).forEach(([key, c]) => {
        const d = (c.lat - point.lat) ** 2 + (c.lng - point.lng) ** 2;
        if (!best || d < best.d) best = { key, d, ...c };
    });
    return best && best.d < 0.25 ? best : null; // ~55 km
};

/** Guess a biome from words in the city name when it is not in the table. */
const guessBiome = (normalized) => {
    if (/(mien tay|dong bang|tien giang|hau giang|an giang|dong thap|kien giang|bac lieu|tra vinh|long xuyen|cuu long)/.test(normalized)) return 'delta';
    if (/(bien|dao|vinh|bai|cang|mui|cua)/.test(normalized)) return 'coastal';
    if (/(nui|cao nguyen|tay nguyen|tay bac|dong bac|deo|lam dong|lao cai|ha giang|son la|kon tum|pleiku|buon ma thuot)/.test(normalized)) return 'highland';
    return 'heritage';
};

const sceneCache = new Map();

/**
 * Pick the scene for a trip. Returns { scene, cityName, anchor }.
 * Order: city in the trip name → nearest known city to the stops → words in the name → heritage.
 */
export const resolveCityScene = (trip, stops) => {
    const fromName = cityNameFromTrip(trip);
    const normalized = normalizeText(fromName);
    const centroid = centroidOf(stops);

    let city = CITIES[normalized] ? { key: normalized, ...CITIES[normalized] } : null;
    if (!city) {
        const near = nearestCity(centroid);
        if (near && (!fromName || !normalized)) city = near;
        else if (near && near.d < 0.05) city = near;
    }
    const cityKey = city ? city.key : null;
    const biome = city ? city.biome : guessBiome(normalized);

    const cacheKey = `${biome}|${cityKey || ''}`;
    let scene = sceneCache.get(cacheKey);
    if (!scene) {
        const override = (cityKey && CITY_OVERRIDES[cityKey]) || {};
        scene = { ...BIOMES[biome], ...override, key: override.key || cityKey || biome };
        sceneCache.set(cacheKey, scene);
    }
    const cityName = fromName || city?.name || null;
    const anchor = city ? { lat: city.lat, lng: city.lng } : centroid;
    return { scene, cityName, anchor };
};

export { BIOMES, CITY_OVERRIDES };
