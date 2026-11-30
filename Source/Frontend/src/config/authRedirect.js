// URL chuyển hướng sau khi xác thực OAuth
const PRODUCTION_AUTH_REDIRECT_URL = process.env.REACT_APP_AUTH_REDIRECT_URL || '';

const isLocalHost = (hostname) => (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.startsWith('10.') ||
    hostname.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)
);

export const getAuthRedirectUrl = () => {
    const { protocol, hostname, origin } = window.location;

    // Môi trường phát triển local: dùng URL hiện tại
    if (isLocalHost(hostname)) {
        return origin;
    }

    // Môi trường production: dùng URL từ biến môi trường
    if (PRODUCTION_AUTH_REDIRECT_URL) {
        return PRODUCTION_AUTH_REDIRECT_URL;
    }

    // Fallback: dùng origin hiện tại
    return origin;
};
