import React, { useEffect, useState, useRef, useCallback } from 'react';
import './Mascot.css';
import Mascot3D from './Mascot3D';
import MascotFigure from './MascotArt';
import InkAssistant from './InkAssistant';
import { useAgeTheme } from '../../theme/ageThemes';

// Size of the 3D mascot box (CSS px)
const W = 110;
const H = 138;
// Keep clear of the HUD (top) and bottom navigation
const TOP_MARGIN = 78;
const BOTTOM_MARGIN = 86;
const WALK_SPEED = 55; // px/s

const nowS = () => performance.now() / 1000;
const rand = (a, b) => a + Math.random() * (b - a);

const motionReduced = () =>
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
    document.body.getAttribute('data-age-theme') === 'senior';

/** Area the mascot may roam in: the app column, minus HUD and nav. */
const getBounds = () => {
    const app = document.querySelector('.app-container');
    const r = app ? app.getBoundingClientRect() : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    const minX = r.left + 4;
    const maxX = Math.max(minX, r.right - W - 4);
    const minY = r.top + TOP_MARGIN;
    const maxY = Math.max(minY, r.bottom - BOTTOM_MARGIN - H);
    return { minX, maxX, minY, maxY, midX: (r.left + r.right) / 2 };
};

const clampPos = (p) => {
    const b = getBounds();
    return { x: Math.min(b.maxX, Math.max(b.minX, p.x)), y: Math.min(b.maxY, Math.max(b.minY, p.y)) };
};

