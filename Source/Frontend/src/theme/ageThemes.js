// Age-group UI themes.
// The active theme is written to <body data-age-theme="...">. Colours, shapes and fonts
// are tokens in theme/tokens.css, extra touches live in theme/age-themes.css, so
// components stay theme-agnostic.

import { useEffect, useState } from 'react';
import { storageGet, storageSet } from '../platform/storage';

export const AGE_THEMES = [
    {
        id: 'kids',
        name: 'Hoạt hình dễ thương',
        ageLabel: 'Trẻ em · Học sinh (6–12)',
        description: 'Trời xanh, hồ núi, viền đậm và màu tươi sáng.',
        swatches: ['#3fb2f3', '#ffd23f', '#6fb944', '#ff9f1c'],
    },
    {
        id: 'teen',
        name: 'Hiện đại & Pop',
        ageLabel: 'Thanh thiếu niên (13–17)',
        description: 'Bản đồ đêm, thẻ kính tối và viền neon phát sáng.',
        swatches: ['#211d4d', '#38bdf8', '#ff4d94', '#fbbf3a'],
    },
    {
        id: 'jungle',
        name: 'Rừng xanh phiêu lưu',
        ageLabel: 'Mọi lứa tuổi',
        description: 'Khung gỗ, giấy da, dây leo – đậm chất game phiêu lưu.',
        swatches: ['#4d7c2d', '#6b4423', '#f6e6c1', '#fb8500'],
    },
    {
        id: 'adult',
        name: 'Lịch sử & Thiên nhiên',
        ageLabel: 'Người lớn (18–54)',
        description: 'Tranh thủy mặc, tre trúc, gỗ và giấy dó – trang nhã.',
        swatches: ['#345e45', '#f6ecd4', '#5c3d28', '#c5a059'],
    },
    {
        id: 'senior',
        name: 'Dễ nhìn',
        ageLabel: 'Người cao tuổi (55+)',
        description: 'Chữ lớn, tương phản cao, không hiệu ứng chuyển động.',
        swatches: ['#1d3557', '#fffaf0', '#c2410c', '#15803d'],
    },
];

export const DEFAULT_AGE_THEME = 'jungle';
// v2: 'teen' used to mean the jungle theme; a new key avoids misreading old saves.
const STORAGE_KEY = 'age_theme_v2';
const CHANGE_EVENT = 'ageThemeChanged';

const isValid = (id) => AGE_THEMES.some((t) => t.id === id);

export const getCurrentAgeTheme = () =>
    document.body.getAttribute('data-age-theme') || DEFAULT_AGE_THEME;

export const applyAgeTheme = (id) => {
    const themeId = isValid(id) ? id : DEFAULT_AGE_THEME;
    document.body.setAttribute('data-age-theme', themeId);
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: themeId }));
    return themeId;
};

export const setAgeTheme = async (id) => {
    const themeId = applyAgeTheme(id);
    await storageSet(STORAGE_KEY, themeId);
    return themeId;
};

export const initAgeTheme = async () => {
    // Apply the default synchronously-ish to avoid a flash of the wrong theme.
    // (localStorage answers at once on the web; native storage only later)
    if (!document.body.hasAttribute('data-age-theme')) {
        let early = null;
        try { early = window.localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked */ }
        document.body.setAttribute('data-age-theme', isValid(early) ? early : DEFAULT_AGE_THEME);
    }
    const saved = await storageGet(STORAGE_KEY);
    return applyAgeTheme(saved || DEFAULT_AGE_THEME);
};

export const useAgeTheme = () => {
    const [theme, setTheme] = useState(getCurrentAgeTheme);
    useEffect(() => {
        const onChange = (e) => setTheme(e.detail);
        window.addEventListener(CHANGE_EVENT, onChange);
        return () => window.removeEventListener(CHANGE_EVENT, onChange);
    }, []);
    return [theme, setAgeTheme];
};
