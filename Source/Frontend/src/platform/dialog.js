import { Capacitor } from '@capacitor/core';
import { Dialog } from '@capacitor/dialog';

const showCustomDialog = (title, message, isConfirm, options = {}) => {
    return new Promise((resolve) => {
        if (typeof document === 'undefined') {
            resolve(isConfirm ? false : undefined);
            return;
        }

        const {
            okButtonTitle = 'Đồng ý',
            cancelButtonTitle = 'Hủy',
            buttonTitle = 'Đóng',
        } = options;

        // Overlay element
        const overlay = document.createElement('div');
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100vw';
        overlay.style.height = '100vh';
        overlay.style.backgroundColor = 'var(--ui-scrim)';
        overlay.style.backdropFilter = 'blur(4px)';
        overlay.style.display = 'flex';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        overlay.style.zIndex = '999999';
        overlay.style.fontFamily = 'var(--ui-font)';

        // Modal container
        const container = document.createElement('div');
        container.style.background = 'var(--ui-card)';
        container.style.border = 'var(--ui-bw) solid var(--game-border-color)';
        container.style.boxShadow = 'var(--ui-lip-lg)';
        container.style.padding = '24px';
        container.style.width = '90%';
        container.style.maxWidth = '420px';
        container.style.borderRadius = 'var(--ui-radius-lg)';
        container.style.transform = 'translateY(10px)';
        container.style.transition = 'transform 0.15s ease-out';
        
        // Title
        const titleEl = document.createElement('h3');
        titleEl.textContent = title;
        titleEl.style.margin = '0 0 16px 0';
        titleEl.style.fontSize = '20px';
        titleEl.style.fontWeight = '800';
        titleEl.style.color = 'var(--ui-title)';
        titleEl.style.borderBottom = '1px solid var(--st-border)';
        titleEl.style.paddingBottom = '8px';
        titleEl.style.fontFamily = 'var(--ui-font-head)';
        container.appendChild(titleEl);

        // Message
        const messageEl = document.createElement('p');
        messageEl.textContent = message;
        messageEl.style.margin = '0 0 24px 0';
        messageEl.style.fontSize = '15px';
        messageEl.style.lineHeight = '1.6';
        messageEl.style.color = 'var(--st-text)';
        messageEl.style.fontWeight = '500';
        container.appendChild(messageEl);

        // Buttons container
        const buttonsContainer = document.createElement('div');
        buttonsContainer.style.display = 'flex';
        buttonsContainer.style.justifyContent = 'flex-end';
        buttonsContainer.style.gap = '12px';

        const createButton = (text, isPrimary, onClick) => {
            const btn = document.createElement('button');
            btn.textContent = text;
            btn.style.padding = '10px 20px';
            btn.style.fontSize = '14px';
            btn.style.fontWeight = '800';
            btn.style.border = 'var(--ui-bw) solid var(--game-border-color)';
            btn.style.borderRadius = 'var(--ui-radius-sm)';
            btn.style.boxShadow = 'var(--ui-lip)';
            btn.style.cursor = 'pointer';
            btn.style.transition = 'all 0.1s ease';
            btn.style.fontFamily = 'var(--ui-font)';
            
            btn.style.background = isPrimary ? 'linear-gradient(180deg, var(--ui-accent), var(--ui-accent-deep))' : 'var(--ui-card)';
            btn.style.color = isPrimary ? 'var(--ui-on-accent)' : 'var(--st-text)';

            btn.addEventListener('mousedown', () => {
                btn.style.transform = 'translateY(2px)';
                btn.style.boxShadow = 'var(--ui-lip-sm)';
            });
            btn.addEventListener('mouseup', () => {
                btn.style.transform = '';
                btn.style.boxShadow = 'var(--ui-lip)';
            });
            btn.addEventListener('mouseleave', () => {
                btn.style.transform = '';
                btn.style.boxShadow = 'var(--ui-lip)';
            });
            btn.addEventListener('click', onClick);
            return btn;
        };

        const cleanup = () => {
            overlay.remove();
        };

        if (isConfirm) {
            const cancelBtn = createButton(cancelButtonTitle, false, () => {
                cleanup();
                resolve(false);
            });
            const okBtn = createButton(okButtonTitle, true, () => {
                cleanup();
                resolve(true);
            });
            buttonsContainer.appendChild(cancelBtn);
            buttonsContainer.appendChild(okBtn);
        } else {
            const closeBtn = createButton(buttonTitle, true, () => {
                cleanup();
                resolve(undefined);
            });
            buttonsContainer.appendChild(closeBtn);
        }

        container.appendChild(buttonsContainer);
        overlay.appendChild(container);
        document.body.appendChild(overlay);

        // Animate container entrance
        requestAnimationFrame(() => {
            container.style.transform = 'translateY(0)';
        });
    });
};

