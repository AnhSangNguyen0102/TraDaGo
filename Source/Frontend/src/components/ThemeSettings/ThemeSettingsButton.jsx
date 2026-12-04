import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Settings, Check, X } from 'lucide-react';
import { AGE_THEMES, useAgeTheme } from '../../theme/ageThemes';
import './ThemeSettings.css';

export const ThemeSettingsModal = ({ onClose }) => {
    const [theme, setTheme] = useAgeTheme();

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    return createPortal(
        <div className="theme-modal-overlay" onClick={onClose}>
            <div
                className="theme-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="theme-modal-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="theme-modal-header">
                    <h2 id="theme-modal-title">Giao diện theo độ tuổi</h2>
                    <button className="theme-modal-close" onClick={onClose} aria-label="Đóng">
                        <X size={20} />
                    </button>
                </div>
                <p className="theme-modal-hint">Chọn kiểu giao diện và màu sắc phù hợp với người dùng.</p>

                <div className="theme-option-list" role="radiogroup" aria-label="Giao diện">
                    {AGE_THEMES.map((t) => {
                        const selected = t.id === theme;
                        return (
                            <button
                                key={t.id}
                                role="radio"
                                aria-checked={selected}
                                className={`theme-option theme-option-${t.id} ${selected ? 'selected' : ''}`}
                                onClick={() => setTheme(t.id)}
                            >
                                <span className="theme-swatches" aria-hidden="true">
                                    {t.swatches.map((c) => (
                                        <span key={c} style={{ background: c }} />
                                    ))}
                                </span>
                                <span className="theme-option-text">
                                    <span className="theme-option-name">{t.name}</span>
                                    <span className="theme-option-age">{t.ageLabel}</span>
                                    <span className="theme-option-desc">{t.description}</span>
                                </span>
                                <span className="theme-option-check" aria-hidden="true">
                                    {selected && <Check size={16} strokeWidth={3} />}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <button className="theme-modal-done" onClick={onClose}>Xong</button>
            </div>
        </div>,
        document.body
    );
};

const ThemeSettingsButton = ({ className = '' }) => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button
                type="button"
                className={`theme-settings-btn ${className}`}
                aria-label="Cài đặt giao diện"
                title="Cài đặt giao diện"
                onClick={(e) => {
                    e.stopPropagation();
                    setOpen(true);
                }}
            >
                <Settings size={18} strokeWidth={2.5} />
            </button>
            {open && <ThemeSettingsModal onClose={() => setOpen(false)} />}
        </>
    );
};

export default ThemeSettingsButton;
