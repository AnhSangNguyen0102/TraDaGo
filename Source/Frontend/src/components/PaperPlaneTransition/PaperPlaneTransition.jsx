// Screen transition between the trip map and a place's details: the mascot
// flies a paper plane across the screen while a sky with clouds sweeps in
// behind it, the screen swaps under the sky, and the plane flies off.
//
// Controlled by the parent: pass `flight` = { id, dir: 'to'|'back', phase: 'in'|'out', label }
// or null when idle.
import React from 'react';
import MascotFigure from '../Mascot/MascotArt';
import { Stops } from '../Scenery/SceneryArt';
import './PaperPlaneTransition.css';

const PaperPlane = () => (
    <svg className="ppt-plane__svg" viewBox="0 0 160 90" aria-hidden="true">
        <defs>
            <linearGradient id="ppt-wing" x1="0" y1="0.3" x2="1" y2="0"><Stops list={[[0, '#dcebfa'], [0.45, '#ffffff'], [1, '#ffffff']]} /></linearGradient>
            <linearGradient id="ppt-near" x1="0" y1="1" x2="1" y2="0"><Stops list={[[0, '#c9def3'], [1, '#fbfdff']]} /></linearGradient>
            <linearGradient id="ppt-keel" x1="0" y1="1" x2="1" y2="0"><Stops list={[[0, '#6d97c6'], [1, '#c3daf1']]} /></linearGradient>
        </defs>
        {/* lower fold (shadow side) */}
        <path d="M6 44 L154 14 L70 62 Z" fill="#cfe3f7" />
        <path d="M70 62 L154 14 L84 80 Z" fill="url(#ppt-keel)" />
        {/* upper wing */}
        <path d="M6 44 L154 14 L58 40 Z" fill="url(#ppt-wing)" />
        <path d="M58 40 L154 14 L70 62 Z" fill="url(#ppt-near)" />
        <path d="M6 44 L154 14 L84 80 L70 62 Z" fill="none" stroke="#2c5d93" strokeWidth="3" strokeLinejoin="round" />
        <path d="M58 40 L154 14 M70 62 L154 14" stroke="#2c5d93" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        <path d="M22 41 L120 19" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M74 64 L122 32" stroke="#4c79ab" strokeWidth="3" strokeLinecap="round" opacity="0.25" />
    </svg>
);

const PaperPlaneTransition = ({ flight }) => {
    if (!flight) return null;
    const { dir = 'to', phase = 'in', label } = flight;
    return (
        <div className={`ppt ppt--${dir} ppt--${phase}`} aria-hidden="true" key={flight.id}>
            <div className="ppt-sky">
                <span className="ppt-cloud ppt-cloud--1" />
                <span className="ppt-cloud ppt-cloud--2" />
                <span className="ppt-cloud ppt-cloud--3" />
                <span className="ppt-cloud ppt-cloud--4" />
                <span className="ppt-lines" />
            </div>
            <div className="ppt-flyer">
                <div className="ppt-rig">
                    <span className="ppt-trail" />
                    <MascotFigure className="ppt-pilot" />
                    <PaperPlane />
                </div>
            </div>
            {label && <div className="ppt-label">{dir === 'back' ? 'Về bản đồ' : `Bay tới ${label}`}</div>}
        </div>
    );
};

export default PaperPlaneTransition;
