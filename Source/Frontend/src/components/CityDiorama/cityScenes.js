// Scene configurations for the 3D "city land" diorama on the trip map.
//
// Instead of one hand-made scene per province, three reusable terrain
// templates ("biomes") cover the country, and a city may add a few overrides
// (lake size, landmarks) on top of its biome:
//   riverCity — Đô thị – Sông/Hồ           (Hà Nội, Huế, Hội An, HCM, Cần Thơ...)
//   coastal   — Thành phố biển – Bán đảo   (Đà Nẵng, Nha Trang, Phú Quốc...)
//   highland  — Đồi núi – Cao nguyên       (Đà Lạt, Sa Pa, Ninh Bình...)
//
// World axes (as seen by the default camera, which looks from the west):
//   +x → right on screen  (≈ geographic south)
//   -z → far / top        (≈ geographic east)
//   +y → up

const BASE = { minX: -10.5, maxX: 10.5, minZ: -16.5, maxZ: 13.5, thickness: 1.8, corner: 1.3 };

// Background stays neutral and pale so the chosen places can pop.
const NEUTRAL = {
    walls: [0xf7f4ee, 0xf1ebe0, 0xebe6dc, 0xf3eee4, 0xe6ece4, 0xe7edf2],
    roofs: [0xe2b7a6, 0xd9ad9c, 0xd0c8bf, 0xdcc3b2, 0xe6cbbd],
    villaWalls: [0xf3e7c9, 0xf1eadb, 0xf5efe2],
    towers: [0xe9eef2, 0xdfe7ed, 0xf3f5f6, 0xe4eaee],
    trees: [0xb2dba3, 0xa6d499, 0xbfe2b2, 0x9fcd95],
    pines: [0x95c79a, 0x8cbf91, 0xa2cfa2],
    windows: 0xc9d3d8,
    landmark: { roof: 0xb88d7c, wall: 0xefdcae, red: 0xd9726b, stone: 0xe9e3d6, accent: 0xd7c08a },
};

