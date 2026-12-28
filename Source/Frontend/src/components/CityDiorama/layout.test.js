import { BIOMES, resolveCityScene } from './cityScenes';
import { landmarkOf, LANDMARK_MODELS } from './landmarkModels';
import { buildRoute, CORE, makeTerrain, placeStops, rimRadius } from './layout';

const stopsAround = (lat, lng, spreadDeg, count) => Array.from({ length: count }, (_, i) => ({
    latitude: lat + Math.sin(i * 2.4) * spreadDeg * ((i % 5) / 5 + 0.1),
    longitude: lng + Math.cos(i * 2.4) * spreadDeg * ((i % 4) / 4 + 0.1),
}));
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe('placeStops', () => {
    // a few streets apart, and hundreds of kilometres apart
    const cases = Object.keys(BIOMES).flatMap((biome) => [[biome, 0.003, 3], [biome, 0.05, 8], [biome, 2.5, 15]]);

    test.each(cases)('%s: %f° apart, %i stops stay on land and can be tapped', (biome, spread, count) => {
        const terrain = makeTerrain(BIOMES[biome]);
        const placed = placeStops(stopsAround(16, 108, spread, count), terrain);
        expect(placed).toHaveLength(count);
        placed.forEach((p, i) => {
            expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(terrain.R * CORE + 0.01);
            expect(terrain.inWater(p.x, p.z)).toBe(false);
            placed.slice(i + 1).forEach((q) => expect(gap(p, q)).toBeGreaterThan(1.4));
        });
    });

    test('keeps east and north where the compass says they are', () => {
        const stops = [{ latitude: 21, longitude: 105.8 }, { latitude: 21, longitude: 105.9 }, { latitude: 20.95, longitude: 105.85 }];
        const flat = { base: { R: 10 } };
        const [west, east, south] = placeStops(stops, makeTerrain(flat));
        expect(east.x).toBeGreaterThan(west.x);
        expect(south.z).toBeGreaterThan(east.z);
        // heading 90: east is away from the camera
        const [west90, east90] = placeStops(stops, makeTerrain({ ...flat, heading: 90 }));
        expect(east90.z).toBeLessThan(west90.z);
    });

    test('survives missing and identical coordinates', () => {
        const terrain = makeTerrain(BIOMES.heritage);
        [[{}, {}, {}], Array(4).fill({ latitude: 21, longitude: 105.8 })].forEach((stops) => {
            const placed = placeStops(stops, terrain);
            placed.forEach((p, i) => {
                expect(Number.isFinite(p.x + p.z)).toBe(true);
                placed.slice(i + 1).forEach((q) => expect(gap(p, q)).toBeGreaterThan(1.4));
            });
        });
    });
});

test('the route has one leg per pair of stops and stays on the island', () => {
    const terrain = makeTerrain(BIOMES.delta);
    const placed = placeStops(stopsAround(10, 105.8, 0.1, 7), terrain);
    const { line, legs } = buildRoute(placed, terrain);
    expect(legs).toHaveLength(6);
    legs.forEach((leg, i) => {
        expect(gap({ x: leg[0][0], z: leg[0][1] }, placed[i])).toBeLessThan(0.01);
        expect(gap({ x: leg[leg.length - 1][0], z: leg[leg.length - 1][1] }, placed[i + 1])).toBeLessThan(0.01);
    });
    line.forEach(([x, z]) => expect(Math.hypot(x, z)).toBeLessThan(rimRadius(terrain.R, Math.atan2(z, x))));
});

test.each([
    ['Lộ trình Huế', 'heritage'], ['Lộ trình Hồ Chí Minh', 'modern'], ['Lộ trình Phú Quốc', 'coastal'],
    ['Lộ trình Sa Pa', 'highland'], ['Lộ trình Cần Thơ', 'delta'], ['Lộ trình Miền Tây', 'delta'], ['Lộ trình Tây Nguyên', 'highland'],
])('%s uses the %s island', (name, biome) => {
    expect(resolveCityScene({ name }, []).scene.biome).toBe(biome);
});

test.each([
    ['Lăng Chủ tịch Hồ Chí Minh', 'mausoleum'], ['Chùa Một Cột', 'onePillar'], ['Hồ Hoàn Kiếm', 'turtleTower'], ['Cầu Long Biên', 'trussBridge'],
    ['Nhà thờ Đức Bà', 'cathedralRed'], ['Chợ Bến Thành', 'marketHall'], ['Cầu Rồng', 'dragonBridge'], ['Tháp Bà Ponagar', 'chamTower'], ['Tiệm sách cũ', null],
])('%s → %s', (location_name, id) => {
    expect(landmarkOf({ location_name })).toBe(id);
    if (id) expect(LANDMARK_MODELS[id]).toBeInstanceOf(Function);
});

test('a hotel named after a landmark is still a hotel', () => {
    expect(landmarkOf({ location_name: 'Khách sạn Hồ Hoàn Kiếm', category_name: 'Nơi lưu trú' })).toBeNull();
});
