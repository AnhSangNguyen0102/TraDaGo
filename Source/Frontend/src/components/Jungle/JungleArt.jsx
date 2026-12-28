// Shared SVG art for the "jungle" (adventure) theme.
import React from 'react';
import { BallGradient, CurlCloud, Stops, VerticalGradient } from '../Scenery/SceneryArt';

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

/* Bamboo stalk: rounded, segmented cane with a few leaves. `skin` is a horizontal gradient url. */
const Bamboo = ({ x, top, width = 18, skin, dark = '#4c7a28', leaves = [] }) => {
    const nodes = [];
    for (let y = top + 70; y < 820; y += 90) nodes.push(y);
    return (
        <g>
            <rect x={x} y={top} width={width} height={820 - top} rx={width / 2} fill={skin} />
            <rect x={x + width * 0.2} y={top + 8} width={width * 0.13} height={812 - top} rx={width * 0.06} fill="#ffffff" opacity="0.4" />
            {nodes.map((ny) => (
                <g key={ny}>
                    <rect x={x} y={ny + 5} width={width} height={9} fill="#1f4d1c" opacity="0.28" />
                    <rect x={x - 2} y={ny - 1} width={width + 4} height={6.5} rx={3.2} fill={skin} stroke={dark} strokeWidth="1.2" />
                    <path d={`M${x + 1} ${ny + 0.8}H${x + width * 0.55}`} stroke="#f4ffd8" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
                </g>
            ))}
            {leaves.map((l, i) => (
                <Leaf key={i} x={x + width / 2} y={l.y} r={l.r} s={l.s || 38} fill={l.fill || '#689f38'} vein={dark} />
            ))}
        </g>
    );
};

/* Row of round tree crowns, each lit from the top left. */
const Canopy = ({ crowns, skin, ground, y, mark }) => (
    <g>
        <rect y={y} width="400" height={800 - y} fill={ground} />
        {crowns.map(([cx, cy, r]) => (
            <g key={cx}>
                <circle cx={cx} cy={cy} r={r} fill={skin} />
                <path d={`M${cx - r * 0.62} ${cy - r * 0.38}q${r * 0.1} ${-r * 0.2} ${r * 0.27} ${-r * 0.05}q${r * 0.12} ${-r * 0.22} ${r * 0.3} ${-r * 0.04}M${cx + r * 0.05} ${cy + r * 0.02}q${r * 0.12} ${-r * 0.2} ${r * 0.28} ${-r * 0.03}M${cx - r * 0.45} ${cy + r * 0.15}q${r * 0.1} ${-r * 0.18} ${r * 0.25} ${-r * 0.02}`}
                    fill="none" stroke={mark} strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
            </g>
        ))}
    </g>
);

/* Limestone peak: lit face, shaded right side, ledges with greenery. */
const Peak = ({ x, y, s = 1, rock, green }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M-58 210C-54 130-46 60-24 18Q-10-8 8 4Q26 18 32 62Q48 70 54 112Q66 150 72 210Z" fill={rock} />
        <path d="M8 4Q26 18 32 62Q48 70 54 112Q66 150 72 210H22Q30 160 16 122Q24 70 4 40Q12 20 8 4Z" fill="#2c5d5c" opacity="0.38" />
        <path d="M-24 60L-28 96M-8 44L-12 78 -4 104M34 92L38 128M-38 118L-40 156M0 126L-4 166" fill="none" stroke="#3d6b64" strokeWidth="2.2" strokeLinecap="round" opacity="0.45" />
        <path d="M-30 34Q-22-2 0-10Q22-8 26 26Q14 16 4 26Q-6 16-14 30Q-22 24-30 34ZM28 62Q42 58 50 88Q42 80 36 88Q34 74 28 62ZM-48 104Q-40 78-28 90Q-20 94-22 108Q-30 100-36 110Q-42 102-48 104Z" fill={green} />
        <path d="M-22 14Q-12-4 2-5" fill="none" stroke="#e3f3ae" strokeWidth="3.4" strokeLinecap="round" opacity="0.75" />
    </g>
);

