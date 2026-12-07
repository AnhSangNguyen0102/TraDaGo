// DEV ONLY: preview the home tab as a signed-in player, with mock data.
// Open http://localhost:3000/?home-demo (optionally &theme=kids|teen|jungle|adult|senior).
// index.js only loads this file when NODE_ENV === 'development'.
import React, { useEffect } from 'react';
import MainTabs from '../components/MainTabs';
import { SocialQuestProvider } from '../components/SocialQuest/SocialQuestProvider';
import { applyAgeTheme } from '../theme/ageThemes';

const params = new URLSearchParams(window.location.search);
window.localStorage.setItem('access_token', 'demo-token');

const USER = {
    user_id: 'demo-user', id: 'demo-user', full_name: 'Người dùng', username: 'demo',
    level: 1, exp: 80, total_points: 80, coins: 60, rank: 'Đồng', role: 'USER',
};
const TRIPS = [
    { itinerary_id: 'demo-hcm', name: 'Lộ trình Thành phố Hồ Chí Minh', status: 'CONFIRMED', create_at: '2026-12-07T08:00:00', total_budget: 120000 },
    { itinerary_id: 'demo-hn', name: 'Lộ trình Hà Nội', status: 'CONFIRMED', create_at: '2026-12-07T08:00:00', total_budget: 1998000 },
    { itinerary_id: 'demo-old', name: 'Lộ trình Huế', status: 'COMPLETED', create_at: '2026-11-02T08:00:00', total_budget: 800000 },
];
const QUESTS = [
    { id: 1, quest_type: 'GPS', text: 'Check-in 1 địa điểm bất kỳ', reward_exp: 50, reward_coin: 20, is_completed: true },
    { id: 2, quest_type: 'AI_PHOTO', text: 'Chụp ảnh một công trình cổ', reward_exp: 80, reward_coin: 30, is_completed: false },
    { id: 3, quest_type: 'DISTANCE', text: 'Đi bộ 2 km', reward_exp: 60, reward_coin: 25, is_completed: false },
];
const LEADERS = [
    { user_id: 'a', full_name: 'Minh Anh', total_points: 2450 },
    { user_id: 'b', full_name: 'Quốc Bảo', total_points: 1980 },
    { user_id: 'c', full_name: 'Thu Hà', total_points: 1620 },
];

const json = (body) => Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }));
const realFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    if (/\/history$/.test(url)) return json(TRIPS);
    if (/daily-attendance-info\//.test(url)) return json({ status: 'success', data: { attendance_streak: 0, can_check_in: true } });
    if (/daily-quests\/[^/]+$/.test(url)) return json({ status: 'success', data: QUESTS, chest_claimed: false });
    if (/\/api\/leaderboard/.test(url)) return json({ status: 'success', leaderboard: LEADERS });
    if (/\/api\//.test(url)) return json([]);
    return realFetch(input, init);
};

const noop = () => {};

const HomeDemo = () => {
    useEffect(() => { applyAgeTheme(params.get('theme') || 'adult'); }, []);
    return (
        <SocialQuestProvider>
            <div style={{ height: '100dvh' }}>
                <MainTabs
                    user={USER}
                    isGuest={false}
                    onLogout={noop}
                    onRequireLogin={noop}
                    onOpenPlan={noop}
                    onOpenLocationRegister={noop}
                    onOpenProfileEdit={noop}
                    onOpenHistory={noop}
                    onOpenTripDetail={noop}
                    onOpenAdminModeration={noop}
                    refreshUser={noop}
                    onOpenLocationDetail={noop}
                />
            </div>
        </SocialQuestProvider>
    );
};

export default HomeDemo;
