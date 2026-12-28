// Current weather of a trip, turned into what the island shows: how many clouds and how
// dark, rain or snow, lightning, haze. A trip within one town needs a single reading; a
// trip that spans several towns is split into 2-3 regions, each with its own reading.
import { useEffect, useState } from 'react';
import { API_BASE } from '../../config/api';
import { haversineKm } from './layout';

const num = (v) => (v == null || v === '' ? NaN : Number(v));
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** WMO weather code (Open-Meteo) alone → diorama sky. Used when no measurements came back. */
const skyFromCode = (c, base) => {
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
    if (c >= 95) return { ...base, kind: 'storm', label: 'trời đang mưa giông', cover: 1, dark: 0.8, rain: 1, storm: true, wind: Math.max(base.wind, 1.4) };
    return { ...base, kind: 'fair', label: 'trời đẹp', cover: 0.3 };
};

/** How much of the sky looks clouded (0..1): low and mid cloud count, thin high cirrus barely does. */
const visibleCover = ({ cloud, cloudLow, cloudMid }) => {
    const low = num(cloudLow);
    const mid = num(cloudMid);
    const total = num(cloud);
    if (Number.isFinite(low) || Number.isFinite(mid)) {
        return clamp01(Math.max(low || 0, (mid || 0) * 0.8, Number.isFinite(total) ? total * 0.35 : 0) / 100);
    }
    return Number.isFinite(total) ? clamp01(total / 100) : NaN;
};

const skyFromCover = (cover, low, base) => {
    if (cover < 0.15) return { ...base, kind: 'clear', label: 'trời nắng đẹp', cover: 0 };
    if (cover < 0.4) return { ...base, kind: 'fair', label: 'trời nắng, ít mây', cover };
    if (cover < 0.75) return { ...base, kind: 'cloudy', label: 'trời có mây', cover };
    return { ...base, kind: 'overcast', label: 'trời nhiều mây, âm u', cover: 1, dark: low >= 60 ? 0.35 : 0.15 };
};

/**
 * Current weather → diorama sky.
 * `obs` holds what was measured: cloud cover (%) in total / low / mid, and the
 * precipitation rate in mm/h. The weather code is a model's label and often says
 * "drizzle" or "thunderstorm" for 0.1 mm/h under a mostly clear sky (HCMC afternoons),
 * so when measurements are there they decide rain and clouds; the code only adds what
 * they cannot tell (fog, snow, thunder).
 */
export const classifyWeather = (code, windspeed = 8, obs = {}) => {
    const c = Number(code);
    if (!Number.isFinite(c)) return null;
    const wind = Math.min(2.4, 0.3 + (Number(windspeed) || 0) / 14);
    const base = { code: c, wind, cover: 0.4, dark: 0, rain: 0, snow: false, storm: false, fog: 0 };

    const rate = num(obs.precipRate);
    const cover = visibleCover(obs);
    if (!Number.isFinite(rate) && !Number.isFinite(cover)) return skyFromCode(c, base);

    const snowCode = (c >= 71 && c <= 77) || c === 85 || c === 86;
    if (snowCode && !(rate < 0.1)) return skyFromCode(c, base);
    if ((c === 45 || c === 48) && !(rate >= 0.3)) return { ...skyFromCode(c, base), cover: Number.isFinite(cover) ? Math.max(cover, 0.5) : 0.7 };

    const low = num(obs.cloudLow);
    if (Number.isFinite(rate) && rate >= 0.3) {
        const sky = { ...base, cover: Math.max(Number.isFinite(cover) ? cover : 0, 0.85) };
        if (c >= 95 && rate >= 1) return { ...sky, kind: 'storm', label: 'trời đang mưa giông', cover: 1, dark: 0.8, rain: 1, storm: true, wind: Math.max(wind, 1.4) };
        if (rate >= 4) return { ...sky, kind: 'rain', label: 'trời mưa to', cover: 1, dark: 0.6, rain: 1 };
        if (rate >= 1) return { ...sky, kind: 'rain', label: 'trời đang mưa', cover: 1, dark: 0.5, rain: 0.65 };
        return { ...sky, kind: 'drizzle', label: 'trời mưa lất phất', dark: 0.3, rain: 0.3 };
    }
    // No rain worth drawing: the sky is what the clouds say, whatever the code claims.
    if (Number.isFinite(cover)) return skyFromCover(cover, low, base);
    // Rain measured as none but no cloud figures: drop the rain, keep the code's clouds.
    const sky = skyFromCode(c, base);
    if (sky.rain > 0 && !sky.snow) return skyFromCover(Math.min(sky.cover, 0.6), NaN, base);
    return sky;
};

