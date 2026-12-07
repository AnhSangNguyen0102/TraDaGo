// Full-screen decorative backgrounds for each age theme.
// All variants are rendered; theme/age-themes.css shows the one matching
// <body data-age-theme>. They are aria-hidden and ignore pointer events.
import React from 'react';
import { JungleBackground, Leaf } from '../Jungle/JungleArt';

/* ---------- A. Cartoon: sunny sky, rolling hills, round trees ---------- */
const Tree = ({ x, y, r = 22, color = '#43a047', light = '#66bb6a' }) => (
    <g>
        <rect x={x - 3} y={y} width={6} height={r * 0.9} rx={3} fill="#8d5a32" />
        <circle cx={x} cy={y - r * 0.2} r={r} fill={color} />
        <circle cx={x - r * 0.35} cy={y - r * 0.5} r={r * 0.45} fill={light} />
    </g>
);

const Cloud = ({ x, y, s = 1 }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff">
        <ellipse cx="0" cy="0" rx="42" ry="16" />
        <circle cx="-16" cy="-8" r="16" />
        <circle cx="10" cy="-14" r="20" />
        <circle cx="30" cy="-4" r="13" />
    </g>
);

export const CartoonBackground = ({ idPrefix = 'ct' }) => (
    <svg className="bd-cartoon" viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
            <linearGradient id={`${idPrefix}-sky`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#4fc3f7" />
                <stop offset="0.55" stopColor="#b3e5fc" />
                <stop offset="1" stopColor="#e1f5fe" />
            </linearGradient>
            <radialGradient id={`${idPrefix}-sun`}>
                <stop offset="0.55" stopColor="#ffe066" />
                <stop offset="1" stopColor="#ffe066" stopOpacity="0" />
            </radialGradient>
        </defs>
        <rect width="400" height="800" fill={`url(#${idPrefix}-sky)`} />
        <circle cx="340" cy="90" r="60" fill={`url(#${idPrefix}-sun)`} />
        <circle cx="340" cy="90" r="30" fill="#ffd54f" />

        <Cloud x={70} y={120} s={1.1} />
        <Cloud x={250} y={210} s={0.8} />
        <Cloud x={120} y={330} s={0.7} />
        <Cloud x={330} y={380} s={0.9} />

        <path d="M0 560 Q 90 470 200 540 Q 300 470 400 530 L400 800 L0 800 Z" fill="#9ccc65" />
        <path d="M0 620 Q 120 560 230 615 Q 320 570 400 600 L400 800 L0 800 Z" fill="#7cb342" />
        <path d="M0 700 Q 140 650 260 700 Q 340 670 400 690 L400 800 L0 800 Z" fill="#689f38" />

        <Tree x={40} y={540} r={26} />
        <Tree x={90} y={555} r={18} color="#2e7d32" light="#43a047" />
        <Tree x={360} y={530} r={28} />
        <Tree x={310} y={560} r={18} color="#2e7d32" light="#43a047" />
        <Tree x={200} y={610} r={16} />
        <Tree x={25} y={690} r={30} color="#388e3c" />
        <Tree x={380} y={680} r={32} color="#388e3c" />

        <g fill="#ffffff">
            <circle cx="140" cy="660" r="3" /><circle cx="260" cy="650" r="3" /><circle cx="300" cy="730" r="3" />
        </g>
        <g fill="#ff8a80">
            <circle cx="160" cy="720" r="3" /><circle cx="230" cy="740" r="3" /><circle cx="100" cy="760" r="3" />
        </g>
    </svg>
);

/* ---------- C. Ink-wash: misty mountains, bamboo, rice paper ---------- */
const InkBamboo = ({ x, top, w = 7, opacity = 0.75 }) => {
    const nodes = [];
    for (let y = top + 60; y < 820; y += 70) nodes.push(y);
    return (
        <g opacity={opacity}>
            <rect x={x} y={top} width={w} height={820 - top} fill="#4f5d4a" />
            {nodes.map((ny) => (
                <rect key={ny} x={x - 1} y={ny} width={w + 2} height={2.5} fill="#2f3a2c" />
            ))}
        </g>
    );
};

export const InkBackground = ({ idPrefix = 'ink' }) => (
    <svg className="bd-ink" viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
            <linearGradient id={`${idPrefix}-paper`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f3eee2" />
                <stop offset="1" stopColor="#e3dccb" />
            </linearGradient>
            <filter id={`${idPrefix}-soft`} x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation="3" />
            </filter>
            <linearGradient id={`${idPrefix}-m1`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#9aa596" stopOpacity="0.8" />
                <stop offset="1" stopColor="#9aa596" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${idPrefix}-m2`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6f7d6b" stopOpacity="0.85" />
                <stop offset="1" stopColor="#6f7d6b" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${idPrefix}-m3`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#4c5a49" stopOpacity="0.9" />
                <stop offset="1" stopColor="#4c5a49" stopOpacity="0.05" />
            </linearGradient>
            {/* bamboo fades out behind the cards in the middle of the screen */}
            <linearGradient id={`${idPrefix}-fadeMid`} x1="0" y1="0" x2="0" y2="800" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#fff" stopOpacity="1" />
                <stop offset="0.28" stopColor="#fff" stopOpacity="0.9" />
                <stop offset="0.45" stopColor="#fff" stopOpacity="0.18" />
                <stop offset="0.72" stopColor="#fff" stopOpacity="0.18" />
                <stop offset="0.92" stopColor="#fff" stopOpacity="0.6" />
            </linearGradient>
            <mask id={`${idPrefix}-bambooMask`} maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="800">
                <rect width="400" height="800" fill={`url(#${idPrefix}-fadeMid)`} />
            </mask>
        </defs>
        <rect width="400" height="800" fill={`url(#${idPrefix}-paper)`} />
        <circle cx="300" cy="150" r="34" fill="#c8553d" opacity="0.18" />

        <g filter={`url(#${idPrefix}-soft)`}>
            <path d="M-20 360 C 30 300 60 250 95 210 C 120 250 140 300 170 330 C 200 270 240 200 280 160 C 310 220 340 290 420 330 L420 520 L-20 520 Z" fill={`url(#${idPrefix}-m1)`} />
            <path d="M-20 470 C 40 420 70 360 110 330 C 140 380 170 420 210 440 C 250 380 290 330 330 300 C 360 350 390 400 420 420 L420 640 L-20 640 Z" fill={`url(#${idPrefix}-m2)`} />
            <path d="M-20 600 C 50 560 90 500 140 470 C 170 520 200 560 250 575 C 290 530 330 500 370 485 C 390 520 410 560 420 570 L420 800 L-20 800 Z" fill={`url(#${idPrefix}-m3)`} />
        </g>
        <rect y="430" width="400" height="60" fill="#f3eee2" opacity="0.55" />
        <rect y="560" width="400" height="50" fill="#f3eee2" opacity="0.45" />

        <g mask={`url(#${idPrefix}-bambooMask)`}>
        {/* bamboo grove, left */}
        <InkBamboo x={14} top={60} w={8} />
        <InkBamboo x={38} top={180} w={6} opacity={0.55} />
        <InkBamboo x={60} top={320} w={5} opacity={0.4} />
        <g opacity="0.7">
            <Leaf x={18} y={140} r={-15} s={40} fill="#3f4d3b" vein="#2f3a2c" />
            <Leaf x={18} y={150} r={20} s={34} fill="#55644f" vein="#2f3a2c" />
            <Leaf x={18} y={260} r={-30} s={36} fill="#3f4d3b" vein="#2f3a2c" />
            <Leaf x={41} y={250} r={10} s={30} fill="#55644f" vein="#2f3a2c" />
            <Leaf x={41} y={380} r={-20} s={30} fill="#3f4d3b" vein="#2f3a2c" />
            <Leaf x={63} y={400} r={15} s={26} fill="#55644f" vein="#2f3a2c" />
        </g>
        {/* bamboo, right (faint) */}
        <InkBamboo x={372} top={240} w={6} opacity={0.35} />
        <g opacity="0.35">
            <Leaf x={375} y={320} r={200} s={32} fill="#3f4d3b" vein="#2f3a2c" />
            <Leaf x={375} y={330} r={160} s={28} fill="#55644f" vein="#2f3a2c" />
        </g>
        </g>
    </svg>
);

/* ---------- Wrapper ---------- */
const ThemeBackdrop = ({ className = '', idPrefix = 'bd' }) => (
    <div className={`theme-backdrop ${className}`} aria-hidden="true">
        <JungleBackground className="bd-jungle" idPrefix={`${idPrefix}-jg`} />
        <CartoonBackground idPrefix={`${idPrefix}-ct`} />
        <InkBackground idPrefix={`${idPrefix}-ink`} />
        <div className="bd-pop" />
    </div>
);

export default ThemeBackdrop;
