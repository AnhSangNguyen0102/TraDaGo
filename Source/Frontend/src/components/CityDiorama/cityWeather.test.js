import { classifyWeather, precipRate } from './cityWeather';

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
