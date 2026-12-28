// Decorations of the welcome screen that only the kids "Hoạt hình dễ thương" theme draws:
// a sunny limestone lake with a trail winding down to the start button.
// The sky is anchored to the top of the screen and the land to the bottom, so both
// stay visible on any phone height. Layout: "Kids" welcome block in theme/age-themes.css.
import React from 'react';
import { BallGradient, Karst, PuffyCloud, Stops, VerticalGradient, trailPath } from '../components/Scenery/SceneryArt';

const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);

const Sun = () => (
    <svg className="kd-sun" viewBox="-50 -50 100 100" aria-hidden="true">
        <defs><BallGradient id="kd-sun" light="#fff0a0" base="#ffd23f" dark="#ffab1f" /></defs>
        {RAYS.map((a) => (
            <path key={a} d="M-8-30Q0-52 8-30Z" transform={`rotate(${a})`} fill={a % 60 ? '#ffc02e' : '#ffd95c'} stroke="#e8920c" strokeWidth="1.6" strokeLinejoin="round" />
        ))}
        <circle r="30" fill="url(#kd-sun)" stroke="#e8920c" strokeWidth="2" />
        <g fill="none" stroke="#8a4b08" strokeWidth="2.6" strokeLinecap="round">
            <path d="M-14-3Q-10-8-6-3M6-3Q10-8 14-3M-7 6Q0 14 7 6" />
        </g>
        <ellipse cx="-17" cy="5" rx="4.5" ry="3" fill="#ff8f5a" opacity=".7" />
        <ellipse cx="17" cy="5" rx="4.5" ry="3" fill="#ff8f5a" opacity=".7" />
    </svg>
);

const Tree = ({ x, y, s = 1 }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinejoin="round" strokeLinecap="round">
        <ellipse cx="4" cy="1" rx="34" ry="6" fill="#2f7a34" opacity=".35" />
        <path d="M-9 0Q-4-16-6-38H7Q5-16 11 0Q1 3-9 0Z" fill="#a5673a" stroke="#6b3f20" strokeWidth="2" />
        <path d="M-2-6Q0-20-1-36M1-30L13-44M-2-28L-13-42" fill="none" stroke="#6b3f20" strokeWidth="2.2" />
        <path d="M-32-38Q-46-44-41-58Q-46-74-30-79Q-27-96-9-95Q4-106 17-95Q34-95 34-78Q48-72 42-57Q46-42 30-38Q22-29 11-36Q0-28-10-36Q-22-29-32-38Z" fill="url(#kd-tree)" stroke="#2c6e35" strokeWidth="2.4" />
        <path d="M-32-38Q-46-44-41-58Q-32-46-20-51Q-8-41 6-50Q20-42 28-54Q38-52 42-57Q46-42 30-38Q22-29 11-36Q0-28-10-36Q-22-29-32-38Z" fill="#2f8a42" opacity=".6" />
        <path d="M-27-68Q-26-80-14-83M-3-89Q6-94 13-87" fill="none" stroke="#c9ec8a" strokeWidth="4.5" />
        <path d="M-12-62q5 6 10 0M10-70q5 6 10 0M14-52q4 5 8 0" fill="none" stroke="#2c7a3a" strokeWidth="2" />
    </g>
);

const PETALS = [0, 72, 144, 216, 288];

const Flower = ({ x, y, s = 1, color, line, stem = true }) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
        {stem && <path d="M0 2Q1 9-1 16M0 12Q6 11 8 6Q1 5 0 12M-1 14Q-7 13-8 8Q-2 7-1 14" fill="#4b9a3a" stroke="#2f7430" strokeWidth="1.4" strokeLinecap="round" />}
        {PETALS.map((a) => <ellipse key={a} cy="-5" rx="3.7" ry="4.6" fill={color} stroke={line} strokeWidth="1" transform={`rotate(${a})`} />)}
        <circle r="3" fill="#ffc531" stroke="#d98a10" strokeWidth=".9" />
    </g>
);

const Tuft = ({ x, y, s = 1 }) => (
    <path transform={`translate(${x} ${y}) scale(${s})`} d="M-9 0Q-9-6-13-9Q-6-8-4-3Q-4-11-1-15Q3-10 2-3Q6-9 12-9Q8-5 8 0Z" fill="#3f8f35" />
);

