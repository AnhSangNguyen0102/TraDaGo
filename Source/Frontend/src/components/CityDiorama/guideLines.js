// What the guide mascot says on the trip map: reactions to the player's
// choices, the city's weather, check-ins, plus tips and jokes when idle.

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fill = (tpl, name) => tpl.replace(/\{name\}/g, name || 'đó');

const QUIPS = {
    joke: [
        'Mình là cá nhưng mình đi bộ giỏi lắm nha, đừng có cười!',
        'Hồi nãy mình định bơi qua sông mà nhớ ra… mình mặc đồ cá thôi 😅',
        'Đi nhiều mỏi chân ghê, ước gì có ai cõng mình một đoạn.',
        'Bí kíp du lịch của mình: ăn trước, chụp hình sau, check-in liền tay!',
        'Mình mà có vây thật thì đã bay vèo tới trạm tiếp theo rồi đó.',
        'Đừng chọc mình nữa, nhột quá à! 🐟',
        'Mình đếm rồi: càng nhiều cờ cắm, mình càng nhảy cao!',
    ],
    tip: [
        'Chạm hai lần vào một địa điểm để mở thông tin chi tiết nhé.',
        'Kéo để di chuyển, chụm hai ngón để phóng to bản đồ đó.',
        'Đến nơi rồi thì nhớ check-in để mình cắm cờ chinh phục nha!',
        'Nút tròn góc phải giúp bạn xem toàn cảnh cả thành phố.',
        'Mỗi lần check-in là có rương thưởng, đừng bỏ lỡ trạm nào nha!',
        'Nhiệm vụ ở mỗi địa điểm cho thêm EXP đó, thử xem sao!',
    ],
};

export const pickQuip = (kind = 'joke') => pick(QUIPS[kind] || QUIPS.joke);

/** Reaction when the player picks a place (the mascot walks there). */
export const selectQuip = (stop, status, index) => {
    const name = stop?.location_name;
    if (status === 'done') {
        return fill(pick([
            '{name} mình cắm cờ rồi nè! Ghé lại ngắm chút cũng vui.',
            'Chỗ này chinh phục xong rồi đó, cờ vẫn bay phấp phới kìa!',
        ]), name);
    }
    if (status === 'current') {
        return fill(pick([
            'Đi thôi! Trạm tiếp theo là {name} đó, chạm lần nữa để xem chi tiết nha.',
            'Mình dẫn đường tới {name} nè! Đến nơi nhớ check-in nhé.',
        ]), name);
    }
    return fill(pick([
        'Lon ton tới {name}… (trạm số {n}) — chạm lần nữa để xem chi tiết!',
        'Ồ, {name} hả? Để mình chạy qua xem trước cho!',
        'Đợi mình với! Tới {name} liền đây.',
    ]), name).replace('{n}', String((index ?? 0) + 1));
};

/** Comment on the city's weather right now. */
export const weatherQuip = (w, cityName) => {
    const where = cityName ? `Ở ${cityName}` : 'Ở đây';
    const temp = Number.isFinite(Number(w.temp)) ? `, ${Math.round(Number(w.temp))}°C` : '';
    const head = `${where} bây giờ ${w.label}${temp}.`;
    const advice = {
        clear: 'Nhớ đội mũ, bôi kem chống nắng và uống đủ nước nha! ☀️',
        fair: 'Thời tiết đẹp quá, đi dạo thôi nào!',
        cloudy: 'Mát mẻ dễ chịu, hợp đi bộ khám phá lắm đó.',
        overcast: 'Trời âm u, mang theo áo khoác mỏng cho chắc nha.',
        fog: 'Sương mù dày, đi đường nhớ cẩn thận nhé.',
        drizzle: 'Mưa lâm râm thôi, mang theo áo mưa mỏng là ổn.',
        rain: 'Nhớ mang ô hoặc áo mưa, ghé quán nào trú mưa cũng được nè ☔',
        storm: 'Có sấm sét đó! Ưu tiên chỗ trong nhà, đợi tạnh rồi đi tiếp nha ⛈️',
        snow: 'Lạnh lắm, mặc thật ấm vào nhé!',
    }[w.kind] || '';
    return `${head} ${advice}`.trim();
};

export const flagQuip = (stop) => fill(pick([
    'Cắm cờ! {name} đã được chinh phục 🚩',
    'Phấp phới! Thêm {name} vào bộ sưu tập rồi nè!',
    'Yeah! Cờ của bạn đã tung bay ở {name}!',
]), stop?.location_name);
