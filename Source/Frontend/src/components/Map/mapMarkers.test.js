import { createPinIcon, formatDistance, pinOfCampaign, pinOfTask, pinPopup } from './mapMarkers';

describe('street map pins', () => {
    it('writes short distances', () => {
        expect([4, 84, 118, 996, 1240, 2010, 14600].map(formatDistance)).toEqual(['<10m', '80m', '120m', '1km', '1,2km', '2km', '15km']);
        expect(formatDistance(NaN)).toBe('');
    });

    it('is gold for chests and tasks, teal for places to explore', () => {
        expect(pinOfTask({ task_type: 'CHEST' })).toMatchObject({ tone: 'task', icon: 'chest' });
        expect(pinOfTask({ task_type: 'DYNAMIC_QUEST', quest_type: 'QUIZ' })).toMatchObject({ tone: 'task', icon: 'quiz' });
        expect(pinOfTask({ task_type: 'DYNAMIC_QUEST', quest_type: 'CHECKIN' })).toMatchObject({ tone: 'explore', icon: 'compass' });
        expect(pinOfTask({ task_type: 'DYNAMIC_QUEST' }).tone).toBe('explore');
        expect(pinOfCampaign({ quest_type: 'PHOTO' }).tone).toBe('campaign');
    });

    it('has a drawing for every kind of quest', () => {
        ['CHECKIN', 'PHOTO', 'QR', 'QUIZ', 'MULTI_STEP'].forEach((quest_type) => {
            expect(createPinIcon(pinOfTask({ quest_type })).options.html).not.toContain('undefined');
        });
        expect(createPinIcon(pinOfCampaign({})).options.html).not.toContain('undefined');
    });

    it('does not let a title written by a business run as HTML', () => {
        expect(pinPopup(pinOfCampaign({ title: '<img src=x onerror=alert(1)>' }))).not.toContain('<img');
    });
});
