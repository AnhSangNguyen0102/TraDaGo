import { classifyWeather, precipRate, dayPhase, weatherOutlook, weatherRegions } from './cityWeather';

describe('classifyWeather', () => {
    it('keeps the code-only behaviour when there are no measurements', () => {
        expect(classifyWeather(51, 10).kind).toBe('drizzle');
        expect(classifyWeather(0, 10).kind).toBe('clear');
        expect(classifyWeather('x')).toBeNull();
    });

    it('shows sun when the code says drizzle but almost nothing falls (HCMC, 12/12 16:00)', () => {
        const sky = classifyWeather(51, 11.9, { cloud: 27, cloudLow: 4, cloudMid: 0, precipRate: precipRate(0.02, 900) });
        expect(sky.rain).toBe(0);
        expect(['clear', 'fair']).toContain(sky.kind);
    });

    it('ignores thin high cloud', () => {
        expect(classifyWeather(3, 5, { cloud: 100, cloudLow: 5, cloudMid: 10, precipRate: 0 }).kind).toBe('fair');
    });

    it('draws rain from the measured rate', () => {
        expect(classifyWeather(61, 5, { cloud: 90, cloudLow: 80, precipRate: 2 }).kind).toBe('rain');
        expect(classifyWeather(80, 5, { cloud: 90, cloudLow: 80, precipRate: 6 }).rain).toBe(1);
        expect(classifyWeather(51, 5, { cloud: 90, cloudLow: 80, precipRate: 0.5 }).kind).toBe('drizzle');
    });

    it('needs real rain for a thunderstorm', () => {
        expect(classifyWeather(95, 20, { cloud: 100, cloudLow: 90, precipRate: 5 }).storm).toBe(true);
        expect(classifyWeather(95, 20, { cloud: 40, cloudLow: 20, precipRate: 0 }).storm).toBe(false);
    });

    it('turns a 15-minute sum into mm/h', () => {
        expect(precipRate(0.5, 900)).toBeCloseTo(2);
        expect(Number.isNaN(precipRate(null, 900))).toBe(true);
    });
});

describe('weatherRegions', () => {
    const at = (latitude, longitude) => ({ latitude, longitude });
    const hanoi = [at(21.03, 105.85), at(21.04, 105.83)];
    const haLong = [at(20.95, 107.05), at(20.91, 107.18)];

    test('one reading for a trip inside one town', () => {
        expect(weatherRegions(hanoi)).toEqual([]);
        expect(weatherRegions([])).toEqual([]);
    });
    test('groups neighbours when the trip spans several towns', () => {
        const groups = weatherRegions([...hanoi, ...haLong, at(20.25, 105.97)]);
        expect(groups.map((g) => g.stops).sort((a, b) => a[0] - b[0])).toEqual([[0, 1], [2, 3], [4]]);
    });
});

test('dayPhase follows the clock in Vietnam, not the device', () => {
    const utc = (h) => new Date(Date.UTC(2026, 11, 28, 0, h * 60));
    expect(dayPhase(utc(3))).toBe('day'); // 10:00
    expect(dayPhase(utc(10.5))).toBe('dusk'); // 17:30
    expect(dayPhase(utc(14))).toBe('night'); // 21:00
});

test('weatherOutlook only speaks when the chance of rain is known', () => {
    expect(weatherOutlook({ rainChance: null })).toBeNull();
    expect(weatherOutlook({ rainChance: 5 })).toBe('Ít khả năng mưa');
    expect(weatherOutlook({ rainChance: 72 })).toBe('Dễ có mưa (72%)');
});
