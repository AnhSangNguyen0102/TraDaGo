// Full-screen decorative backgrounds for each age theme.
// All variants are rendered; theme/age-themes.css shows the one matching
// <body data-age-theme>. They are aria-hidden and ignore pointer events.
import React from 'react';
import { JungleBackground, Leaf } from '../Jungle/JungleArt';
import { BallGradient, CurlCloud, Stops, VerticalGradient } from '../Scenery/SceneryArt';

/* ---------- A. Cartoon: sunny sky, rolling hills, round trees ---------- */
const Tree = ({ x, y, r = 22, skin, trunk }) => (
    <g>
        <ellipse cx={x + r * 0.3} cy={y + r * 0.92} rx={r * 0.95} ry={r * 0.2} fill="#2f6b26" opacity="0.35" />
        <path d={`M${x - r * 0.16} ${y + r * 0.92}V${y}H${x + r * 0.16}V${y + r * 0.92}Z`} fill={trunk} />
        <circle cx={x + r * 0.42} cy={y} r={r * 0.68} fill={skin} />
        <circle cx={x - r * 0.45} cy={y + r * 0.02} r={r * 0.66} fill={skin} />
        <circle cx={x} cy={y - r * 0.38} r={r * 0.85} fill={skin} />
        <path d={`M${x - r * 0.5} ${y - r * 0.65}q${r * 0.12} ${-r * 0.24} ${r * 0.36} ${-r * 0.26}`} fill="none" stroke="#ffffff" strokeWidth={r * 0.13} strokeLinecap="round" opacity="0.6" />
    </g>
);

const Flower = ({ x, y, color }) => (
    <g transform={`translate(${x} ${y})`}>
        <path d="M0 2V11M0 8Q4 7 5 4" fill="none" stroke="#3f7a26" strokeWidth="1.6" strokeLinecap="round" />
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-3.1" r="2.5" fill={color} transform={`rotate(${a})`} />)}
        <circle r="1.9" fill="#ffc531" />
    </g>
);

const Balloon = ({ x, y, s = 1, skin }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinejoin="round">
        <path d="M-9 30L-6 42M9 30L6 42" stroke="#7a4b24" strokeWidth="1.5" />
        <path d="M0-34C24-34 31-14 27 2Q22 20 9 31H-9Q-22 20-27 2C-31-14-24-34 0-34Z" fill={skin} />
        <path d="M0-34C-13-24-12 12-5 31H5C12 12 13-24 0-34Z" fill="#fff4cf" opacity="0.9" />
        <path d="M14-29C31-18 31 10 9 31Q31 22 29-6Q26-24 14-29Z" fill="#8c2310" opacity="0.28" />
        <path d="M-19-14Q-15-26-7-29" fill="none" stroke="#ffffff" strokeWidth="3.6" strokeLinecap="round" opacity="0.75" />
        <path d="M-7 41H7L6 51Q0 53-6 51Z" fill="#c78445" stroke="#7a4b24" strokeWidth="1.5" />
    </g>
);

