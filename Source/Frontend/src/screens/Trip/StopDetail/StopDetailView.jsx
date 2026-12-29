// Place details opened from the trip map: hero photo, an "explorer's journal"
// card with game icons, a 3D mini map of the real streets around the place,
// and a check-in / tasks action plinth. The look follows the age theme
// (body[data-age-theme]); see StopDetailView.css.
import React from 'react';
import { ArrowLeft, MapPin, CheckCircle2, Star } from 'lucide-react';
import ThemeBackdrop from '../../../components/ThemeBackdrop/ThemeBackdrop';
import PlaceDiorama from '../../../components/PlaceDiorama/PlaceDiorama';
import { STOP_KINDS, stopKind } from '../../../components/CityDiorama/stopKinds';
import { useAgeTheme } from '../../../theme/ageThemes';
import { CompassIcon, PocketWatchIcon, CoinTicketIcon, MapPinIcon, SealIcon, ScrollMapIcon } from './GameIcons';
import './StopDetailView.css';

const COPY = {
    jungle: { journal: 'Sổ tay khám phá', map: 'Bản đồ thám hiểm' },
    kids: { journal: 'Thẻ khám phá', map: 'Bản đồ tí hon' },
    teen: { journal: 'Hồ sơ địa điểm', map: 'Bản đồ 3D' },
    adult: { journal: 'Ghi chép hành trình', map: 'Bản đồ khu vực' },
    senior: { journal: 'Thông tin địa điểm', map: 'Bản đồ' },
};

const hhmm = (t) => (t ? String(t).substring(0, 5) : '?');
const money = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;

const StopDetailView = ({
    stop, coverUrl, coverCredit, isCoverLoading, onCoverError,
    isCheckedIn, canCheckin, checkinLoading, onBack, onCheckin, onOpenTasks, userLocation,
}) => {
    const [theme] = useAgeTheme();
    const copy = COPY[theme] || COPY.jungle;
    const kind = STOP_KINDS[stopKind(stop)];
    const iconSize = theme === 'senior' ? 46 : 40;

    const facts = [
        { key: 'kind', Icon: CompassIcon, label: 'Loại hình', value: stop.category_name || kind?.label },
        (stop.open_time || stop.close_time) && {
            key: 'hours', Icon: PocketWatchIcon, label: 'Mở cửa', value: `${hhmm(stop.open_time)} – ${hhmm(stop.close_time)}`,
        },
        stop.min_price != null && {
            key: 'price',
            Icon: CoinTicketIcon,
            label: 'Giá vé',
            value: Number(stop.min_price) === 0 && !(Number(stop.max_price) > 0)
                ? 'Miễn phí'
                : `${money(stop.min_price)}${Number(stop.max_price) > Number(stop.min_price) ? ` – ${money(stop.max_price)}` : ''}`,
            free: Number(stop.min_price) === 0 && !(Number(stop.max_price) > 0),
        },
        stop.address && { key: 'addr', Icon: MapPinIcon, label: 'Địa chỉ', value: stop.address, wide: true },
    ].filter((f) => f && f.value);

    const checkinState = isCheckedIn ? 'done' : canCheckin ? 'ready' : 'locked';

    return (
        <div className="sdv" data-state={checkinState}>
            <ThemeBackdrop className="page-backdrop" />
            <div className="sdv-scroll">
                {/* ---------- hero ---------- */}
                <header className="sdv-hero">
                    <div className="sdv-hero__frame">
                        {coverUrl ? (
                            <img className="sdv-hero__img" src={coverUrl} alt={stop.location_name} onError={onCoverError} />
                        ) : (
                            <div className="sdv-hero__empty">
                                <MapPin size={34} />
                                <span>{isCoverLoading ? 'Đang tìm ảnh địa điểm…' : 'Địa điểm chưa có ảnh'}</span>
                            </div>
                        )}
                        {coverCredit && (
                            <a className="sdv-hero__credit" href={coverCredit.href} target="_blank" rel="noreferrer">{coverCredit.text}</a>
                        )}
                        {isCheckedIn && (
                            <div className="sdv-hero__stamp" aria-label="Đã check-in">
                                <CheckCircle2 size={16} strokeWidth={3} /> Đã check-in
                            </div>
                        )}
                    </div>
                    <button type="button" className="sdv-back" onClick={onBack} aria-label="Quay lại">
                        <ArrowLeft size={theme === 'senior' ? 26 : 22} strokeWidth={3} />
                        {theme === 'senior' && <span>Quay lại</span>}
                    </button>
                </header>

                {/* ---------- journal card ---------- */}
                <section className="sdv-card">
                    <div className="sdv-card__ribbon"><span>{copy.journal}</span></div>
                    <div className="sdv-card__head">
                        <h1 className="sdv-title" data-text={stop.location_name}>{stop.location_name}</h1>
                        {stop.score != null && (
                            <span className="sdv-rating">
                                <Star size={14} fill="currentColor" strokeWidth={0} /> {Number(stop.score).toFixed(1)}
                            </span>
                        )}
                    </div>
                    {stop.description && <p className="sdv-desc">{stop.description}</p>}
                    <ul className="sdv-facts">
                        {facts.map(({ key, Icon, label, value, wide, free }) => (
                            <li key={key} className={`sdv-fact ${wide ? 'sdv-fact--wide' : ''} ${free ? 'is-free' : ''}`}>
                                <span className="sdv-fact__icon"><Icon size={iconSize} /></span>
                                <span className="sdv-fact__text">
                                    <span className="sdv-fact__label">{label}</span>
                                    <b className="sdv-fact__value">{value}</b>
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* ---------- 3D mini map ---------- */}
                <section className="sdv-map">
                    <h2 className="sdv-map__title"><span>{copy.map}</span></h2>
                    <div className="sdv-map__frame">
                        <div className="sdv-map__inner">
                            <PlaceDiorama stop={stop} userLocation={userLocation} theme={theme} />
                        </div>
                    </div>
                </section>
            </div>

            {/* ---------- action plinth ---------- */}
            <footer className="sdv-actions">
                <div className="sdv-actions__plinth">
                    <button
                        type="button"
                        className={`sdv-btn sdv-btn--checkin is-${checkinState}`}
                        onClick={checkinState === 'ready' ? onCheckin : undefined}
                        disabled={checkinState !== 'ready' || checkinLoading}
                        aria-busy={checkinLoading || undefined}
                    >
                        <span className="sdv-btn__icon"><SealIcon size={theme === 'senior' ? 34 : 30} done={isCheckedIn} /></span>
                        <span className="sdv-btn__label">
                            {isCheckedIn ? 'Đã check-in' : checkinLoading ? 'Đang check-in…' : canCheckin ? 'Xác nhận Check-in' : 'Chưa thể check-in'}
                        </span>
                    </button>
                    <button type="button" className="sdv-btn sdv-btn--tasks" onClick={onOpenTasks}>
                        <span className="sdv-btn__icon"><ScrollMapIcon size={theme === 'senior' ? 34 : 30} /></span>
                        <span className="sdv-btn__label">Nhiệm vụ địa điểm</span>
                    </button>
                </div>
            </footer>
        </div>
    );
};

export default StopDetailView;
