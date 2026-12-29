// src/components/MainTabs/FriendsScreen.jsx
import React, { useState } from 'react';
import SocialFeedScreen from '../SocialFeedScreen';
import FindCompanionsScreen from '../FindCompanionsScreen';
import ChatScreen from '../ChatScreen';
import './FriendsScreen.css';

const FriendsScreen = ({
    userInfo,
    onRequireLogin,
    setActiveTab
}) => {
    const [friendsTab, setFriendsTab] = useState('feed'); // 'feed', 'matching', 'chat'

    return (
        <div className="friends-screen-wrapper" style={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Internal sub-navigation tabs */}
            <div className="friends-sub-tabs" style={{ display: 'flex', flexShrink: 0, borderBottom: 'var(--ui-bw) solid var(--game-border-color)', background: 'var(--st-surface)', padding: '8px 16px', gap: '8px', zIndex: 10 }}>
                <button 
                    onClick={() => setFriendsTab('feed')}
                    style={{
                        flex: 1,
                        padding: '8px',
                        fontWeight: 'bold',
                        fontSize: '12px',
                        border: 'var(--ui-bw) solid var(--game-border-color)',
                        borderRadius: '12px',
                        background: friendsTab === 'feed' ? 'var(--game-yellow)' : 'var(--st-surface)',
                        color: friendsTab === 'feed' ? 'var(--ui-on-accent)' : 'var(--st-text)',
                        cursor: 'pointer',
                        boxShadow: friendsTab === 'feed' ? 'none' : 'var(--ui-lip)',
                        transform: friendsTab === 'feed' ? 'translateY(3px)' : 'none'
                    }}
                >
                    Bản Tin
                </button>
                <button 
                    onClick={() => setFriendsTab('matching')}
                    style={{
                        flex: 1,
                        padding: '8px',
                        fontWeight: 'bold',
                        fontSize: '12px',
                        border: 'var(--ui-bw) solid var(--game-border-color)',
                        borderRadius: '12px',
                        background: friendsTab === 'matching' ? 'var(--game-yellow)' : 'var(--st-surface)',
                        color: friendsTab === 'matching' ? 'var(--ui-on-accent)' : 'var(--st-text)',
                        cursor: 'pointer',
                        boxShadow: friendsTab === 'matching' ? 'none' : 'var(--ui-lip)',
                        transform: friendsTab === 'matching' ? 'translateY(3px)' : 'none'
                    }}
                >
                    Ghép Đôi
                </button>
                <button 
                    onClick={() => setFriendsTab('chat')}
                    style={{
                        flex: 1,
                        padding: '8px',
                        fontWeight: 'bold',
                        fontSize: '12px',
                        border: 'var(--ui-bw) solid var(--game-border-color)',
                        borderRadius: '12px',
                        background: friendsTab === 'chat' ? 'var(--game-yellow)' : 'var(--st-surface)',
                        color: friendsTab === 'chat' ? 'var(--ui-on-accent)' : 'var(--st-text)',
                        cursor: 'pointer',
                        boxShadow: friendsTab === 'chat' ? 'none' : 'var(--ui-lip)',
                        transform: friendsTab === 'chat' ? 'translateY(3px)' : 'none'
                    }}
                >
                    Trò Chuyện
                </button>
            </div>

            <div className="friends-screen-content" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                <div style={{ display: friendsTab === 'feed' ? 'block' : 'none', height: '100%' }}>
                    <SocialFeedScreen 
                        user={userInfo} 
                        onRequireLogin={onRequireLogin} 
                        onOpenProfile={() => setActiveTab('profile')} 
                    />
                </div>
                <div style={{ display: friendsTab === 'matching' ? 'block' : 'none', height: '100%' }}>
                    <FindCompanionsScreen 
                        user={userInfo} 
                        onRequireLogin={onRequireLogin} 
                    />
                </div>
                <div style={{ display: friendsTab === 'chat' ? 'block' : 'none', height: '100%' }}>
                    <ChatScreen 
                        user={userInfo} 
                        onRequireLogin={onRequireLogin} 
                    />
                </div>
            </div>
        </div>
    );
};

export default FriendsScreen;
