// The TraDaGo mascot (kid in a blue fish costume) as shaded SVG, for places where the
// 3D model is too heavy or unavailable. The splash screen reuses the parts.
import React, { useId } from 'react';
import { Stops } from '../Scenery/SceneryArt';

export const INK = '#16324a';

export const MascotDefs = ({ id }) => (
    <>
        <radialGradient id={`${id}-hood`} cx="0.36" cy="0.2" r="0.95"><Stops list={[[0, '#6fc3fb'], [0.5, '#349dec'], [1, '#1f76c0']]} /></radialGradient>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1"><Stops list={[[0, '#4fb0f5'], [1, '#2179c4']]} /></linearGradient>
        <radialGradient id={`${id}-eye`} cx="0.4" cy="0.35" r="0.75"><Stops list={[[0, '#ffffff'], [0.7, '#fbf6ec'], [1, '#d8d6d0']]} /></radialGradient>
    </>
);

export const Limb = ({ d }) => (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke={INK} strokeWidth="23" />
        <path d={d} stroke="#2583cf" strokeWidth="17" />
        <path d={d} stroke="#3fa4ef" strokeWidth="10" transform="translate(-2 -1)" />
    </g>
);

export const MascotBody = ({ id }) => (
    <g strokeLinejoin="round">
        <path d="M-27 116Q-34 168 0 169Q34 168 27 116Z" fill={`url(#${id}-body)`} stroke={INK} strokeWidth="3.5" />
        <ellipse cy="146" rx="15" ry="16" fill="#c5e7fd" />
        <path d="M-26 123Q0 136 26 123L26 130Q0 144-27 130Z" fill="#17629f" opacity="0.55" />
    </g>
);

export const HappyFace = () => (
    <g strokeLinecap="round" strokeLinejoin="round">
        {[-20, 20].map((x) => (
            <g key={x}><circle cx={x} cy="90" r="5.8" fill={INK} /><circle cx={x + 2} cy="87.8" r="2" fill="#fff" /></g>
        ))}
        <path d="M-10 99Q0 118 10 99Z" fill="#b8322a" stroke={INK} strokeWidth="2.6" />
        <path d="M-4 107Q0 103 4 107Q0 112-4 107Z" fill="#ff8d80" />
    </g>
);

/** Hood, fish eyes and blank face; pass the expression as children. */
export const MascotHead = ({ id, children }) => (
    <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M-14 24Q-28 10-17 7Q-12 7-9 11Q-10-8 3-10Q11-7 9 8Q21 3 20 13Q19 20 13 24Z" fill={`url(#${id}-body)`} stroke={INK} strokeWidth="3.4" />
        <path d="M0 18C44 18 60 46 60 78C60 112 34 128 0 128C-34 128-60 112-60 78C-60 46-44 18 0 18Z" fill={`url(#${id}-hood)`} stroke={INK} strokeWidth="3.5" />
        <path d="M56 62C62 108 30 125 0 125C-22 125-42 118-51 104C-30 118 34 122 56 62Z" fill="#17629f" opacity="0.4" />
        <path d="M-14 26Q-4 23 8 24" fill="none" stroke="#c4e8ff" strokeWidth="4" opacity="0.9" />

        <path d="M0 65C30 63 45 74 45 93C45 112 26 121 0 121C-26 121-45 112-45 93C-45 74-30 63 0 65Z" fill="#fffaf0" stroke={INK} strokeWidth="3" />
        <path d="M-41 84Q-34 68 0 68Q34 68 41 84Q28 73 0 73Q-28 73-41 84Z" fill="#e3d6c2" opacity="0.8" />
        {[-34, 34].map((x) => (
            <g key={x}>
                <circle cx={x} cy="42" r="17" fill={`url(#${id}-eye)`} stroke={INK} strokeWidth="3.5" />
                <circle cx={x * 0.94} cy="43" r="8.4" fill={INK} />
                <circle cx={x * 0.94 + 3} cy="39.6" r="2.9" fill="#fff" />
                <circle cx={x * 0.94 - 3} cy="46.4" r="1.4" fill="#8fb9d6" />
            </g>
        ))}
        <ellipse cy="57" rx="16" ry="8.5" fill="#f58a5b" stroke={INK} strokeWidth="3" />
        <path d="M-9 53Q0 49 8 52" fill="none" stroke="#ffc9a6" strokeWidth="2.4" />
        <path d="M-8 58H8" stroke={INK} strokeWidth="2.6" />
        <ellipse cx="-33" cy="103" rx="8" ry="5.4" fill="#ff9d94" opacity="0.85" />
        <ellipse cx="33" cy="103" rx="8" ry="5.4" fill="#ff9d94" opacity="0.85" />
        {children}
    </g>
);

/** Whole mascot standing and waving. `portrait` crops to head and shoulders. */
const MascotFigure = ({ className, title, portrait = false }) => {
    const id = `mascot${useId().replace(/:/g, '')}`;
    return (
        <svg className={className} viewBox={portrait ? '-82 -20 164 164' : '-87 -16 174 214'}
            role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
            <defs><MascotDefs id={id} /></defs>
            {!portrait && <ellipse cy="190" rx="40" ry="6" fill="#16324a" opacity="0.2" />}
            <Limb d="M-12 160V178" />
            <Limb d="M12 160V178" />
            <Limb d="M-22 130Q-40 138-44 154" />
            <Limb d="M22 132Q62 134 68 102" />
            <MascotBody id={id} />
            <MascotHead id={id}><HappyFace /></MascotHead>
        </svg>
    );
};

export default MascotFigure;
