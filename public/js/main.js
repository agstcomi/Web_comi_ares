// js/main.js

// 0. Redirección de URLs con extensión .html a URLs limpias
(function() {
    const currentPath = window.location.pathname;
    if (currentPath.endsWith('.html')) {
        let cleanPath = currentPath.slice(0, -5); // Quita '.html'
        if (cleanPath.endsWith('/index')) {
            cleanPath = cleanPath.slice(0, -5); // Convierte /index a / o /es/index a /es/
        }
        if (cleanPath === '' || cleanPath === '/es') {
            cleanPath = cleanPath + '/';
        }
        window.location.replace(cleanPath + window.location.search + window.location.hash);
    }
})();

document.addEventListener('DOMContentLoaded', () => {
    // 1. Render Header and Footer dynamically if container exists
    renderHeader();
    renderFooter();

    // 2. Mobile Menu Toggle
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            const isActive = navMenu.classList.contains('active');
            // Update aria-expanded
            navToggle.setAttribute('aria-expanded', isActive ? 'true' : 'false');
            // Toggle icon between menu and close
            const icon = navToggle.querySelector('i');
            if (icon) {
                if (isActive) {
                    icon.setAttribute('data-lucide', 'x');
                    navToggle.setAttribute('aria-label', 'Tancar menú de navegació');
                } else {
                    icon.setAttribute('data-lucide', 'menu');
                    navToggle.setAttribute('aria-label', 'Obrir menú de navegació');
                }
                if (window.lucide) window.lucide.createIcons();
            }
        });

        // Close menu when clicking on the dark overlay (navMenu itself)
        navMenu.addEventListener('click', (e) => {
            if (e.target === navMenu) {
                navMenu.classList.remove('active');
                navToggle.setAttribute('aria-expanded', 'false');
                navToggle.setAttribute('aria-label', 'Obrir menú de navegació');
                const icon = navToggle.querySelector('i');
                if (icon) {
                    icon.setAttribute('data-lucide', 'menu');
                    if (window.lucide) window.lucide.createIcons();
                }
            }
        });
    }

    // 3. Scroll Header Effect
    const header = document.querySelector('header.main-header');
    const heroSection = document.querySelector('.hero');
    
    if (header) {
        if (heroSection) {
            header.classList.add('on-hero');
            const handleScroll = () => {
                if (window.scrollY > 50) {
                    header.classList.add('scrolled');
                    header.classList.remove('on-hero');
                } else {
                    header.classList.remove('scrolled');
                    header.classList.add('on-hero');
                }
            };
            window.addEventListener('scroll', handleScroll, { passive: true });
            handleScroll();
        } else {
            window.addEventListener('scroll', () => {
                if (window.scrollY > 50) {
                    header.classList.add('scrolled');
                } else {
                    header.classList.remove('scrolled');
                }
            }, { passive: true });
        }
    }

    // 4. Initialize Lucide Icons
    if (window.lucide) {
        window.lucide.createIcons();
    }

    // 5. Scroll to top when clicking links of the current page
    document.addEventListener('click', (e) => {
        const anchor = e.target.closest('header.main-header a');
        if (!anchor) return;

        const href = anchor.getAttribute('href');
        if (!href) return;

        try {
            const targetPath = new URL(anchor.href).pathname;
            const currentPath = window.location.pathname;
            const cleanTarget = targetPath.replace(/\/$/, '');
            const cleanCurrent = currentPath.replace(/\/$/, '');
            const isCurrentPage = cleanTarget === cleanCurrent;

            if (isCurrentPage) {
                e.preventDefault();
                // Close mobile menu if active
                const navMenu = document.getElementById('nav-menu');
                if (navMenu && navMenu.classList.contains('active')) {
                    navMenu.classList.remove('active');
                    const navToggle = document.getElementById('nav-toggle');
                    const icon = navToggle ? navToggle.querySelector('i') : null;
                    if (icon) {
                        icon.setAttribute('data-lucide', 'menu');
                        if (window.lucide) window.lucide.createIcons();
                    }
                }
                
                // Scroll to top smoothly
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            }
        } catch (err) {
            console.error("Error matching URL paths:", err);
        }
    });

    // 6. Scroll & Entrance Animation Observer
    const initEntranceAnimations = () => {
        if (!('IntersectionObserver' in window)) return;

        const scrollObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            root: null,
            rootMargin: '0px 0px -40px 0px',
            threshold: 0.05
        });

        // Function to find and observe candidates
        const observeNewElements = (container) => {
            if (!container) return;
            const targets = container.querySelectorAll ? container.querySelectorAll('.animate-fade-in-up') : [];
            targets.forEach(target => scrollObserver.observe(target));
            // Check container itself
            if (container.classList && container.classList.contains('animate-fade-in-up')) {
                scrollObserver.observe(container);
            }
        };

        // Observe initial elements in the DOM
        observeNewElements(document);

        // Setup MutationObserver to watch for dynamic DOM updates (news grid, events grid, etc.)
        if ('MutationObserver' in window) {
            const mutObserver = new MutationObserver((mutations) => {
                mutations.forEach(mutation => {
                    mutation.addedNodes.forEach(node => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            observeNewElements(node);
                        }
                    });
                });
            });
            mutObserver.observe(document.body, {
                childList: true,
                subtree: true
            });
        }
    };
    initEntranceAnimations();
});

