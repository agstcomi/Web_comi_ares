/**
 * Admin Dark Mode Toggle (Two-State: System Default <-> Explicit Opposite)
 * Follows modern color-scheme + <meta name="color-scheme"> synchronization.
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'admin-color-scheme';
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    function getMetaEl() {
        return document.querySelector('meta[name="color-scheme"]');
    }

    function getStoredScheme() {
        try {
            const val = localStorage.getItem(STORAGE_KEY);
            return (val === 'light' || val === 'dark') ? val : null;
        } catch (_) {
            return null;
        }
    }

    function getSystemScheme() {
        return mediaQuery.matches ? 'dark' : 'light';
    }

    function applySchemeToMeta(stored) {
        const meta = getMetaEl();
        if (meta) {
            meta.content = stored || 'light dark';
        }
    }

    function toggleTheme() {
        const systemScheme = getSystemScheme();
        const stored = getStoredScheme();
        const rendered = stored || systemScheme;
        const target = rendered === 'dark' ? 'light' : 'dark';

        if (target === systemScheme) {
            // Returning to system default: remove stored override
            try { localStorage.removeItem(STORAGE_KEY); } catch (_) { /* ignore */ }
            applySchemeToMeta(null);
        } else {
            try { localStorage.setItem(STORAGE_KEY, target); } catch (_) { /* ignore */ }
            applySchemeToMeta(target);
        }
    }

    function bindToggleButtons() {
        document.querySelectorAll('[data-admin-theme-toggle]').forEach(btn => {
            if (btn.dataset.themeBound === '1') return;
            btn.dataset.themeBound = '1';
            btn.addEventListener('click', (ev) => {
                ev.preventDefault();
                toggleTheme();
            });
        });
    }

    // Keep open admin tabs (e.g. /admin/ and /admin/editor.html) in sync
    window.addEventListener('storage', (ev) => {
        if (ev.key === STORAGE_KEY) {
            applySchemeToMeta(getStoredScheme());
        }
    });

    // Listen to OS preference changes without retroactively clearing a pinned override
    mediaQuery.addEventListener('change', () => {
        const stored = getStoredScheme();
        if (!stored) {
            applySchemeToMeta(null);
        }
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindToggleButtons);
    } else {
        bindToggleButtons();
    }

    window.AdminTheme = { toggle: toggleTheme, getStoredScheme };
})();
