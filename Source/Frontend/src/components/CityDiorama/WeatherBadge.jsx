// Weather icon for labels and cards, and the widget at the top of the trip map.
import React from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSun, Cloudy, Moon, Snowflake, Sun } from 'lucide-react';
import { weatherLabel, weatherOutlook } from './cityWeather';

const ICONS = {
    clear: [Sun, '#e8920c'], fair: [CloudSun, '#e8920c'], cloudy: [Cloud, '#6d8aa3'], overcast: [Cloudy, '#64788c'], fog: [CloudFog, '#7a8a99'],
    drizzle: [CloudDrizzle, '#3c86c4'], rain: [CloudRain, '#2f78bd'], storm: [CloudLightning, '#6a5acd'], snow: [Snowflake, '#4aa3d8'],
};

export const WeatherIcon = ({ weather, night = false, size = 16 }) => {
    let [Icon, color] = ICONS[weather.kind] || ICONS.fair;
    if (night && weather.kind === 'clear') [Icon, color] = [Moon, '#5b6fb5'];
    if (night && weather.kind === 'fair') [Icon, color] = [CloudMoon, '#5b6fb5'];
    return <Icon size={size} color={color} strokeWidth={2.3} aria-hidden="true" />;
};

export const WeatherWidget = ({ weather }) => {
    const outlook = weatherOutlook(weather);
    return (
        <div className="trip-hud-weather" role="status">
            <WeatherIcon weather={weather} night={weather.night} size={28} />
            <span>
                <b>{weatherLabel(weather, weather.night)} · {Math.round(weather.temp)}°C</b>
                {outlook && <small>{outlook}</small>}
            </span>
        </div>
    );
};