const BIOMES = {
    riverCity: {
        biome: 'riverCity',
        seed: 1010,
        base: BASE,
        palette: {
            ...NEUTRAL,
            grass: 0xc8e5b4, grassDark: 0xadd29b, soil: 0xd6b590, soilDark: 0xb4916c,
            road: 0xe1ddd5, roadLine: 0xffffff, pavement: 0xf0eadd,
            water: 0x8dcfe5, waterShallow: 0xc0e8f1, sand: 0xf0e4c4, stone: 0xe9e3d6, fog: 0xf6efe3,
        },
        lake: { center: [0.4, 0.4], rx: 3.0, rz: 2.2, ringRoad: true, lakesideTrees: true },
        river: {
            points: [[-13, -11.8], [-6, -12.6], [0, -11.2], [6, -12.5], [13, -11.6]],
            width: 3.0,
            bridges: [{ x: 1.5, style: 'arch' }],
        },
        roads: { alongX: [-7.9, 5.4, 9.8], alongZ: [-7.0, 7.0], width: 0.62 },
        districts: [
            { kind: 'oldQuarter', rect: [-10.2, -5.0, -9.6, 4.9], density: 0.95 },
            { kind: 'oldQuarter', rect: [-5.0, 5.2, -9.4, -4.0], density: 0.8 },
            { kind: 'villas', rect: [5.2, 10.2, -9.4, 4.9], density: 0.75 },
            { kind: 'modern', rect: [-1.0, 10.2, 5.9, 13.2], density: 0.8 },
            { kind: 'park', rect: [-10.2, -1.0, 5.9, 13.2], density: 0.95 },
            { kind: 'riverbank', rect: [-10.2, 10.2, -16.3, -13.6], density: 0.8 },
        ],
        landmarks: [
            { type: 'pavilion', at: [0.4, 0.4] },
            { type: 'pagoda', at: [-8.4, 9.6] },
        ],
        traffic: { cars: 24, boats: 3, lakeBoats: 1 },
        clouds: 6,
    },

    coastal: {
        biome: 'coastal',
        seed: 2323,
        base: BASE,
        center: [1.2, 3.0],
        spread: [2.2, 0.75],
        palette: {
            ...NEUTRAL,
            walls: [0xf8f7f3, 0xf2f0ea, 0xeef3f4, 0xf5efe6, 0xe9f1f0],
            roofs: [0xd5e1e6, 0xe5c3b3, 0xd9d2c8, 0xcfe0e3],
            grass: 0xcfe9bd, grassDark: 0xb4d8a3, soil: 0xdcc39a, soilDark: 0xbb9e76,
            road: 0xe3dfd8, roadLine: 0xffffff, pavement: 0xf2ede2,
            water: 0x7fcbe3, waterShallow: 0xb8ecf0, sand: 0xf8e9c2, stone: 0xece6da, fog: 0xf3f2ea,
        },
        // sea covers everything beyond the shoreline (far side); the left end is a headland
        sea: {
            shore: [[-10.5, -15.2], [-9.2, -15.3], [-7.4, -13.2], [-6.2, -9.2], [-4.2, -7.2], [-1, -6.4], [3, -6.0], [6.5, -6.5], [10.5, -7.3]],
            beach: 1.1,
            shoreRoad: 1.75,
        },
        roads: { alongX: [-1.6, 5.4, 9.8], alongZ: [-7.0, 2.0, 7.4], width: 0.62 },
        districts: [
            // resort towers along the beach, town behind, park + hills at the back
            { kind: 'modern', rect: [-6.5, 10.2, -5.8, -2.2], density: 0.7 },
            { kind: 'mixed', rect: [-10.2, -6.5, -9.0, 4.9], density: 0.8 },
            { kind: 'villas', rect: [-6.5, 10.2, -1.0, 4.9], density: 0.7 },
            { kind: 'mixed', rect: [-1.0, 10.2, 5.9, 13.2], density: 0.8 },
            { kind: 'park', rect: [-10.2, -1.0, 5.9, 13.2], density: 0.9 },
        ],
        landmarks: [
            { type: 'headland', at: [-9.0, -13.6] },
            { type: 'lighthouse', at: [-8.4, -14.3] },
            { type: 'fountain', at: [1.2, 2.5] },
        ],
        traffic: { cars: 22, boats: 5, lakeBoats: 0 },
        clouds: 6,
    },

    highland: {
        biome: 'highland',
        seed: 7171,
        base: BASE,
        palette: {
            ...NEUTRAL,
            roofs: [0xd9b8b0, 0xc9c1d6, 0xd3c7b3, 0xbfd1cf, 0xe0c6b9],
            walls: [0xf7f4ee, 0xf3ede2, 0xefeae4, 0xf1f0ea],
            trees: [0xa9d49d, 0xb7dbab],
            pines: [0x8bbf92, 0x7fb487, 0x99c79c],
            grass: 0xc3e2b0, grassDark: 0xa6cf98, soil: 0xcfae8c, soilDark: 0xa98868,
            road: 0xe0dbd2, roadLine: 0xffffff, pavement: 0xefe9dd,
            water: 0x92cfe0, waterShallow: 0xc5e9ef, sand: 0xe9dfc2, stone: 0xe6e0d4, fog: 0xeef3f1,
            terrace: [0xd3eaa9, 0xc2e19a, 0xb5d98f],
        },
        lake: { center: [1.2, 0.2], rx: 3.4, rz: 1.9, ringRoad: true, lakesideTrees: true },
        river: {
            // a mountain stream on the far side
            points: [[-13, -10.6], [-7, -11.6], [-2, -10.2], [3, -11.4], [8, -10.4], [13, -11.0]],
            width: 1.5,
            bridges: [{ x: -2.5, style: 'arch' }],
        },
        mountains: [
            { at: [-7.8, -14.4], r: 3.0, h: 3.6 },
            { at: [-2.0, -14.8], r: 2.6, h: 2.8 },
            { at: [4.2, -14.5], r: 3.1, h: 4.0 },
            { at: [9.0, -14.0], r: 2.3, h: 2.6 },
            { at: [-9.2, 11.6], r: 2.0, h: 2.0 },
        ],
        roads: { alongX: [-7.6, 5.0, 9.6], alongZ: [-6.6, 7.4], width: 0.6 },
        districts: [
            { kind: 'villas', rect: [-10.2, -4.4, -9.0, 4.9], density: 0.65 },
            { kind: 'mixed', rect: [5.6, 10.2, -9.0, 4.9], density: 0.7 },
            { kind: 'terraces', rect: [-10.2, -1.5, 5.6, 13.2], density: 1 },
            { kind: 'flowers', rect: [-1.5, 4.5, 5.6, 13.2], density: 0.9 },
            { kind: 'forest', rect: [4.5, 10.2, 5.6, 13.2], density: 1 },
            { kind: 'forest', rect: [-4.4, 5.6, -9.0, -4.2], density: 0.8 },
            { kind: 'forest', rect: [-10.2, 10.2, -16.3, -12.0], density: 0.7 },
        ],
        landmarks: [
            { type: 'pagoda', at: [-2.6, -6.4] },
        ],
        traffic: { cars: 14, boats: 0, lakeBoats: 2 },
        clouds: 9,
        lowClouds: true,
    },
};