function renderHeader() {
    const headerPlaceholder = document.getElementById('header-placeholder');
    if (!headerPlaceholder) return;

    // Get current filename to highlight active page
    const path = window.location.pathname;
    const isEs = path.includes('/es/');
    let page = path.split("/").pop() || '';
    if (page === 'es' && path.endsWith('/es/')) {
        page = '';
    }

    const menuItems = isEs ? [
        { name: 'Inicio', file: '.' },
        { name: 'Noticias', file: 'noticies' },
        { name: 'Programación', file: 'programacio' },
        { name: 'Tienda', file: 'tenda' },
        { name: 'Galería', file: 'galeria' },
        { name: 'Quiénes Somos', file: 'quisom' },
        { name: 'Tiempo', file: 'temps' },
        { name: 'Contacto', file: 'contacte' }
    ] : [
        { name: 'Inici', file: '.' },
        { name: 'Notícies', file: 'noticies' },
        { name: 'Programació', file: 'programacio' },
        { name: 'Tenda', file: 'tenda' },
        { name: 'Galeria', file: 'galeria' },
        { name: 'Qui Som', file: 'quisom' },
        { name: 'Temps', file: 'temps' },
        { name: 'Contacte', file: 'contacte' }
    ];

    let menuHTML = '';
    menuItems.forEach(item => {
        const isActive = (
            page === item.file || 
            (item.file === '.' && page === '') ||
            (item.file === 'noticies' && (path.includes('/noticies/') || path.endsWith('/noticies'))) ||
            (item.file === 'tenda' && (path.includes('/tenda') || path.includes('/camisetes')))
        ) ? 'active' : '';
        let href = '';
        if (item.file === '.') {
            href = isEs ? '/es/' : '/';
        } else {
            href = isEs ? `/es/${item.file}` : `/${item.file}`;
        }
        if (item.highlight) {
            menuHTML += `<li><a href="${href}" class="${isActive} nav-tenda-link" style="font-weight:700;">${item.name}</a></li>`;
        } else {
            menuHTML += `<li><a href="${href}" ${isActive ? `class="${isActive}"` : ''}>${item.name}</a></li>`;
        }
    });

    // Generate language switcher HTML with dropdown
    const searchParams = window.location.search;
    let valLink = '/';
    let esLink = '/es/';
    if (page !== '' && page !== '.' && !path.includes('/noticies/')) {
        valLink = `/${page}${searchParams}`;
        esLink = `/es/${page}${searchParams}`;
    } else if (path.includes('/noticies/')) {
        valLink = `/noticies${searchParams}`;
        esLink = `/es/noticies${searchParams}`;
    }

    const langDropdownHTML = `
        <div class="lang-dropdown">
            <button type="button" class="lang-dropdown-btn" aria-label="Seleccionar idioma" aria-expanded="false">
                <span>${isEs ? 'ESP' : 'VAL'}</span>
                <i data-lucide="chevron-down" style="width: 14px; height: 14px; margin-left: 4px;" aria-hidden="true"></i>
            </button>
            <div class="lang-dropdown-content">
                <a href="${valLink}" class="${!isEs ? 'active' : ''}">Valencià</a>
                <a href="${esLink}" class="${isEs ? 'active' : ''}">Castellano</a>
            </div>
        </div>
    `;

    const logoPath = '/img/logo.svg';
    const logoHref = isEs ? '/es/' : '/';

    headerPlaceholder.innerHTML = `
        <header class="main-header">
            <div class="container">
                <a href="${logoHref}" class="logo" style="display: flex; align-items: center; height: 100%;">
                    <img src="${logoPath}" alt="Logo Comissió Ares" width="40" height="40" style="height: 40px; width: auto;">
                </a>
                <button class="nav-toggle" id="nav-toggle" aria-label="Obrir menú de navegació" aria-expanded="false" aria-controls="nav-menu">
                    <i data-lucide="menu" aria-hidden="true"></i>
                </button>
                <nav class="nav-menu" id="nav-menu" aria-label="${isEs ? 'Navegación principal' : 'Navegació principal'}">
                    <ul>
                        ${menuHTML}
                        <!-- Mobile-only language switcher -->
                        <li class="mobile-lang-switch">
                            ${langDropdownHTML}
                        </li>
                    </ul>
                </nav>
                <!-- Desktop-only language switcher -->
                <div class="desktop-lang-switch">
                    ${langDropdownHTML}
                </div>
            </div>
        </header>
    `;

    // Bind events to toggle language dropdown (especially for touch/mobile devices)
    document.querySelectorAll('.lang-dropdown-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            // Close other dropdowns
            document.querySelectorAll('.lang-dropdown-content').forEach(d => {
                if (d !== btn.nextElementSibling) {
                    d.classList.remove('show');
                    const otherBtn = d.previousElementSibling;
                    if (otherBtn) otherBtn.classList.remove('active');
                }
            });

            const content = btn.nextElementSibling;
            if (content) {
                const isShowing = content.classList.contains('show');
                content.classList.toggle('show');
                btn.classList.toggle('active');
            }
        });
    });

    // Close dropdowns when clicking outside
    document.addEventListener('click', () => {
        document.querySelectorAll('.lang-dropdown-content').forEach(d => {
            d.classList.remove('show');
        });
        document.querySelectorAll('.lang-dropdown-btn').forEach(btn => {
            btn.classList.remove('active');
        });
    });

    if (window.lucide) window.lucide.createIcons();
}

