// Current weather of the trip's city, turned into what the diorama shows:
// how many clouds and how dark, rain or snow, lightning, haze.
// One reading for the whole city (its centre), refreshed every 15 minutes.
import { useEffect, useState } from 'react';
import { API_BASE } from '../../config/api';

/** WMO weather code (Open-Meteo) → diorama sky. */
export const classifyWeather = (code, windspeed = 8) => {
    const c = Number(code);
    const wind = Math.min(2.4, 0.3 + (Number(windspeed) || 0) / 14);
    const base = { code: c, wind, cover: 0.4, dark: 0, rain: 0, snow: false, storm: false, fog: 0 };
    if (!Number.isFinite(c)) return null;
    if (c === 0) return { ...base, kind: 'clear', label: 'trời nắng đẹp', cover: 0 };
    if (c === 1) return { ...base, kind: 'fair', label: 'trời quang, ít mây', cover: 0.18 };
    if (c === 2) return { ...base, kind: 'cloudy', label: 'trời có mây', cover: 0.55 };
    if (c === 3) return { ...base, kind: 'overcast', label: 'trời nhiều mây, âm u', cover: 1, dark: 0.35 };
    if (c === 45 || c === 48) return { ...base, kind: 'fog', label: 'trời có sương mù', cover: 0.7, dark: 0.2, fog: 1 };
    if (c >= 51 && c <= 57) return { ...base, kind: 'drizzle', label: 'trời mưa phùn', cover: 0.9, dark: 0.4, rain: 0.3 };
    if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) {
        const heavy = c === 65 || c === 67 || c === 82;
        return { ...base, kind: 'rain', label: heavy ? 'trời mưa to' : 'trời đang mưa', cover: 1, dark: heavy ? 0.6 : 0.5, rain: heavy ? 1 : 0.65 };
    }
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { ...base, kind: 'snow', label: 'trời có tuyết', cover: 1, dark: 0.25, rain: 0.6, snow: true };
    if (c >= 95) return { ...base, kind: 'storm', label: 'trời đang mưa giông', cover: 1, dark: 0.8, rain: 1, storm: true, wind: Math.max(wind, 1.4) };
    return { ...base, kind: 'fair', label: 'trời đẹp', cover: 0.3 };
};

// DEV: /?trip-map-demo&weather=storm|rain|drizzle|overcast|cloudy|fog|clear|snow
const DEV_CODES = { clear: 0, fair: 1, cloudy: 2, overcast: 3, fog: 45, drizzle: 53, rain: 63, heavy: 65, snow: 73, storm: 95 };
const devOverride = () => {
    if (process.env.NODE_ENV !== 'development') return null;
    const w = new URLSearchParams(window.location.search).get('weather');
    return w && DEV_CODES[w] != null ? { weathercode: DEV_CODES[w], temperature: 27, windspeed: 12 } : null;
};

const cache = new Map(); // "lat,lng" → { at, data }
const TTL = 15 * 60 * 1000;

const fetchJson = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
};

/** Backend first (it proxies Open-Meteo); Open-Meteo directly if that fails. */
const loadWeather = async (lat, lng) => {
    const dev = devOverride();
    if (dev) return dev;
    try {
        const d = await fetchJson(`${API_BASE}/api/discovery/weather?lat=${lat}&lon=${lng}`);
        if (d && d.weathercode != null) return { weathercode: d.weathercode, temperature: d.temp, windspeed: d.windspeed };
    } catch (_) { /* fall through */ }
    const d = await fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`);
    const cw = d && d.current_weather;
    if (!cw) throw new Error('no weather');
    return { weathercode: cw.weathercode, temperature: cw.temperature, windspeed: cw.windspeed };
};

/** Weather of the city around `anchor` ({lat, lng}); null until known or on failure. */
export const useCityWeather = (anchor) => {
    const lat = anchor && Number.isFinite(anchor.lat) ? anchor.lat.toFixed(2) : null;
    const lng = anchor && Number.isFinite(anchor.lng) ? anchor.lng.toFixed(2) : null;
    const [weather, setWeather] = useState(null);

    useEffect(() => {
        if (lat == null || lng == null) return undefined;
        let alive = true;
        const key = `${lat},${lng}`;
        const run = async () => {
            const hit = cache.get(key);
            let raw = hit && Date.now() - hit.at < TTL ? hit.data : null;
            if (!raw) {
                try {
                    raw = await loadWeather(lat, lng);
                    cache.set(key, { at: Date.now(), data: raw });
                } catch (_) {
                    raw = null;
                }
            }
            if (!alive) return;
            const sky = raw ? classifyWeather(raw.weathercode, raw.windspeed) : null;
            setWeather(sky ? { ...sky, temp: raw.temperature } : null);
        };
        run();
        const timer = setInterval(run, TTL);
        return () => { alive = false; clearInterval(timer); };
    }, [lat, lng]);

    return weather;
};
