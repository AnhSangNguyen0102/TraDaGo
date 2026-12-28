// Hand-drawn SVG art for the splash screen: Ha Long Bay at sunrise, and the mascot
// (kid in a blue fish costume) hanging from a bamboo scroll. Depth comes from gradients and
// cel-shading shapes only: SVG blur filters stutter on low-end phones.
import React from 'react';
import { INK, HappyFace, Limb, MascotBody, MascotDefs, MascotHead } from '../components/Mascot/MascotArt';
import { Bush, CurlCloud, Stops, VerticalGradient as Vertical, WaveTexture } from '../components/Scenery/SceneryArt';

const WOOD_INK = '#5f3819';
const ROCK_INK = '#4d5f5c';

/* ---------------------------------------------------------------- Poster */

// Limestone island seen from the left side of the bay; the right one is mirrored.
const Karst = () => (
    <g>
        <path d="M52 574Q58 500 80 474Q96 470 106 508Q120 528 130 574Z" fill="url(#sp-karst-far)" />
        <path d="M-30 582V470Q-20 440-2 432Q16 432 24 462Q32 480 35 504Q50 494 60 512Q70 530 74 552Q88 562 94 582Z" fill="url(#sp-rock)" stroke={ROCK_INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M8 440Q20 468 14 494Q28 520 24 548Q34 562 34 582H94Q88 562 74 552Q70 530 60 512Q50 494 35 504Q32 480 24 462Q18 442 8 440Z" fill="#74817c" opacity="0.6" />
        <path d="M-8 462L-3 488-9 516-2 540-6 566M6 492L10 516 5 536M42 524L46 542 40 562M58 536L62 554 58 572" fill="none" stroke={ROCK_INK} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
        <path d="M2 474L4 486M-12 500L-14 522M12 548L14 564M50 520L52 530" stroke="#fff4dc" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        <Bush x={-8} y={442} s={0.78} />
        <Bush x={10} y={446} s={0.58} />
        <Bush x={22} y={472} s={0.4} />
        <Bush x={50} y={508} s={0.62} />
        <Bush x={66} y={526} s={0.36} />
        <Bush x={-12} y={494} s={0.44} />
        <Bush x={20} y={530} s={0.36} />
        <Bush x={72} y={566} s={0.5} />
        <Bush x={-2} y={574} s={0.6} />
        <path d="M-30 574Q30 566 90 576L86 584H-30Z" fill="#3f7f82" opacity="0.75" />
    </g>
);

const Junk = () => (
    <g>
        <g className="splash-reflection">
            <path d="M30 646Q70 654 116 646L108 664 98 660 92 684 78 674 64 690 54 670 40 676Z" fill="#b5583c" opacity="0.28" />
        </g>
        <g className="splash-boat">
            <path d="M72 622V534M106 624V556" stroke={WOOD_INK} strokeWidth="3.4" strokeLinecap="round" />
            <path d="M70 537Q42 545 35 566Q28 590 30 606Q50 612 70 607Z" fill="url(#sp-sail)" stroke="#7c2c1d" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M104 559Q92 566 89 586Q87 600 90 610Q98 612 104 610Z" fill="url(#sp-sail)" stroke="#7c2c1d" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M108 559Q116 574 116 609Q112 611 108 610Z" fill="#c94b30" stroke="#7c2c1d" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M44 553L70 556M36 568L70 571M31 586L70 589M94 572L104 573M89 586L104 588M88 599L104 600M112 575L108 574M114 590L108 590" stroke="#8d3320" strokeWidth="1.7" />
            <path d="M62 541Q58 572 60 606L70 607V537Z" fill="#8d2a1b" opacity="0.3" />
            <path d="M32 612H58V624H32ZM62 616H94V627H62Z" fill="#b57a45" stroke={WOOD_INK} strokeWidth="1.6" />
            <path d="M28 612Q45 604 62 612ZM58 617Q78 608 98 617Z" fill="#d9a262" stroke={WOOD_INK} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M37 616h5v5h-5zM48 616h5v5h-5zM68 620h5v4h-5zM80 620h5v4h-5z" fill="#4a2a14" />
            <path d="M20 621Q70 634 126 617Q121 637 106 645H40Q24 640 20 621Z" fill="url(#sp-hull)" stroke={WOOD_INK} strokeWidth="2" strokeLinejoin="round" />
            <path d="M26 631Q70 641 118 628" fill="none" stroke="#e0a866" strokeWidth="1.8" opacity="0.8" />
        </g>
        <path d="M24 646Q36 641 48 646T74 646 100 646 124 645" fill="none" stroke="#e9f3e6" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
    </g>
);

const GLINTS = [[132, 580, 126], [150, 590, 96], [120, 600, 70], [204, 602, 74], [162, 614, 84], [138, 627, 44], [198, 629, 62], [172, 642, 56], [150, 656, 34], [200, 660, 44], [178, 676, 30]];

export const HaLongPoster = () => (
    <svg className="splash-poster" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
            <Vertical id="sp-sky" list={[[0, '#6fbcb9'], [0.26, '#a5cfbd'], [0.4, '#f3dfb4'], [0.62, '#fbc680'], [0.7, '#fdb870']]} />
            <Vertical id="sp-cloud" list={[[0, '#fff8e8'], [1, '#fbdcae']]} />
            <Vertical id="sp-karst-far" list={[[0, '#6c9d8d'], [1, '#a9bfa5']]} />
            <Vertical id="sp-hull" list={[[0, '#b87840'], [1, '#6f3f1e']]} />
            <Vertical id="sp-sea" list={[[0, '#a9bfa0'], [0.16, '#69a8a0'], [0.5, '#34808a'], [1, '#1f6274']]} />
            <Vertical id="sp-hill-back" list={[[0, '#a9c75e'], [1, '#5f9a45']]} />
            <Vertical id="sp-hill-shade" list={[[0, '#7fae4c', 0.05], [1, '#1c5a45', 0.85]]} />
            <Vertical id="sp-hill-mid" list={[[0, '#4f9048'], [1, '#1f5f48']]} />
            <Vertical id="sp-hill-front" list={[[0, '#2c6f4c'], [1, '#123f3d']]} />
            <linearGradient id="sp-rock" x1="0" y1="0" x2="1" y2="0.3"><Stops list={[[0, '#d9cdb2'], [0.5, '#bcb59f'], [1, '#939a90']]} /></linearGradient>
            <linearGradient id="sp-sail" x1="0" y1="0" x2="1" y2="1"><Stops list={[[0, '#ef7a4f'], [1, '#bf3c26']]} /></linearGradient>
            <radialGradient id="sp-sun"><Stops list={[[0, '#ffb067'], [0.55, '#f57f4f'], [1, '#ec5f40']]} /></radialGradient>
            <radialGradient id="sp-glow"><Stops list={[[0, '#ffd48a', 0.95], [0.6, '#ffc476', 0.5], [1, '#ffc476', 0]]} /></radialGradient>
            <radialGradient id="sp-sea-glow"><Stops list={[[0, '#ffe3a0', 0.95], [0.5, '#fbc57f', 0.4], [1, '#fbc57f', 0]]} /></radialGradient>
            <clipPath id="sp-sea-clip"><rect y="566" width="390" height="180" /></clipPath>
            {/* Traditional overlapping-wave scales, painted back row to front row */}
            <WaveTexture id="sp-waves" fill="#8db552" stroke="#c2d680" />
        </defs>

        <rect width="390" height="844" fill="url(#sp-sky)" />
        <path d="M0 150Q90 118 190 142T390 118V210Q290 236 195 212T0 232Z" fill="#fff" opacity="0.14" />
        <path d="M0 330Q100 304 195 326T390 312V420Q280 398 190 416T0 408Z" fill="#fff1cf" opacity="0.3" />

        <circle cx="195" cy="498" r="190" fill="url(#sp-glow)" />
        <circle cx="195" cy="498" r="126" fill="#f9a45f" opacity="0.55" />
        <circle cx="195" cy="498" r="104" fill="url(#sp-sun)" />
        <path d="M82 470Q110 460 132 468T176 466Q150 480 118 477T82 470ZM226 522Q254 510 282 519T318 516Q296 531 262 529T226 522ZM78 534Q104 526 128 533T160 534Q132 544 106 541T78 534Z" fill="#ffd9a0" opacity="0.7" />

        <g className="splash-cloud">
            <CurlCloud fill="url(#sp-cloud)" x={14} y={262} s={1.05} />
            <CurlCloud fill="url(#sp-cloud)" x={374} y={208} s={0.95} flip={-1} />
            <CurlCloud fill="url(#sp-cloud)" x={2} y={388} s={0.7} />
            <CurlCloud fill="url(#sp-cloud)" x={356} y={398} s={0.72} flip={-1} />
        </g>
        <path d="M18 356q6-6 10 1q6-6 11 0M30 374q8-8 12 1q8-7 14 0M344 408q7-8 12 0q7-7 13 0" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />

        <rect y="566" width="390" height="180" fill="url(#sp-sea)" />
        <ellipse cx="195" cy="566" rx="150" ry="140" fill="url(#sp-sea-glow)" clipPath="url(#sp-sea-clip)" />
        <Karst />
        <g transform="translate(392 -8) scale(-1.02 1.02)"><Karst /></g>
        <g className="splash-glint" fill="#ffe6ad">
            {GLINTS.map(([x, y, w]) => <rect key={y} x={x} y={y} width={w} height="3.4" rx="1.7" />)}
        </g>
        <path d="M296 636H352M318 660H372M18 690H60M262 690H300M8 602H28" stroke="#9ccfc8" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
        <Junk />

        <Bush x={10} y={702} s={1.4} />
        <Bush x={338} y={706} s={1.25} />
        <Bush x={376} y={694} s={1.45} />
        <path d="M0 706Q70 680 152 710T390 700V844H0Z" fill="url(#sp-waves)" />
        <path d="M0 706Q70 680 152 710T390 700V844H0Z" fill="url(#sp-hill-shade)" />
        <path d="M0 706Q70 680 152 710T390 700" fill="none" stroke="#d3e08b" strokeWidth="4" />
        <path d="M0 742Q110 712 212 744T390 734V844H0Z" fill="url(#sp-hill-mid)" />
        <path d="M0 742Q110 712 212 744T390 734M0 758Q110 728 212 760T390 750" fill="none" stroke="#a7c96a" strokeWidth="2.4" opacity="0.65" />
        <path d="M0 782Q100 754 210 784T390 770V844H0Z" fill="url(#sp-hill-front)" />
        <path d="M0 782Q100 754 210 784T390 770" fill="none" stroke="#6fa85c" strokeWidth="2.2" opacity="0.6" />
    </svg>
);

/* ---------------------------------------------------------------- Scroll */

const Bamboo = ({ x, y, width, height, joints }) => (
    <g transform={`translate(${x} ${y})`}>
        <rect width={width} height={height} rx={height * 0.28} fill="url(#sp-bamboo)" stroke={WOOD_INK} strokeWidth="2.4" />
        <path d={`M10 ${height * 0.27}H${width - 10}`} stroke="#ffe7b4" strokeWidth={height * 0.12} strokeLinecap="round" opacity="0.75" />
        <path d={`M20 ${height * 0.62}H${width * 0.3}M${width * 0.42} ${height * 0.7}H${width * 0.6}M${width * 0.72} ${height * 0.6}H${width - 22}`} stroke="#9b6530" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
        {joints.map((j) => (
            <g key={j}>
                <rect x={j - 3.5} y="-1.6" width="7" height={height + 3.2} rx="3" fill="url(#sp-bamboo)" stroke={WOOD_INK} strokeWidth="1.7" />
            </g>
        ))}
        {[4, width - 4].map((cx) => (
            <ellipse key={cx} cx={cx} cy={height / 2} rx="4.6" ry={height / 2} fill="#efcf91" stroke={WOOD_INK} strokeWidth="2" />
        ))}
    </g>
);

const Rope = ({ x }) => (
    <g>
        <rect x={x - 3.6} y="-400" width="7.2" height="488" fill="url(#sp-rope)" stroke={WOOD_INK} strokeWidth="1.4" />
        {[-6, 0, 6].map((dx) => (
            <rect key={dx} x={x + dx - 3.2} y="82" width="6.4" height="31" rx="3.2" fill="url(#sp-rope)" stroke={WOOD_INK} strokeWidth="1.3" />
        ))}
    </g>
);

const Tassel = ({ x, side }) => (
    <g transform={`translate(${x} 92)`}>
        <g className={`splash-tassel splash-tassel-${side}`}>
            <path d="M0 0V44" stroke="#a92c22" strokeWidth="2.6" />
            <circle cy="45" r="5" fill="#f2b134" stroke={WOOD_INK} strokeWidth="1.5" />
            <path d="M-4 52H4L5 60H-5Z" fill="#f2b134" stroke={WOOD_INK} strokeWidth="1.4" />
            <path d="M-5 60H5Q9 76 10 94L6 91 3 96 0 92-3 96-6 91-10 94Q-9 76-5 60Z" fill="url(#sp-tassel)" stroke="#7c1d16" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M-3 64L-5 88M0 64V88M3 64L5 88" stroke="#8f211a" strokeWidth="1.1" />
        </g>
    </g>
);

const Weave = ({ y }) => (
    <g transform={`translate(0 ${y})`}>
        <rect x="53" width="284" height="27" fill="#bf3d27" />
        {Array.from({ length: 11 }, (_, i) => (
            <g key={i} transform={`translate(${66.5 + i * 25.7} 13.5)`} strokeLinejoin="round">
                <path d="M-12.8-10L-5-10-12.8-2ZM12.8-10L5-10 12.8-2ZM-12.8 10L-5 10-12.8 2ZM12.8 10L5 10 12.8 2Z" fill="#f0a63a" />
                <path d="M0-10.5L11 0 0 10.5-11 0Z" fill="none" stroke="#f7c65c" strokeWidth="1.6" />
                <path d="M0-7L7.4 0 0 7-7.4 0Z" fill="#f7c65c" />
                <path d="M0-3.8L4 0 0 3.8-4 0Z" fill="#1f6f7d" />
            </g>
        ))}
        <path d="M53 1.2H337M53 25.8H337" stroke="#7f2417" strokeWidth="2" />
    </g>
);

const Camera = () => (
    <g transform="translate(142 227) rotate(-8)" stroke="#4b3524" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M-7-10L-5-15H5L7-10Z" fill="#d8d3c4" />
        <rect x="-16" y="-10" width="32" height="21" rx="3" fill="#a8744a" />
        <path d="M-16-7a3 3 0 0 1 3-3H13a3 3 0 0 1 3 3v2H-16Z" fill="#e6e1d2" />
        <circle cy="1" r="8" fill="#e6e1d2" /><circle cy="1" r="5.2" fill="#2e4a5b" />
        <circle cx="-1.8" cy="-0.8" r="1.5" fill="#fff" stroke="none" />
    </g>
);
const PaperPlane = () => (
    <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M246 240Q262 244 268 236Q272 226 264 227Q258 230 265 237Q274 242 284 232" fill="none" stroke="#a08a68" strokeWidth="1.5" strokeDasharray="3 3.4" />
        <path d="M280 221L312 211 299 233 292 226Z" fill="#fffaf0" stroke="#6b5238" strokeWidth="1.6" />
        <path d="M312 211L292 226 291 236 296 230" fill="#dccfae" stroke="#6b5238" strokeWidth="1.6" />
    </g>
);
const ConicalHat = () => (
    <g transform="translate(303 168) rotate(12)" stroke="#6b4a26" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        <path d="M-9 6Q-6 21 1 20Q8 19 9 6" fill="none" stroke="#c9382b" strokeWidth="2" />
        <path d="M0-14L18 5Q0 13-18 5Z" fill="#ecc987" />
        <path d="M0-14L4 8.6Q12 8 18 5Z" fill="#c9994f" stroke="none" opacity="0.6" />
        <path d="M-6-7Q0-5 6-7M-12-1Q0 4 12-1M0-14L-7 8M0-14L6 8" fill="none" strokeWidth="0.9" />
    </g>
);
const Backpack = () => (
    <g transform="translate(79 318) rotate(-10)" stroke="#43301f" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M-5-13Q-5-19 0-19Q5-19 5-13" fill="none" />
        <rect x="-15" y="0" width="30" height="12" rx="4" fill="#c58a45" />
        <path d="M-11 15V-6Q-11-14 0-14Q11-14 11-6V15Z" fill="#3e8186" />
        <path d="M-11-2V-6Q-11-14 0-14Q11-14 11-6V-2Q0 3-11-2Z" fill="#dda352" />
        <rect x="-7" y="4" width="14" height="9" rx="2" fill="#dda352" />
        <path d="M-5-1V3M5-1V3" stroke="#7a4a20" strokeWidth="2.2" />
    </g>
);
const Lantern = () => (
    <g transform="translate(313 317) rotate(5)" stroke="#7c241a" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M0-20V-13M0 11V22" stroke="#c98a2c" strokeWidth="1.8" />
        <ellipse cy="-1" rx="12" ry="11" fill="#ea5a3a" />
        <path d="M0-12Q-13-1 0 10M0-12Q13-1 0 10M0-12V10" fill="none" strokeWidth="1" />
        <path d="M-9-6Q-6-10-3-9" fill="none" stroke="#ffc59a" strokeWidth="2" strokeLinecap="round" />
        <path d="M-5-14H5V-11H-5ZM-5 9H5V12H-5ZM-2 17H2L3 25H-3Z" fill="#f2b134" />
    </g>
);
const Sparkle = ({ x, y, s = 1 }) => (
    <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-8Q1.4-1.4 8 0Q1.4 1.4 0 8Q-1.4 1.4-8 0Q-1.4-1.4 0-8Z" fill="#f2a63a" />
);

const PAPER = 'M53 80V216L56 220 53 225V340L57 345 52 351V414H337V356L334 351 338 346V262L333 257 337 252V80Z';

const ScrollPaper = () => (
    <g>
        <path d={PAPER} transform="translate(9 9)" fill="#3a2a1a" opacity="0.2" />
        <path d={PAPER} fill="url(#sp-paper)" stroke="#a9793f" strokeWidth="2.4" strokeLinejoin="round" />
        {/* Paper fibres and age spots */}
        <path d="M66 160Q88 156 104 161M250 250Q282 246 322 252M70 262Q92 268 110 264M226 366Q262 371 300 365M92 368Q120 364 146 369M232 150Q256 153 278 149M322 190Q318 214 323 236M64 288Q68 306 64 330" fill="none" stroke="#cfa869" strokeWidth="1.1" strokeLinecap="round" opacity="0.45" />
        <g fill="#cfa468" opacity="0.28">
            <circle cx="70" cy="186" r="3" /><circle cx="324" cy="282" r="4" /><circle cx="118" cy="366" r="2.4" /><circle cx="262" cy="156" r="2" /><circle cx="66" cy="246" r="1.8" />
        </g>
        <Weave y={112} />
        <Weave y={381} />

        <path d="M84 212Q132 160 180 190M212 190Q256 212 290 182" fill="none" stroke="#1f6f7d" strokeWidth="4.2" strokeDasharray="0.5 10" strokeLinecap="round" />
        <circle cx="84" cy="212" r="6.2" fill="#1f6f7d" />
        <ellipse cx="196" cy="229" rx="17" ry="4.5" fill="#b98f57" opacity="0.4" />
        <path d="M196 228C182 208 172 196 172 180A24 24 0 0 1 220 180C220 196 210 208 196 228Z" fill="url(#sp-pin)" stroke="#8c271d" strokeWidth="1.8" />
        <path d="M178 176Q180 163 192 160" fill="none" stroke="#ffb59b" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M196 166l4.2 8.8 9.6 1.3-7 6.7 1.7 9.6-8.5-4.6-8.5 4.6 1.7-9.6-7-6.7 9.6-1.3z" fill="#ffd45e" />

        <Sparkle x={98} y={172} /><Sparkle x={248} y={164} s={0.65} />
        <Camera /><PaperPlane /><ConicalHat /><Backpack /><Lantern />

        <text x="195" y="295" textAnchor="middle" textLength="234" lengthAdjust="spacingAndGlyphs" className="splash-name">
            <tspan fill="#ea5a3c">Tra</tspan><tspan fill="#e09a1a">Da</tspan><tspan fill="#1f6f7d">Go</tspan>
        </text>
        <path d="M121 308Q195 332 269 308Q197 342 121 308Z" fill="#f2a63a" stroke="#f2a63a" strokeWidth="2.6" strokeLinejoin="round" />
        <text x="195" y="357" textAnchor="middle" className="splash-tagline">Du lịch thông minh Việt Nam</text>
    </g>
);

/* ---------------------------------------------------------------- Mascot */

// Origin (0,0) is the bar the mascot is gripping.
const HangingMascot = () => (
    <g strokeLinecap="round" strokeLinejoin="round">
        <Limb d="M-20 136Q-82 112-66 4" />
        <Limb d="M20 136Q82 112 66 4" />
        <path d="M-71 22Q-73 62-60 88M61 22Q64 58 58 78" fill="none" stroke="#a5dbff" strokeWidth="3.4" opacity="0.85" />

        {/* Pulling: both legs pedal hard */}
        <g className="splash-face-effort">
            <g className="splash-leg"><Limb d="M-12 156Q-16 170-13 182" /></g>
            <g className="splash-leg splash-leg-right"><Limb d="M12 156Q16 170 13 182" /></g>
        </g>
        {/* Done: one leg tucked, the other kicked out */}
        <g className="splash-face-happy">
            <g className="splash-kick-tucked"><Limb d="M-11 156Q-14 172-3 184" /></g>
            <g className="splash-kick-out"><Limb d="M12 156Q20 176 38 170" /></g>
            <path className="splash-flash" d="M56 166Q58 176 50 184M64 168Q66 182 56 191" fill="none" stroke={INK} strokeWidth="2.2" />
        </g>

        <MascotBody id="sp" />
        <MascotHead id="sp">
            <g className="splash-face-effort" fill="none" stroke={INK} strokeWidth="3.6">
                <path d="M-25 85L-16 90L-25 95M25 85L16 90L25 95M-6 107Q-3 102 0 107T6 107" />
            </g>
            <g className="splash-face-happy"><HappyFace /></g>
        </MascotHead>
    </g>
);

const Hand = ({ x }) => (
    <g>
        <circle cx={x} r="12.5" fill="url(#sp-hood)" stroke={INK} strokeWidth="3.5" />
        <path d={`M${x - 6}-4Q${x - 4}-8 ${x + 1}-8`} fill="none" stroke="#c4e8ff" strokeWidth="2.6" strokeLinecap="round" />
    </g>
);

export const BannerRig = () => (
    <svg className="splash-rig" viewBox="0 0 390 640" preserveAspectRatio="xMidYMin meet" role="img" aria-label="TraDaGo – Du lịch thông minh Việt Nam">
        <defs>
            <clipPath id="sp-scroll-clip"><rect y="100" width="390" height="540" /></clipPath>
            <Vertical id="sp-bamboo" list={[[0, '#efcb87'], [0.35, '#dda95d'], [0.75, '#b97c3c'], [1, '#8a5527']]} />
            <Vertical id="sp-tassel" list={[[0, '#c52f24'], [1, '#ee5a42']]} />
            <Vertical id="sp-under-roller" list={[[0, '#3a2412', 0.45], [1, '#3a2412', 0]]} />
            <radialGradient id="sp-paper" cx="0.5" cy="0.5" r="0.75"><Stops list={[[0, '#fff8e6'], [0.65, '#fdf0d3'], [1, '#ecd09d']]} /></radialGradient>
            <radialGradient id="sp-pin" cx="0.35" cy="0.25" r="0.9"><Stops list={[[0, '#ff7a5c'], [0.6, '#e2412f'], [1, '#b32a20']]} /></radialGradient>
            <MascotDefs id="sp" />
            <pattern id="sp-rope" width="8" height="8" patternUnits="userSpaceOnUse">
                <rect width="8" height="8" fill="#d9a868" />
                <path d="M-2 6L6-2M2 10L10 2" stroke="#8a5a2c" strokeWidth="1.8" />
            </pattern>
        </defs>

        <g clipPath="url(#sp-scroll-clip)">
            <g className="splash-pull"><ScrollPaper /></g>
            <rect x="53" y="108" width="284" height="16" fill="url(#sp-under-roller)" />
        </g>

        <Bamboo x={27} y={86} width={336} height={24} joints={[118, 220]} />
        <Rope x={84} /><Rope x={306} />
        <Tassel x={39} side="left" /><Tassel x={351} side="right" />

        <g className="splash-pull">
            <g transform="translate(195 417)">
                <g className="splash-jump">
                    <g className="splash-swing"><g className="splash-boing"><HangingMascot /></g></g>
                </g>
                <Bamboo x={-157} y={-8} width={314} height={16} joints={[56, 108, 206, 262]} />
                <g className="splash-jump"><Hand x={-66} /><Hand x={66} /></g>
                <path className="splash-flash" d="M-166-4Q-164 10-154 17M-174 2Q-171 17-161 24M166-4Q164 10 154 17M174 2Q171 17 161 24" fill="none" stroke={WOOD_INK} strokeWidth="2.2" strokeLinecap="round" />
            </g>
        </g>
    </svg>
);
