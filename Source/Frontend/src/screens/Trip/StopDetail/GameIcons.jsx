// Small "3D" game icons for the place journal: shaded SVG with highlights and
// a dark rim, so they read like game items rather than emoji.
import React, { useId } from 'react';

const Svg = ({ children, size = 40, title }) => (
    <svg className="game-icon" width={size} height={size} viewBox="0 0 48 48" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
        {title && <title>{title}</title>}
        {children}
    </svg>
);

/** Compass (category / kind of place). */
export const CompassIcon = (p) => {
    const id = useId().replace(/:/g, '');
    return (
        <Svg {...p}>
            <defs>
                <radialGradient id={`${id}b`} cx="35%" cy="30%" r="75%">
                    <stop offset="0" stopColor="#ffe9a8" />
                    <stop offset="0.55" stopColor="#d9a441" />
                    <stop offset="1" stopColor="#8a5a1c" />
                </radialGradient>
                <radialGradient id={`${id}f`} cx="40%" cy="35%" r="70%">
                    <stop offset="0" stopColor="#fffaf0" />
                    <stop offset="1" stopColor="#e9dcc0" />
                </radialGradient>
            </defs>
            <ellipse cx="24" cy="44" rx="15" ry="3" fill="rgba(0,0,0,0.22)" />
            <circle cx="24" cy="5.5" r="3.4" fill={`url(#${id}b)`} stroke="#5d3a12" strokeWidth="1.4" />
            <circle cx="24" cy="25" r="18" fill={`url(#${id}b)`} stroke="#5d3a12" strokeWidth="2" />
            <circle cx="24" cy="25" r="13.5" fill={`url(#${id}f)`} stroke="#8a5a1c" strokeWidth="1.2" />
            <path d="M24 13.5 L27.2 25 L24 36.5 L20.8 25 Z" fill="#3a2a1a" opacity="0.15" transform="translate(0.8 1)" />
            <path d="M24 13 L27.4 25 L20.6 25 Z" fill="#e53935" stroke="#7a1d1b" strokeWidth="0.9" strokeLinejoin="round" />
            <path d="M24 37 L27.4 25 L20.6 25 Z" fill="#4a5568" stroke="#1f2937" strokeWidth="0.9" strokeLinejoin="round" />
            <circle cx="24" cy="25" r="2.2" fill="#ffd166" stroke="#5d3a12" strokeWidth="0.9" />
            <path d="M12 17 A14 14 0 0 1 22 11.3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
        </Svg>
    );
};

/** Antique pocket watch (opening hours). */
export const PocketWatchIcon = (p) => {
    const id = useId().replace(/:/g, '');
    return (
        <Svg {...p}>
            <defs>
                <radialGradient id={`${id}c`} cx="35%" cy="30%" r="80%">
                    <stop offset="0" stopColor="#fff3c2" />
                    <stop offset="0.5" stopColor="#e2b44b" />
                    <stop offset="1" stopColor="#94621a" />
                </radialGradient>
                <radialGradient id={`${id}d`} cx="40%" cy="35%" r="70%">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="1" stopColor="#efe4cc" />
                </radialGradient>
            </defs>
            <ellipse cx="24" cy="45" rx="13" ry="2.6" fill="rgba(0,0,0,0.22)" />
            <path d="M18 7 Q24 1 30 7" fill="none" stroke="#94621a" strokeWidth="2.6" strokeLinecap="round" />
            <rect x="20.5" y="6" width="7" height="5" rx="1.6" fill={`url(#${id}c)`} stroke="#5d3a12" strokeWidth="1.2" />
            <circle cx="24" cy="27" r="16.5" fill={`url(#${id}c)`} stroke="#5d3a12" strokeWidth="2" />
            <circle cx="24" cy="27" r="12.5" fill={`url(#${id}d)`} stroke="#94621a" strokeWidth="1.2" />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => {
                const a = (h / 12) * Math.PI * 2;
                const r0 = h % 3 === 0 ? 9.2 : 10.3;
                return <line key={h} x1={24 + Math.sin(a) * r0} y1={27 - Math.cos(a) * r0} x2={24 + Math.sin(a) * 11.4} y2={27 - Math.cos(a) * 11.4} stroke="#4a3520" strokeWidth={h % 3 === 0 ? 1.6 : 0.9} strokeLinecap="round" />;
            })}
            <line x1="24" y1="27" x2="24" y2="19" stroke="#2b1d10" strokeWidth="2" strokeLinecap="round" />
            <line x1="24" y1="27" x2="30" y2="30" stroke="#c0392b" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="24" cy="27" r="1.8" fill="#2b1d10" />
            <path d="M12.5 21 A13 13 0 0 1 20 14.8" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        </Svg>
    );
};

