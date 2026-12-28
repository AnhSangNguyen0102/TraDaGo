// Decorations of the welcome screen that only the "Rừng xanh phiêu lưu" theme draws:
// a bamboo grove framing a stilt house, a dirt trail and misty limestone peaks.
// Land and ferns are anchored to the bottom of the screen, sky and bamboo to the top.
// Layout and colours: "Jungle" welcome block in theme/age-themes.css.
import React from 'react';
import { BallGradient, Karst, PuffyCloud, Stops, VerticalGradient, trailPath } from '../components/Scenery/SceneryArt';
import { Rope } from './WelcomeInkArt';

/* ---------- Bamboo ---------- */
const BLADE = 'M0 0C.18-.1.55-.11 1 0C.6.07.2.09 0 0Z';
const BLADE_FAN = [[-50, 0.72], [-22, 1], [4, 0.94], [30, 0.74]];

/** Bamboo leaves fanning out from a twig tip; `r` is the direction they point to. */
const Spray = ({ x, y, r, s = 46, tone = 'a' }) => (
    <g transform={`translate(${x} ${y})`}>
        {BLADE_FAN.map(([angle, length]) => (
            <g key={angle} transform={`rotate(${r + angle}) scale(${s * length})`}>
                <path d={BLADE} fill={`url(#jw-blade-${tone})`} stroke="#3c6d22" strokeWidth=".018" strokeLinejoin="round" />
                <path d="M.05 0Q.5-.02.93 0" fill="none" stroke="#e4f3a8" strokeWidth=".016" opacity=".7" />
            </g>
        ))}
    </g>
);

/** Cane hanging from above the screen; positive lean carries the foot to the left. */
const Cane = ({ x, w, lean, step, first = 40, skin = 'a' }) => {
    const nodes = [];
    for (let y = first; y < 1040; y += step) nodes.push(y);
    return (
        <g transform={`translate(${x} -10) rotate(${lean})`}>
            {[0, ...nodes].map((y, i) => (
                <g key={y}>
                    <rect x={-w / 2} y={y} width={w} height={i ? step : first} fill={`url(#jw-cane-${skin})`} stroke="#3f6b1f" strokeWidth="1.1" />
                    <rect x={-w / 2} y={y + 1} width={w} height="7" fill="#2c5a1c" opacity=".3" />
                    <path d={`M${-w * 0.24} ${y + 12}V${y + (i ? step : first) - 9}`} stroke="#f0fbc4" strokeWidth={w * 0.13} strokeLinecap="round" opacity=".65" />
                </g>
            ))}
            {nodes.map((y) => (
                <rect key={y} x={-w / 2 - 1.6} y={y - 2.6} width={w + 3.2} height="5.2" rx="2.6" fill={`url(#jw-cane-${skin})`} stroke="#3f6b1f" strokeWidth="1.1" />
            ))}
        </g>
    );
};

/* Left-hand grove; the right-hand one is mirrored in CSS. */
const Grove = ({ className, sprays }) => (
    <svg className={`jw-grove ${className}`} viewBox="0 0 120 1000" aria-hidden="true">
        <defs>
            <linearGradient id="jw-cane-a"><Stops list={[[0, '#6b9f34'], [0.3, '#b5d763'], [0.65, '#7fb23d'], [1, '#4d7c2d']]} /></linearGradient>
            <linearGradient id="jw-cane-b"><Stops list={[[0, '#8fb95a'], [0.35, '#c9e08a'], [1, '#77a34a']]} /></linearGradient>
            <linearGradient id="jw-blade-a"><Stops list={[[0, '#4d7c2d'], [0.6, '#7cb040'], [1, '#a9d25c']]} /></linearGradient>
            <linearGradient id="jw-blade-b"><Stops list={[[0, '#7fa85a'], [1, '#bcd98c']]} /></linearGradient>
        </defs>
        <g opacity=".7">
            <Cane x={76} w={8} lean={2.6} step={78} first={64} skin="b" />
            <Spray x={74} y={56} r={36} s={44} tone="b" />
            <Spray x={62} y={360} r={50} s={42} tone="b" />
            <Spray x={52} y={606} r={30} s={40} tone="b" />
        </g>
        <Cane x={47} w={13} lean={2.3} step={92} first={26} />
        <Cane x={14} w={17} lean={0.9} step={106} first={72} />
        <g fill="none" stroke="#4d7c2d" strokeWidth="1.8" strokeLinecap="round">
            {sprays.map(([x, y, , , fx, fy]) => <path key={`${x}-${y}`} d={`M${fx} ${fy}Q${(x + fx) / 2} ${Math.min(y, fy) - 6} ${x} ${y}`} />)}
        </g>
        {sprays.map(([x, y, r, s]) => <Spray key={`${x}-${y}`} x={x} y={y} r={r} s={s} />)}
    </svg>
);

