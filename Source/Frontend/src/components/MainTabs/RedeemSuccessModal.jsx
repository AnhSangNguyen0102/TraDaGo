// src/components/MainTabs/RedeemSuccessModal.jsx
import React from 'react';
import { Sparkles } from 'lucide-react';

const RedeemSuccessModal = ({ redeemedVoucherInfo, onClose }) => {
    return (
        <div className="quest-modal-overlay">
            <div className="quest-modal-content" style={{ textAlign: 'center', maxWidth: '400px' }}>
                <div className="quest-modal-header">
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Sparkles size={20} style={{ color: 'var(--ui-accent-ink)' }} /> Đổi voucher thành công!
                    </h3>
                    <button className="quest-close-btn" onClick={onClose}>✕</button>
                </div>
                <div className="quest-modal-body" style={{ padding: '20px' }}>
                    <div style={{ fontSize: '50px', marginBottom: '15px' }}>🎉</div>
                    <h4 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--st-text)', marginBottom: '10px' }}>
                        {redeemedVoucherInfo.brand}
                    </h4>
                    <p style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--ui-good-ink)', marginBottom: '15px' }}>
                        {redeemedVoucherInfo.title}
                    </p>
                    <p style={{ fontSize: '13px', color: 'var(--st-text-muted)', marginBottom: '10px' }}>
                        Mã ưu đãi của bạn là:
                    </p>
                    <div style={{
                        background: 'var(--ui-accent)',
                        border: 'var(--ui-bw) solid var(--game-border-color)',
                        borderRadius: '12px',
                        padding: '10px 20px',
                        fontSize: '20px',
                        fontWeight: '900',
                        color: 'var(--ui-on-accent)',
                        letterSpacing: '1px',
                        display: 'inline-block',
                        marginBottom: '20px',
                        boxShadow: 'var(--ui-lip)'
                    }}>
                        {redeemedVoucherInfo.code}
                    </div>
                    <p style={{ fontSize: '11px', color: 'var(--st-text-muted)' }}>
                        *Vui lòng chụp màn hình hoặc sao chép mã trên để sử dụng trực tiếp tại cửa hàng.
                    </p>
                    <button 
                        className="quest-close-success-btn"
                        onClick={onClose}
                        style={{ width: '100%', marginTop: '15px' }}
                    >
                        Tuyệt vời!
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RedeemSuccessModal;