/* The trail swings from side to side and widens towards the viewer. */
const TRAIL_SHAPE = { from: 206, to: 590, center: (t) => 206 + (14 + 66 * t) * Math.sin(1.1 + 9.2 * t ** 0.8) };
const trailHalf = (t) => 5 + 50 * t ** 1.25;
const TRAIL_EDGE = trailPath({ ...TRAIL_SHAPE, half: trailHalf });
const TRAIL = trailPath({ ...TRAIL_SHAPE, half: (t) => Math.max(0.5, trailHalf(t) - 4 * (0.3 + t)) });

const Land = () => (
    <svg className="kd-land" viewBox="0 0 400 580" aria-hidden="true">
        <defs>
            <VerticalGradient id="kd-lake" list={[[0, '#a5e9f3'], [0.5, '#5cc8e4'], [1, '#36a9d4']]} />
            <VerticalGradient id="kd-far" list={[[0, '#a9dcd6'], [1, '#cdeedd']]} />
            <VerticalGradient id="kd-g1" list={[[0, '#c0e56c'], [0.4, '#93cc50']]} />
            <VerticalGradient id="kd-g2" list={[[0, '#a4d956'], [0.7, '#69b344']]} />
            <VerticalGradient id="kd-g3" list={[[0, '#86c94a'], [1, '#449a3c']]} />
            <VerticalGradient id="kd-trail" list={[[0, '#f8e3ae'], [1, '#edc682']]} />
            <VerticalGradient id="kd-moss" list={[[0, '#a3d95c'], [1, '#4f9f45']]} />
            <linearGradient id="kd-rock"><Stops list={[[0, '#dfe6d6'], [0.55, '#b5c7bc'], [1, '#8ba79f']]} /></linearGradient>
            <BallGradient id="kd-tree" light="#a9df62" base="#5cb84a" dark="#37963f" />
        </defs>

        {/* far shore and lake */}
        <g transform="translate(0 -40)">
            <path d="M0 146V92Q14 60 34 84Q48 40 70 78Q92 58 106 100Q134 84 150 116Q176 98 200 122Q226 100 250 118Q270 84 296 102Q314 54 336 80Q356 44 374 82Q390 66 400 90V146Z" fill="url(#kd-far)" />
            <rect y="142" width="400" height="120" fill="url(#kd-lake)" />
            <path d="M0 146Q60 136 118 142Q200 134 282 142Q340 136 400 146V150H0Z" fill="#7cc36a" />

            <Karst x={48} y={52} w={52} h={104} rock="url(#kd-rock)" moss="url(#kd-moss)" />
            <Karst x={-26} y={4} w={88} h={166} rock="url(#kd-rock)" moss="url(#kd-moss)" />
            <Karst x={22} y={88} w={48} h={88} flip rock="url(#kd-rock)" moss="url(#kd-moss)" />
            <Karst x={300} y={48} w={54} h={108} rock="url(#kd-rock)" moss="url(#kd-moss)" />
            <Karst x={336} y={-2} w={92} h={172} flip rock="url(#kd-rock)" moss="url(#kd-moss)" />
            <Karst x={326} y={92} w={50} h={84} rock="url(#kd-rock)" moss="url(#kd-moss)" />
            <path d="M96 164H146M116 174H186M210 162H262M232 178H296M84 186H124M282 190H318" stroke="#e8fbff" strokeWidth="2.6" strokeLinecap="round" opacity=".85" />
        </g>

        {/* meadow */}
        <path d="M0 200Q64 178 140 204Q210 186 276 202Q340 178 400 198V580H0Z" fill="url(#kd-g1)" />
        <path d="M0 200Q64 178 140 204Q210 186 276 202Q340 178 400 198" fill="none" stroke="#e6f7a6" strokeWidth="4" />
        <path d="M0 292Q90 252 168 300Q204 326 178 370L150 580H0Z" fill="url(#kd-g2)" />
        <path d="M0 292Q90 252 168 300" fill="none" stroke="#d6f28c" strokeWidth="4" strokeLinecap="round" />
        <path d="M400 274Q318 252 246 296Q222 330 260 376L280 580H400Z" fill="url(#kd-g2)" />
        <path d="M400 274Q318 252 246 296" fill="none" stroke="#d6f28c" strokeWidth="4" strokeLinecap="round" />
        <path d="M0 436Q74 404 150 446Q240 470 300 438Q354 412 400 430V580H0Z" fill="url(#kd-g3)" />
        <path d="M0 436Q74 404 150 446Q240 470 300 438Q354 412 400 430" fill="none" stroke="#bfe777" strokeWidth="4" />

        <path d={TRAIL_EDGE} fill="#c99a55" />
        <path d={TRAIL} fill="url(#kd-trail)" />
        <g fill="#d5a963" opacity=".75">
            <ellipse cx="212" cy="306" rx="6" ry="2" /><ellipse cx="172" cy="344" rx="7" ry="2.4" />
            <ellipse cx="206" cy="392" rx="8" ry="2.6" /><ellipse cx="268" cy="440" rx="9" ry="3" />
            <ellipse cx="236" cy="530" rx="10" ry="3.4" /><ellipse cx="190" cy="562" rx="8" ry="3" />
        </g>

        <Tree x={66} y={250} s={0.62} />
        <Tree x={20} y={270} s={0.86} />
        <Tree x={340} y={246} s={0.6} />
        <Tree x={384} y={264} s={0.84} />
        <Tree x={34} y={420} s={1.12} />
        <Tree x={372} y={412} s={1.16} />

        <Tuft x={118} y={318} s={0.8} /><Tuft x={296} y={312} s={0.8} /><Tuft x={92} y={372} />
        <Tuft x={318} y={364} s={0.9} /><Tuft x={20} y={474} s={1.2} /><Tuft x={384} y={490} s={1.2} />
        <Tuft x={92} y={560} s={1.3} /><Tuft x={330} y={566} s={1.3} />

        <Flower x={98} y={300} s={0.7} color="#ffffff" line="#c9d6de" /><Flower x={140} y={336} s={0.8} color="#ff9fb8" line="#dc5f85" />
        <Flower x={278} y={326} s={0.75} color="#ffb347" line="#dd7a14" /><Flower x={312} y={296} s={0.7} color="#ffffff" line="#c9d6de" />
        <Flower x={108} y={394} s={0.9} color="#ffd34d" line="#d99a14" /><Flower x={310} y={392} s={0.9} color="#ff9fb8" line="#dc5f85" />
        <Flower x={18} y={508} s={1.5} color="#6fb4ff" line="#2f77c9" /><Flower x={46} y={540} s={1.25} color="#ffffff" line="#c9d6de" />
        <Flower x={66} y={500} s={1} color="#ffb347" line="#dd7a14" /><Flower x={384} y={530} s={1.4} color="#ff9fb8" line="#dc5f85" />
        <Flower x={354} y={552} s={1.2} color="#ffd34d" line="#d99a14" /><Flower x={352} y={474} s={1} color="#ffffff" line="#c9d6de" />
    </svg>
);

