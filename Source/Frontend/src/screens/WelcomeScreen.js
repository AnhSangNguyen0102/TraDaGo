import React from 'react';
import './WelcomeScreen.css';
import { CornerVine } from '../components/Jungle/JungleArt';
import ThemeBackdrop from '../components/ThemeBackdrop/ThemeBackdrop';
import ThemeSettingsButton from '../components/ThemeSettings/ThemeSettingsButton';

const WelcomeScreen = ({ onSignIn, onCreateAccount, onSkip }) => {
    return (
        <div className="welcome-container">
            <ThemeBackdrop className="welcome-backdrop" idPrefix="wl" />

            <div className="welcome-top-actions">
                <ThemeSettingsButton className="welcome-theme-btn" />
                <button className="skip-btn" onClick={onSkip}>
                    Bỏ qua
                </button>
            </div>

            {/* Hanging wooden sign with the character */}
            <div className="sign-hanger">
                <div className="sign-rope" />
                <div className="wood-sign">
                    <CornerVine className="sign-vine vine-left" />
                    <CornerVine className="sign-vine vine-right" />
                    <div className="wood-sign-inner">
                        <div className="character-avatar-wrapper">
                            <img
                                src="https://api.dicebear.com/7.x/adventurer/svg?seed=tan-thu-viet-nam"
                                alt="Nhân vật"
                                className="lobby-mascot-img"
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = 'https://api.dicebear.com/7.x/adventurer/svg?seed=smart-tourism';
                                }}
                            />
                            <div className="level-badge-float">LV.1</div>
                        </div>
                        <div className="character-stats-row">
                            <span className="stat-pill">Tân thủ</span>
                            <span className="stat-pill">0 EXP</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Parchment scroll */}
            <div className="scroll-panel">
                <div className="scroll-body">
                    <h1 className="title-line title-gold">VIỄN CHINH</h1>
                    <h1 className="title-line title-blue">
                        VIỆT NAM
                        <svg className="sparkle-icon" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" fill="#ffd32d" stroke="#4e342e" strokeWidth="2" strokeLinejoin="round" />
                        </svg>
                    </h1>
                    <p className="sub-text">
                        Chào mừng bạn đến với chuyến phiêu lưu kỳ thú! Hãy vượt qua các thử thách GPS, quét mã QR và săn tìm kho báu ẩn giấu để thăng cấp nhé!
                    </p>
                </div>
            </div>

            <div className="btn-group">
                <button className="game-btn game-btn-orange" onClick={onSignIn}>
                    BẮT ĐẦU CHƠI
                </button>
                <button className="game-btn game-btn-yellow" onClick={onCreateAccount}>
                    TẠO TÀI KHOẢN
                    <span className="btn-sparkle" aria-hidden="true">✦</span>
                </button>
            </div>
        </div>
    );
};

export default WelcomeScreen;