/* [tip x, tip y, direction, size, twig foot x, twig foot y] */
const LEFT = [
    [62, 14, 40, 60, 47, 18], [30, 30, 108, 46, 40, 20], [66, 186, 28, 56, 42, 200], [34, 312, 58, 46, 12, 326],
    [58, 398, 44, 48, 34, 388], [30, 540, 62, 44, 10, 548], [50, 676, 30, 48, 24, 680],
];
const RIGHT = [
    [70, 10, 58, 62, 47, 14], [34, 58, 96, 48, 14, 62], [62, 214, 40, 54, 42, 206], [56, 330, 62, 50, 36, 300],
    [30, 440, 52, 44, 10, 446], [54, 588, 36, 48, 26, 582], [30, 720, 50, 44, 8, 726],
];

/* ---------- Land ---------- */
const HALF = (t, inset) => Math.max(0.5, 5 + 72 * t ** 1.15 - inset * (0.3 + t));
const CENTER = (t) => 196 - (30 + 26 * t) * Math.sin(6.4 * t ** 0.85);
const TRAIL_EDGE = trailPath({ from: 322, to: 640, center: CENTER, half: (t) => HALF(t, 0) });
const TRAIL = trailPath({ from: 322, to: 640, center: CENTER, half: (t) => HALF(t, 4) });

const StiltHouse = ({ x, y, s = 1 }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke="#5b3a1b" strokeLinejoin="round" strokeLinecap="round">
        <ellipse cx="4" cy="1" rx="66" ry="8" fill="#2d5d25" stroke="none" opacity=".35" />
        <path d="M-46-22H50V-8H-46Z" fill="#4a3018" stroke="none" opacity=".45" />
        <path d="M-46-24V0M-22-24V1M4-24V1M28-24V1M50-24V-1" fill="none" strokeWidth="6.4" />
        <path d="M-46-24V-1M-22-24V0M4-24V0M28-24V0M50-24V-2" fill="none" stroke="#a87642" strokeWidth="3.6" />
        <rect x="-42" y="-56" width="88" height="33" fill="url(#jw-wall)" strokeWidth="1.8" />
        <path d="M-34-55V-24M-26-55V-24M-2-55V-24M6-55V-24M38-55V-24" fill="none" stroke="#a87642" strokeWidth="1.2" />
        <path d="M-42-56H46V-46H-42Z" fill="#5b3a1b" stroke="none" opacity=".4" />
        <rect x="-20" y="-48" width="15" height="24" fill="#4a2c14" strokeWidth="1.8" />
        <rect x="14" y="-46" width="17" height="13" fill="#6b431f" strokeWidth="1.8" />
        <path d="M22.5-46V-33M14-39.500H31" fill="none" stroke="#e0b578" strokeWidth="1.6" />
        <path d="M-54-23H58" fill="none" strokeWidth="6" /><path d="M-54-23.500H58" fill="none" stroke="#dcae6c" strokeWidth="3.2" />
        <path d="M-54-24V-36H-24M-46-24V-36M-36-24V-36" fill="none" stroke="#8a5a2c" strokeWidth="2.4" />
        {/* ladder */}
        <path d="M-20-22L-31 5M-8-22L-19 5" fill="none" strokeWidth="3.4" />
        <path d="M-22-15H-11M-25-8H-14M-28-1H-17" fill="none" stroke="#a87642" strokeWidth="2.6" />
        {/* thatched roof with a ragged edge */}
        <path d="M-62-48L-34-88Q0-95 40-88L66-48L60-51L55-46L48-51L41-46L33-51L25-46L17-51L8-46L0-51L-9-46L-17-51L-26-46L-34-51L-42-46L-50-51L-56-46Z" fill="url(#jw-roof)" strokeWidth="1.8" />
        <path d="M40-88L66-48L60-51L55-46L48-51L41-46Q44-70 32-90Z" fill="#7a4d1f" stroke="none" opacity=".28" />
        <path d="M-50-56L-30-84M-37-58L-22-82M-23-57L-14-80M-8-60L-5-86M7-57V-82M21-60L17-84M35-58L27-82M50-57L35-83" fill="none" stroke="#94652a" strokeWidth="1.5" opacity=".75" />
        <path d="M-35-88Q0-96 41-88" fill="none" strokeWidth="6.4" /><path d="M-34-89Q0-96 40-89" fill="none" stroke="#f3d48c" strokeWidth="3.4" />
    </g>
);

