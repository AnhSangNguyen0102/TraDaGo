import { supabase } from '../lib/supabase';
import { getOAuthErrorMessage, signInWithGoogle } from './googleAuth';

jest.mock('../lib/supabase', () => ({
    supabaseUrl: 'https://project.supabase.co',
    supabaseAnonKey: 'anon',
    supabase: { auth: { signInWithOAuth: jest.fn() } },
}));

const originalFetch = global.fetch;

beforeEach(() => {
    supabase.auth.signInWithOAuth.mockReset().mockResolvedValue({ data: {}, error: null });
    jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
});

test('stays in the app when Supabase is unreachable', async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(signInWithGoogle()).rejects.toThrow('Không kết nối được máy chủ đăng nhập');
    expect(supabase.auth.signInWithOAuth).not.toHaveBeenCalled();
});

test('stays in the app when the Google provider is disabled', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ external: { google: false } }) });
    await expect(signInWithGoogle()).rejects.toThrow('chưa được bật');
    expect(supabase.auth.signInWithOAuth).not.toHaveBeenCalled();
});

test('starts the Google redirect when the provider is enabled', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ external: { google: true } }) });
    await signInWithGoogle();
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: { redirectTo: window.location.origin, skipBrowserRedirect: false },
    });
});

test('describes callback errors only when there is one', () => {
    expect(getOAuthErrorMessage({ access_token: 'x' })).toBe('');
    expect(getOAuthErrorMessage({ error: 'access_denied' })).toMatch('hủy');
    expect(getOAuthErrorMessage({ error: 'access_denied', error_code: 'otp_expired' })).toMatch('Liên kết');
    expect(getOAuthErrorMessage({ error: 'server_error' })).toMatch('thất bại');
});
