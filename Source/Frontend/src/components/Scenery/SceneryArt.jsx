// Shaded scenery pieces shared by the splash screen and the theme backdrops.
// Light always comes from the top left. Depth is built from gradients and cel-shading
// shapes, never SVG blur filters, which stutter on low-end phones.
import React from 'react';

export const Stops = ({ list }) => list.map(([offset, color, opacity = 1]) => (
    <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
));

export const VerticalGradient = ({ id, list }) => (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stops list={list} /></linearGradient>
);

/** Ball shading (lit from the top left) for leaves clumps, fruit, tree crowns... */
export const BallGradient = ({ id, light, base, dark }) => (
    <radialGradient id={id} cx="0.36" cy="0.24" r="0.85">
        <Stops list={[[0, light], [0.45, base], [1, dark]]} />
    </radialGradient>
);

/** Cloud with traditional curls. `fill` may be a gradient url. */
export const CurlCloud = ({ x, y, s = 1, flip = 1, fill, line = '#e9b98a' }) => (
    <g transform={`translate(${x} ${y}) scale(${s * flip} ${s})`}>
        <path d="M-58 22Q-60 8-44 8Q-42-8-25-6Q-16-24 4-18Q20-16 22-2Q38-6 42 8Q58 8 58 22Z" fill={fill} />
        <path d="M-32 12q-2-11 8-11 8 1 6 8-3 5-8 1M2 8q-3-15 10-15 10 2 7 11-4 6-10 1" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
    </g>
);

export const Bush = ({ x, y, s = 1 }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-24 9Q-31-2-20-7Q-18-18-7-15Q1-24 10-15Q21-17 21-6Q31-1 24 9Q12 15 0 11Q-13 15-24 9Z" fill="#4c7f3b" />
        <path d="M-20-1Q-22-7-14-8Q-12-16-4-12Q3-20 10-12Q17-13 17-6Q8-9 3-4Q-4-9-9-3Q-15-6-20-1Z" fill="#83ae4c" />
        <path d="M-12 5q4-4 8 0M4 4q4-4 8 0" fill="none" stroke="#386531" strokeWidth="2" strokeLinecap="round" />
    </g>
);

/** Traditional overlapping-wave scales as a line texture, laid over any colour. */
export const WaveTexture = ({ id, stroke = '#ffffff', fill }) => (
    <pattern id={id} width="28" height="14" patternUnits="userSpaceOnUse">
        <rect width="28" height="14" fill={fill} />
        {[[14, 7], [0, 14], [28, 14], [14, 21], [0, 28], [28, 28]].map(([x, y]) => (
            <g key={`${x}-${y}`} fill={fill} stroke={stroke} strokeWidth="1.1">
                <circle cx={x} cy={y} r="13" /><circle cx={x} cy={y} r="9" /><circle cx={x} cy={y} r="5" />
            </g>
        ))}
    </pattern>
);
