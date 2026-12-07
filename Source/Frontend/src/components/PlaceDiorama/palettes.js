// Colours of the 3D mini map for each age theme (body[data-age-theme]).
export const PLACE_PALETTES = {
    // Rừng xanh phiêu lưu: warm sandstone, terracotta roofs, lush trees, ruby & gold pin
    jungle: {
        ground: '#e8d9b0', groundSide: '#cdb98a', soil: '#8a6a45', grass: '#93cf6a', water: '#5bb7d8',
        curb: '#d8c7a0', road: '#8b8478', path: '#d9c59a', marking: '#f7ecc9', trunk: '#7a5232',
        walls: ['#f4dcaa', '#ecc28e', '#e2a878', '#f7e7c6', '#d9b48a', '#efd2a2'],
        roofs: ['#c8643c', '#b5532f', '#9e4a2c', '#d07a45', '#8d5a32'],
        trees: ['#4f9a3a', '#5fae43', '#3f8a35', '#73b94a'],
        cars: ['#e85d3f', '#f2b705', '#3d7bff', '#ffffff', '#2ecc71', '#8e44ad'],
        pin: '#e53935', pinRim: '#ffc83d', pinGlow: '#ffb347', pinGlowInner: 'rgba(255,190,90,0.95)', user: '#3d7bff',
        light: { hemiSky: '#fff4dc', hemiGround: '#9c8a62', hemi: 1.15, sun: '#fff0d2', sunI: 2.2 },
    },
    // Hoạt hình dễ thương: candy colours, bright grass, sky-blue water
    kids: {
        ground: '#f3ecd2', groundSide: '#dccf9c', soil: '#b07a4a', grass: '#8edb5a', water: '#4fc3f7',
        curb: '#ffffff', road: '#a3b0c2', path: '#ffe7a8', marking: '#ffffff', trunk: '#9a6b3d',
        walls: ['#ffd54f', '#ff8a80', '#81d4fa', '#a5d6a7', '#ce93d8', '#ffcc80', '#fff59d'],
        roofs: ['#ff7043', '#42a5f5', '#ec407a', '#66bb6a', '#ab47bc'],
        trees: ['#5ccf3c', '#7ddc4a', '#43b52f'],
        cars: ['#ff5252', '#ffd600', '#2979ff', '#00e676', '#ff6d00', '#d500f9'],
        pin: '#ff3d71', pinRim: '#ffd600', pinGlow: '#ffd54f', pinGlowInner: 'rgba(255,230,120,0.95)', user: '#2979ff',
        light: { hemiSky: '#e9f7ff', hemiGround: '#b9a86c', hemi: 1.3, sun: '#ffffff', sunI: 2.1 },
    },
    // Hiện đại & Pop: dusk city, neon blocks, pink & yellow pin
    teen: {
        ground: '#353b72', groundSide: '#272c5a', soil: '#1b1f44', grass: '#2f7d6a', water: '#1d6fd6',
        curb: '#4b52a0', road: '#1d2147', path: '#6a4fa8', marking: '#ffe600', trunk: '#3b2f5a',
        walls: ['#7c4dff', '#00e5ff', '#ff2d95', '#3d5afe', '#536dfe', '#18ffff', '#b388ff'],
        roofs: ['#ffe600', '#ff2d95', '#00e5ff', '#ffffff'],
        trees: ['#00c853', '#1de9b6', '#64dd17'],
        cars: ['#ffe600', '#ff2d95', '#00e5ff', '#ffffff', '#ff6d00'],
        pin: '#ff2d95', pinRim: '#ffe600', pinGlow: '#ff4fc3', pinGlowInner: 'rgba(255,80,200,0.95)', user: '#00e5ff',
        light: { hemiSky: '#9fa8ff', hemiGround: '#2a2050', hemi: 1.2, sun: '#ffd9f2', sunI: 1.7 },
    },
    // Lịch sử & Thiên nhiên: rice paper, muted ink tones, sage greens
    adult: {
        ground: '#efe9dc', groundSide: '#d9cfba', soil: '#6b4a2f', grass: '#a9b896', water: '#93b3b0',
        curb: '#e2d9c6', road: '#b6aa94', path: '#ddd2bb', marking: '#f6f1e6', trunk: '#5a4632',
        walls: ['#ebe4d4', '#ddd2bc', '#cfc3aa', '#e6dccb', '#d6ccb6'],
        roofs: ['#6b4a2f', '#4f5d43', '#7d5c3c', '#59473a'],
        trees: ['#5f7350', '#6d8160', '#4f6343'],
        cars: ['#8c3b2a', '#4f5d43', '#efe9dc', '#5b6b7a', '#c8a96a'],
        pin: '#b23a2b', pinRim: '#c8a96a', pinGlow: '#e0b26a', pinGlowInner: 'rgba(224,178,106,0.85)', user: '#4f6d8a',
        light: { hemiSky: '#f6f1e6', hemiGround: '#8c7d63', hemi: 1.2, sun: '#fff6e6', sunI: 1.9 },
    },
    // Dễ nhìn: high contrast, few colours, strong pin
    senior: {
        ground: '#fffaf0', groundSide: '#e8dfcc', soil: '#7a6a55', grass: '#9fd18c', water: '#4a90d9',
        curb: '#ffffff', road: '#4a4a4a', path: '#c9b98f', marking: '#ffffff', trunk: '#6b4a2f',
        walls: ['#dfe3ea', '#e9e4d8', '#d4dae3'],
        roofs: ['#1d3557', '#2f4a6d'],
        trees: ['#3f8f3a'],
        cars: ['#1d3557', '#c2410c', '#ffffff'],
        pin: '#c2410c', pinRim: '#ffd166', pinGlow: '#ff8a3d', pinGlowInner: 'rgba(255,140,60,0.9)', user: '#1d4ed8',
        light: { hemiSky: '#ffffff', hemiGround: '#a39a85', hemi: 1.35, sun: '#ffffff', sunI: 2.0 },
    },
};

export const paletteFor = (theme) => PLACE_PALETTES[theme] || PLACE_PALETTES.jungle;