/** Gold coin over an old ticket (price / free entry). */
export const CoinTicketIcon = (p) => {
    const id = useId().replace(/:/g, '');
    return (
        <Svg {...p}>
            <defs>
                <linearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffe3b0" />
                    <stop offset="1" stopColor="#e7b46a" />
                </linearGradient>
                <radialGradient id={`${id}g`} cx="35%" cy="30%" r="80%">
                    <stop offset="0" stopColor="#fff6b8" />
                    <stop offset="0.5" stopColor="#f5c242" />
                    <stop offset="1" stopColor="#b7791f" />
                </radialGradient>
            </defs>
            <ellipse cx="24" cy="44" rx="16" ry="3" fill="rgba(0,0,0,0.22)" />
            <g transform="rotate(-12 20 20)">
                <path d="M4 12 H34 a3 3 0 0 0 0 6 v8 a3 3 0 0 0 0 6 H4 a3 3 0 0 0 0 -6 v-8 a3 3 0 0 0 0 -6 Z" fill={`url(#${id}t)`} stroke="#8a4b16" strokeWidth="1.6" strokeLinejoin="round" />
                <line x1="12" y1="13" x2="12" y2="31" stroke="#8a4b16" strokeWidth="1.2" strokeDasharray="2 2" />
                <path d="M17 19 h12 M17 23 h9" stroke="#b45309" strokeWidth="1.6" strokeLinecap="round" />
            </g>
            <circle cx="31" cy="31" r="11" fill="#9a6516" />
            <circle cx="31" cy="29.5" r="11" fill={`url(#${id}g)`} stroke="#7a4a0e" strokeWidth="1.6" />
            <circle cx="31" cy="29.5" r="7.6" fill="none" stroke="#b7791f" strokeWidth="1.2" />
            <path d="M31 24.5 l1.5 3.1 3.4 .5 -2.5 2.4 .6 3.4 -3 -1.6 -3 1.6 .6 -3.4 -2.5 -2.4 3.4 -.5 Z" fill="#fff3c4" stroke="#9a6516" strokeWidth="0.8" strokeLinejoin="round" />
            <path d="M24 25 A8 8 0 0 1 28 21.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
        </Svg>
    );
};

/** Map pin (address). */
export const MapPinIcon = (p) => {
    const id = useId().replace(/:/g, '');
    return (
        <Svg {...p}>
            <defs>
                <radialGradient id={`${id}p`} cx="35%" cy="28%" r="80%">
                    <stop offset="0" stopColor="#ff9a8a" />
                    <stop offset="0.55" stopColor="#e53935" />
                    <stop offset="1" stopColor="#8e1b17" />
                </radialGradient>
            </defs>
            <ellipse cx="24" cy="44" rx="9" ry="2.6" fill="rgba(0,0,0,0.25)" />
            <path d="M24 43 C17 33 10 27 10 18.5 A14 14 0 0 1 38 18.5 C38 27 31 33 24 43 Z" fill={`url(#${id}p)`} stroke="#5f1210" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="24" cy="18.5" r="6" fill="#fff5e6" stroke="#5f1210" strokeWidth="1.6" />
            <circle cx="24" cy="18.5" r="2.6" fill="#ffc83d" />
            <path d="M14.5 15 A10 10 0 0 1 20 9.6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
        </Svg>
    );
};

