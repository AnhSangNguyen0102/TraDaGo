// The mascot "guide" that pops up in a free corner of the trip map to talk
// (tips, news, jokes) instead of talking where it stands on the map, so its
// speech bubble never covers the places. Lines are queued through the ref:
//   ref.current.say(lines, { interrupt, mood })
// mood: 'talk' (default) | 'happy' | 'wave'. Hidden when it has nothing to say.
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import Mascot3D from '../Mascot/Mascot3D';
import MascotFigure from '../Mascot/MascotArt';

const TYPE_MS = 26;
const HOLD_MS = 2600;

const GuideMascot = forwardRef(({ onTap }, ref) => {
    const queue = useRef([]);
    const lineRef = useRef(null);
    const [line, setLine] = useState(null); // { text, mood, id }
    const [shown, setShown] = useState('');
    const [visible, setVisible] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [use3D, setUse3D] = useState(true);
    const ctrl = useRef({ mood: 'idle', moodStart: performance.now() / 1000, facing: 0.35, look: { x: 0.4, y: 0.2 } });

    const setMood = (mood) => {
        if (ctrl.current.mood === mood) return;
        ctrl.current.mood = mood;
        ctrl.current.moodStart = performance.now() / 1000;
    };

    const next = useCallback(() => {
        const n = queue.current.shift() || null;
        lineRef.current = n ? { ...n, id: Math.random() } : null;
        setLine(lineRef.current);
    }, []);

    useImperativeHandle(ref, () => ({
        say(lines, { interrupt = false, mood } = {}) {
            const items = (Array.isArray(lines) ? lines : [lines])
                .filter(Boolean)
                .map((l) => (typeof l === 'string' ? { text: l, mood } : l));
            if (!items.length) return;
            if (interrupt) {
                queue.current = items;
                next();
            } else {
                queue.current.push(...items);
                if (!lineRef.current) next();
            }
        },
        clear() {
            queue.current = [];
            next();
        },
        get busy() { return !!lineRef.current || queue.current.length > 0; },
    }), [next]);

    // show / hide (the 3D canvas only lives while the guide is out)
    useEffect(() => {
        if (line) {
            setMounted(true);
            const id = requestAnimationFrame(() => setVisible(true));
            return () => cancelAnimationFrame(id);
        }
        const hide = setTimeout(() => setVisible(false), 700);
        const unmount = setTimeout(() => setMounted(false), 1300);
        return () => { clearTimeout(hide); clearTimeout(unmount); };
    }, [line]);

    // typewriter
    useEffect(() => {
        if (!line) { setShown(''); return undefined; }
        const { text } = line;
        let i = 0;
        setShown('');
        setMood(line.mood === 'happy' ? 'happy' : line.mood === 'wave' ? 'wave' : 'talk');
        const typer = setInterval(() => {
            i += 1;
            setShown(text.slice(0, i));
            if (i >= text.length) {
                clearInterval(typer);
                if (line.mood !== 'happy') setMood('idle');
            }
        }, TYPE_MS);
        const done = setTimeout(next, text.length * TYPE_MS + HOLD_MS + Math.min(2500, text.length * 18));
        return () => { clearInterval(typer); clearTimeout(done); };
    }, [line, next]);

    if (!mounted) return null;

    const typing = line && shown.length < line.text.length;
    return (
        <div className={`cd-guide__inner ${visible ? 'is-in' : ''}`}>
            <button
                type="button"
                className="cd-guide__avatar"
                aria-label="Linh vật hướng dẫn"
                onClick={() => (onTap ? onTap() : next())}
            >
                <span className="cd-guide__pad" aria-hidden="true" />
                {use3D ? (
                    <Mascot3D controlRef={ctrl} width={66} height={84} onUnavailable={() => setUse3D(false)} />
                ) : (
                    <MascotFigure className="cd-guide__img" />
                )}
            </button>
            {(shown || typing) && (
                <div className="cd-guide__bubble" role="status" aria-live="polite" onClick={next}>
                    {shown}
                    {typing && <span className="cd-guide__caret" aria-hidden="true" />}
                </div>
            )}
        </div>
    );
});

export default GuideMascot;
