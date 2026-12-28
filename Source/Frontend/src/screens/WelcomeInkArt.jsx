// Welcome screen decorations of the adult "Lịch sử & Thiên nhiên" theme. The jungle theme
// reuses the rope, brass corners, paper frame and wax seal.
// The mountains are pre-painted images (ink texture is too heavy to draw live on a phone);
// everything else is SVG. Layout and colours: "Adult" welcome block in theme/age-themes.css.
import React from 'react';
import { BallGradient, Stops } from '../components/Scenery/SceneryArt';

const ASSETS = `${process.env.PUBLIC_URL || ''}/assets/welcome`;

const LEAF = 'M0 0C.2-.085.55-.09 1 0C.6.055.22.07 0 0Z';
const LEAF_FAN = [[-44, 0.7], [-17, 1], [9, 0.9], [36, 0.66]];

/** Leaves hanging from one twig tip. `r` is the direction they point to (90 = straight down). */
const LeafSpray = ({ x, y, r = 90, s = 40, tone = 'near' }) => (
    <g transform={`translate(${x} ${y})`}>
        {LEAF_FAN.map(([angle, length]) => (
            <g key={angle} transform={`rotate(${r + angle}) scale(${s * length})`}>
                <path d={LEAF} fill={`url(#wl-leaf-${tone})`} />
                <path d="M.04 0Q.5-.02.94 0" fill="none" stroke="#2f4d38" strokeWidth=".012" opacity=".55" />
            </g>
        ))}
    </g>
);

const Cane = ({ x, lean, w, nodes, opacity = 1 }) => (
    <g transform={`translate(${x} -10) rotate(${lean})`} opacity={opacity}>
        {nodes.slice(1).map((y, i) => (
            <g key={y}>
                <rect x={-w / 2} y={nodes[i] + 1} width={w} height={y - nodes[i] - 2} rx={w * 0.22} fill="url(#wl-cane)" />
                <path d={`M${-w / 2 - 1} ${y}H${w / 2 + 1}`} stroke="#48654c" strokeWidth="1.8" strokeLinecap="round" />
            </g>
        ))}
    </g>
);

const Bamboo = ({ className }) => (
    <svg className={className} viewBox="0 0 130 430" aria-hidden="true">
        <defs>
            <linearGradient id="wl-cane"><Stops list={[[0, '#8aa27c'], [0.35, '#bccaa2'], [1, '#5f7d5f']]} /></linearGradient>
            <linearGradient id="wl-leaf-near"><Stops list={[[0, '#3f6448'], [0.6, '#5d8260'], [1, '#86a47d']]} /></linearGradient>
            <linearGradient id="wl-leaf-far"><Stops list={[[0, '#86a083'], [1, '#b3c3a6']]} /></linearGradient>
        </defs>
        <g opacity=".75">
            <Cane x={44} lean={5} w={5} nodes={[0, 52, 112, 176, 244, 316]} />
            <LeafSpray x={62} y={46} r={62} s={44} tone="far" />
            <LeafSpray x={40} y={196} r={70} s={46} tone="far" />
            <LeafSpray x={26} y={300} r={84} s={40} tone="far" />
        </g>
        <Cane x={14} lean={-1.5} w={9} nodes={[0, 74, 152, 234, 320, 412]} />
        <g fill="none" stroke="#5c7a5c" strokeWidth="1.6" strokeLinecap="round">
            <path d="M16 64Q42 40 74 34M44 44Q58 54 66 76M18 142Q40 124 62 126M20 224Q36 214 48 226M20 142Q30 160 30 176" />
        </g>
        <LeafSpray x={74} y={34} r={48} s={52} />
        <LeafSpray x={66} y={76} r={78} s={50} />
        <LeafSpray x={30} y={52} r={104} s={42} />
        <LeafSpray x={62} y={126} r={62} s={54} />
        <LeafSpray x={30} y={176} r={86} s={46} />
        <LeafSpray x={48} y={226} r={70} s={48} />
        <LeafSpray x={20} y={310} r={66} s={40} />
    </svg>
);

/** Full-screen ink-wash landscape: peaks at the top, river at the bottom, sun between them. */
export const InkScene = () => (
    <div className="welcome-scene" aria-hidden="true">
        <img className="ink-peaks" src={`${ASSETS}/ink-peaks.webp`} alt="" />
        <div className="ink-sun" />
        <img className="ink-river" src={`${ASSETS}/ink-river.webp`} alt="" />
        <Bamboo className="ink-bamboo ink-bamboo-left" />
        <Bamboo className="ink-bamboo ink-bamboo-right" />
    </div>
);

