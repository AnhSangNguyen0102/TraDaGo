// Stop "kinds" for the trip map: colour, icon and 3D model of each chosen place.
// Database categories are "Điểm tham quan", "Nơi lưu trú", "Quán ăn"; the rest
// is inferred from the place name.

export const STOP_KINDS = {
    food: { label: 'Ẩm thực', color: '#ff7a3d', hex: 0xff7a3d, glow: 0xff9a5c },
    sight: { label: 'Tham quan', color: '#3d7bff', hex: 0x3d7bff, glow: 0x6fa0ff },
    fun: { label: 'Vui chơi', color: '#e6409b', hex: 0xe6409b, glow: 0xff6fbc },
    nature: { label: 'Thiên nhiên', color: '#1fb86a', hex: 0x1fb86a, glow: 0x4fe39a },
    stay: { label: 'Lưu trú', color: '#8a55f0', hex: 0x8a55f0, glow: 0xa983ff },
    market: { label: 'Chợ & phố', color: '#f2b705', hex: 0xf2b705, glow: 0xffd84a },
};

const has = (text, words) => words.some((w) => text.includes(w));

export const stopKind = (stop) => {
    const cat = String(stop?.category_name || '').toLowerCase();
    const name = String(stop?.location_name || '').toLowerCase();

    if (has(cat, ['quán ăn', 'ẩm thực', 'nhà hàng'])) return 'food';
    if (has(cat, ['lưu trú', 'khách sạn'])) return 'stay';
    if (has(cat, ['vui chơi', 'giải trí'])) return 'fun';

    if (has(name, ['khu vui chơi', 'vinwonders', 'công viên nước', 'sun world', 'bà nà', 'asia park', 'safari', 'show', 'nhà hát', 'thủy cung', 'aquarium'])) return 'fun';
    if (has(name, ['chợ', 'phố đi bộ', 'phố cổ', 'night market', 'trung tâm thương mại', 'mall'])) return 'market';
    if (has(name, ['biển', 'bãi', 'vịnh', 'đảo', 'núi', 'đồi', 'hang', 'thác', 'suối', 'rừng', 'vườn quốc gia', 'sinh thái', 'hồ ', 'đèo', 'đỉnh', 'ruộng'])) return 'nature';
    if (has(name, ['khách sạn', 'hotel', 'resort', 'homestay', 'hostel', 'villa'])) return 'stay';
    if (has(name, ['quán', 'nhà hàng', 'phở', 'bún', 'bánh', 'cơm', 'chè', 'cà phê', 'cafe', 'coffee', 'kem', 'mì', 'lẩu', 'nướng', 'hải sản'])) return 'food';
    if (has(name, ['công viên', 'park', 'vườn'])) return 'fun';
    return 'sight';
};