/** Precipitation of the last interval (mm per `interval` seconds) → mm/h. */
export const precipRate = (precipitation, interval) => {
    const p = num(precipitation);
    if (!Number.isFinite(p)) return NaN;
    const secs = num(interval);
    return p * (3600 / (Number.isFinite(secs) && secs > 0 ? secs : 900));
};

const SHORT = {
    clear: 'Nắng ráo', fair: 'Nắng nhẹ', cloudy: 'Có mây', overcast: 'Nhiều mây', fog: 'Sương mù',
    drizzle: 'Mưa nhẹ', rain: 'Mưa rào', storm: 'Mưa giông', snow: 'Tuyết rơi',
};

/** "Nắng ráo", "Mưa rào"... for labels and cards. */
export const weatherLabel = (weather, night = false) => {
    if (night && weather.kind === 'clear') return 'Trời quang';
    if (night && weather.kind === 'fair') return 'Ít mây';
    return SHORT[weather.kind] || 'Thời tiết đẹp';
};

/** Second line of the weather widget: the chance of rain in the next hours. */
export const weatherOutlook = (weather) => {
    const chance = Number(weather.rainChance);
    if (weather.rainChance == null || !Number.isFinite(chance)) return null;
    if (chance >= 60) return `Dễ có mưa (${chance}%)`;
    if (chance >= 30) return `Có thể mưa (${chance}%)`;
    return 'Ít khả năng mưa';
};

/** 'day' | 'dusk' (also dawn) | 'night' by the clock in Vietnam. */
export const dayPhase = (now = new Date()) => {
    const h = ((now.getUTCHours() + 7) % 24) + now.getUTCMinutes() / 60;
    if (h >= 6.25 && h < 16.75) return 'day';
    if ((h >= 5 && h < 6.25) || (h >= 16.75 && h < 18.5)) return 'dusk';
    return 'night';
};

const REGION_RADIUS_KM = 20;

/** Split a wide trip into 2-3 groups of nearby stops; [] when one reading is enough. */
export const weatherRegions = (stops) => {
    const pts = stops
        .map((s, index) => ({ index, lat: Number(s.latitude), lng: Number(s.longitude) }))
        .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && (p.lat !== 0 || p.lng !== 0));
    if (pts.length < 2) return [];
    const centre = (list) => ({
        lat: list.reduce((n, p) => n + p.lat, 0) / list.length,
        lng: list.reduce((n, p) => n + p.lng, 0) / list.length,
    });
    const mid = centre(pts);
    const radius = Math.max(...pts.map((p) => haversineKm(p, mid)));
    if (radius <= REGION_RADIUS_KM) return [];

    // farthest-point seeds, then a few rounds of k-means
    const k = radius > 45 && pts.length >= 4 ? 3 : 2;
    const nearestOf = (p, list) => Math.min(...list.map((c) => haversineKm(p, c)));
    const farthest = (list) => pts.reduce((a, b) => (nearestOf(b, list) > nearestOf(a, list) ? b : a));
    const assign = (list) => {
        const groups = list.map(() => []);
        pts.forEach((p) => {
            const d = list.map((c) => haversineKm(p, c));
            groups[d.indexOf(Math.min(...d))].push(p);
        });
        return groups.filter((g) => g.length);
    };
    const seeds = [farthest([mid])];
    while (seeds.length < k) seeds.push(farthest(seeds));
    let groups = assign(seeds);
    for (let round = 0; round < 5; round += 1) groups = assign(groups.map(centre));
    const centres = groups.map(centre);
    return groups.map((g, i) => ({ ...centres[i], stops: g.map((p) => p.index) }));
};