export const CartoonBackground = ({ idPrefix = 'ct' }) => {
    const url = (name) => `url(#${idPrefix}-${name})`;
    return (
        <svg className="bd-cartoon" viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <defs>
                <VerticalGradient id={`${idPrefix}-sky`} list={[[0, '#38aef0'], [0.45, '#9ddcfb'], [0.7, '#fdf6dc']]} />
                <VerticalGradient id={`${idPrefix}-cloud`} list={[[0, '#ffffff'], [0.6, '#fbfdff'], [1, '#c4e4f7']]} />
                <VerticalGradient id={`${idPrefix}-far`} list={[[0, '#a5d8c9'], [1, '#d5efc5']]} />
                <VerticalGradient id={`${idPrefix}-h1`} list={[[0, '#c5e47a'], [0.5, '#93c653']]} />
                <VerticalGradient id={`${idPrefix}-h2`} list={[[0, '#a2d356'], [0.6, '#6aa93c']]} />
                <VerticalGradient id={`${idPrefix}-h3`} list={[[0, '#7fbf45'], [1, '#3f7f2f']]} />
                <linearGradient id={`${idPrefix}-trunk`}><Stops list={[[0, '#c08350'], [1, '#6f4322']]} /></linearGradient>
                <BallGradient id={`${idPrefix}-t1`} light="#bfe676" base="#5fb84f" dark="#2e8440" />
                <BallGradient id={`${idPrefix}-t2`} light="#86cf70" base="#379a49" dark="#1d6636" />
                <BallGradient id={`${idPrefix}-balloon`} light="#ff9d78" base="#f4573f" dark="#c22e2a" />
                <BallGradient id={`${idPrefix}-disc`} light="#fff7bd" base="#ffd84f" dark="#ffb327" />
                <radialGradient id={`${idPrefix}-sun`}><Stops list={[[0, '#fff3b0', 0.95], [0.35, '#ffeea0', 0.55], [1, '#ffeea0', 0]]} /></radialGradient>
            </defs>
            <rect width="400" height="800" fill={url('sky')} />
            <circle cx="336" cy="120" r="150" fill={url('sun')} />
            <circle cx="336" cy="120" r="31" fill={url('disc')} />

            <CurlCloud x={72} y={132} s={1.05} fill={url('cloud')} line="#a9d3ec" />
            <CurlCloud x={270} y={226} s={0.75} flip={-1} fill={url('cloud')} line="#a9d3ec" />
            <CurlCloud x={102} y={356} s={0.7} fill={url('cloud')} line="#a9d3ec" />
            <CurlCloud x={342} y={410} s={0.85} flip={-1} fill={url('cloud')} line="#a9d3ec" />
            <Balloon x={262} y={506} s={0.6} skin={url('balloon')} />

            <path d="M-10 570Q30 470 78 520Q112 440 160 518Q210 462 250 528Q300 446 344 512Q380 480 410 530V620H-10Z" fill={url('far')} />
            <path d="M0 570 Q 90 480 200 550 Q 300 480 400 540 L400 800 L0 800 Z" fill={url('h1')} />
            <path d="M0 570 Q 90 480 200 550 Q 300 480 400 540" fill="none" stroke="#eaf8b0" strokeWidth="4" />
            <Tree x={36} y={534} r={27} skin={url('t1')} trunk={url('trunk')} />
            <Tree x={88} y={552} r={19} skin={url('t2')} trunk={url('trunk')} />
            <Tree x={312} y={546} r={19} skin={url('t2')} trunk={url('trunk')} />
            <Tree x={362} y={530} r={29} skin={url('t1')} trunk={url('trunk')} />

            {/* winding path */}
            <path d="M204 552Q240 580 196 612Q150 646 214 690Q260 724 200 800H270Q318 728 262 688Q206 648 236 614Q268 578 214 552Z" fill="#f3dca2" />
            <path d="M214 552Q268 578 236 614Q206 648 262 688Q318 728 270 800H258Q300 728 250 690Q196 650 226 612Q256 580 210 552Z" fill="#cfa765" opacity="0.6" />

            <path d="M0 630 Q 90 580 176 622 Q 168 652 214 690 L200 800 L0 800 Z" fill={url('h2')} />
            <path d="M400 610 Q 320 588 236 624 Q 208 650 262 688 Q 300 720 276 800 H400 Z" fill={url('h2')} />
            <path d="M0 630 Q 90 580 176 622M236 624Q320 588 400 610" fill="none" stroke="#d6f08e" strokeWidth="4" strokeLinecap="round" />
            <Tree x={24} y={682} r={32} skin={url('t2')} trunk={url('trunk')} />
            <Tree x={382} y={672} r={34} skin={url('t1')} trunk={url('trunk')} />
            <path d="M0 734 Q 100 700 206 742 Q 300 716 400 728 L400 800 L0 800 Z" fill={url('h3')} />
            <path d="M0 734 Q 100 700 206 742 Q 300 716 400 728" fill="none" stroke="#b9e070" strokeWidth="3.4" />

            <path d="M96 650l3-9 3 9 4-7 1 8M318 654l3-9 3 9 4-7 1 8M150 688l3-8 3 8M302 712l3-8 3 8" fill="none" stroke="#4d8b2c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <Flower x={128} y={654} color="#ffffff" /><Flower x={340} y={640} color="#ffffff" />
            <Flower x={84} y={700} color="#ff8fa0" /><Flower x={314} y={690} color="#ff8fa0" />
            <Flower x={130} y={744} color="#ffffff" /><Flower x={344} y={752} color="#ffb14e" />
        </svg>
    );
};

