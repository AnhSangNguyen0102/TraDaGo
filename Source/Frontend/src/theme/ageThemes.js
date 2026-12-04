// Age-group UI themes.
// The active theme is written to <body data-age-theme="..."> and all visual
// differences live in theme/age-themes.css, so components stay theme-agnostic.

import { useEffect, useState } from 'react';
import { storageGet, storageSet } from '../platform/storage';

export const AGE_THEMES = [
    {
        id: 'kids',
        name: 'Hoạt hình dễ thương',
        ageLabel: 'Trẻ em · Học sinh (6–12)',
        description: 'Trời xanh, đồi cỏ, thẻ đám mây, màu tươi sáng.',
        swatches: ['#4fc3f7', '#ffd54f', '#7cb342', '#ff9f1a'],
    },
    {
        id: 'teen',
        name: 'Hiện đại & Pop',
        ageLabel: 'Thanh thiếu niên (13–17)',
        description: 'Neon rực rỡ, viền đen kiểu truyện tranh, sticker vui.',
        swatches: ['#141a3a', '#00e5ff', '#ff2d95', '#ffe600'],
    },
    {
        id: 'jungle',
        name: 'Rừng xanh phiêu lưu',
        ageLabel: 'Mọi lứa tuổi',
        description: 'Khung gỗ, giấy da, dây leo – đậm chất game phiêu lưu.',
        swatches: ['#2e7d32', '#8d5a32', '#f3dfb4', '#ff8c1a'],
    },
    {
        id: 'adult',
        name: 'Lịch sử & Thiên nhiên',
        ageLabel: 'Người lớn (18–54)',
        description: 'Tranh thủy mặc, tre trúc, gỗ và giấy dó – trang nhã.',
        swatches: ['#4f5d43', '#efe9dc', '#6b4a2f', '#c8a96a'],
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
    if (!document.body.hasAttribute('data-age-theme')) {
        document.body.setAttribute('data-age-theme', DEFAULT_AGE_THEME);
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
