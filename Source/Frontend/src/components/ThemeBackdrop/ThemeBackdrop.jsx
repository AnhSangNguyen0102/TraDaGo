// The landscape of the active age theme, shared by the welcome screen and, under a veil
// that keeps cards readable, by every other page. Senior ("Dễ nhìn") has a plain page.
// Only the active scene is mounted. aria-hidden, ignores pointer events.
import React, { memo } from 'react';
import { useAgeTheme } from '../../theme/ageThemes';
import { InkScene } from '../../screens/WelcomeInkArt';
import { JungleScene } from '../../screens/WelcomeJungleArt';
import { KidsScene } from '../../screens/WelcomeKidsArt';
import { TeenScene } from '../../screens/WelcomeTeenArt';

const SCENES = { adult: InkScene, kids: KidsScene, jungle: JungleScene, teen: TeenScene };

const ThemeBackdrop = ({ className = '' }) => {
    const [theme] = useAgeTheme();
    const Scene = SCENES[theme];
    if (!Scene) return null;
    return <div className={`theme-backdrop ${className}`} aria-hidden="true"><Scene /></div>;
};

export default memo(ThemeBackdrop);
