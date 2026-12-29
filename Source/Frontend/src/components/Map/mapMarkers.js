// Markers of the street map: the player as a radar with a heading cone, and the things
// to do as teardrop pins whose tip touches the exact spot, with the distance on a badge.
import L from 'leaflet';
import { createInitialAvatarDataUrl, getSafeAvatarSrc } from '../../utils/avatar';
import './mapMarkers.css';

const escapeHtml = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** 84 → "80m", 1240 → "1,2km": GPS is no more exact than about ten metres. */
export const formatDistance = (meters) => {
    if (!Number.isFinite(meters)) return '';
    if (meters < 10) return '<10m';
    if (meters < 995) return `${Math.round(meters / 10) * 10}m`;
    if (meters < 9950) return `${(meters / 1000).toFixed(1).replace('.', ',').replace(',0', '')}km`;
    return `${Math.round(meters / 1000)}km`;
};

/* ---------- what is waiting there ---------- */

const RARITY = { COMMON: 'Phổ thông', RARE: 'Hiếm', EPIC: 'Sử thi', LEGENDARY: 'Huyền thoại' };

const QUESTS = {
    CHECKIN: { tone: 'explore', icon: 'compass', label: 'Điểm khám phá' },
    PHOTO: { tone: 'task', icon: 'camera', label: 'Nhiệm vụ chụp ảnh' },
    QR: { tone: 'task', icon: 'qr', label: 'Nhiệm vụ quét QR' },
    QUIZ: { tone: 'task', icon: 'quiz', label: 'Nhiệm vụ câu đố' },
    MULTI_STEP: { tone: 'task', icon: 'star', label: 'Nhiệm vụ nhiều bước' },
};

/** Gold = chests and tasks, teal = places to explore. */
export const pinOfTask = (task) => {
    const pin = task.task_type === 'CHEST'
        ? { tone: 'task', icon: 'chest', label: 'Rương kho báu' }
        : QUESTS[task.quest_type] || QUESTS.CHECKIN;
    return { ...pin, title: task.title, note: RARITY[task.rarity] };
};

/** Campaigns run by businesses keep an orange of their own. */
export const pinOfCampaign = (campaign) => ({
    tone: 'campaign', icon: 'megaphone', label: 'Chiến dịch doanh nghiệp', title: campaign.title, note: QUESTS[campaign.quest_type]?.label,
});

/* ---------- drawings, inside a 28 × 28 box ---------- */

