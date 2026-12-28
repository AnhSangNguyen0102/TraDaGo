import { getCurrentPosition } from './location';

const fix = { coords: { latitude: 10.5, longitude: 106.5 }, timestamp: 1 };
const mockGeolocation = (...results) => {
    const spy = jest.fn((resolve, reject) => {
        const next = results.shift();
        if (next.coords) resolve(next); else reject(next);
    });
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: spy }, configurable: true });
    return spy;
};

test('retries once with a longer timeout when the first fix times out', async () => {
    const spy = mockGeolocation({ code: 3 }, fix);
    await expect(getCurrentPosition({ timeout: 8000 })).resolves.toMatchObject({ latitude: 10.5, longitude: 106.5 });
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy.mock.calls[1][2]).toMatchObject({ timeout: 15000, enableHighAccuracy: false });
});

test('does not retry when permission is denied', async () => {
    const spy = mockGeolocation({ code: 1 });
    await expect(getCurrentPosition()).rejects.toMatchObject({ code: 1 });
    expect(spy).toHaveBeenCalledTimes(1);
});
