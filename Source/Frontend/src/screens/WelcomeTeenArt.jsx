// Decorations of the welcome screen that only the teen "Hiện đại & Pop" theme draws:
// a night map with a GPS radar behind the mascot card and terrain contour lines.
// Everything here stays faint so the neon cards keep the attention.
// Layout and colours: "Teen" welcome block in theme/age-themes.css.
import React from 'react';
import { Stops } from '../components/Scenery/SceneryArt';

const SPOKES = Array.from({ length: 12 }, (_, i) => i * 30);

const Radar = () => (
    <svg className="tn-radar" viewBox="-200 -200 400 400" aria-hidden="true">
        <g fill="none" stroke="#d6f0ff" strokeWidth="1.6">
            <circle r="96" /><circle r="128" /><circle r="164" />
            <path d="M-146 0A146 146 0 0 1-120-83M146 0A146 146 0 0 0 120-83M-112 60A127 127 0 0 0-60 112" strokeDasharray="5 6" />
            {SPOKES.map((a) => <path key={a} d={a % 90 ? 'M0-128V-176' : 'M0-96V-186'} transform={`rotate(${a})`} />)}
        </g>
        {/* sweep */}
        <path d="M0 0L142-82A164 164 0 0 1 164 0Z" fill="#7dd3fc" opacity=".5" />
        <g fill="#d6f0ff"><circle cx="-91" cy="-90" r="4" /><circle cx="112" cy="62" r="4" /><circle cx="-60" cy="152" r="3" /></g>
    </svg>
);

/* Contour lines: each line below the ridge follows it a little less closely. */
const LINES = 11;
const contours = (ridge) => Array.from({ length: LINES }, (_, k) => {
    const points = [];
    for (let x = 0; x <= 200; x += 5) {
        const y = 150 - ridge(x + k * 1.6) * (1 - k / LINES) + k * 5.5 + Math.sin(x / 13 + k * 0.7) * 1.8;
        points.push(`${x} ${y.toFixed(1)}`);
    }
    return `M${points.join('L')}`;
});
const bump = (x, at, width, height) => height * Math.exp(-(((x - at) / width) ** 2));
const LEFT_HILLS = contours((x) => bump(x, 22, 26, 92) + bump(x, 76, 22, 52) + bump(x, 128, 34, 22));
const RIGHT_HILLS = contours((x) => bump(x, 172, 22, 124) + bump(x, 122, 20, 58) + bump(x, 70, 30, 24));

const Hills = ({ className, lines }) => (
    <svg className={`tn-hills ${className}`} viewBox="0 0 200 220" aria-hidden="true">
        {lines.map((d) => <path key={d} d={d} fill="none" stroke="#b9d9ff" strokeWidth="1.3" />)}
    </svg>
);

/* [left %, top %, size px, colour] */
const STARS = [[7, 30, 15, '#c084fc'], [89, 18.5, 15, '#5eead4'], [79, 9, 6, '#5eead4'], [12, 47, 7, '#7dd3fc'], [5, 70, 9, '#5eead4'], [95, 72, 10, '#c084fc']];

export const TeenScene = () => (
    <div className="welcome-scene tn-scene" aria-hidden="true">
        <div className="tn-dots tn-dots-top" />
        <div className="tn-dots tn-dots-bottom" />
        <Radar />
        <Hills className="tn-hills-left" lines={LEFT_HILLS} />
        <Hills className="tn-hills-right" lines={RIGHT_HILLS} />
        {STARS.map(([left, top, size, color]) => (
            <svg key={`${left}-${top}`} viewBox="-10 -10 20 20" style={{ left: `${left}%`, top: `${top}%`, width: size, height: size }}>
                <path d="M0-10Q1.5-1.5 10 0Q1.5 1.5 0 10Q-1.5 1.5-10 0Q-1.5-1.5 0-10Z" fill={color} opacity=".75" />
            </svg>
        ))}
    </div>
);

/** Polished gold medal behind the mascot. */
export const GoldMedal = () => (
    <svg className="tn-medal" viewBox="-60 -60 120 120" aria-hidden="true">
        <defs>
            <linearGradient id="tn-rim" x1="0" y1="0" x2="1" y2="1"><Stops list={[[0, '#fff0a8'], [0.35, '#fbbf3a'], [0.7, '#d98a16'], [1, '#ffd766']]} /></linearGradient>
            <radialGradient id="tn-face" cx=".38" cy=".3" r=".8"><Stops list={[[0, '#fff3bd'], [0.55, '#fcd05a'], [1, '#e79a22']]} /></radialGradient>
        </defs>
        <circle r="58.5" fill="url(#tn-rim)" stroke="#8a500c" strokeWidth="1.6" />
        <circle r="51" fill="none" stroke="#b56d10" strokeWidth="1.6" />
        <circle r="46" fill="url(#tn-face)" stroke="#b56d10" strokeWidth="2" />
        <path d="M-53-15Q-46-42-20-52" fill="none" stroke="#fffbe6" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
);