// DEV: /?trip-map-demo&weather=storm|rain|drizzle|overcast|cloudy|fog|clear|snow|mix
const DEV_CODES = { clear: 0, fair: 1, cloudy: 2, overcast: 3, fog: 45, drizzle: 53, rain: 63, heavy: 65, snow: 73, storm: 95 };
const devOverride = (region = 0) => {
    if (process.env.NODE_ENV !== 'development') return null;
    let w = new URLSearchParams(window.location.search).get('weather');
    if (w === 'mix') w = ['clear', 'rain', 'overcast'][region % 3];
    return w && DEV_CODES[w] != null ? { weathercode: DEV_CODES[w], temperature: 27 - region, windspeed: 12, rainChance: w === 'clear' ? 10 : 65 } : null;
};

const cache = new Map(); // "lat,lng" → { at, data }
const TTL = 30 * 60 * 1000;

const fetchJson = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
};

const OM_CURRENT = 'temperature_2m,weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,precipitation,is_day,wind_speed_10m';

/** Backend first (it proxies Open-Meteo); Open-Meteo directly if that fails. */
const loadWeather = async (lat, lng, region) => {
    const dev = devOverride(region);
    if (dev) return dev;
    try {
        const d = await fetchJson(`${API_BASE}/api/discovery/weather?lat=${lat}&lon=${lng}`);
        if (d && d.weathercode != null) {
            return {
                weathercode: d.weathercode, temperature: d.temp, windspeed: d.windspeed,
                cloud: d.cloud_cover, cloudLow: d.cloud_cover_low, cloudMid: d.cloud_cover_mid,
                precipRate: precipRate(d.precipitation, d.interval), rainChance: d.rain_chance,
            };
        }
    } catch (_) { /* fall through */ }
    const d = await fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=${OM_CURRENT}&hourly=precipitation_probability&forecast_hours=6`);
    const cur = d && d.current;
    if (!cur) throw new Error('no weather');
    return {
        weathercode: cur.weather_code, temperature: cur.temperature_2m, windspeed: cur.wind_speed_10m,
        cloud: cur.cloud_cover, cloudLow: cur.cloud_cover_low, cloudMid: cur.cloud_cover_mid,
        precipRate: precipRate(cur.precipitation, cur.interval),
        rainChance: Math.max(...((d.hourly && d.hourly.precipitation_probability) || []).filter((v) => v != null), -1),
    };
};

/** One reading for a point, from the cache when it is fresh; null on failure. */
const readSky = async (point, region) => {
    const lat = point.lat.toFixed(2);
    const lng = point.lng.toFixed(2);
    const key = `${lat},${lng}`;
    const hit = cache.get(key);
    let raw = hit && Date.now() - hit.at < TTL ? hit.data : null;
    if (!raw) {
        try {
            raw = await loadWeather(lat, lng, region);
            cache.set(key, { at: Date.now(), data: raw });
        } catch (_) {
            return null;
        }
    }
    const sky = classifyWeather(raw.weathercode, raw.windspeed, raw);
    return sky ? { ...sky, temp: raw.temperature, rainChance: raw.rainChance >= 0 ? raw.rainChance : null } : null;
};

/**
 * Weather of a trip: { main, regions }. `main` is the sky around `anchor` ({ lat, lng });
 * `regions` ([{ stops: [index], weather }]) is empty unless the stops lie far apart.
 */
export const useTripWeather = (anchor, stops) => {
    const [state, setState] = useState({ main: null, regions: [] });
    const groups = weatherRegions(stops);
    const key = [
        anchor && Number.isFinite(anchor.lat) && Number.isFinite(anchor.lng) ? `${anchor.lat.toFixed(2)},${anchor.lng.toFixed(2)}` : '',
        ...groups.map((g) => `${g.lat.toFixed(2)},${g.lng.toFixed(2)}:${g.stops.join('.')}`),
    ].join('|');

    useEffect(() => {
        if (!key.split('|')[0]) return undefined;
        let alive = true;
        const run = async () => {
            const [main, ...skies] = await Promise.all([readSky(anchor, 0), ...groups.map(readSky)]);
            if (!alive) return;
            setState({ main, regions: groups.map((g, i) => ({ stops: g.stops, weather: skies[i] })).filter((g) => g.weather) });
        };
        run();
        const timer = setInterval(run, TTL);
        return () => { alive = false; clearInterval(timer); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    return state;
};
