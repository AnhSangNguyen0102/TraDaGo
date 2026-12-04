// Shared SVG art for the "teen" (jungle adventure) theme.
import React from 'react';

/* A single leaf shape, pointing right from (0,0), length 1 unit before scaling. */
const LEAF = 'M0 0 C 0.3 -0.32 0.75 -0.3 1 0 C 0.75 0.3 0.3 0.32 0 0 Z';

export const Leaf = ({ x, y, r = 0, s = 30, fill = '#4caf50', vein = '#2e7d32' }) => (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
        <path d={LEAF} fill={fill} />
        <path d="M0.05 0 L0.92 0" stroke={vein} strokeWidth={0.04} />
    </g>
);

/* Bamboo stalk: segmented cane with a few leaves. */
const Bamboo = ({ x, top, width = 18, color = '#7cb342', dark = '#558b2f', leaves = [] }) => {
    const nodes = [];
    for (let y = top + 70; y < 820; y += 90) nodes.push(y);
    return (
        <g>
            <rect x={x} y={top} width={width} height={820 - top} rx={width / 2} fill={color} />
            <rect x={x + width * 0.18} y={top} width={width * 0.18} height={820 - top} fill="#ffffff" opacity="0.25" />
            {nodes.map((ny) => (
                <rect key={ny} x={x - 1.5} y={ny} width={width + 3} height={5} rx={2.5} fill={dark} />
            ))}
            {leaves.map((l, i) => (
                <Leaf key={i} x={x + width / 2} y={l.y} r={l.r} s={l.s || 38} fill={l.fill || '#689f38'} vein={dark} />
            ))}
        </g>
    );
};

/* Fern / jungle frond: a fan of leaves from one point. */
const Frond = ({ x, y, angles, s = 70, fill = '#388e3c', vein = '#1b5e20' }) => (
    <g>
        {angles.map((a, i) => (
            <Leaf key={i} x={x} y={y} r={a} s={s - (i % 2) * 12} fill={fill} vein={vein} />
        ))}
    </g>
);

/* Full-screen jungle scene (sky, misty mountains, canopy, bamboo, fronds). */
export const JungleBackground = ({ className = 'jungle-bg', idPrefix = 'jg' }) => (
    <svg className={className} viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
            <linearGradient id={`${idPrefix}-sky`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#8fd3f4" />
                <stop offset="0.55" stopColor="#d4f1f9" />
                <stop offset="1" stopColor="#e8f5e1" />
            </linearGradient>
            <linearGradient id={`${idPrefix}-mist`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.75" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
        </defs>

        <rect width="400" height="800" fill={`url(#${idPrefix}-sky)`} />

        <g fill="#ffffff" opacity="0.85">
            <ellipse cx="70" cy="120" rx="50" ry="14" />
            <ellipse cx="95" cy="110" rx="28" ry="16" />
            <ellipse cx="320" cy="200" rx="56" ry="13" />
            <ellipse cx="300" cy="190" rx="26" ry="14" />
        </g>

        <path d="M0 360 L60 270 L110 320 L170 220 L235 310 L290 250 L350 330 L400 290 L400 520 L0 520 Z" fill="#a7d3c8" />
        <path d="M0 420 L50 350 L95 390 L150 300 L210 380 L265 330 L330 400 L400 350 L400 560 L0 560 Z" fill="#7fbf9e" />
        <rect y="330" width="400" height="140" fill={`url(#${idPrefix}-mist)`} />
        <path d="M0 520 Q 70 450 140 500 Q 210 440 280 495 Q 340 455 400 480 L400 640 L0 640 Z" fill="#5ea86b" />

        <g fill="#3f8f4f">
            <circle cx="20" cy="560" r="55" />
            <circle cx="95" cy="580" r="50" />
            <circle cx="170" cy="575" r="45" />
            <circle cx="250" cy="585" r="52" />
            <circle cx="330" cy="565" r="55" />
            <circle cx="395" cy="580" r="45" />
            <rect y="575" width="400" height="230" />
        </g>
        <g fill="#2f7a3f">
            <circle cx="50" cy="660" r="60" />
            <circle cx="160" cy="680" r="55" />
            <circle cx="270" cy="670" r="60" />
            <circle cx="370" cy="655" r="55" />
            <rect y="670" width="400" height="140" />
        </g>

        <Bamboo x={352} top={150} width={20} leaves={[
            { y: 250, r: 200 }, { y: 255, r: 160, fill: '#7cb342' }, { y: 420, r: 210 }, { y: 560, r: 150 },
        ]} />
        <Bamboo x={378} top={90} width={16} color="#8bc34a" leaves={[{ y: 200, r: 190 }, { y: 360, r: 170 }]} />
        <Bamboo x={322} top={330} width={14} color="#9ccc65" leaves={[{ y: 430, r: 215, s: 30 }]} />

        <Bamboo x={8} top={230} width={16} color="#8bc34a" leaves={[{ y: 330, r: -20 }, { y: 480, r: 15 }]} />
        <Bamboo x={-8} top={170} width={18} leaves={[{ y: 290, r: 10 }]} />

        <Frond x={-10} y={800} angles={[-80, -60, -40, -20, 0]} s={110} fill="#2e7d32" />
        <Frond x={410} y={800} angles={[-100, -120, -140, -160, 180]} s={110} fill="#2e7d32" />
        <Frond x={60} y={810} angles={[-95, -70, -50]} s={80} fill="#43a047" />
        <Frond x={340} y={810} angles={[-85, -110, -130]} s={80} fill="#43a047" />
    </svg>
);

/* Small vine draped over a corner (used on signs / frames). */
export const CornerVine = ({ className = '' }) => (
    <svg className={className} viewBox="0 0 80 90" aria-hidden="true">
        <path d="M4 4 C 30 10 40 30 34 55 C 30 70 38 80 46 86" fill="none" stroke="#33691e" strokeWidth="3.5" strokeLinecap="round" />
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
                fill="none" stroke="#3e6b1f" strokeWidth="4" />
            {leaves}
        </svg>
    );
};