/* Highland stilt house with a lit window. */
const StiltHouse = ({ x, y, s = 1, roof }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinejoin="round">
        <ellipse cx="2" cy="47" rx="44" ry="6" fill="#173d24" opacity="0.35" />
        <path d="M-24 22V46M-6 22V46M12 22V46M26 22V44" stroke="#5a3517" strokeWidth="4" strokeLinecap="round" />
        <rect x="-30" y="2" width="62" height="22" fill="#b97b43" stroke="#5a3517" strokeWidth="2" />
        <path d="M14 2H32V24H14Z" fill="#6d4021" opacity="0.4" />
        <path d="M-24 2V24M-17 2V24M22 2V24" stroke="#7d4c25" strokeWidth="1.2" />
        <rect x="-10" y="7" width="13" height="11" fill="#ffe08a" stroke="#5a3517" strokeWidth="1.8" />
        <path d="M-3.5 7V18" stroke="#5a3517" strokeWidth="1.4" />
        <path d="M-32 25H36" stroke="#e0ac6b" strokeWidth="3" strokeLinecap="round" />
        <path d="M-42 6L-22-26H24L44 6Q0 0-42 6Z" fill={roof} stroke="#5a3517" strokeWidth="2" />
        <path d="M-30-2L-16-24M-14-3L-6-25M4-3L4-25M20-2L13-25M34 1L20-25" stroke="#8a5c26" strokeWidth="1.5" opacity="0.7" />
        <path d="M-20-25H22" stroke="#ffe9b0" strokeWidth="2.6" strokeLinecap="round" />
    </g>
);

/* Fern / jungle frond: a fan of leaves from one point. */
const Frond = ({ x, y, angles, s = 70, fill = '#388e3c', vein = '#1b5e20' }) => (
    <g>
        {angles.map((a, i) => (
            <Leaf key={i} x={x} y={y} r={a} s={s - (i % 2) * 12} fill={fill} vein={vein} />
        ))}
    </g>
);

