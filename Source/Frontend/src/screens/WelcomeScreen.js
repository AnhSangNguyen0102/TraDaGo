import React from 'react';
import { Compass } from 'lucide-react';
import './WelcomeScreen.css';
import MascotFigure from '../components/Mascot/MascotArt';
import { CornerVine } from '../components/Jungle/JungleArt';
import ThemeBackdrop from '../components/ThemeBackdrop/ThemeBackdrop';
import ThemeSettingsButton from '../components/ThemeSettings/ThemeSettingsButton';
import { useAgeTheme } from '../theme/ageThemes';
import { BrassCorners, HangingRope, InkScene, PaperFrame, WaxSeal } from './WelcomeInkArt';
import { GoldCoin, KidsScene } from './WelcomeKidsArt';
import { EmbossedDish, JungleScene, KnotRope } from './WelcomeJungleArt';
import { GoldMedal, TeenScene } from './WelcomeTeenArt';

// Themes with their own welcome landscape; the others use the shared backdrop.
const SCENES = { adult: InkScene, kids: KidsScene, jungle: JungleScene, teen: TeenScene };
const ROPES = { adult: HangingRope, jungle: KnotRope };
const MEDALLIONS = { kids: GoldCoin, jungle: EmbossedDish, teen: GoldMedal };

const Sparkle = () => (
    <svg className="sparkle-icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" fill="#ffd32d" stroke="#4e342e" strokeWidth="2" strokeLinejoin="round" />
    </svg>
);

const WelcomeScreen = ({ onStart, onCreateAccount, onSignIn }) => {
    const [theme] = useAgeTheme();
    const Scene = SCENES[theme];
    const Rope = ROPES[theme];
    const Medallion = MEDALLIONS[theme];
    const jungle = theme === 'jungle';
    // brass-cornered sign and paper scroll on wooden rods
    const crafted = jungle || theme === 'adult';

    return (
        <div className="welcome-container">
            {Scene ? <Scene /> : <ThemeBackdrop className="welcome-backdrop" idPrefix="wl" />}

            <div className="welcome-top-actions">
                <ThemeSettingsButton className="welcome-theme-btn" />
            </div>

            {/* Hanging wooden sign with the character */}
            <div className="sign-hanger">
                {Rope ? <Rope /> : <div className="sign-rope" />}
                <div className="wood-sign">
                    <CornerVine className="sign-vine vine-left" />
                    <CornerVine className="sign-vine vine-right" />
                    {crafted && <BrassCorners />}
                    <div className="wood-sign-inner">
                        {theme === 'adult' && <PaperFrame />}
                        <div className="character-avatar-wrapper">
                            {Medallion && <Medallion />}
                            <MascotFigure portrait title="Bé cá TraDaGo" className="lobby-mascot-img" />
                            <div className="level-badge-float">
                                {(crafted || theme === 'teen') && <WaxSeal />}
                                <span>LV.1</span>
                            </div>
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
                    {crafted && (
                        <>
                            <div className="ink-paper" aria-hidden="true" />
                            <PaperFrame leaves={jungle} />
                            <span className="ink-rod ink-rod-left" aria-hidden="true" />
                            <span className="ink-rod ink-rod-right" aria-hidden="true" />
                        </>
                    )}
                    <h1 className="title-line title-gold" data-text="VIỄN CHINH" aria-label="VIỄN CHINH">VIỄN CHINH</h1>
                    <h1 className="title-line title-blue">
                        <Sparkle />
                        <span className="title-text" data-text="VIỆT NAM">VIỆT NAM</span>
                        <Sparkle />
                    </h1>
                    <p className="sub-text">
                        Chào mừng đến với chuyến phiêu lưu! Vượt thử thách GPS, quét mã QR và săn kho báu để thăng cấp nhé!
                    </p>
                </div>
            </div>

            <div className="btn-group">
                <button className="game-btn game-btn-orange" onClick={onStart}>
                    <Compass className="btn-icon" size={22} aria-hidden="true" />
                    BẮT ĐẦU CHƠI
                </button>
                <button className="game-btn game-btn-yellow" onClick={onCreateAccount}>
                    TẠO TÀI KHOẢN
                    <span className="btn-sparkle" aria-hidden="true">✦</span>
                </button>
                <button className="welcome-login" onClick={onSignIn}>
                    Đã có tài khoản? <span>Đăng nhập</span>
                </button>
            </div>
        </div>
    );
};

export default WelcomeScreen;