/* A rope is a dark outline, a fibre-coloured core and slanted dashes for the twist. */
export const Rope = ({ d, w = 4.5 }) => (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke="#6f5330" strokeWidth={w + 1.6} />
        <path d={d} stroke="#c9a878" strokeWidth={w} />
        <path d={d} stroke="#8d6c42" strokeWidth={w} strokeDasharray="1.1 3.4" strokeLinecap="butt" opacity=".75" />
    </g>
);

/** Twin ropes tied in a bow above the sign. */
export const HangingRope = () => (
    <svg className="ink-rope" viewBox="0 0 90 104" aria-hidden="true">
        <Rope d="M41 -4V60" />
        <Rope d="M49 -4V60" />
        <Rope d="M43 64Q34 78 25 100" w={3.6} />
        <Rope d="M47 64Q56 78 65 100" w={3.6} />
        <Rope d="M44 62Q24 46 17 56Q14 68 44 63" w={3.6} />
        <Rope d="M46 62Q66 46 73 56Q76 68 46 63" w={3.6} />
        <Rope d="M43 65Q38 74 40 84" w={3} />
        <Rope d="M47 65Q53 73 50 82" w={3} />
        <rect x="37.5" y="56" width="15" height="12" rx="5" fill="#c9a878" stroke="#6f5330" strokeWidth="1.4" />
        <path d="M41 57.5L44 66.5M45.5 57L48.5 67" stroke="#8d6c42" strokeWidth="1.2" />
    </svg>
);

const CORNERS = ['tl', 'tr', 'br', 'bl'];

/** Brass brackets nailed over the corners of the wooden frame. */
export const BrassCorners = () => CORNERS.map((corner) => (
    <svg key={corner} className={`ink-brass ink-${corner}`} viewBox="0 0 34 34" aria-hidden="true">
        <defs>
            <linearGradient id={`wl-brass-${corner}`} x1="0" y1="0" x2="1" y2="1">
                <Stops list={[[0, '#ecd397'], [0.4, '#c5a059'], [1, '#8d6b32']]} />
            </linearGradient>
        </defs>
        <path d="M7 1H29Q33 1 32 5Q30 10 24 10Q17 10 16 16Q10 17 10 24Q10 30 5 32Q1 33 1 29V7Q1 1 7 1Z" fill={`url(#wl-brass-${corner})`} stroke="#6d4f22" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M4 26V8Q4 4 8 4H26" fill="none" stroke="#f9ebc0" strokeWidth="1" strokeLinecap="round" opacity=".8" />
        {[[8, 8], [25, 5.8], [5.8, 25]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" fill="#7a5a28" stroke="#f3dfa9" strokeWidth=".6" />
        ))}
    </svg>
));

/** Fine fretwork line around a sheet of paper, optionally with bamboo leaves in the corners. */
export const PaperFrame = ({ leaves = false }) => (
    <div className="ink-frame" aria-hidden="true">
        {CORNERS.map((corner) => (
            <svg key={corner} className={`ink-fret ink-${corner}`} viewBox="0 0 26 26">
                <path d="M26 1H1V26M1 13H13V1M5 26V17H17V5H26M9 9H5V5H9Z" fill="none" stroke="currentColor" strokeWidth="1.1" />
            </svg>
        ))}
        {leaves && CORNERS.map((corner) => (
            <svg key={`leaf-${corner}`} className={`ink-sprig ink-${corner}`} viewBox="0 0 40 40">
                <path d="M2 2Q14 10 20 22M5 4C14 0 24 3 32 8C22 11 12 10 5 4ZM9 7C18 10 26 18 29 28C20 24 12 16 9 7ZM6 6C4 14 8 26 14 34C17 24 14 13 6 6Z" fill="currentColor" stroke="currentColor" strokeWidth=".8" />
            </svg>
        ))}
    </div>
);

/** Vermilion wax seal behind the level number. */
export const WaxSeal = () => (
    <svg className="ink-seal" viewBox="0 0 48 48" aria-hidden="true">
        <defs><BallGradient id="wl-wax" light="#d9705c" base="#b84435" dark="#8a2c21" /></defs>
        <path d="M24 2Q29 1 32 4.500Q38 4 40 9Q46 12 44.5 18Q48 23 45 28Q46 34 41 37Q39 43 33 43Q28 47.5 23 45Q17 47 13 42.500Q7 41 6 35Q1 31 3 25Q0.5 19 5 15Q6 8 12 7Q17 1.5 24 2Z" fill="url(#wl-wax)" />
        <circle cx="24" cy="24" r="16.5" fill="#b84435" stroke="#8a2c21" strokeWidth="1.3" />
        <path d="M10 18Q14 9.5 23 8.5" fill="none" stroke="#f0a894" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
    </svg>
);