const Bush = ({ x, y, s = 1 }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-34 10Q-42-4-29-11Q-28-26-13-23Q-4-36 9-27Q24-30 26-15Q41-10 34 10Z" fill="url(#jw-bush)" stroke="#2f6a2b" strokeWidth="1.6" />
        <path d="M-24-10Q-22-19-13-18M-3-24Q4-29 11-23M14-13Q20-19 26-12M-10-6Q-4-12 3-6" fill="none" stroke="#c4e27c" strokeWidth="2.6" strokeLinecap="round" opacity=".8" />
    </g>
);

const Shoot = ({ x, y, s = 1 }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke="#5f7a26" strokeWidth="1.4" strokeLinejoin="round">
        <path d="M-12 0Q-10-32 1-56Q12-30 13 0Q0 5-12 0Z" fill="#cfd877" />
        <path d="M-12 0Q-10-16-7-24Q8-14 13 0Q0 5-12 0ZM-8-22Q-5-36-1-44Q9-34 11-18Q2-26-8-22Z" fill="#a5bd50" />
    </g>
);

const Land = () => (
    <svg className="jw-land" viewBox="0 0 400 620" aria-hidden="true">
        <defs>
            <VerticalGradient id="jw-far" list={[[0, '#9cc9cf'], [1, '#d5ebdf', 0.4]]} />
            <linearGradient id="jw-rock"><Stops list={[[0, '#e9e3cb'], [0.55, '#c4c5ab'], [1, '#93a58e']]} /></linearGradient>
            <VerticalGradient id="jw-moss" list={[[0, '#a8cf5f'], [1, '#5c9743']]} />
            <VerticalGradient id="jw-mist" list={[[0, '#f1f6df', 0], [0.6, '#eef5da', 0.9], [1, '#e3f0c6', 0.95]]} />
            <VerticalGradient id="jw-wood" list={[[0, '#8fc06a'], [1, '#6aa64c']]} />
            <VerticalGradient id="jw-g1" list={[[0, '#d3e887'], [0.5, '#a3cd58']]} />
            <VerticalGradient id="jw-g2" list={[[0, '#b8da68'], [1, '#6fae43']]} />
            <VerticalGradient id="jw-g3" list={[[0, '#97c650'], [1, '#4a8a35']]} />
            <VerticalGradient id="jw-trail" list={[[0, '#f7e3b0'], [1, '#e6bf7e']]} />
            <VerticalGradient id="jw-wall" list={[[0, '#b98448'], [1, '#d9a868']]} />
            <VerticalGradient id="jw-roof" list={[[0, '#eccb80'], [1, '#c08d42']]} />
            <BallGradient id="jw-bush" light="#a9d562" base="#5fa443" dark="#2f7434" />
        </defs>

        <g className="jw-peaks">
            <path d="M60 220Q66 120 96 96Q112 40 140 62Q158 88 166 130Q184 110 200 134Q214 84 240 98Q262 60 288 84Q296 10 326-30Q356-66 384-22Q410 0 420 60V220Z" fill="url(#jw-far)" />
            <path d="M-20 220V60Q0 10 30 34Q58 50 62 220Z" fill="url(#jw-far)" />
            <Karst x={48} y={-6} w={68} h={206} rock="url(#jw-rock)" moss="url(#jw-moss)" shade="#7f9a86" foot="#7cad58" />
            <Karst x={94} y={64} w={66} h={136} rock="url(#jw-rock)" moss="url(#jw-moss)" shade="#7f9a86" foot="#7cad58" />
            <Karst x={262} y={44} w={74} h={156} rock="url(#jw-rock)" moss="url(#jw-moss)" shade="#7f9a86" foot="#7cad58" flip />
            <Karst x={312} y={82} w={56} h={118} rock="url(#jw-rock)" moss="url(#jw-moss)" shade="#7f9a86" foot="#7cad58" />
        </g>
        <rect y="96" width="400" height="150" fill="url(#jw-mist)" />
        <path d="M0 340V218Q20 196 40 214Q62 200 80 226Q104 214 122 240Q150 232 168 262Q200 250 226 264Q246 236 274 244Q296 214 322 224Q346 198 366 214Q386 200 400 214V340Z" fill="url(#jw-wood)" />
        <path d="M0 340V270Q24 250 46 272Q70 262 88 288Q116 280 136 304Q200 292 262 304Q284 280 308 288Q330 262 354 272Q380 252 400 268V340Z" fill="#5d9a45" opacity=".8" />

        <path d="M0 322Q90 294 190 326Q290 300 400 318V620H0Z" fill="url(#jw-g1)" />
        <path d="M0 322Q90 294 190 326Q290 300 400 318" fill="none" stroke="#f0f8b8" strokeWidth="3" />
        <path d="M0 372Q80 340 136 376Q150 400 120 440L60 620H0Z" fill="url(#jw-g2)" />
        <path d="M0 372Q80 340 136 376" fill="none" stroke="#e1f29c" strokeWidth="3" strokeLinecap="round" />
        <path d="M400 366Q320 350 262 384Q236 412 262 450L330 620H400Z" fill="url(#jw-g2)" />
        <path d="M400 366Q320 350 262 384" fill="none" stroke="#e1f29c" strokeWidth="3" strokeLinecap="round" />
        <path d="M0 470Q80 440 142 486Q230 510 292 474Q346 446 400 464V620H0Z" fill="url(#jw-g3)" />

        <path d={TRAIL_EDGE} fill="#b98a4a" />
        <path d={TRAIL} fill="url(#jw-trail)" />
        <g fill="#cfa362" opacity=".75">
            <ellipse cx="166" cy="366" rx="5" ry="1.8" /><ellipse cx="176" cy="404" rx="7" ry="2.4" /><ellipse cx="226" cy="452" rx="9" ry="3" />
            <ellipse cx="206" cy="560" rx="11" ry="3.6" /><ellipse cx="262" cy="592" rx="10" ry="3.4" /><ellipse cx="160" cy="604" rx="9" ry="3" />
        </g>

        <Bush x={336} y={374} s={0.9} />
        <Bush x={226} y={372} s={0.42} />
        <StiltHouse x={274} y={402} s={0.86} />
        <Bush x={346} y={408} s={0.62} />
        <path d="M318 412Q318 400 330 400Q344 401 345 412Z" fill="#b9b39c" stroke="#77725f" strokeWidth="1.4" />
        <Bush x={60} y={372} s={0.8} />
        <Bush x={98} y={384} s={0.5} />
        <Bush x={24} y={466} s={1.1} />
        <Bush x={384} y={466} s={1.2} />
        <g fill="none" stroke="#5b9438" strokeWidth="2.2" strokeLinecap="round">
            <path d="M118 428q-2-8-7-11M118 428q0-9 1-14M118 428q3-7 8-9M300 446q-2-8-7-11M300 446q0-9 1-14M300 446q3-7 8-9M96 520q-2-8-7-11M96 520q0-9 1-14M96 520q3-7 8-9M326 540q-2-8-7-11M326 540q0-9 1-14M326 540q3-7 8-9" />
        </g>
        <g fill="#fff6c8" stroke="#d3a63a" strokeWidth=".8">
            <circle cx="106" cy="444" r="3" /><circle cx="86" cy="462" r="2.6" /><circle cx="316" cy="462" r="3" /><circle cx="296" cy="428" r="2.4" />
            <circle cx="334" cy="500" r="3" /><circle cx="74" cy="540" r="3" />
        </g>
    </svg>
);

/* ---------- Foreground plants ---------- */
/** Fern frond: leaflets paired along a drooping stem of length `l`. */
const Fern = ({ x, y, r, l = 100, tone = 'a' }) => {
    const leaflets = [];
    for (let i = 1; i <= 9; i += 1) {
        const t = i / 10;
        const size = l * 0.34 * Math.sin(Math.PI * (0.18 + t * 0.78));
        const px = l * t;
        const py = l * 0.22 * t * t;
        const bend = 24 * t;
        leaflets.push([px, py, bend - 62, size], [px, py, bend + 62, size]);
    }
    leaflets.push([l * 0.96, l * 0.2, 26, l * 0.18]);
    return (
        <g transform={`translate(${x} ${y}) rotate(${r})`}>
            {leaflets.map(([px, py, a, size]) => (
                <path key={`${px}-${a}`} d="M0 0C.25-.2.7-.2 1 0C.7.18.25.18 0 0Z" fill={`url(#jw-fern-${tone})`} stroke="#285324" strokeWidth={1 / size} transform={`translate(${px} ${py}) rotate(${a}) scale(${size})`} />
            ))}
            <path d={`M0 0Q${l * 0.5} 0 ${l} ${l * 0.22}`} fill="none" stroke="#285324" strokeWidth="2.4" strokeLinecap="round" />
        </g>
    );
};

/** Broad banana-like leaf. */
const Broad = ({ x, y, r, s = 100 }) => (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} strokeLinecap="round">
        <path d="M0 0C.14-.27.62-.33 1-.03C.72.24.22.26 0 0Z" fill="url(#jw-broad)" stroke="#1f4a22" strokeWidth=".016" />
        <path d="M0 0Q.5-.06 1-.03C.72.24.22.26 0 0Z" fill="#1f5a2a" opacity=".35" />
        <path d="M0 0Q.5-.06.97-.03M.2-.03L.34-.18M.38-.04L.52-.2M.56-.05L.7-.17M.24-.02L.4.13M.44-.03L.6.11M.62-.04L.76.06" fill="none" stroke="#b9da72" strokeWidth=".016" opacity=".8" />
    </g>
);

