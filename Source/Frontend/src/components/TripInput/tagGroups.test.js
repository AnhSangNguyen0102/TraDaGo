import { groupTags, isGroupSelected, toggleGroup } from './tagGroups';

const tags = [
    { tag_id: 1, tag_name: 'Lịch sử' }, { tag_id: 2, tag_name: 'Lịch sử Văn hóa' }, { tag_id: 3, tag_name: 'Văn hóa Lịch sử' },
    { tag_id: 4, tag_name: 'Ẩm thực' }, { tag_id: 5, tag_name: 'Ảm thực' }, { tag_id: 6, tag_name: 'Hùng Vĩ' },
    { tag_id: 7, tag_name: 'Thứ gì đó mới' },
];

describe('tag groups', () => {
    const groups = groupTags(tags);
    const byLabel = (l) => groups.find((g) => g.label === l);

    it('merges near-duplicate tags', () => {
        expect(byLabel('Lịch sử & di sản').tagIds).toEqual([1, 2, 3]);
        expect(byLabel('Ẩm thực').tagIds).toEqual([4, 5]);
        expect(byLabel('Thiên nhiên & cảnh đẹp').tagIds).toEqual([6]);
    });

    it('keeps unknown tags selectable and hides empty groups', () => {
        expect(byLabel('Thứ gì đó mới').tagIds).toEqual([7]);
        expect(byLabel('Biển đảo')).toBeUndefined();
    });

    it('toggles every tag of a group', () => {
        const g = byLabel('Lịch sử & di sản');
        const on = toggleGroup(g, [4]);
        expect(on).toEqual([4, 1, 2, 3]);
        expect(isGroupSelected(g, on)).toBe(true);
        expect(toggleGroup(g, on)).toEqual([4]);
    });
});
