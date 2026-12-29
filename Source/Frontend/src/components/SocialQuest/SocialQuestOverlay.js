import React from 'react';
import { useSocialQuest } from './SocialQuestProvider';
import { Users, Clock, MapPin, Trophy, Sparkles } from 'lucide-react';

const SocialQuestOverlay = () => {
    const { 
        questState, currentQuest, questMessage, rendezvous, 
        acceptQuest, rejectQuest, interact, resetQuest 
    } = useSocialQuest();

    if (questState === 'IDLE') return null;

    return (
        <div style={overlayStyle}>
            <div style={modalStyle}>
                
                {/* TRẠNG THÁI 1: CHƯA XÁC NHẬN */}
                {questState === 'MATCHING' && (
                    <>
                        <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--ui-warm-ink)', marginBottom: '16px' }}><Users size={48} /></div>
                        <h2 style={{color: 'var(--ui-warm-ink)'}}>{currentQuest?.title}</h2>
                        <p>{questMessage}</p>
                        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                            <button onClick={rejectQuest} style={btnStyle('bad')}>Từ chối</button>
                            <button onClick={acceptQuest} style={btnStyle('good')}>Tham gia ngay</button>
                        </div>
                    </>
                )}

                {/* TRẠNG THÁI 2: ĐÃ XÁC NHẬN - CHỜ ĐỐI PHƯƠNG */}
                {questState === 'WAITING' && (
                    <>
                        <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--ui-warm-ink)', marginBottom: '16px' }}><Clock size={48} /></div>
                        <h2 style={{color: 'var(--ui-warm-ink)'}}>Đang kết nối...</h2>
                        <p>{questMessage}</p>
                    </>
                )}

                {/* TRẠNG THÁI 3: TRONG NHIỆM VỤ - TÌM NHAU */}
                {questState === 'IN_QUEST' && (
                    <>
                        <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--ui-info-ink)', marginBottom: '16px' }}><MapPin size={48} /></div>
                        <h2 style={{color: 'var(--ui-info-ink)'}}>Điểm Hẹn Lữ Khách</h2>
                        
                        {/* Thông báo từ Server (sẽ đổi màu đỏ nếu bị báo đứng xa) */}
                        <p style={{color: questMessage.includes('cách nhau') ? 'var(--ui-bad-ink)' : 'var(--st-text-muted)', fontWeight: 'bold'}}>
                            {questMessage}
                        </p>
                        
                        {rendezvous && (
                            <div style={rendezvousBoxStyle}>
                                <strong>Tọa độ điểm hẹn:</strong><br/>
                                Lat: {rendezvous.lat.toFixed(5)}<br/>
                                Lng: {rendezvous.lng.toFixed(5)}
                            </div>
                        )}
                        
                        <p style={{fontSize: '13px', color: 'var(--st-text-muted)'}}>
                            Hãy di chuyển đến gần nhau. Khi cả hai đã nhìn thấy nhau, hãy bấm nút dưới đây để hệ thống quét GPS xác thực!
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '20px', width: '100%' }}>
                            <button onClick={interact} style={{ ...btnStyle('violet', '100%'), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                <Users size={16} /> Đã gặp nhau - Quét GPS!
                            </button>
                            
                            <button onClick={rejectQuest} style={{...btnStyle('bad', '100%'), padding: '8px'}}>
                                Hủy nhiệm vụ (Bỏ cuộc)
                            </button>
                        </div>
                    </>
                )}

                {/* TRẠNG THÁI 4: THÀNH CÔNG */}
                {questState === 'SUCCESS' && (
                    <>
                        <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--ui-accent-ink)', marginBottom: '16px' }}><Trophy size={48} /></div>
                        <h2 style={{color: 'var(--ui-accent-ink)'}}>Tuyệt Vời!</h2>
                        <p>{questMessage}</p>
                        <div style={{background: 'var(--ui-good-soft)', padding: '10px', borderRadius: '10px', margin: '15px 0', border: '1px solid var(--ui-good)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'}}>
                            <Sparkles size={18} style={{ color: 'var(--ui-good-ink)' }} />
                            <span style={{color: 'var(--ui-good-ink)', fontWeight: 'bold', fontSize: '18px'}}>+50 EXP</span>
                        </div>
                        <button onClick={resetQuest} style={btnStyle('accent', '100%')}>
                            Nhận Thưởng & Đóng
                        </button>
                    </>
                )}
                
            </div>
        </div>
    );
};

// --- CSS Inline ---
const overlayStyle = {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'var(--ui-scrim)', zIndex: 9999,
    display: 'flex', justifyContent: 'center', alignItems: 'center'
};
const modalStyle = {
    background: 'var(--ui-card)', color: 'var(--st-text)', padding: '30px', borderRadius: '20px',
    width: '85%', maxWidth: '400px', textAlign: 'center', boxShadow: '0 10px 40px rgba(0,0,0,0.6)',
    border: 'var(--ui-bw) solid var(--game-border-color)'
};
const btnStyle = (hue, width = 'auto') => ({
    padding: '14px', background: `var(--ui-${hue})`, color: `var(--ui-on-${hue})`, border: 'none', 
    borderRadius: '12px', fontWeight: 'bold', fontSize: '15px', 
    flex: 1, width: width, cursor: 'pointer', transition: '0.2s'
});
const rendezvousBoxStyle = {
    background: 'var(--st-surface-muted)', padding: '12px', borderRadius: '10px', 
    fontSize: '14px', margin: '15px 0', textAlign: 'left',
    borderLeft: '4px solid var(--ui-info)', color: 'var(--ui-info-ink)'
};

export default SocialQuestOverlay;