// The tags table is filled from the dataset's free-text "the_loai" field, so it holds
// many near-duplicates ("Lịch sử", "Lịch sử Văn hóa", "Văn hóa Lịch sử", "Ảm thực"...).
// The trip form shows a short list of interest groups instead; picking a group selects
// every tag_id in it, so the planner still matches locations on their raw tags.

const norm = (s) => String(s || '').normalize('NFC').toLowerCase().trim().replace(/\s+/g, ' ');

// Order matters: a tag goes to the first group that lists it, so groups never overlap
// (otherwise unticking one group would half-untick another).
export const TAG_GROUPS = [
    { key: 'food', label: 'Ẩm thực', tags: ['Ẩm thực', 'Ảm thực', 'Văn hóa Ẩm thực'] },
    { key: 'stay', label: 'Lưu trú', tags: ['Lưu trú'] },
    { key: 'sea', label: 'Biển đảo', tags: ['Biển'] },
    { key: 'spirit', label: 'Tâm linh & tôn giáo', tags: ['Tâm linh', 'Tôn giáo', 'Lịch sử Tâm linh', 'Khám phá Tâm linh', 'U tịch'] },
    {
        key: 'history', label: 'Lịch sử & di sản',
        tags: ['Lịch sử', 'Di sản', 'Lịch sử Văn hóa', 'Văn hóa Lịch sử', 'Lịch sử Kiến trúc', 'Lịch sử Giáo dục',
            'Lịch sử Chính trị', 'Lịch sử Cảm xúc', 'Khám phá Lịch sử', 'Chính trị', 'Uy nghiêm'],
    },
    { key: 'culture', label: 'Văn hóa & nghệ thuật', tags: ['Văn hóa', 'Nghệ thuật', 'Nghệ thuật Văn hóa', 'Nghề', 'Nông nghiệp', 'Giáo dục'] },
    { key: 'architecture', label: 'Kiến trúc & phố thị', tags: ['Kiến trúc', 'Hiện đại'] },
    {
        key: 'nature', label: 'Thiên nhiên & cảnh đẹp',
        tags: ['Thiên nhiên', 'Khám phá Thiên nhiên', 'Cảnh quan', 'Ngắm cảnh', 'Hoang sơ', 'Săn mây', 'Hùng vĩ', 'Thơ mộng', 'Dã ngoại'],
    },
    { key: 'adventure', label: 'Mạo hiểm & khám phá', tags: ['Mạo hiểm', 'Khám phá', 'Trải nghiệm', 'Thể thao'] },
    { key: 'fun', label: 'Vui chơi & mua sắm', tags: ['Giải trí', 'Năng động', 'Sôi động', 'Mua sắm'] },
    { key: 'photo', label: 'Check-in sống ảo', tags: ['Check-in', 'Sống ảo', 'Biểu tượng', 'Kỷ lục'] },
    { key: 'relax', label: 'Chill & nghỉ dưỡng', tags: ['Chill', 'Nghỉ dưỡng', 'Sức khỏe', 'Lãng mạn'] },
    { key: 'family', label: 'Gia đình', tags: ['Gia đình'] },
];

const GROUP_OF = new Map();
TAG_GROUPS.forEach((g) => g.tags.forEach((t) => {
    if (!GROUP_OF.has(norm(t))) GROUP_OF.set(norm(t), g.key);
}));

/**
 * [{tag_id, tag_name}] from the API → [{key, label, tagIds}] to show as chips.
 * Groups with no tag in the database are left out; a tag no group knows (added later
 * by an admin, say) gets a chip of its own so it stays selectable.
 */
export const groupTags = (tags) => {
    const byKey = new Map(TAG_GROUPS.map((g) => [g.key, { key: g.key, label: g.label, tagIds: [] }]));
    const extra = new Map();
    (tags || []).forEach((t) => {
        const name = norm(t.tag_name);
        if (!name) return;
        const key = GROUP_OF.get(name);
        if (key) {
            byKey.get(key).tagIds.push(t.tag_id);
        } else {
            if (!extra.has(name)) extra.set(name, { key: `tag-${name}`, label: String(t.tag_name).trim(), tagIds: [] });
            extra.get(name).tagIds.push(t.tag_id);
        }
    });
    return [...byKey.values(), ...extra.values()].filter((g) => g.tagIds.length > 0);
};

/** A group shows as picked when all its tag ids are in `selected`. */
export const isGroupSelected = (group, selected) => group.tagIds.length > 0 && group.tagIds.every((id) => selected.includes(id));

/** Adds every tag id of the group, or removes them all if the group was picked. */
export const toggleGroup = (group, selected) => (isGroupSelected(group, selected)
    ? selected.filter((id) => !group.tagIds.includes(id))
    : [...selected, ...group.tagIds.filter((id) => !selected.includes(id))]);
