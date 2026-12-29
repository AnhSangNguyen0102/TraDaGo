// Vines of the "jungle" (adventure) theme.
import React from 'react';

/* A single leaf shape, pointing right from (0,0), length 1 unit before scaling. */
const LEAF = 'M0 0 C 0.3 -0.32 0.75 -0.3 1 0 C 0.75 0.3 0.3 0.32 0 0 Z';

// Lower half in shadow, a sheen on the upper half; works on any leaf colour.
export const Leaf = ({ x, y, r = 0, s = 30, fill = '#4caf50', vein = '#2e7d32' }) => (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
        <path d={LEAF} fill={fill} />
        <path d="M0 0 C 0.3 0.32 0.75 0.3 1 0 C 0.7 0.06 0.3 0.07 0 0 Z" fill="#0b3a1c" opacity="0.28" />
        <path d="M0.16 -0.09 C 0.36 -0.21 0.62 -0.2 0.8 -0.09 C 0.6 -0.13 0.36 -0.13 0.16 -0.09 Z" fill="#ffffff" opacity="0.42" />
        <path d="M0.05 0 L0.92 0" stroke={vein} strokeWidth={0.04} />
        <path d="M0.3 0 L0.42 -0.13 M0.52 0 L0.64 -0.13 M0.3 0 L0.42 0.13 M0.52 0 L0.64 0.13" stroke={vein} strokeWidth={0.022} opacity="0.6" />
    </g>
);

/* Small vine draped over a corner (used on signs / frames). */
export const CornerVine = ({ className = '' }) => (
    <svg className={className} viewBox="0 0 80 90" aria-hidden="true">
        <path d="M4 4 C 30 10 40 30 34 55 C 30 70 38 80 46 86" fill="none" stroke="#2c5a18" strokeWidth="4.4" strokeLinecap="round" />
        <path d="M4 3 C 30 9 39 30 33 55" fill="none" stroke="#7fae45" strokeWidth="1.5" strokeLinecap="round" />
        <Leaf x={14} y={6} r={-30} s={18} fill="#7cb342" vein="#33691e" />
        <Leaf x={30} y={20} r={20} s={20} fill="#8bc34a" vein="#33691e" />
        <Leaf x={36} y={40} r={160} s={18} fill="#689f38" vein="#33691e" />
        <Leaf x={33} y={58} r={30} s={17} fill="#7cb342" vein="#33691e" />
        <Leaf x={40} y={76} r={150} s={15} fill="#8bc34a" vein="#33691e" />
    </svg>
);

/* Tall vine running down a screen edge. Height scales with the container. */
export const EdgeVine = ({ className = '', flip = false }) => {
    const leaves = [];
    for (let y = 20; y < 1000; y += 46) {
        const side = (y / 46) % 2 < 1 ? 1 : -1;
        leaves.push(
            <Leaf key={y} x={14 + Math.sin(y / 60) * 6} y={y} r={side > 0 ? 25 : 155} s={20 + (y % 3) * 3}
                fill={side > 0 ? '#7cb342' : '#558b2f'} vein="#33691e" />
        );
    }
    return (
        <svg className={className} viewBox="0 0 40 1000" preserveAspectRatio="xMidYMin slice" aria-hidden="true"
            style={flip ? { transform: 'scaleX(-1)' } : undefined}>
            <path d="M14 0 C 22 120 6 240 16 360 C 24 480 6 600 15 720 C 22 840 8 920 14 1000"
                fill="none" stroke="#335a1a" strokeWidth="4.6" />
            <path d="M13 0 C 21 120 5 240 15 360 C 23 480 5 600 14 720 C 21 840 7 920 13 1000"
                fill="none" stroke="#7fae45" strokeWidth="1.4" />
            {leaves}
        </svg>
    );
};
