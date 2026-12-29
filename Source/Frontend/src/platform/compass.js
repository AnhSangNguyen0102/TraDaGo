// Which way the phone points, in degrees clockwise from north.

const RAD = Math.PI / 180;

/**
 * Heading of one orientation event, or null when the event has no fixed north.
 * `turn` = how far the screen itself is rotated (landscape).
 */
export const headingFrom = (event, turn = 0) => {
    let heading = null;
    if (Number.isFinite(event?.webkitCompassHeading)) {
        heading = event.webkitCompassHeading; // iOS works it out itself
    } else if (event?.absolute && Number.isFinite(event.alpha)) {
        const a = event.alpha * RAD;
        const b = (event.beta || 0) * RAD;
        const g = (event.gamma || 0) * RAD;
        // Lying flat, the top edge points the way; held upright, the back of the phone does.
        // The sum of both directions works for everything in between.
        const east = -Math.sin(a) * Math.cos(b) - Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g);
        const north = Math.cos(a) * Math.cos(b) - Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g);
        heading = Math.atan2(east, north) / RAD;
    }
    return heading === null ? null : (((heading + turn) % 360) + 360) % 360;
};

/** Shortest way round from one angle to another, -180..180. */
export const turnBetween = (from, to) => ((((to - from) % 360) + 540) % 360) - 180;

/**
 * Calls back with a smoothed heading whenever the phone turns; returns a stop function.
 * The angle runs on past 360 instead of jumping back to 0, so it can drive a CSS transition.
 */
export const watchCompass = (onHeading) => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return () => {};
    const type = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    let shown = null;
    let latest = null;
    let frame = 0;
    const show = () => {
        frame = 0;
        const step = shown === null ? 0 : turnBetween(shown, latest);
        if (shown !== null && Math.abs(step) < 1.5) return;
        shown = shown === null ? latest : shown + step * 0.35;
        onHeading(shown);
    };
    const read = (event) => {
        const heading = headingFrom(event, window.screen?.orientation?.angle ?? window.orientation ?? 0);
        if (heading === null) return;
        latest = heading;
        if (!frame) frame = window.requestAnimationFrame(show);
    };
    window.addEventListener(type, read);
    return () => {
        window.removeEventListener(type, read);
        if (frame) window.cancelAnimationFrame(frame);
    };
};

/** iOS asks before sharing the compass, and only in answer to a tap. Resolves to true when it may be read. */
export const requestCompassPermission = async () => {
    const ask = typeof window !== 'undefined' && window.DeviceOrientationEvent?.requestPermission;
    if (!ask) return true;
    try {
        return (await ask.call(window.DeviceOrientationEvent)) === 'granted';
    } catch {
        return false;
    }
};