const RoamingMascot = ({ message }) => {
    // Chuẩn hóa message thành mảng để hỗ trợ chuỗi các câu thoại liên tiếp
    const msgs = Array.isArray(message) ? message : (message ? [message] : []);
    const msgsString = JSON.stringify(msgs);

    const [currentIndex, setCurrentIndex] = useState(0);
    const [displayedMessage, setDisplayedMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [replayTrigger, setReplayTrigger] = useState(0);
    const [use3D, setUse3D] = useState(true);

    // Reset chuỗi thoại khi có message mới
    const lastMsgStrRef = useRef(msgsString);
    if (lastMsgStrRef.current !== msgsString) {
        lastMsgStrRef.current = msgsString;
        setCurrentIndex(0);
        setDisplayedMessage('');
    }

    // ---------------- Typewriter speech bubble ----------------
    useEffect(() => {
        if (msgs.length === 0) {
            setDisplayedMessage('');
            return;
        }

        let typingInterval;
        let hideTimeout;
        let nextMessageTimeout;

        const currentMsg = msgs[currentIndex];
        if (!currentMsg) return;

        let builtText = '';
        setDisplayedMessage('');
        setIsTyping(true);

        let i = 0;
        typingInterval = setInterval(() => {
            if (i < currentMsg.length) {
                builtText += currentMsg.charAt(i);
                setDisplayedMessage(builtText);
                i++;
            } else {
                clearInterval(typingInterval);
                setIsTyping(false);
                if (currentIndex < msgs.length - 1) {
                    nextMessageTimeout = setTimeout(() => {
                        setCurrentIndex(prev => prev + 1);
                    }, 2500);
                } else {
                    hideTimeout = setTimeout(() => setDisplayedMessage(''), 5000);
                }
            }
        }, 30); // 30ms per character

        return () => {
            clearInterval(typingInterval);
            clearTimeout(hideTimeout);
            clearTimeout(nextMessageTimeout);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [msgsString, currentIndex, replayTrigger]);

    // ---------------- Behavior ("brain") ----------------
    const containerRef = useRef(null);
    const bubbleRef = useRef(null);
    // Read by the 3D animator every frame
    const controlRef = useRef({ mood: 'idle', moodStart: nowS(), facing: 0, look: { x: 0, y: 0 } });
    const pos = useRef(null);
    const brain = useRef({ mode: 'idle', until: nowS() + 2, target: null });
    const drag = useRef({ active: false, moved: false, startX: 0, startY: 0, posX: 0, posY: 0 });
    const speaking = useRef(false);
    speaking.current = Boolean(displayedMessage);
    const typingRef = useRef(false);
    typingRef.current = isTyping;

    const setMood = useCallback((mood) => {
        const c = controlRef.current;
        if (c.mood !== mood) {
            c.mood = mood;
            c.moodStart = nowS();
        }
    }, []);

    const applied = useRef({ x: 0, y: 0 });
    const applyPosition = useCallback(() => {
        const el = containerRef.current;
        const p = pos.current;
        if (!el || !p) return;
        // `position: fixed` is relative to the nearest transformed ancestor (if any),
        // not the viewport, so measure where translate(0,0) actually lands.
        const r = el.getBoundingClientRect();
        const ox = r.left - applied.current.x;
        const oy = r.top - applied.current.y;
        const tx = Math.round(p.x - ox);
        const ty = Math.round(p.y - oy);
        applied.current = { x: tx, y: ty };
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;

        // Keep the bubble on screen: flip sides / below when near edges
        const b = getBounds();
        el.classList.toggle('bubble-right', p.x + W / 2 > b.midX);
        const bubble = bubbleRef.current;
        const bubbleH = bubble ? bubble.offsetHeight + 16 : 0;
        el.classList.toggle('bubble-below', p.y - bubbleH < b.minY - TOP_MARGIN + 60);
    }, []);

    // Gaze follows the pointer when idle
    useEffect(() => {
        const onMove = (e) => {
            const p = pos.current;
            if (!p) return;
            const cx = p.x + W / 2;
            const cy = p.y + H * 0.35;
            const look = controlRef.current.look;
            look.x = Math.max(-1, Math.min(1, (e.clientX - cx) / 220));
            look.y = Math.max(-1, Math.min(1, (cy - e.clientY) / 260));
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, []);

    // Main loop: decide what to do, move toward targets
    useEffect(() => {
        let raf = 0;
        let last = nowS();

        // Start at the classic spot: bottom-left of the app
        const b0 = getBounds();
        pos.current = { x: b0.minX + 12, y: b0.maxY };
        applyPosition();

        const pickNext = (t) => {
            const br = brain.current;
            if (motionReduced()) {
                br.mode = 'idle';
                br.until = t + 5;
                setMood('idle');
                return;
            }
            const roll = Math.random();
            if (roll < 0.55) {
                const b = getBounds();
                let target;
                for (let i = 0; i < 6; i++) {
                    target = { x: rand(b.minX, b.maxX), y: rand(b.minY, b.maxY) };
                    const p = pos.current;
                    if (Math.hypot(target.x - p.x, target.y - p.y) > 70) break;
                }
                br.mode = 'walk';
                br.target = target;
                br.until = t + 12;
                setMood('walk');
            } else {
                const actions = [
                    ['wave', 1.8], ['happy', 1.0], ['look', 2.4], ['idle', 2.5],
                ];
                const [mood, dur] = actions[Math.floor(Math.random() * actions.length)];
                br.mode = 'action';
                br.until = t + dur;
                setMood(mood);
            }
        };

        const loop = () => {
            raf = requestAnimationFrame(loop);
            const t = nowS();
            // Allow large steps so walking speed holds even on throttled/slow frames
            const dt = Math.min(0.25, t - last);
            last = t;
            const ctrl = controlRef.current;
            const br = brain.current;

            if (drag.current.active) {
                setMood('drag');
                ctrl.facing = 0;
                applyPosition();
                return;
            }

            // Speaking: stop and face the user
            if (speaking.current) {
                ctrl.facing = 0;
                if (ctrl.mood !== 'happy' && ctrl.mood !== 'land') {
                    setMood(typingRef.current ? 'talk' : 'idle');
                }
                if (br.mode === 'walk') {
                    br.mode = 'idle';
                    br.until = t + 3;
                }
                pos.current = clampPos(pos.current);
                applyPosition();
                return;
            }

            if (br.mode === 'walk' && br.target) {
                const p = pos.current;
                const dx = br.target.x - p.x;
                const dy = br.target.y - p.y;
                const dist = Math.hypot(dx, dy);
                if (dist < 3 || t > br.until) {
                    br.mode = 'idle';
                    br.until = t + rand(2, 5);
                    ctrl.facing = 0;
                    setMood('idle');
                } else {
                    const step = Math.min(dist, WALK_SPEED * dt);
                    p.x += (dx / dist) * step;
                    p.y += (dy / dist) * step;
                    ctrl.facing = Math.abs(dx) > 8 ? Math.sign(dx) : 0;
                    setMood('walk');
                }
            } else if (t > br.until) {
                if (br.mode === 'action' || ctrl.mood === 'land') {
                    br.mode = 'idle';
                    br.until = t + rand(1.5, 4);
                    setMood('idle');
                } else {
                    pickNext(t);
                }
            }

            pos.current = clampPos(pos.current);
            applyPosition();
        };
        raf = requestAnimationFrame(loop);

        const onResize = () => {
            pos.current = clampPos(pos.current);
            applyPosition();
        };
        window.addEventListener('resize', onResize);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', onResize);
        };
    }, [applyPosition, setMood]);

    // ---------------- Drag & click ----------------
    const handlePointerDown = (e) => {
        const d = drag.current;
        d.active = true;
        d.moved = false;
        d.startX = e.clientX;
        d.startY = e.clientY;
        d.posX = pos.current.x;
        d.posY = pos.current.y;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.preventDefault();
    };

    const handlePointerMove = (e) => {
        const d = drag.current;
        if (!d.active) return;
        const dx = e.clientX - d.startX;
        const dy = e.clientY - d.startY;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) d.moved = true;
        pos.current = clampPos({ x: d.posX + dx, y: d.posY + dy });
    };

    const handlePointerUp = (e) => {
        const d = drag.current;
        if (!d.active) return;
        d.active = false;
        try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (_) { /* already released */ }

        const t = nowS();
        const br = brain.current;
        if (d.moved) {
            setMood('land');
            br.mode = 'action';
            br.until = t + 0.6;
            return;
        }

        // Tap: wave hello and replay the message (or jump for joy)
        if (!typingRef.current && msgs.length > 0) {
            setCurrentIndex(0);
            setReplayTrigger(prev => prev + 1);
            setMood('wave');
        } else {
            setMood('happy');
        }
        br.mode = 'action';
        br.until = t + 1.2;
    };

    return (
        <div ref={containerRef} className="mascot-container">
            {displayedMessage && (
                <div ref={bubbleRef} className="mascot-bubble">
                    {displayedMessage}
                    {isTyping && <span className="typing-cursor">|</span>}
                </div>
            )}
            <div
                className="mascot-character mascot-character-3d"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                role="button"
                aria-label="Mascot hướng dẫn – chạm để nghe lại, kéo để di chuyển"
            >
                {use3D ? (
                    <Mascot3D controlRef={controlRef} width={W} height={H} onUnavailable={() => setUse3D(false)} />
                ) : (
                    <MascotFigure title="Mascot" className="mascot-fallback-img" />
                )}
            </div>
        </div>
    );
};

// The adult theme ("Lịch sử & Thiên nhiên") swaps the cartoon for a quiet
// corner journal guide; every other theme keeps the roaming 3D mascot.
const Mascot = ({ message }) => {
    const [theme] = useAgeTheme();
    return theme === 'adult' ? <InkAssistant message={message} /> : <RoamingMascot message={message} />;
};

export default Mascot;