function renderFooter() {
    const footerPlaceholder = document.getElementById('footer-placeholder');
    if (!footerPlaceholder) return;

    const path = window.location.pathname;
    const isEs = path.includes('/es/');
    const logoPath = '/img/logo.svg';
    const logoHref = isEs ? '/es/' : '/';

    const menuItems = isEs ? [
        { name: 'Inicio', file: '.' },
        { name: 'Noticias', file: 'noticies' },
        { name: 'Programación', file: 'programacio' },
        { name: 'Tienda', file: 'tenda' },
        { name: 'Galería', file: 'galeria' },
        { name: 'Quiénes Somos', file: 'quisom' },
        { name: 'Tiempo', file: 'temps' },
        { name: 'Contacto', file: 'contacte' }
    ] : [
        { name: 'Inici', file: '.' },
        { name: 'Notícies', file: 'noticies' },
        { name: 'Programació', file: 'programacio' },
        { name: 'Tenda', file: 'tenda' },
        { name: 'Galeria', file: 'galeria' },
        { name: 'Qui Som', file: 'quisom' },
        { name: 'Temps', file: 'temps' },
        { name: 'Contacte', file: 'contacte' }
    ];

    let navHTML = '';
    menuItems.forEach(item => {
        let href = '';
        if (item.file === '.') {
            href = isEs ? '/es/' : '/';
        } else {
            href = isEs ? `/es/${item.file}` : `/${item.file}`;
        }
        navHTML += `<li><a href="${href}">${item.name}</a></li>`;
    });

    const contactText = isEs ? 'Contáctanos' : "Contacta'ns";
    const emailLabel = 'Email:';
    const addressLabel = isEs ? 'Dirección:' : 'Adreça:';
    const addressValue = 'Pl. Major, 9, 12165 Ares del Maestrat, Castelló';
    const contactHref = isEs ? '/es/contacte' : '/contacte';
    
    const supportLabel = isEs ? 'Con el apoyo de:' : 'Amb el suport de:';
    const supportUrl = isEs ? 'https://www.aresdelmaestrat.es/es/node' : 'https://www.aresdelmaestrat.es/ca/node';
    const escutPath = '/img/escut_ares_blanc.png?v=1.1';

    const copyrightText = isEs 
        ? `&copy; ${new Date().getFullYear()} Comisión de Fiestas de Ares del Maestrat. Todos los derechos reservados.`
        : `&copy; ${new Date().getFullYear()} Comissió de Festes d'Ares del Maestrat. Tots els drets reservats.`;

    const legalItems = isEs ? [
        { name: 'Aviso Legal', file: 'avis-legal' },
        { name: 'Política de Privacidad', file: 'privacitat' },
        { name: 'Política de Cookies', file: 'cookies' }
    ] : [
        { name: 'Avís Legal', file: 'avis-legal' },
        { name: 'Política de Privacitat', file: 'privacitat' },
        { name: 'Política de Cookies', file: 'cookies' }
    ];

    let legalHTML = '<ul class="footer-legal-links">';
    legalItems.forEach(item => {
        const href = isEs ? `/es/${item.file}` : `/${item.file}`;
        legalHTML += `<li><a href="${href}">${item.name}</a></li>`;
    });
    legalHTML += '</ul>';

    footerPlaceholder.innerHTML = `
        <footer class="main-footer">
            <div class="container">
                <div class="footer-top-row">
                    <a href="${logoHref}" class="footer-brand">
                        <img src="${logoPath}" alt="Logo Comissió Ares">
                    </a>
                    <ul class="footer-nav">
                        ${navHTML}
                    </ul>
                    <div class="footer-socials">
                        <a href="https://instagram.com/comi_ares" target="_blank" rel="noopener noreferrer" class="footer-social-circle" aria-label="Instagram">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: block;"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                        </a>
                        <a href="https://www.facebook.com/profile.php?id=61572448208798#" target="_blank" rel="noopener noreferrer" class="footer-social-circle" aria-label="Facebook">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: block;"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
                        </a>
                        <a href="https://www.youtube.com/@comiares" target="_blank" rel="noopener noreferrer" class="footer-social-circle" aria-label="YouTube">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: block;"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17z"/><path d="m10 15 5-3-5-3z"/></svg>
                        </a>
                    </div>
                </div>
                
                <div class="footer-middle-grid">
                    <div class="footer-contact-col">
                        <a href="${contactHref}" class="footer-contact-pill">${contactText}</a>
                        <div class="footer-contact-info">
                            <div><strong>${emailLabel}</strong> <a href="mailto:info@comiares.es">info@comiares.es</a></div>
                            <div><strong>${addressLabel}</strong> ${addressValue}</div>
                        </div>
                    </div>
                    <div class="footer-support-col">
                        <span class="footer-support-label">${supportLabel}</span>
                        <a href="${supportUrl}" target="_blank" rel="noopener noreferrer" class="footer-support-link">
                            <img src="${escutPath}" alt="Escut de l'Ajuntament d'Ares del Maestrat" class="footer-support-logo">
                        </a>
                    </div>
                </div>
                
                <div class="footer-bottom-row">
                    <div class="footer-copyright">
                        <div>${copyrightText}</div>
                        <div class="developed-by" style="margin-top: 0.35rem; font-size: 0.72rem; color: rgba(255, 255, 255, 0.72);">
                            ${isEs ? 'Desarrollado por' : 'Desenvolupat per'} <a href="https://www.instagram.com/carr.asca/" target="_blank" rel="noopener noreferrer" style="text-decoration: underline; color: inherit; transition: color 0.2s ease;">@carr.asca</a>
                        </div>
                    </div>
                    ${legalHTML}
                </div>
            </div>
        </footer>
    `;

    // Inline the SVG shield if it is an SVG file to allow browser access to system/local fonts (like Zurich)
    const supportLink = footerPlaceholder.querySelector('.footer-support-link');
    if (supportLink && escutPath.includes('.svg')) {
        fetch(escutPath)
            .then(res => {
                if (!res.ok) throw new Error('Network response was not ok');
                return res.text();
            })
            .then(svgText => {
                const parser = new DOMParser();
                const doc = parser.parseFromString(svgText, 'image/svg+xml');
                const svgEl = doc.querySelector('svg');
                if (svgEl) {
                    svgEl.setAttribute('class', 'footer-support-logo');
                    svgEl.removeAttribute('width');
                    svgEl.removeAttribute('height');
                    supportLink.innerHTML = '';
                    supportLink.appendChild(svgEl);
                }
            })
            .catch(err => console.warn('Could not inline support SVG, falling back to img:', err));
    }

    // Initialize Lucide icons if available
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

// Asset helper for multi-language directory paths
window.getAssetPath = function(url) {
    if (!url) return '';
    if (url.startsWith('http') || url.startsWith('data:image') || url.startsWith('/')) {
        return url;
    }
    const isEs = window.location.pathname.includes('/es/');
    return isEs ? '../' + url : url;
};

// Helper for WebP news images with JPG/PNG fallback
window.getNewsImageHTML = function(src, alt, style = '', className = '') {
    const defaultImg = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&q=80&w=800';
    let rawSrc = src || defaultImg;
    const resolvedSrc = window.getAssetPath(rawSrc);
    const escSrc = window.db.escapeHTML(resolvedSrc);
    const escAlt = window.db.escapeHTML(alt || '');
    const styleAttr = style ? ` style="${style}"` : '';
    const classAttr = className ? ` class="${className}"` : '';

    // If it's a local static image (excluding /img/generated/ which is already extracted in its final format)
    const isGenerated = rawSrc.includes('/img/generated/');
    const isLocal = !isGenerated && (rawSrc.startsWith('img/') || rawSrc.startsWith('/img/') || (!rawSrc.startsWith('http') && !rawSrc.startsWith('data:')));
    
    if (isLocal && (rawSrc.endsWith('.jpg') || rawSrc.endsWith('.jpeg') || rawSrc.endsWith('.png'))) {
        const lastDot = resolvedSrc.lastIndexOf('.');
        if (lastDot !== -1) {
            const webpSrc = resolvedSrc.substring(0, lastDot) + '.webp';
            const escWebp = window.db.escapeHTML(webpSrc);
            return `
                <picture${classAttr}${styleAttr}>
                    <source srcset="${escWebp}" type="image/webp">
                    <img src="${escSrc}" alt="${escAlt}" loading="lazy" decoding="async"${classAttr}${styleAttr}>
                </picture>
            `;
        }
    }
    
    return `<img src="${escSrc}" alt="${escAlt}" loading="lazy" decoding="async"${classAttr}${styleAttr}>`;
};

// =========================================================================
// First-Party Privacy-Safe Web Tracker (Impressions & Clicks, 0 Cookies)
// =========================================================================
(function initAresWebTracker() {
    if (window.location.pathname.includes('/admin')) return;
    if (navigator.webdriver) return;

    function normalizeTrackedPath(rawPath) {
        let p = (rawPath || '/').replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
        if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
        return p || '/';
    }

    function classifyClickTarget(el) {
        if (!el) return '';
        if (el.dataset && el.dataset.track) return el.dataset.track;

        const id = (el.id || '').toLowerCase();
        const href = (el.getAttribute && el.getAttribute('href')) ? el.getAttribute('href').toLowerCase() : '';
        const text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 42);

        if (id.includes('add-cart') || id.includes('add-to-cart') || id.includes('confirm-res') || id.includes('checkout')) {
            return 'Botó Reserva / Carret';
        }
        if (href.includes('/tenda') || href.includes('/camisetes')) {
            return 'Tenda i Productes';
        }
        if (href.includes('/programacio') || id.includes('ics') || id.includes('calendar')) {
            return 'Programació / Calendari';
        }
        if (href.includes('/noticies')) {
            return 'Notícies';
        }
        if (href.includes('/temps')) {
            return 'El Temps';
        }
        if (href.includes('/galeria')) {
            return 'Galeria de Fotos';
        }
        if (href.includes('instagram.com') || href.includes('whatsapp') || href.includes('wa.me') || id.includes('share')) {
            return 'Xarxes Socials / Compartir';
        }
        if (href.includes('/contacte') || href.includes('/quisom') || href.startsWith('mailto:')) {
            return 'Qui Som / Contacte';
        }
        return text ? `Clic: ${text}` : '';
    }

    function bootTracker() {
        if (!window.db || typeof window.db.trackWebEvent !== 'function') return;

        const path = normalizeTrackedPath(window.location.pathname);
        const device = window.innerWidth <= 768 ? 'mobile' : 'desktop';
        const todayKey = window.db.getAnalyticsDateKey ? window.db.getAnalyticsDateKey(0) : new Date().toISOString().split('T')[0];
        const uvStorageKey = `ares_uv_${todayKey}`;
        let isUnique = false;

        try {
            if (!localStorage.getItem(uvStorageKey)) {
                isUnique = true;
                localStorage.setItem(uvStorageKey, '1');
            }
        } catch (e) {}

        // 1. Track Page Impression (avoid double-counting rapid reload in same tab URL)
        const sessionPageKey = `ares_pv_${todayKey}_${path}`;
        let shouldCountView = true;
        try {
            const lastTs = Number(sessionStorage.getItem(sessionPageKey) || 0);
            if (Date.now() - lastTs < 4000) shouldCountView = false;
            else sessionStorage.setItem(sessionPageKey, String(Date.now()));
        } catch (e) {}

        if (shouldCountView) {
            window.db.trackWebEvent({ type: 'pageview', path, device, isUnique });
        }

        // 2. Track Meaningful Clicks
        document.addEventListener('click', (e) => {
            const clickable = e.target && e.target.closest ? e.target.closest('a, button, .btn, [data-track]') : null;
            if (!clickable) return;
            const label = classifyClickTarget(clickable);
            if (!label) return;
            window.db.trackWebEvent({
                type: 'click',
                path,
                target: label,
                device: window.innerWidth <= 768 ? 'mobile' : 'desktop',
                isUnique: false
            });
        }, { passive: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(bootTracker, 150));
    } else {
        setTimeout(bootTracker, 150);
    }
})();

// Reusable Skeleton HTML Loaders
window.getNewsSkeletonHTML = function(count = 6) {
    let html = '';
    for (let i = 0; i < count; i++) {
        html += `
            <div class="news-card skeleton-card">
                <div class="news-img-wrapper skeleton" style="aspect-ratio: 16/10;"></div>
                <div class="news-info">
                    <div class="skeleton skeleton-text" style="width: 30%; margin-bottom: 0.75rem;"></div>
                    <div class="skeleton skeleton-title" style="width: 85%; height: 1.5rem; margin-bottom: 0.75rem;"></div>
                    <div class="skeleton skeleton-text" style="width: 95%; margin-bottom: 0.5rem;"></div>
                    <div class="skeleton skeleton-text" style="width: 90%; margin-bottom: 0.5rem;"></div>
                    <div class="skeleton skeleton-text" style="width: 70%; margin-bottom: 1.5rem;"></div>
                    <div class="skeleton skeleton-text" style="width: 40%; margin-top: auto;"></div>
                </div>
            </div>
        `;
    }
    return html;
};

window.getNewsDetailSkeletonHTML = function() {
    return `
        <article class="container animate-fade-in-up" style="padding-top: calc(var(--header-height) + 2rem); padding-bottom: 8rem; max-width: 800px; pointer-events: none; user-select: none;">
            <div class="skeleton skeleton-text" style="width: 150px; height: 1rem; margin-bottom: 2rem;"></div>
            
            <div class="skeleton skeleton-title" style="width: 90%; height: 3rem; margin-bottom: 1.5rem;"></div>
            <div class="skeleton skeleton-title" style="width: 75%; height: 3rem; margin-bottom: 2rem;"></div>
            
            <div class="skeleton skeleton-text" style="width: 100%; height: 1.5rem; margin-bottom: 2.5rem;"></div>
            
            <div style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 1.5rem; border-bottom: 1px solid var(--border-color); margin-bottom: 2.5rem;">
                <div style="display: flex; gap: 0.5rem; width: 60%;">
                    <div class="skeleton skeleton-text" style="width: 120px; height: 1rem;"></div>
                    <div class="skeleton skeleton-text" style="width: 100px; height: 1rem;"></div>
                </div>
                <div class="skeleton skeleton-text" style="width: 80px; height: 1rem;"></div>
            </div>
            
            <div class="skeleton" style="width: 100%; aspect-ratio: 16/9; border-radius: 8px; margin-bottom: 2.5rem;"></div>
            
            <div class="skeleton skeleton-text" style="width: 100%; margin-bottom: 0.75rem;"></div>
            <div class="skeleton skeleton-text" style="width: 95%; margin-bottom: 0.75rem;"></div>
            <div class="skeleton skeleton-text" style="width: 90%; margin-bottom: 0.75rem;"></div>
            <div class="skeleton skeleton-text" style="width: 98%; margin-bottom: 0.75rem;"></div>
            <div class="skeleton skeleton-text" style="width: 80%; margin-bottom: 2rem;"></div>
        </article>
    `;
};