const Front = () => (
    <svg className="jw-front" viewBox="0 0 400 240" aria-hidden="true">
        <defs>
            <linearGradient id="jw-fern-a"><Stops list={[[0, '#3f7a2f'], [1, '#8cc152']]} /></linearGradient>
            <linearGradient id="jw-fern-b"><Stops list={[[0, '#2d6430'], [1, '#5f9f45']]} /></linearGradient>
            <linearGradient id="jw-broad"><Stops list={[[0, '#2f6e33'], [1, '#6db04c']]} /></linearGradient>
        </defs>
        <Shoot x={52} y={112} s={0.95} />
        <Shoot x={346} y={108} s={0.95} />
        <Shoot x={364} y={122} s={0.7} />
        <Fern x={-8} y={150} r={-52} l={92} tone="b" />
        <Fern x={408} y={150} r={-140} l={84} tone="b" />
        <Broad x={-16} y={236} r={-70} s={122} />
        <Broad x={414} y={240} r={-122} s={136} />
        <Broad x={420} y={250} r={-146} s={98} />
        <Fern x={-6} y={236} r={-34} l={104} />
        <Fern x={0} y={252} r={-24} l={76} tone="b" />
        <Fern x={406} y={254} r={-158} l={80} />
    </svg>
);

export const JungleScene = () => (
    <div className="welcome-scene jw-scene" aria-hidden="true">
        <div className="jw-light" />
        <PuffyCloud className="jw-cloud jw-cloud-1" />
        <PuffyCloud className="jw-cloud jw-cloud-2" />
        <PuffyCloud className="jw-cloud jw-cloud-3" />
        <Land />
        <Grove className="jw-grove-left" sprays={LEFT} />
        <Grove className="jw-grove-right" sprays={RIGHT} />
        <Front />
    </div>
);

