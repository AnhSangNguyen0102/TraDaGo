// DEV ONLY: preview the trip route map without a backend or login.
// Open http://localhost:3000/?trip-map-demo (optionally &city=Đà Nẵng | Đà Lạt, &2d,
// &weather=clear|cloudy|overcast|fog|drizzle|rain|storm|snow).
// index.js only loads this file when NODE_ENV === 'development'.
import React from 'react';
import TripDetailScreen from '../screens/Trip/TripDetailScreen';
import { SocialQuestProvider } from '../components/SocialQuest/SocialQuestProvider';

const params = new URLSearchParams(window.location.search);
const city = params.get('city') || 'Hà Nội';
if (params.has('2d')) window.localStorage.setItem('map3dDisabled', 'true');
else window.localStorage.removeItem('map3dDisabled');

const HANOI_STOPS = [
    ['Văn Miếu – Quốc Tử Giám', 21.0293, 105.8355, 'Tham quan', 'COMPLETED'],
    ['Hoàng thành Thăng Long', 21.0352, 105.8403, 'Tham quan', 'PENDING'],
    ['Chùa Trấn Quốc', 21.0479, 105.8368, 'Tham quan', 'PENDING'],
    ['Chợ Đồng Xuân', 21.0383, 105.8497, 'Tham quan', 'PENDING'],
    ['Nhà hát Lớn Hà Nội', 21.0245, 105.8576, 'Tham quan', 'PENDING'],
    ['Phở Thìn Lò Đúc', 21.0168, 105.8567, 'Quán ăn', 'PENDING'],
    ['Khách sạn Metropole', 21.0256, 105.8556, 'Nơi lưu trú', 'PENDING'],
    ['Công viên Thống Nhất', 21.0155, 105.8434, 'Điểm tham quan', 'PENDING'],
];
const DALAT_STOPS = [
    ['Chợ Đà Lạt', 11.9429, 108.4371, 'Điểm tham quan', 'COMPLETED'],
    ['Hồ Xuân Hương', 11.9425, 108.4415, 'Điểm tham quan', 'PENDING'],
    ['Ga Đà Lạt', 11.9418, 108.4552, 'Điểm tham quan', 'PENDING'],
    ['Thung lũng Tình Yêu', 11.9781, 108.4497, 'Điểm tham quan', 'PENDING'],
    ['Bánh căn Nhà Chung', 11.9454, 108.4334, 'Quán ăn', 'PENDING'],
];
const DANANG_STOPS = [
    ['Cầu Rồng', 16.0612, 108.2272, 'Tham quan', 'PENDING'],
    ['Bãi biển Mỹ Khê', 16.0544, 108.2478, 'Tham quan', 'PENDING'],
    ['Chợ Hàn', 16.0684, 108.2246, 'Tham quan', 'PENDING'],
    ['Ngũ Hành Sơn', 16.0034, 108.2638, 'Tham quan', 'PENDING'],
];

let trip = {
    itinerary_id: 'demo-trip',
    name: `Lộ trình ${city}`,
    status: 'CONFIRMED',
    score_earned: 0,
    stops: (/n[aẵ]ng/i.test(city) ? DANANG_STOPS : /l[aạ]t/i.test(city) ? DALAT_STOPS : HANOI_STOPS).map(([name, lat, lng, cat, status], i) => ({
        stop_id: i + 1,
        location_id: `loc-${i + 1}`,
        location_name: name,
        latitude: lat,
        longitude: lng,
        category_name: cat,
        status,
        stop_order: i + 1,
        day_order: 1,
    })),
};

const json = (body, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
const realFetch = window.fetch.bind(window);
window.fetch = (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init.method || 'GET').toUpperCase();
    if (/\/api\/trips\/demo-trip\/complete$/.test(url) && method === 'PUT') {
        trip = { ...trip, status: 'COMPLETED' };
        return json({ detail: '[demo] Đã hoàn thành chuyến đi', completion_score: 50 });
    }
    if (/\/api\/trips\/demo-trip\/cancel$/.test(url) && method === 'PUT') {
        trip = { ...trip, status: 'CANCELLED' };
        return json({ detail: '[demo] Đã hủy chuyến đi' });
    }
    const checkin = url.match(/\/(\d+)\/checkin$/);
    if (checkin && method === 'POST') {
        const id = Number(checkin[1]);
        trip = { ...trip, stops: trip.stops.map((s) => (s.stop_id === id ? { ...s, status: 'COMPLETED' } : s)) };
        return json({ detail: '[demo] Check-in thành công', reward_points: 10 });
    }
    if (/\/api\/trips\/demo-trip$/.test(url)) return json(trip);
    if (/\/api\//.test(url)) return json([]);
    return realFetch(input, init);
};

const TripMapDemo = () => (
    <SocialQuestProvider user={null}>
        <div className="app-outer">
            <div className="app-container">
                <TripDetailScreen itineraryId="demo-trip" onBack={() => window.alert('[demo] Quay lại')} user={{ user_id: 'demo' }} />
            </div>
        </div>
    </SocialQuestProvider>
);

export default TripMapDemo;