/* Full-screen jungle scene: morning sun, limestone peaks, waterfall, canopy, bamboo, fronds. */
export const JungleBackground = ({ className = 'jungle-bg', idPrefix = 'jg' }) => {
    const url = (name) => `url(#${idPrefix}-${name})`;
    return (
        <svg className={className} viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <defs>
                <VerticalGradient id={`${idPrefix}-sky`} list={[[0, '#69bfe4'], [0.35, '#b5e3ee'], [0.62, '#fdf3cd']]} />
                <VerticalGradient id={`${idPrefix}-cloud`} list={[[0, '#ffffff'], [1, '#cfe9f1']]} />
                <VerticalGradient id={`${idPrefix}-mist`} list={[[0, '#ffffff', 0], [0.55, '#fffbe6', 0.55], [1, '#ffffff', 0]]} />
                <VerticalGradient id={`${idPrefix}-rock-far`} list={[[0, '#a9d2cd'], [1, '#d3ebdf']]} />
                <VerticalGradient id={`${idPrefix}-rock`} list={[[0, '#c9d3bd'], [0.6, '#8fb5a4'], [1, '#7fb594']]} />
                <VerticalGradient id={`${idPrefix}-green`} list={[[0, '#a2cf63'], [1, '#5c9a50']]} />
                <VerticalGradient id={`${idPrefix}-fall`} list={[[0, '#ffffff'], [1, '#bfe6f0']]} />
                <VerticalGradient id={`${idPrefix}-roof`} list={[[0, '#efc777'], [1, '#b37a37']]} />
                <VerticalGradient id={`${idPrefix}-g1`} list={[[0, '#5ba55c'], [1, '#3a8249']]} />
                <VerticalGradient id={`${idPrefix}-g2`} list={[[0, '#37854a'], [1, '#1f5f38']]} />
                <VerticalGradient id={`${idPrefix}-g3`} list={[[0, '#226b3c', 0], [1, '#0c3f27', 0.85]]} />
                <BallGradient id={`${idPrefix}-c1`} light="#b7dd77" base="#62ab5a" dark="#38814a" />
                <BallGradient id={`${idPrefix}-c2`} light="#7cc062" base="#3c9150" dark="#1f6139" />
                <radialGradient id={`${idPrefix}-sun`}><Stops list={[[0, '#fffbe0'], [0.18, '#fff3b5', 0.95], [1, '#ffeeb0', 0]]} /></radialGradient>
                {[['b1', '#b9dd6c', '#7cb342', '#4b7f27'], ['b2', '#cfea86', '#95c950', '#5c9431'], ['b3', '#dcf09c', '#a8d466', '#6ea33d']].map(([n, a, b, d]) => (
                    <linearGradient key={n} id={`${idPrefix}-${n}`}><Stops list={[[0, b], [0.28, a], [0.62, b], [1, d]]} /></linearGradient>
                ))}
                <linearGradient id={`${idPrefix}-ray`} x1="0" y1="0" x2="0.6" y2="1"><Stops list={[[0, '#fff8d2', 0], [0.3, '#fff8d2', 0.26], [1, '#fff8d2', 0]]} /></linearGradient>
            </defs>

            <rect width="400" height="800" fill={url('sky')} />
            <circle cx="70" cy="190" r="210" fill={url('sun')} />

            <CurlCloud x={78} y={128} s={0.95} fill={url('cloud')} line="#a5cfde" />
            <CurlCloud x={322} y={214} s={0.9} flip={-1} fill={url('cloud')} line="#a5cfde" />
            <CurlCloud x={196} y={66} s={0.55} fill={url('cloud')} line="#a5cfde" />
            <path d="M232 262q8-9 13 0q8-8 14 0M262 282q6-7 10 0q6-6 11 0" fill="none" stroke="#35616b" strokeWidth="2.2" strokeLinecap="round" />

            <g opacity="0.85">
                <Peak x={48} y={300} s={1} rock={url('rock-far')} green="#a9d3b4" />
                <Peak x={232} y={270} s={1.15} rock={url('rock-far')} green="#a9d3b4" />
                <Peak x={368} y={312} s={1} rock={url('rock-far')} green="#a9d3b4" />
            </g>
            <rect y="380" width="400" height="140" fill={url('mist')} />
            <Peak x={120} y={350} s={1.15} rock={url('rock')} green={url('green')} />
            <Peak x={306} y={366} s={1.2} rock={url('rock')} green={url('green')} />
            <Peak x={10} y={410} s={0.95} rock={url('rock')} green={url('green')} />

            {/* waterfall between the peaks */}
            <path d="M205 452Q214 446 224 452L230 590H198Z" fill={url('fall')} />
            <path d="M210 460L206 580M217 456L217 584M222 470L225 578" stroke="#8fcbdc" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
            <rect y="470" width="400" height="120" fill={url('mist')} />

            <Canopy y={590} ground={url('g1')} skin={url('c1')} mark="#dbf0a0"
                crowns={[[92, 588, 42], [170, 602, 36], [250, 604, 38], [18, 572, 52], [330, 580, 48], [396, 590, 44]]} />
            <StiltHouse x={206} y={610} s={1} roof={url('roof')} />
            <Canopy y={690} ground={url('g2')} skin={url('c2')} mark="#a9d678"
                crowns={[[110, 690, 46], [200, 704, 44], [290, 690, 48], [40, 672, 58], [372, 668, 56]]} />
            <rect y="640" width="400" height="160" fill={url('g3')} />

            <path d="M30 200L58 190L236 640L130 640ZM78 180L98 168L372 560L286 610Z" fill={url('ray')} />

            <Bamboo x={352} top={150} width={20} skin={url('b1')} leaves={[
                { y: 250, r: 200 }, { y: 255, r: 160, fill: '#7cb342' }, { y: 420, r: 210 }, { y: 560, r: 150 },
            ]} />
            <Bamboo x={378} top={90} width={16} skin={url('b2')} leaves={[{ y: 200, r: 190 }, { y: 360, r: 170 }]} />
            <Bamboo x={322} top={330} width={14} skin={url('b3')} leaves={[{ y: 430, r: 215, s: 30 }]} />

            <Bamboo x={8} top={230} width={16} skin={url('b2')} leaves={[{ y: 330, r: -20 }, { y: 480, r: 15 }]} />
            <Bamboo x={-8} top={170} width={18} skin={url('b1')} leaves={[{ y: 290, r: 10 }]} />

            <Frond x={-10} y={800} angles={[-80, -60, -40, -20, 0]} s={120} fill="#2f8a3b" />
            <Frond x={410} y={800} angles={[-100, -120, -140, -160, 180]} s={120} fill="#2f8a3b" />
            <Frond x={60} y={810} angles={[-95, -70, -50]} s={84} fill="#4bb052" />
            <Frond x={340} y={810} angles={[-85, -110, -130]} s={84} fill="#4bb052" />
        </svg>
    );
};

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