/* ---------- Sign ---------- */
/** Rope tied in a traditional endless knot above the sign. */
export const KnotRope = () => (
    <svg className="jw-rope" viewBox="0 0 90 118" aria-hidden="true">
        <Rope d="M45-4V36" w={5} />
        <Rope d="M45 72V124" w={5} />
        <g transform="translate(45 55)">
            <Rope d="M-7-8C-16-28 16-28 7-8M-7 8C-16 28 16 28 7 8" w={3.8} />
            <Rope d="M-9-6C-34-20-34 20-9 6M9-6C34-20 34 20 9 6" w={3.8} />
            <Rope d="M-15-9L9 13M-9-14L15 9M15-9L-9 13M9-14L-15 9" w={3.8} />
        </g>
        <rect x="38" y="82" width="14" height="12" rx="4" fill="#c9a878" stroke="#6f5330" strokeWidth="1.4" />
        <path d="M39 86.500H51M39 90H51" stroke="#8d6c42" strokeWidth="1.3" />
    </svg>
);

const NOTCHES = Array.from({ length: 36 }, (_, i) => i * 10);

/** Embossed gold dish behind the mascot. */
export const EmbossedDish = () => (
    <svg className="jw-dish" viewBox="-60 -60 120 120" aria-hidden="true">
        <defs>
            <linearGradient id="jw-rim" x1="0" y1="0" x2="1" y2="1"><Stops list={[[0, '#ffe594'], [0.5, '#e9ae38'], [1, '#b5761a']]} /></linearGradient>
            <radialGradient id="jw-face" cx=".38" cy=".3" r=".8"><Stops list={[[0, '#fff0b4'], [0.55, '#fbcf5c'], [1, '#e39d28']]} /></radialGradient>
        </defs>
        <circle r="58.5" fill="url(#jw-rim)" stroke="#7a4d12" strokeWidth="2" />
        <circle r="55" fill="none" stroke="#fff3c0" strokeWidth="1" opacity=".8" />
        {NOTCHES.map((a) => <path key={a} d="M-3.8-46.500L0-53L3.8-46.5" transform={`rotate(${a})`} fill="none" stroke="#a5690f" strokeWidth="1.4" strokeLinejoin="round" />)}
        <circle r="45" fill="url(#jw-face)" stroke="#a5690f" strokeWidth="1.8" />
        <path d="M-41-14Q-34-34-14-41" fill="none" stroke="#fffbe0" strokeWidth="2.6" strokeLinecap="round" opacity=".9" />
    </svg>
);