export const showAlert = async (message, options = {}) => {
    const text = typeof message === 'string' ? message : String(message ?? '');
    const { title = 'Thông báo' } = options;

    if (Capacitor.isNativePlatform()) {
        try {
            await Dialog.alert({
                title,
                message: text,
                buttonTitle: options.buttonTitle || 'Đóng',
            });
            return;
        } catch (error) {
            // Fallback to custom dialog.
        }
    }

    await showCustomDialog(title, text, false, options);
};

export const showConfirm = async (message, options = {}) => {
    const text = typeof message === 'string' ? message : String(message ?? '');
    const { title = 'Xác nhận' } = options;

    if (Capacitor.isNativePlatform()) {
        try {
            const result = await Dialog.confirm({
                title,
                message: text,
                okButtonTitle: options.okButtonTitle || 'Đồng ý',
                cancelButtonTitle: options.cancelButtonTitle || 'Hủy',
            });
            return !!result?.value;
        } catch (error) {
            // Fallback to custom dialog.
        }
    }

    return await showCustomDialog(title, text, true, options);
};

// ── Toast notification (floating, auto-dismiss) ─────────────────────────────
let toastContainer = null;

const getToastContainer = () => {
    if (!toastContainer || !document.body.contains(toastContainer)) {
        toastContainer = document.createElement('div');
        toastContainer.style.position = 'fixed';
        toastContainer.style.top = 'calc(12px + env(safe-area-inset-top, 0px))';
        toastContainer.style.left = '50%';
        toastContainer.style.transform = 'translateX(-50%)';
        toastContainer.style.zIndex = '9999999';
        toastContainer.style.display = 'flex';
        toastContainer.style.flexDirection = 'column';
        toastContainer.style.alignItems = 'center';
        toastContainer.style.gap = '8px';
        toastContainer.style.pointerEvents = 'none';
        toastContainer.style.width = '90%';
        toastContainer.style.maxWidth = '420px';
        document.body.appendChild(toastContainer);
    }
    return toastContainer;
};

export const showToast = (message, type = 'info', duration = 3000) => {
    if (!message || typeof document === 'undefined') return;

    const colors = {
        info:    { border: 'var(--ui-info)', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ui-info-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: block;"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>' },
        success: { border: 'var(--ui-good)', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ui-good-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: block;"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>' },
        error:   { border: 'var(--ui-bad)', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ui-bad-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: block;"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>' },
        warning: { border: 'var(--ui-warm)', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ui-warm-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: block;"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>' },
    };
    const { border, icon } = colors[type] || colors.info;

    const toast = document.createElement('div');
    toast.style.cssText = `
        background: var(--ui-card);
        border: 2px solid ${border};
        border-radius: var(--ui-radius-sm);
        padding: 12px 16px;
        color: var(--st-text);
        font-size: 14px;
        font-weight: 600;
        font-family: var(--ui-font);
        line-height: 1.4;
        box-shadow: 0 4px 20px rgba(0,0,0,0.35);
        pointer-events: auto;
        cursor: pointer;
        width: 100%;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        opacity: 0;
        transform: translateY(-12px) scale(0.97);
        transition: opacity 0.25s ease, transform 0.25s ease;
    `;

    const iconEl = document.createElement('span');
    iconEl.innerHTML = icon;
    iconEl.style.fontSize = '16px';
    iconEl.style.flexShrink = '0';
    iconEl.style.marginTop = '1px';

    const textEl = document.createElement('span');
    textEl.textContent = message;

    toast.appendChild(iconEl);
    toast.appendChild(textEl);

    const container = getToastContainer();
    container.appendChild(toast);

    // Slide in
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateY(0) scale(1)';
        });
    });

    const dismiss = () => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-8px) scale(0.97)';
        setTimeout(() => toast.remove(), 300);
    };

    toast.addEventListener('click', dismiss);
    const timer = setTimeout(dismiss, duration);
    toast.addEventListener('click', () => clearTimeout(timer));
};