export const KidsScene = () => (
    <div className="welcome-scene kd-scene" aria-hidden="true">
        <div className="kd-glow" />
        <PuffyCloud className="kd-cloud kd-cloud-1" />
        <PuffyCloud className="kd-cloud kd-cloud-2" />
        <PuffyCloud className="kd-cloud kd-cloud-3" />
        <PuffyCloud className="kd-cloud kd-cloud-4" />
        <Sun />
        <Land />
    </div>
);

const RIVETS = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6 + Math.PI / 12);

/** Riveted gold coin behind the mascot. */
export const GoldCoin = () => (
    <svg className="kd-coin" viewBox="-60 -60 120 120" aria-hidden="true">
        <defs>
            <linearGradient id="kd-rim" x1="0" y1="0" x2="1" y2="1"><Stops list={[[0, '#ffe58a'], [0.5, '#f7b92e'], [1, '#d98a10']]} /></linearGradient>
            <radialGradient id="kd-face" cx=".38" cy=".3" r=".8"><Stops list={[[0, '#fff6c4'], [0.55, '#ffdb62'], [1, '#f5b02a']]} /></radialGradient>
        </defs>
        <circle r="58" fill="url(#kd-rim)" stroke="#8a5a10" strokeWidth="2.6" />
        <circle r="46" fill="url(#kd-face)" stroke="#b97a12" strokeWidth="2" />
        {RIVETS.map((a) => <circle key={a} cx={52 * Math.cos(a)} cy={52 * Math.sin(a)} r="2" fill="#b97a12" />)}
        <path d="M-50-22Q-42-42-22-50" fill="none" stroke="#fffbe0" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
);