// City-specific touches layered on a biome.
const CITY_OVERRIDES = {
    'ha noi': {
        key: 'hanoi',
        seed: 1010,
        lake: { center: [0.4, 0.2], rx: 4.3, rz: 2.7, ringRoad: true, lakesideTrees: true },
        river: {
            points: [[-13, -11.2], [-7, -12.9], [-1.5, -11.0], [4, -12.6], [9, -11.1], [13, -12.2]],
            width: 3.3,
            bridges: [{ x: -6.2, style: 'truss' }],
        },
        roads: { alongX: [-7.9, 5.4, 9.8], alongZ: [-7.2, 7.0], width: 0.62 },
        districts: [
            { kind: 'oldQuarter', rect: [-10.2, -5.6, -9.6, 4.9], density: 1.0 },
            { kind: 'oldQuarter', rect: [-5.6, -1.4, -9.4, -5.0], density: 0.9 },
            { kind: 'villas', rect: [5.2, 10.2, -9.4, 4.9], density: 0.75 },
            { kind: 'mixed', rect: [-1.4, 5.2, -9.4, -4.6], density: 0.8 },
            { kind: 'modern', rect: [-1.0, 10.2, 5.9, 13.2], density: 0.8 },
            { kind: 'mixed', rect: [-5.6, -1.0, 5.9, 9.4], density: 0.85 },
            { kind: 'park', rect: [-10.2, -5.6, 5.9, 13.2], density: 1.0 },
            { kind: 'park', rect: [-5.6, -1.0, 9.9, 13.2], density: 0.9 },
            { kind: 'riverbank', rect: [-10.2, 10.2, -16.3, -13.6], density: 0.8 },
        ],
        landmarks: [
            { type: 'turtleTower', at: [1.4, 0.35] },
            { type: 'ngocSonTemple', at: [-2.5, -0.9], bridgeTo: [-3.15, -2.75] },
            { type: 'pagoda', at: [-8.6, 9.6] },
        ],
        traffic: { cars: 26, boats: 4, lakeBoats: 2 },
        clouds: 7,
    },
};

// Approximate centres of the seeded cities (anchor for stop coordinates) and their biome.
const CITIES = {
    'ha noi': { lat: 21.0288, lng: 105.8525, name: 'Hà Nội', biome: 'riverCity' },
    'ho chi minh': { lat: 10.7769, lng: 106.7009, name: 'Hồ Chí Minh', biome: 'riverCity' },
    'sai gon': { lat: 10.7769, lng: 106.7009, name: 'Hồ Chí Minh', biome: 'riverCity' },
    'hue': { lat: 16.4637, lng: 107.5909, name: 'Huế', biome: 'riverCity' },
    'hoi an': { lat: 15.8801, lng: 108.338, name: 'Hội An', biome: 'riverCity' },
    'can tho': { lat: 10.0452, lng: 105.7469, name: 'Cần Thơ', biome: 'riverCity' },
    'hai phong': { lat: 20.8449, lng: 106.6881, name: 'Hải Phòng', biome: 'riverCity' },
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
    if (/(bien|dao|vinh|bai|cang|mui|cua)/.test(normalized)) return 'coastal';
    if (/(nui|cao nguyen|deo|lam dong|lao cai|ha giang|son la|kon tum|pleiku|buon ma thuot)/.test(normalized)) return 'highland';
    return 'riverCity';
};

const sceneCache = new Map();

/**
 * Pick the scene for a trip. Returns { scene, cityName, anchor }.
 * Order: city in the trip name → nearest known city to the stops → riverCity.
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
