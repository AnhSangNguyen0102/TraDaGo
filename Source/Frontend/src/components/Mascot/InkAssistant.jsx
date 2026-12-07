// Quiet guide for the "Lịch sử & Thiên nhiên" (adult) theme: instead of the
// roaming cartoon mascot, a small round journal button sits in the corner.
// New tips open as a rice-paper note beside it, then fold away; tapping the
// button opens / closes the note again.
import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import './InkAssistant.css';

const AUTO_CLOSE_MS = 9000;

const BrushBook = () => (
    <svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
        <path d="M5 7.5c3.2-1.3 7-1.2 10.4.8v16.2c-3.4-1.9-7.2-2-10.4-.8z" fill="#f4ecd8" stroke="#2f2a20" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M27 7.5c-3.2-1.3-7-1.2-10.4.8v16.2c3.4-1.9 7.2-2 10.4-.8z" fill="#ebe0c4" stroke="#2f2a20" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M8 12c1.8-.5 3.7-.4 5.3.3M8 15.5c1.8-.5 3.7-.4 5.3.3M19 12.3c1.6-.7 3.5-.8 5.3-.3" stroke="#6b5a3e" strokeWidth="1" strokeLinecap="round" fill="none" />
        <circle cx="22.6" cy="17.6" r="2.6" fill="#a33b2b" opacity="0.85" />
    </svg>
);

const InkAssistant = ({ message }) => {
    const msgs = (Array.isArray(message) ? message : message ? [message] : []).filter(Boolean);
    const key = JSON.stringify(msgs);
    const [open, setOpen] = useState(false);
    const [index, setIndex] = useState(0);
    const timer = useRef(null);

    // a new set of tips opens the note once
    useEffect(() => {
        setIndex(0);
        setOpen(msgs.length > 0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    useEffect(() => {
        clearTimeout(timer.current);
        if (open) timer.current = setTimeout(() => setOpen(false), AUTO_CLOSE_MS);
        return () => clearTimeout(timer.current);
    }, [open, index]);

    if (!msgs.length) return null;
    const last = index >= msgs.length - 1;

    return (
        <div className={`ink-assistant ${open ? 'is-open' : ''}`}>
            {open && (
                <div className="ink-assistant__note" role="status">
                    <div className="ink-assistant__head">
                        <span>Sổ tay lữ hành</span>
                        <button type="button" className="ink-assistant__close" onClick={() => setOpen(false)} aria-label="Đóng ghi chú">
                            <X size={14} />
                        </button>
                    </div>
                    <p className="ink-assistant__text">{msgs[index]}</p>
                    {msgs.length > 1 && (
                        <div className="ink-assistant__foot">
                            <span>{index + 1}/{msgs.length}</span>
                            <button type="button" onClick={() => (last ? setOpen(false) : setIndex((i) => i + 1))}>
                                {last ? 'Đã hiểu' : 'Tiếp →'}
                            </button>
                        </div>
                    )}
                </div>
            )}
            <button
                type="button"
                className="ink-assistant__btn"
                onClick={() => { setIndex(0); setOpen((o) => !o); }}
                aria-label={open ? 'Đóng sổ tay hướng dẫn' : 'Mở sổ tay hướng dẫn'}
                aria-expanded={open}
            >
                <BrushBook />
            </button>
        </div>
    );
};

export default InkAssistant;
