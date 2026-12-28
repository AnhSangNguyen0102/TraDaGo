import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { supabase, supabaseUrl, supabaseAnonKey } from '../lib/supabase';
import { getAuthRedirectUrl } from '../config/authRedirect';

const NATIVE_REDIRECT_URL = 'smarttourism://callback';
const SETTINGS_TIMEOUT_MS = 10000;

// signInWithOAuth leaves the app without checking anything, so a paused Supabase project or a
// disabled provider would strand the user on a browser/JSON error page. Check first.
const assertGoogleAvailable = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SETTINGS_TIMEOUT_MS);
    let settings;
    try {
        const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
            headers: { apikey: supabaseAnonKey },
            signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        settings = await res.json();
    } catch (error) {
        console.error('Không kết nối được Supabase Auth:', error);
        throw new Error('Không kết nối được máy chủ đăng nhập. Vui lòng kiểm tra mạng hoặc thử lại sau.');
    } finally {
        clearTimeout(timer);
    }
    if (!settings?.external?.google) {
        throw new Error('Đăng nhập Google hiện chưa được bật. Vui lòng đăng nhập bằng email.');
    }
};

export const signInWithGoogle = async () => {
    await assertGoogleAvailable();

    const isNative = Capacitor.isNativePlatform();
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: isNative ? NATIVE_REDIRECT_URL : getAuthRedirectUrl(),
            skipBrowserRedirect: isNative,
        },
    });
    if (error) throw error;

    if (isNative && data?.url) {
        await Browser.open({ url: data.url });
    }
};

export const getOAuthErrorMessage = (params) => {
    if (!params?.error) return '';
    // Expired email-confirmation links come back through the same URL.
    if (params.error_code === 'otp_expired') return 'Liên kết đã hết hạn hoặc không hợp lệ.';
    return params.error === 'access_denied'
        ? 'Bạn đã hủy hoặc chưa cấp quyền đăng nhập bằng Google.'
        : 'Đăng nhập Google thất bại. Vui lòng thử lại.';
};
