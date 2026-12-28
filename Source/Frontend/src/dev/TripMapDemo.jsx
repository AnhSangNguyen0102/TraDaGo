// DEV ONLY: preview the trip route map without a backend or login.
// Open http://localhost:3000/?trip-map-demo with any of
//   &city=Hà Nội | Hồ Chí Minh | Đà Nẵng | Đà Lạt | Cần Thơ | Miền Bắc (a wide trip)
//   &stops=3..15  &done=2  &hour=20  &2d
//   &weather=clear|cloudy|overcast|fog|drizzle|rain|storm|snow|mix
// index.js only loads this file when NODE_ENV === 'development'.
import React from 'react';
import TripDetailScreen from '../screens/Trip/TripDetailScreen';
import { SocialQuestProvider } from '../components/SocialQuest/SocialQuestProvider';

const params = new URLSearchParams(window.location.search);
const city = params.get('city') || 'Hà Nội';
if (params.has('2d')) window.localStorage.setItem('map3dDisabled', 'true');
else window.localStorage.removeItem('map3dDisabled');

const ROUTES = [
    [/n[aẵ]ng/i, [
        ['Cầu Rồng', 16.0612, 108.2272], ['Bãi biển Mỹ Khê', 16.0544, 108.2478], ['Chợ Hàn', 16.0684, 108.2246],
        ['Ngũ Hành Sơn', 16.0034, 108.2638], ['Cầu Vàng Bà Nà', 15.9950, 107.9966], ['Bánh xèo Bà Dưỡng', 16.0585, 108.2140, 'Quán ăn'],
    ]],
    [/l[aạ]t/i, [
        ['Chợ Đà Lạt', 11.9429, 108.4371], ['Hồ Xuân Hương', 11.9425, 108.4415], ['Ga Đà Lạt', 11.9418, 108.4552],
        ['Thác Datanla', 11.9017, 108.4498], ['Nhà thờ Con Gà', 11.9360, 108.4380], ['Bánh căn Nhà Chung', 11.9454, 108.4334, 'Quán ăn'],
    ]],
    [/minh|s[aà]i/i, [
        ['Dinh Độc Lập', 10.7770, 106.6953], ['Nhà thờ Đức Bà', 10.7798, 106.6990], ['Bưu điện Thành phố', 10.7799, 106.7000],
        ['Chợ Bến Thành', 10.7725, 106.6980], ['Landmark 81', 10.7951, 106.7218], ['Phở Hòa Pasteur', 10.7867, 106.6895, 'Quán ăn'],
    ]],
    [/th[oơ]|t[aâ]y/i, [
        ['Chợ nổi Cái Răng', 10.0060, 105.7460], ['Bến Ninh Kiều', 10.0340, 105.7880], ['Nhà cổ Bình Thủy', 10.0690, 105.7520],
        ['Vườn cò Bằng Lăng', 10.2860, 105.5650], ['Lẩu mắm Dạ Lý', 10.0370, 105.7700, 'Quán ăn'],
    ]],
    [/b[aắ]c/i, [
        ['Hồ Hoàn Kiếm', 21.0287, 105.8522], ['Lăng Chủ tịch Hồ Chí Minh', 21.0368, 105.8347], ['Tràng An', 20.2551, 105.8937],
        ['Chùa Bái Đính', 20.2760, 105.8650], ['Vịnh Hạ Long', 20.9100, 107.1839], ['Bãi Cháy', 20.9560, 107.0480],
    ]],
    [/./, [
        ['Lăng Chủ tịch Hồ Chí Minh', 21.0368, 105.8347], ['Quảng trường Ba Đình', 21.0372, 105.8360], ['Chùa Một Cột', 21.0359, 105.8336],
        ['Hồ Hoàn Kiếm', 21.0287, 105.8522], ['Cầu Long Biên', 21.0432, 105.8587], ['Văn Miếu – Quốc Tử Giám', 21.0282, 105.8356],
        ['Nhà thờ Lớn Hà Nội', 21.0287, 105.8490], ['Phở Thìn Lò Đúc', 21.0168, 105.8567, 'Quán ăn'], ['Nhà hát Lớn Hà Nội', 21.0245, 105.8576],
        ['Chùa Trấn Quốc', 21.0479, 105.8368], ['Chợ Đồng Xuân', 21.0383, 105.8497], ['Khách sạn Metropole', 21.0256, 105.8556, 'Nơi lưu trú'],
        ['Hoàng thành Thăng Long', 21.0352, 105.8403], ['Công viên Thống Nhất', 21.0155, 105.8434], ['Bảo tàng Dân tộc học', 21.0405, 105.7985],
    ]],
];
const route = ROUTES.find(([pattern]) => pattern.test(city))[1];
const count = Number(params.get('stops')) || Math.min(5, route.length);
const done = params.has('done') ? Number(params.get('done')) : 1;

let trip = {
    itinerary_id: 'demo-trip',
    name: `Lộ trình ${city}`,
    status: 'CONFIRMED',
    score_earned: 0,
    stops: route.slice(0, count).map(([name, lat, lng, cat = 'Điểm tham quan'], i) => ({
        stop_id: i + 1,
        location_id: `loc-${i + 1}`,
        location_name: name,
        latitude: lat,
        longitude: lng,
        category_name: cat,
        status: i < done ? 'COMPLETED' : 'PENDING',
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
