// Screen transition between the trip map and a place's details: the mascot
// flies a paper plane across the screen while a sky with clouds sweeps in
// behind it, the screen swaps under the sky, and the plane flies off.
//
// Controlled by the parent: pass `flight` = { id, dir: 'to'|'back', phase: 'in'|'out', label }
// or null when idle.
import React from 'react';
import './PaperPlaneTransition.css';

const PaperPlane = () => (
    <svg className="ppt-plane__svg" viewBox="0 0 160 90" aria-hidden="true">
        {/* lower fold (shadow side) */}
        <path d="M6 44 L154 14 L70 62 Z" fill="#cfe3f7" />
        <path d="M70 62 L154 14 L84 80 Z" fill="#a9c8ea" />
        {/* upper wing */}
        <path d="M6 44 L154 14 L58 40 Z" fill="#ffffff" />
        <path d="M58 40 L154 14 L70 62 Z" fill="#eef5fd" />
        <path d="M6 44 L154 14 L84 80 L70 62 Z" fill="none" stroke="#2c5d93" strokeWidth="3" strokeLinejoin="round" />
        <path d="M58 40 L154 14 M70 62 L154 14" stroke="#2c5d93" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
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
                    <img className="ppt-pilot" src="/mascot.png" alt="" draggable="false" />
                    <PaperPlane />
                </div>
            </div>
            {label && <div className="ppt-label">{dir === 'back' ? 'Về bản đồ' : `Bay tới ${label}`}</div>}
        </div>
    );
};

export default PaperPlaneTransition;