const line = (d) => `<g fill="none" stroke="var(--pin-ink)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
const ICONS = {
    chest: `
        <path d="M4 13V10.5C4 6.9 6.9 4.5 10 4.5h8c3.1 0 6 2.4 6 6V13Z" fill="#a9642c"/>
        <path d="M4 13V10.5C4 6.9 6.9 4.5 10 4.5h8c3.1 0 6 2.4 6 6V10c-.4-2.6-2.7-3.9-5.4-3.9H9.4C6.7 6.1 4.4 7.4 4 10Z" fill="#d08a48"/>
        <path d="M4 14h20v7.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" fill="#8a4c1f"/>
        <path d="M7.3 4.9h2.9V23.5H7.3ZM17.8 4.9h2.9V23.5h-2.9Z" fill="#ffd15c"/>
        <path d="M4 12.3h20v2.5H4Z" fill="#f2b632"/>
        <rect x="11.6" y="11.2" width="4.8" height="6" rx="1.3" fill="#ffe08a" stroke="#6b3a14" stroke-width="1"/>
        <circle cx="14" cy="13.6" r="1.05" fill="#6b3a14"/><path d="M13.5 14h1v2h-1Z" fill="#6b3a14"/>
        <path d="M4 13V10.5C4 6.9 6.9 4.5 10 4.5h8c3.1 0 6 2.4 6 6v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" fill="none" stroke="#5a2f10" stroke-width="1.3"/>`,
    compass: `
        <circle cx="14" cy="14" r="11" fill="#fff8e6" stroke="#0c5a68" stroke-width="1.6"/>
        <g stroke="#0c5a68" stroke-width="1.5" stroke-linecap="round"><path d="M14 4.8v1.7M14 21.5v1.7M4.8 14h1.7M21.5 14h1.7"/></g>
        <path d="M19.6 8.4 15.9 15.9 12.1 12.1Z" fill="#e4572e"/><path d="M8.4 19.6 15.9 15.9 12.1 12.1Z" fill="#17808f"/>
        <circle cx="14" cy="14" r="1.5" fill="#fff8e6" stroke="#0c5a68" stroke-width="1"/>`,
    camera: line('<path d="M5 10h4l1.8-2.6h6.4L19 10h4a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1Z"/><circle cx="14" cy="15.5" r="3.4"/>'),
    qr: line('<path d="M5 5h6v6H5ZM17 5h6v6h-6ZM5 17h6v6H5ZM17 17h2.5v2.5M23 17v1M23 23h-6M23 21.5v1.5"/>'),
    quiz: line('<path d="M10 10.5a4.2 4.2 0 1 1 6.3 3.7c-1.5.9-2.3 1.7-2.3 3.3"/><path d="M14 22v.1"/>'),
    star: line('<path d="m14 5 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>'),
    megaphone: line('<path d="M5 12v4.5h3.5L18 21.5V7L8.5 12ZM21.5 11.5a4 4 0 0 1 0 5.5M9 17l1.2 5h2.6"/>'),
};

const PIN_W = 48;
const PIN_H = 62;
const TIP = [24, 58]; // the point that touches the ground

/** Teardrop pin. Its badge stays empty until `setPinDistance` fills it. */
export const createPinIcon = ({ tone, icon }) => L.divIcon({
    className: `map-pin map-pin--${tone}`,
    html: `
        <svg class="map-pin__body" width="${PIN_W}" height="${PIN_H}" viewBox="0 0 ${PIN_W} ${PIN_H}" aria-hidden="true">
            <defs>
                <linearGradient id="map-pin-${tone}" x1="0.1" y1="0" x2="0.9" y2="0.9">
                    <stop offset="0" stop-color="var(--pin-light)"/><stop offset="0.5" stop-color="var(--pin)"/><stop offset="1" stop-color="var(--pin-dark)"/>
                </linearGradient>
            </defs>
            <ellipse cx="24" cy="58" rx="8.5" ry="2.8" fill="#1d2b33" opacity="0.32"/>
            <path d="M24 58C20.5 49.5 5 38 5 22.5a19 19 0 0 1 38 0C43 38 27.5 49.5 24 58Z" fill="url(#map-pin-${tone})" stroke="#fffaf0" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M9.2 25.5C7.7 14.5 15 6.6 24.5 6.8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="0.6"/>
            <circle cx="24" cy="22.5" r="14.2" fill="var(--pin-well)"/>
            <circle cx="24" cy="22.5" r="14.2" fill="none" stroke="#000" stroke-opacity="0.16" stroke-width="1.2"/>
            <svg x="10" y="8.5" width="28" height="28" viewBox="0 0 28 28">${ICONS[icon]}</svg>
        </svg>
        <span class="map-pin__far" hidden></span>`,
    iconSize: [PIN_W, PIN_H],
    iconAnchor: TIP,
    popupAnchor: [0, -54],
});

export const pinPopup = ({ title, label, note }) => {
    const kind = [title && label, note].filter(Boolean).map(escapeHtml).join(' · ');
    return `<b>${escapeHtml(title || label)}</b>${kind ? `<br/><small>${kind}</small>` : ''}`;
};

/** Writes the distance on the badge (none: hides it) and into the name read aloud. */
export const setPinDistance = (marker, { title, label }, meters) => {
    const el = marker.getElement();
    if (!el) return;
    const text = formatDistance(meters);
    const badge = el.querySelector('.map-pin__far');
    if (badge.textContent !== text) badge.textContent = text;
    badge.hidden = !text;
    el.setAttribute('aria-label', [label, title, text && `cách ${text}`].filter(Boolean).join(', '));
};

/* ---------- the player ---------- */

const ME = 132; // the radar, in px; the avatar sits exactly on the position

export const createPlayerIcon = (user) => {
    const name = user?.full_name || 'Bạn';
    return L.divIcon({
        className: 'map-me',
        html: `
            <span class="map-me__radar"></span><span class="map-me__wave"></span><span class="map-me__wave"></span>
            <svg class="map-me__cone" viewBox="-66 -66 132 132" aria-hidden="true">
                <defs><radialGradient id="map-me-cone" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="64">
                    <stop offset="0.25" stop-color="var(--radar-deep)" stop-opacity="0.85"/><stop offset="1" stop-color="var(--radar)" stop-opacity="0"/>
                </radialGradient></defs>
                <path d="M-9.1 -17.8 -29.1 -57A64 64 0 0 1 29.1 -57L9.1 -17.8Z" fill="url(#map-me-cone)"/>
                <path d="M0 -37 8.5 -24.5Q0 -28 -8.5 -24.5Z" fill="var(--radar-deep)" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
            </svg>
            <span class="map-me__face"><img src="${escapeHtml(getSafeAvatarSrc(user?.avatar_url, name))}" alt="" data-fallback="${escapeHtml(createInitialAvatarDataUrl(name))}"
                onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;delete this.dataset.fallback}"/></span>
            <span class="map-me__name">Bạn</span>`,
        iconSize: [ME, ME],
        iconAnchor: [ME / 2, ME / 2],
        popupAnchor: [0, -24],
    });
};

/** Turns the cone to `heading` (degrees from north); null hides it, as the direction is not known. */
export const setPlayerHeading = (marker, heading) => {
    const cone = marker?.getElement()?.querySelector('.map-me__cone');
    if (!cone) return;
    const known = Number.isFinite(heading);
    cone.classList.toggle('is-known', known);
    if (known) cone.style.transform = `rotate(${heading.toFixed(1)}deg)`;
};