/* ---------- C. Ink-wash: misty mountains, bamboo, rice paper ---------- */
const InkBamboo = ({ x, top, w = 7, opacity = 0.75 }) => {
    const nodes = [];
    for (let y = top + 60; y < 820; y += 70) nodes.push(y);
    return (
        <g opacity={opacity}>
            <rect x={x} y={top} width={w} height={820 - top} fill="#4f5d4a" />
            <rect x={x + w * 0.16} y={top} width={w * 0.24} height={820 - top} fill="#c8d0bd" opacity="0.55" />
            <rect x={x + w * 0.72} y={top} width={w * 0.28} height={820 - top} fill="#1f281d" opacity="0.4" />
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
            <VerticalGradient id={`${idPrefix}-mist`} list={[[0, '#f3eee2', 0], [0.5, '#f3eee2', 0.7], [1, '#f3eee2', 0]]} />
            <radialGradient id={`${idPrefix}-halo`}><Stops list={[[0, '#e0764f', 0.3], [1, '#e0764f', 0]]} /></radialGradient>
            <BallGradient id={`${idPrefix}-sun`} light="#e89a78" base="#cf6a4c" dark="#b04a35" />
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
        <circle cx="300" cy="150" r="74" fill={`url(#${idPrefix}-halo)`} />
        <circle cx="300" cy="150" r="34" fill={`url(#${idPrefix}-sun)`} />
        {/* rice-paper fibres */}
        <path d="M40 96q22-6 40 2M210 60q26 8 48 0M150 250q18-8 36 1M330 262q20 7 38-1M96 560q24-7 44 1M250 640q20 8 42 0M60 700q18-6 34 1M300 372q14-6 30 1" fill="none" stroke="#a8956a" strokeWidth="1" strokeLinecap="round" opacity="0.35" />

        <g filter={`url(#${idPrefix}-soft)`}>
            <path d="M-20 360 C 30 300 60 250 95 210 C 120 250 140 300 170 330 C 200 270 240 200 280 160 C 310 220 340 290 420 330 L420 520 L-20 520 Z" fill={`url(#${idPrefix}-m1)`} />
            <path d="M-20 470 C 40 420 70 360 110 330 C 140 380 170 420 210 440 C 250 380 290 330 330 300 C 360 350 390 400 420 420 L420 640 L-20 640 Z" fill={`url(#${idPrefix}-m2)`} />
            <path d="M-20 600 C 50 560 90 500 140 470 C 170 520 200 560 250 575 C 290 530 330 500 370 485 C 390 520 410 560 420 570 L420 800 L-20 800 Z" fill={`url(#${idPrefix}-m3)`} />
        </g>
        {/* dry-brush cliff strokes on the shaded faces */}
        <g fill="none" stroke="#3a4637" strokeLinecap="round" opacity="0.3">
            <path d="M284 172Q296 206 292 240M298 200Q312 236 308 268M98 222Q108 250 104 282" strokeWidth="2.4" />
            <path d="M334 312Q344 344 340 378M346 338Q360 368 356 396M114 342Q124 366 120 396" strokeWidth="3" />
            <path d="M146 482Q158 512 152 546M164 510Q176 534 172 562M374 498Q384 526 380 556" strokeWidth="3.4" />
        </g>
        <rect y="400" width="400" height="120" fill={`url(#${idPrefix}-mist)`} />
        <rect y="540" width="400" height="110" fill={`url(#${idPrefix}-mist)`} />
        <path d="M204 214q8-9 14 0q8-8 15 0M232 236q6-7 11 0q6-6 11 0" fill="none" stroke="#3a4637" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        {/* lone sampan on the misty river */}
        <g opacity="0.8">
            <path d="M206 640Q236 654 272 638Q262 656 238 656Q216 655 206 640Z" fill="#39352a" />
            <path d="M224 646Q226 626 240 626Q254 627 256 645Z" fill="#6b5a3e" />
            <path d="M229 634Q240 628 251 634" fill="none" stroke="#c9b68c" strokeWidth="1.8" />
            <path d="M200 662H284M222 668H262" stroke="#6f7d6b" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
        </g>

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
