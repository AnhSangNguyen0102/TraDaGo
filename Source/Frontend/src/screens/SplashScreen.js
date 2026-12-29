import React, { useEffect, useRef, useState } from 'react';
import { BannerRig, HaLongPoster } from './SplashArt';
import ThemeBackdrop from '../components/ThemeBackdrop/ThemeBackdrop';
import { useAgeTheme } from '../theme/ageThemes';
import './SplashScreen.css';

const FILL_MS = 3000; // the mascot animation needs this long, even when everything is cached
const TICK_MS = 30;
const MAX_WAIT_MS = 6000; // a stalled font or image must not keep the user out
const HOLD_PERCENT = 90; // the bar waits here until loading has really finished

const appLoaded = () => Promise.all([
    document.fonts?.ready,
    // Accented letters are a separate font file, fetched only on first use: get it now so
    // the welcome title does not flash in a fallback font.
    document.fonts?.load?.("800 36px 'Baloo 2'", 'VIỄN CHINH'),
    document.readyState === 'complete'
        ? null
        : new Promise((resolve) => window.addEventListener('load', resolve, { once: true })),
]);

const SplashScreen = ({ onFinish }) => {
    const [theme] = useAgeTheme();
    const [progress, setProgress] = useState(0);
    // App passes a new callback on every render; that must not restart the timers.
    const onFinishRef = useRef(onFinish);
    onFinishRef.current = onFinish;

    useEffect(() => {
        let loaded = false;
        let finishTimer;
        let value = 0;
        const markLoaded = () => { loaded = true; };
        appLoaded().then(markLoaded, markLoaded);
        const maxWait = setTimeout(markLoaded, MAX_WAIT_MS);

        const interval = setInterval(() => {
            value = Math.min(loaded ? 100 : HOLD_PERCENT, value + (100 * TICK_MS) / FILL_MS);
            setProgress(value);
            if (value >= 100) {
                clearInterval(interval);
                // Cho người dùng kịp nhìn thấy 100%
                finishTimer = setTimeout(() => onFinishRef.current(), 200);
            }
        }, TICK_MS);

        return () => {
            clearInterval(interval);
            clearTimeout(maxWait);
            clearTimeout(finishTimer);
        };
    }, []);

    return (
        <div className="splash-container">
            {/* Ha Long Bay opens the default theme; the others open on their own landscape */}
            {theme === 'jungle' ? <HaLongPoster /> : <ThemeBackdrop className="splash-backdrop" />}
            <BannerRig />

            <div className="splash-bottom-section">
                <div className="loading-text">Đang tải dữ liệu... {Math.round(progress)}%</div>
                <div className="progress-container">
                    <div className="progress-track">
                        <div className="progress-bar" style={{ width: `${progress}%` }}></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SplashScreen;