/** Royal wax seal (check-in button). */
export const SealIcon = ({ size = 30, done = false }) => {
    const id = useId().replace(/:/g, '');
    return (
    <svg className="game-icon" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <defs>
            <radialGradient id={`${id}w`} cx="35%" cy="28%" r="80%">
                <stop offset="0" stopColor={done ? '#d5dae1' : '#f26a5c'} />
                <stop offset="0.5" stopColor={done ? '#9ca3af' : '#c4261f'} />
                <stop offset="1" stopColor={done ? '#6b7280' : '#7f1212'} />
            </radialGradient>
        </defs>
        <path d="M24 3 l4.6 3.4 5.6 -0.6 2.2 5.2 5.2 2.2 -0.6 5.6 3.4 4.6 -3.4 4.6 .6 5.6 -5.2 2.2 -2.2 5.2 -5.6 -.6 L24 45 l-4.6 -3.4 -5.6 .6 -2.2 -5.2 -5.2 -2.2 .6 -5.6 L3.6 24 l3.4 -4.6 -.6 -5.6 5.2 -2.2 2.2 -5.2 5.6 .6 Z"
            fill={`url(#${id}w)`} stroke={done ? '#4b5563' : '#5f0f0f'} strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="24" cy="24" r="12.5" fill="none" stroke={done ? '#e5e7eb' : '#fca5a5'} strokeWidth="1.6" opacity="0.8" />
        {done ? (
            <path d="M17 24.5 l5 5 9.5 -10" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
            <path d="M24 15.5 l2.6 5.4 5.9 .8 -4.3 4.1 1 5.9 -5.2 -2.8 -5.2 2.8 1 -5.9 -4.3 -4.1 5.9 -.8 Z" fill="#ffd166" stroke="#7a1d1b" strokeWidth="1" strokeLinejoin="round" />
        )}
        <path d="M11 16 A15 15 0 0 1 19 9.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
    </svg>
    );
};

/** Rolled explorer's map (tasks button). */
export const ScrollMapIcon = ({ size = 30 }) => {
    const id = useId().replace(/:/g, '');
    return (
    <svg className="game-icon" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <defs>
            <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#d9b878" /><stop offset="0.2" stopColor="#fbecc4" />
                <stop offset="0.75" stopColor="#f3dba6" /><stop offset="1" stopColor="#cfa866" />
            </linearGradient>
            <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f0c078" /><stop offset="0.45" stopColor="#c98a3a" /><stop offset="1" stopColor="#8a5520" />
            </linearGradient>
        </defs>
        <rect x="9" y="9" width="30" height="30" rx="2" fill={`url(#${id}p)`} stroke="#7a4a16" strokeWidth="1.8" />
        <path d="M14 18 q5 -4 10 0 t10 0 M14 26 q5 -4 10 0 t10 0" fill="none" stroke="#3d7bff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        <path d="M15 32 l4 -3 4 2 6 -5" fill="none" stroke="#b91c1c" strokeWidth="1.8" strokeDasharray="2.5 2" strokeLinecap="round" />
        <path d="M29 24 l2 2 m0 -2 l-2 2" stroke="#b91c1c" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="5" y="6" width="38" height="5.5" rx="2.75" fill={`url(#${id}r)`} stroke="#6b3b10" strokeWidth="1.6" />
        <rect x="5" y="36.5" width="38" height="5.5" rx="2.75" fill={`url(#${id}r)`} stroke="#6b3b10" strokeWidth="1.6" />
        <circle cx="5" cy="8.75" r="2.6" fill="#ffd166" stroke="#6b3b10" strokeWidth="1.2" />
        <circle cx="43" cy="8.75" r="2.6" fill="#ffd166" stroke="#6b3b10" strokeWidth="1.2" />
        <circle cx="5" cy="39.25" r="2.6" fill="#ffd166" stroke="#6b3b10" strokeWidth="1.2" />
        <circle cx="43" cy="39.25" r="2.6" fill="#ffd166" stroke="#6b3b10" strokeWidth="1.2" />
    </svg>
    );
};
