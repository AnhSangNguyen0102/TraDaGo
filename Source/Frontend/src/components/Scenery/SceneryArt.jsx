// Shaded scenery pieces shared by the splash screen, the theme backdrops and the welcome screens.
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

/** Cartoon cloud with a pale blue underside. */
export const PuffyCloud = ({ className }) => (
    <svg className={className} viewBox="0 0 140 62" aria-hidden="true">
        <path d="M16 58Q2 57 3 45Q5 34 19 36Q20 20 36 20Q42 3 62 5Q80 6 85 20Q101 14 110 27Q115 33 113 39Q133 36 136 48Q136 58 122 58Z" fill="#ffffff" />
        <path d="M16 58Q2 57 3 45Q13 53 28 48Q42 56 58 48Q76 56 92 47Q110 54 136 48Q136 58 122 58Z" fill="#cfeafb" />
        <path d="M44 24Q49 13 60 13" fill="none" stroke="#e4f4fd" strokeWidth="4" strokeLinecap="round" />
    </svg>
);

/** Limestone tower on a 100x100 box, green on top, lit from the left. `rock` and `moss` are fills. */
export const Karst = ({ x, y, w, h, rock, moss, shade = '#6f9089', foot = '#4f9a45', flip = false }) => (
    <g transform={`translate(${flip ? x + w : x} ${y}) scale(${(flip ? -w : w) / 100} ${h / 100})`}>
        <path d="M4 100Q0 80 8 66Q7 46 17 36Q20 14 36 7Q52-2 66 8Q80 16 82 36Q93 48 91 66Q99 82 96 100Z" fill={rock} stroke="#54766f" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <path d="M60 12Q80 16 82 36Q93 48 91 66Q99 82 96 100H62Q70 84 62 70Q72 54 63 42Q68 26 60 12Z" fill={shade} opacity=".75" />
        <path d="M22 44Q27 56 22 70Q28 82 24 96M42 34Q48 50 41 62Q48 76 43 94" fill="none" stroke="#7d9c93" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path d="M31 42Q35 54 31 66M52 44Q55 58 51 74" fill="none" stroke="#f1f4e6" strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path d="M13 42Q11 33 19 31Q17 18 28 15Q31 3 44 3Q57-5 67 6Q80 9 80 22Q90 28 85 41Q78 48 72 38Q65 45 59 33Q51 40 45 28Q38 38 31 31Q26 46 13 42Z" fill={moss} stroke="#3b7a3a" strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d="M4 100Q1 88 10 85Q17 76 26 84Q36 78 42 88Q54 80 62 88Q74 78 82 87Q95 84 96 100Z" fill={foot} />
    </g>
);

/** Outline of a winding path from y=`from` to y=`to`; `center` and `half` (half width) take 0..1. */
export const trailPath = ({ from, to, center, half }) => {
    const left = [];
    const right = [];
    for (let i = 0; i <= 60; i += 1) {
        const t = i / 60;
        const y = (from + (to - from) * t ** 1.15).toFixed(1);
        left.push(`${(center(t) - half(t)).toFixed(1)} ${y}`);
        right.unshift(`${(center(t) + half(t)).toFixed(1)} ${y}`);
    }
    return `M${left.join('L')}L${right.join('L')}Z`;
};
