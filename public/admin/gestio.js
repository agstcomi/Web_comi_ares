// admin/gestio.js

document.addEventListener('DOMContentLoaded', () => {
    // Convert native date inputs in admin modals/forms into Bento datepickers
    if (window.BentoDatePicker) {
        window.BentoDatePicker.enhanceAll(document);
    }

    // Check initial user state
    setTimeout(async () => {
        await checkAuthState();
    }, 100);

    // Escoltar actualitzacions de noticíies des de la pestanya de l'editor
    // F6: Validar event.origin per evitar missatges de finestres externes malicioses
    window.addEventListener('message', (event) => {
        if (event.origin !== window.location.origin) return;
        if (event.data === 'news-saved') {
            loadNewsTable();
        }
    });

    // Dom Elements
    const loginContainer = document.getElementById('login-container');
    const dashboardContainer = document.getElementById('dashboard-container');
    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');
    const logoutBtn = document.getElementById('logout-btn');
    const dbStatusBadge = document.getElementById('db-status-badge');
    const userGreeting = document.getElementById('user-greeting');

    // Modals & Forms
    const modalEvent = document.getElementById('modal-event');
    const modalPhoto = document.getElementById('modal-photo');
    
    const btnNewNews = document.getElementById('btn-new-news');
    const btnNewEvent = document.getElementById('btn-new-event');
    const btnNewPhoto = document.getElementById('btn-new-photo');

    const formEvent = document.getElementById('form-event');
    const formPhoto = document.getElementById('form-photo');
    // Calendar State for Admin
    let selectedDate = null;
    let currentCalendarYear = null;
    let currentCalendarMonth = null; // 0-indexed
    let calendarAnimationClass = '';
    let calendarViewMode = 'month'; // 'month' or 'week'
    let weekAnchorDate = new Date();
    
    const btnClearDateFilter = document.getElementById('btn-clear-date-filter');
    if (btnClearDateFilter) {
        btnClearDateFilter.addEventListener('click', () => {
            selectedDate = null;
            loadEventsTable();
        });
    }

    // Toast Notification System
    function showAdminToast(message, type = 'info', duration = 4500) {
        let container = document.getElementById('admin-toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'admin-toast-container';
            container.style.cssText = 'position: fixed; bottom: 24px; right: 24px; z-index: 99999; display: flex; flex-direction: column; gap: 10px; max-width: 420px; pointer-events: none;';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.style.cssText = `
            pointer-events: auto;
            padding: 12px 18px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 500;
            line-height: 1.4;
            box-shadow: 0 6px 24px rgba(0,0,0,0.18);
            display: flex;
            align-items: center;
            gap: 10px;
            transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
            transform: translateY(20px);
            opacity: 0;
            font-family: var(--font-body, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
        `;

        if (type === 'success') {
            toast.style.backgroundColor = '#15803d';
            toast.style.color = '#ffffff';
            toast.style.border = '1px solid #166534';
        } else if (type === 'error') {
            toast.style.backgroundColor = '#b91c1c';
            toast.style.color = '#ffffff';
            toast.style.border = '1px solid #991b1b';
        } else {
            toast.style.backgroundColor = '#0f172a';
            toast.style.color = '#ffffff';
            toast.style.border = '1px solid #334155';
        }

        // F-XSS-TOAST: Use textContent to prevent stored XSS via user-controlled data (e.g. email) in toast messages
        const span = document.createElement('span');
        span.textContent = message;
        toast.appendChild(span);
        container.appendChild(toast);

        // Animate in
        requestAnimationFrame(() => {
            toast.style.transform = 'translateY(0)';
            toast.style.opacity = '1';
        });

        // Animate out
        setTimeout(() => {
            toast.style.transform = 'translateY(20px)';
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    // Reusable Bento Confirmation Dialog (replaces blocking window.confirm)
    function confirmAdminAction({ title = 'Confirmar acció', message = '', confirmLabel = 'Confirmar', cancelLabel = 'Cancel·lar', danger = false } = {}) {
        return new Promise((resolve) => {
            let backdrop = document.getElementById('bento-confirm-backdrop');
            if (!backdrop) {
                backdrop = document.createElement('div');
                backdrop.id = 'bento-confirm-backdrop';
                backdrop.className = 'bento-confirm-backdrop';
                backdrop.setAttribute('role', 'dialog');
                backdrop.setAttribute('aria-modal', 'true');
                document.body.appendChild(backdrop);
            }

            const esc = (s) => (window.db && window.db.escapeHTML) ? window.db.escapeHTML(String(s || '')) : String(s || '');
            backdrop.innerHTML = `
                <div class="bento-confirm-card">
                    <h4 class="bento-confirm-title">${esc(title)}</h4>
                    <p class="bento-confirm-msg">${esc(message).replace(/\n/g, '<br>')}</p>
                    <div class="bento-confirm-actions">
                        <button type="button" class="btn btn-sm btn-secondary bento-confirm-cancel">${esc(cancelLabel)}</button>
                        <button type="button" class="btn btn-sm ${danger ? 'btn-danger' : ''} bento-confirm-ok">${esc(confirmLabel)}</button>
                    </div>
                </div>
            `;

            const cleanup = (result) => {
                backdrop.classList.remove('active');
                document.removeEventListener('keydown', onKey);
                resolve(result);
            };

            const onKey = (ev) => {
                if (ev.key === 'Escape') cleanup(false);
            };

            backdrop.querySelector('.bento-confirm-cancel').addEventListener('click', () => cleanup(false));
            backdrop.querySelector('.bento-confirm-ok').addEventListener('click', () => cleanup(true));
            backdrop.addEventListener('click', (ev) => {
                if (ev.target === backdrop) cleanup(false);
            }, { once: true });
            document.addEventListener('keydown', onKey);

            requestAnimationFrame(() => {
                backdrop.classList.add('active');
                const okBtn = backdrop.querySelector('.bento-confirm-ok');
                if (okBtn) okBtn.focus();
            });
        });
    }

    // 1. Authentication Check & Login Flow
    let authStateListenerBound = false;
    const loadedAdminTabs = new Set();

    function bindSupabaseAuthListener() {
        if (authStateListenerBound) return;
        if (window.db && window.db.supabase && window.db.supabase.auth && typeof window.db.supabase.auth.onAuthStateChange === 'function') {
            authStateListenerBound = true;
            window.db.supabase.auth.onAuthStateChange((event) => {
                if (event === 'SIGNED_OUT') {
                    showLogin();
                }
            });
        }
    }

    async function checkAuthState() {
        bindSupabaseAuthListener();
        const user = await window.db.getCurrentUser();
        if (user) {
            await showDashboard(user);
        } else {
            showLogin();
        }
    }

    function showLogin() {
        currentUser = null;
        loadedAdminTabs.clear();
        if (typeof ovTodosRealtimeChannel !== 'undefined' && ovTodosRealtimeChannel && window.db && window.db.supabase) {
            try { window.db.supabase.removeChannel(ovTodosRealtimeChannel); } catch (_) {}
            ovTodosRealtimeChannel = null;
        }
        document.body.classList.remove('admin-logged-in');
        loginContainer.style.display = 'block';
        dashboardContainer.style.display = 'none';
        if (window.lucide) window.lucide.createIcons();
    }

    let currentUser = null;

    // Helper functions for user profile persistence in local storage and cloud database (Supabase)
    function getProfile(user) {
        const defaultAvatar = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=100";
        const defaultName = user.email ? user.email.split('@')[0] : "Admin";

        // 1. Try to get metadata from Supabase user object if available (highest priority)
        if (user && user.user_metadata) {
            const metaName = user.user_metadata.display_name;
            const metaAvatar = user.user_metadata.avatar_url;
            if (metaName || metaAvatar) {
                return {
                    name: metaName || defaultName,
                    avatarUrl: metaAvatar || defaultAvatar
                };
            }
        }

        // 2. Fallback to localStorage
        const emailKey = user.email || 'default_admin';
        const stored = localStorage.getItem(`ares_profile_${emailKey}`);
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch (e) {
                // ignore
            }
        }
        return { name: defaultName, avatarUrl: defaultAvatar };
    }

    async function saveProfile(user, name, avatarUrl) {
        const emailKey = user.email || 'default_admin';

        // 1. If Supabase is configured and online, update user_metadata in Supabase Auth so it synchronizes across devices
        if (window.db && typeof window.db.isSupabaseConfigured === 'function' && window.db.isSupabaseConfigured() && window.db.supabase) {
            
            // Validate if the avatarUrl is a large Base64 image
            if (avatarUrl && avatarUrl.startsWith('data:')) {
                throw new Error("No es pot desar una imatge local (Base64) com a avatar en el servidor de Supabase. Assegura't que s'hagi pujat correctament al storage o utilitza una URL d'imatge externa vàlida.");
            }

            try {
                const { data, error } = await window.db.supabase.auth.updateUser({
                    data: {
                        display_name: name,
                        avatar_url: avatarUrl
                    }
                });
                if (error) throw error;
                if (data && data.user) {
                    currentUser = data.user; // update active user object reference
                }
            } catch (e) {
                console.error("Error saving profile in Supabase Auth user_metadata:", e);
                throw new Error("Error en desar el perfil a Supabase: " + (e.message || e));
            }
        }

        // 2. Save in localStorage as cache or fallback
        localStorage.setItem(`ares_profile_${emailKey}`, JSON.stringify({ name, avatarUrl }));
    }

    function getTimeBasedGreeting(name) {
        return `Hola, ${name}`;
    }

    async function showDashboard(user) {
        currentUser = user;
        document.body.classList.add('admin-logged-in');
        loginContainer.style.display = 'none';
        dashboardContainer.style.display = 'block';
        
        const profile = getProfile(user);
        userGreeting.textContent = getTimeBasedGreeting(profile.name);
        
        // Update database connection status badge
        updateDbStatusBadge();

        // Update profile card in sidebar
        const profileName = document.querySelector('.admin-profile-name');
        const profileRole = document.querySelector('.admin-profile-role');
        const profileAvatar = document.querySelector('.admin-profile-avatar img');
        if (profileName) {
            profileName.textContent = profile.name;
        }
        if (profileRole) {
            profileRole.textContent = user.email;
        }
        if (profileAvatar && profile.avatarUrl) {
            profileAvatar.src = profile.avatarUrl;
        }

        // Populate profile form inputs
        const profileNameInput = document.getElementById('profile-name-input');
        const profileAvatarUrlInput = document.getElementById('profile-avatar-url-input');
        const profilePreviewImg = document.getElementById('profile-preview-img');
        if (profileNameInput) {
            profileNameInput.value = profile.name;
        }
        if (profileAvatarUrlInput) {
            profileAvatarUrlInput.value = profile.avatarUrl;
        }
        if (profilePreviewImg) {
            profilePreviewImg.src = profile.avatarUrl;
        }

        // P1 Lazy Loading: inicialitzar gestors lleugers i carregar NOMÉS la pestanya activa (evita ~18 SELECT * de cop)
        initOverviewDashboard();
        initKanbanWorkspace();
        initEmailJSConfig();
        initPickupBroadcastModal();
        await ensureAdminTabLoaded(currentActiveAdminTab || 'tab-overview', true);
    }

    async function ensureAdminTabLoaded(targetTab, force = false) {
        if (!currentUser) return;
        if (!force && loadedAdminTabs.has(targetTab)) return;
        loadedAdminTabs.add(targetTab);

        if (targetTab === 'tab-overview') {
            await loadOverviewDashboard();
        } else if (targetTab === 'tab-tasks') {
            initKanbanWorkspace();
            renderKanbanWorkspace();
            if (!ovCachedTodos || ovCachedTodos.length === 0) {
                await loadOverviewDashboard();
                renderKanbanWorkspace();
            }
        } else if (targetTab === 'tab-news') {
            await loadNewsTable();
        } else if (targetTab === 'tab-events') {
            await loadEventsTable();
            loadCategoryColorsForm();
        } else if (targetTab === 'tab-photos') {
            loadCategorySelects();
            await loadPhotosTable();
        } else if (targetTab === 'tab-faqs') {
            await loadFaqsAdmin();
        } else if (targetTab === 'tab-countdown') {
            await loadCountdownAdmin();
        } else if (targetTab === 'tab-home') {
            await loadHomeAdmin();
        } else if (targetTab === 'tab-camisetes') {
            await loadReservationsTab();
        }
    }

    function updateDbStatusBadge() {
        const status = window.db.getStatus();
        dbStatusBadge.className = 'db-status-badge'; // reset
        if (status === 'supabase') {
            dbStatusBadge.classList.add('status-supabase');
            dbStatusBadge.textContent = 'Supabase Cloud';
        } else {
            dbStatusBadge.classList.add('status-local');
            dbStatusBadge.textContent = 'Mode Local';
        }
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';

            loginError.style.display = 'none';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<span>Entrant...</span>';
            }

            try {
                const result = await window.db.login(email, password);
                if (result.success) {
                    await showDashboard(result.user);
                } else {
                    loginError.textContent = result.error || "Error de connexió.";
                    loginError.style.display = 'block';
                }
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnHtml;
                    if (window.lucide) window.lucide.createIcons();
                }
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await window.db.logout();
            showLogin();
        });
    }

    // Explicit Modal Close Handlers (Addresses issue with close button)
    document.querySelectorAll('.admin-modal-close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const modal = btn.closest('.admin-form-modal');
            if (modal) modal.classList.remove('active');
        });
    });

    // Close modal by clicking background overlay
    document.querySelectorAll('.admin-form-modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });

    // 2. Tab Navigation (amb historial del navegador: pushState / popstate)
    const tabs = document.querySelectorAll('.admin-tab-btn');
    const panels = document.querySelectorAll('.admin-panel');
    let currentActiveAdminTab = 'tab-overview';

    function getValidTabFromHash() {
        const raw = (window.location.hash || '').replace(/^#/, '').trim();
        if (!raw) return null;
        const candidate = raw.startsWith('tab-') ? raw : `tab-${raw}`;
        if (document.getElementById(candidate) && document.querySelector(`.admin-tab-btn[data-tab="${candidate}"]`)) {
            return candidate;
        }
        return null;
    }

    function activateAdminTab(targetTab, options = {}) {
        const { pushHistory = true, replaceHistory = false } = options;
        const tabBtn = document.querySelector(`.admin-tab-btn[data-tab="${targetTab}"]`);
        const targetPanel = document.getElementById(targetTab);
        if (!targetPanel) return;

        // Tancar qualsevol popover flotant en canviar de pestanya
        if (window.BentoDatePicker) window.BentoDatePicker.close();

        tabs.forEach(t => t.classList.remove('active'));
        panels.forEach(p => p.classList.remove('active'));

        if (tabBtn) {
            tabBtn.classList.add('active');
            const parentGroup = tabBtn.closest('.sb-group');
            if (parentGroup && !parentGroup.classList.contains('is-open')) {
                parentGroup.classList.add('is-open');
                const grpToggle = parentGroup.querySelector('.sb-group-toggle');
                if (grpToggle) grpToggle.setAttribute('aria-expanded', 'true');
            }
        }

        targetPanel.classList.add('active');

        const shortHash = '#' + targetTab.replace(/^tab-/, '');
        if (replaceHistory) {
            history.replaceState({ adminTab: targetTab }, '', shortHash);
        } else if (pushHistory && targetTab !== currentActiveAdminTab) {
            history.pushState({ adminTab: targetTab }, '', shortHash);
        }
        currentActiveAdminTab = targetTab;

        if (targetTab === 'tab-overview') {
            ensureAdminTabLoaded('tab-overview', true);
        } else if (targetTab === 'tab-tasks') {
            if (currentUser) {
                initKanbanWorkspace();
                renderKanbanWorkspace();
            }
            ensureAdminTabLoaded('tab-tasks', false);
        } else if (targetTab === 'tab-camisetes') {
            ensureAdminTabLoaded('tab-camisetes', true);
        } else {
            ensureAdminTabLoaded(targetTab, false);
        }
    }

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Ignore if it's the logout button (which has same class)
            if (tab.id === 'logout-btn') return;
            const targetTab = tab.getAttribute('data-tab');
            if (targetTab) {
                activateAdminTab(targetTab, { pushHistory: true });
            }
        });
    });

    // Inicialitzar l'estat d'historial amb la pestanya actual (o la del #hash)
    const initialHashTab = getValidTabFromHash();
    if (initialHashTab && initialHashTab !== currentActiveAdminTab) {
        activateAdminTab(initialHashTab, { pushHistory: false, replaceHistory: true });
    } else {
        history.replaceState({ adminTab: currentActiveAdminTab }, '', '#' + currentActiveAdminTab.replace(/^tab-/, ''));
    }

    // Suport per al botó "Arrere" / "Avant" del navegador entre pestanyes de /admin
    window.addEventListener('popstate', (event) => {
        const stateTab = event.state && event.state.adminTab;
        const hashTab = getValidTabFromHash();
        const targetTab = stateTab || hashTab || 'tab-overview';

        // Tancar modals/drawers oberts si l'usuari navega arrere
        document.querySelectorAll('.admin-form-modal.active').forEach(m => m.classList.remove('active'));
        const asanaBackdrop = document.getElementById('asana-drawer-backdrop');
        if (asanaBackdrop) asanaBackdrop.classList.remove('active');

        activateAdminTab(targetTab, { pushHistory: false });
    });

    const profileClickable = document.querySelector('.admin-profile-clickable');
    if (profileClickable) {
        profileClickable.addEventListener('click', () => {
            activateAdminTab('tab-profile', { pushHistory: true });
        });
    }

    // Mobile sidebar drawer toggle & Taskk Sidebar Controls
    const sidebarToggle = document.querySelector('.admin-sidebar-toggle');
    const sidebar = document.querySelector('.admin-sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    const sbMobileClose = document.getElementById('sb-mobile-close');

    const closeMobileSidebar = () => {
        if (sidebar) sidebar.classList.remove('active');
        if (sidebarOverlay) sidebarOverlay.classList.remove('active');
    };

    if (sidebarToggle && sidebar && sidebarOverlay) {
        const toggleSidebar = () => {
            sidebar.classList.toggle('active');
            sidebarOverlay.classList.toggle('active');
        };

        sidebarToggle.addEventListener('click', toggleSidebar);
        sidebarOverlay.addEventListener('click', toggleSidebar);
        if (sbMobileClose) sbMobileClose.addEventListener('click', closeMobileSidebar);

        // Close sidebar when clicking any navigation or quick action item on mobile
        const sidebarButtons = document.querySelectorAll('.admin-tab-btn, .sb-action-link, .admin-profile-clickable');
        sidebarButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    closeMobileSidebar();
                }
            });
        });
    }

    // Collapsible Sidebar Groups (Web i Sistema / Dreceres)
    document.querySelectorAll('.sb-group-toggle').forEach(toggleBtn => {
        toggleBtn.addEventListener('click', () => {
            const grpId = toggleBtn.getAttribute('data-sb-group');
            const grpEl = grpId ? document.getElementById(grpId) : toggleBtn.closest('.sb-group');
            if (!grpEl) return;
            const isOpen = grpEl.classList.toggle('is-open');
            toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });
    });

    // Sidebar Quick Action Buttons
    const sbBtnEditHome = document.getElementById('sb-btn-edit-home-quick');
    if (sbBtnEditHome) {
        sbBtnEditHome.addEventListener('click', () => switchAdminTab('tab-home'));
    }

    const sbBtnPlusTask = document.getElementById('sb-btn-plus-task');
    if (sbBtnPlusTask) {
        sbBtnPlusTask.addEventListener('click', () => {
            switchAdminTab('tab-tasks');
            setTimeout(() => {
                if (typeof openKanbanTaskModal === 'function') openKanbanTaskModal(null, 'todo');
            }, 60);
        });
    }

    const sbQuickNews = document.getElementById('sb-quick-new-news');
    if (sbQuickNews) {
        sbQuickNews.addEventListener('click', () => window.open('editor.html', '_blank'));
    }

    const sbQuickEvent = document.getElementById('sb-quick-new-event');
    if (sbQuickEvent) {
        sbQuickEvent.addEventListener('click', () => {
            loadCategorySelects();
            if (formEvent) formEvent.reset();
            const idEl = document.getElementById('event-id');
            const titleModalEl = document.getElementById('event-modal-title');
            const dateInputEl = document.getElementById('event-date');
            if (idEl) idEl.value = '';
            if (titleModalEl) titleModalEl.textContent = 'Nou Acte';
            if (dateInputEl) dateInputEl.value = getMadridTodayStr();
            if (modalEvent) modalEvent.classList.add('active');
        });
    }

    // Sidebar Live Search & Cmd+K / Ctrl+K Shortcut
    const sbSearchInput = document.getElementById('sb-search-input');
    const sbSearchClear = document.getElementById('sb-search-clear');
    const sbSearchKbd = document.getElementById('sb-search-kbd');
    const sbEmptySearch = document.getElementById('sb-empty-search');

    if (sbSearchInput && sidebar) {
        const stripAccents = (str) => (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

        const applySidebarFilter = () => {
            const q = stripAccents(sbSearchInput.value.trim());
            if (sbSearchClear) sbSearchClear.style.display = q ? 'inline-flex' : 'none';
            if (sbSearchKbd) sbSearchKbd.style.display = q ? 'none' : '';

            const allItems = sidebar.querySelectorAll('.admin-tab-btn, .sb-action-link');
            let matchCount = 0;

            allItems.forEach(item => {
                const hay = stripAccents((item.textContent || '') + ' ' + (item.getAttribute('data-sb-keywords') || ''));
                const visible = !q || hay.includes(q);
                item.style.display = visible ? '' : 'none';
                if (visible) matchCount++;
            });

            sidebar.querySelectorAll('.sb-group').forEach(grp => {
                if (q) {
                    const hasVisibleChild = Array.from(grp.querySelectorAll('.admin-tab-btn, .sb-action-link')).some(el => el.style.display !== 'none');
                    grp.style.display = hasVisibleChild ? '' : 'none';
                    if (hasVisibleChild) grp.classList.add('is-open');
                } else {
                    grp.style.display = '';
                }
            });

            const divider = sidebar.querySelector('.sb-divider');
            if (divider) divider.style.display = q ? 'none' : '';
            if (sbEmptySearch) sbEmptySearch.style.display = (q && matchCount === 0) ? 'block' : 'none';
        };

        sbSearchInput.addEventListener('input', applySidebarFilter);

        sbSearchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                sbSearchInput.value = '';
                applySidebarFilter();
                sbSearchInput.blur();
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const firstMatch = Array.from(sidebar.querySelectorAll('.admin-tab-btn, .sb-action-link')).find(el => el.style.display !== 'none');
                if (firstMatch) {
                    firstMatch.click();
                    sbSearchInput.value = '';
                    applySidebarFilter();
                    sbSearchInput.blur();
                }
            }
        });

        if (sbSearchClear) {
            sbSearchClear.addEventListener('click', () => {
                sbSearchInput.value = '';
                applySidebarFilter();
                sbSearchInput.focus();
            });
        }

        document.addEventListener('keydown', (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                if (!document.body.classList.contains('admin-logged-in')) return;
                e.preventDefault();
                if (window.innerWidth <= 768 && sidebar && !sidebar.classList.contains('active')) {
                    sidebar.classList.add('active');
                    if (sidebarOverlay) sidebarOverlay.classList.add('active');
                }
                sbSearchInput.focus();
                sbSearchInput.select();
            }
        });
    }

    // 3. Populate and Manage News Table (P1: cercador + filtre d'estat + confirmació Bento)
    let adminNewsCache = [];
    let newsSearchQuery = '';
    let newsStatusFilter = 'all';
    let newsFiltersBound = false;

    function bindNewsFiltersOnce() {
        if (newsFiltersBound) return;
        newsFiltersBound = true;
        const searchEl = document.getElementById('news-search-input');
        if (searchEl) {
            searchEl.addEventListener('input', () => {
                newsSearchQuery = searchEl.value.trim().toLowerCase();
                renderNewsRows();
            });
        }
        document.querySelectorAll('#news-status-filters .admin-status-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                document.querySelectorAll('#news-status-filters .admin-status-pill').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                newsStatusFilter = pill.getAttribute('data-news-status') || 'all';
                renderNewsRows();
            });
        });
    }

    async function loadNewsTable() {
        bindNewsFiltersOnce();
        const tbody = document.getElementById('table-news-body');
        if (!tbody) return;

        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Carregant dades...</td></tr>';
        adminNewsCache = (await window.db.getNews()) || [];
        renderNewsRows();
    }

    function renderNewsRows() {
        const tbody = document.getElementById('table-news-body');
        if (!tbody) return;

        const now = new Date();
        const filtered = adminNewsCache.filter(item => {
            const status = item.status || 'published';
            const pubDateStr = item.published_at || item.created_at;
            const isFuturePub = pubDateStr && !isNaN(new Date(pubDateStr).getTime()) && new Date(pubDateStr) > now;
            const effectiveStatus = status === 'draft' ? 'draft' : ((status === 'scheduled' || isFuturePub) ? 'scheduled' : 'published');
            if (newsStatusFilter !== 'all' && effectiveStatus !== newsStatusFilter) return false;
            if (newsSearchQuery) {
                const hay = `${item.title || ''} ${item.title_es || ''} ${item.slug || ''} ${item.author || ''}`.toLowerCase();
                if (!hay.includes(newsSearchQuery)) return false;
            }
            return true;
        });

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted); padding: 1.5rem;">${adminNewsCache.length === 0 ? 'No hi ha notícies guardades.' : 'Cap notícia coincideix amb la cerca o filtre.'}</td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map(item => {
            const imgUrl = (!item.image_url) 
                ? 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&q=80&w=800'
                : (item.image_url.startsWith('http') || item.image_url.startsWith('data:image') || item.image_url.startsWith('/'))
                    ? item.image_url
                    : '../' + item.image_url;
            const escImgUrl = window.db.escapeHTML(imgUrl);
            const escTitle = window.db.escapeHTML(item.title);
            const escCreatedAt = window.db.escapeHTML(item.created_at);
            const escUpdatedAt = item.updated_at ? window.db.escapeHTML(item.updated_at) : '';
            const escId = window.db.escapeHTML(item.id);
            
            const now = new Date();
            const status = item.status || 'published';
            const pubDateStr = item.published_at || item.created_at;
            const isFuturePub = pubDateStr && !isNaN(new Date(pubDateStr).getTime()) && new Date(pubDateStr) > now;
            const isScheduled = status === 'scheduled' || isFuturePub;
            const isDraft = status === 'draft';

            let badgeBg = '#dcfce7';
            let badgeTextColors = '#15803d';
            let badgeText = 'Publicat';

            if (isDraft) {
                badgeBg = '#e2e8f0';
                badgeTextColors = '#475569';
                badgeText = 'Esborrany';
            } else if (isScheduled) {
                badgeBg = '#dbeafe';
                badgeTextColors = '#1e40af';
                badgeText = '⏰ Programat';
            }

            let displayDate = escCreatedAt;
            if (pubDateStr) {
                try {
                    const d = new Date(pubDateStr);
                    if (!isNaN(d.getTime())) {
                        displayDate = d.toLocaleString('ca-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                    }
                } catch (e) {}
            }
            
            return `
                <tr>
                    <td><img class="admin-table-img" src="${escImgUrl}" alt="Notícia"></td>
                    <td style="font-weight: 600;">
                        <div>${escTitle}</div>
                        <div style="margin-top: 0.35rem;">
                            <span style="font-size: 0.7rem; font-weight: 700; padding: 0.15rem 0.4rem; background-color: ${badgeBg}; color: ${badgeTextColors}; border-radius: 4px; text-transform: uppercase; display: inline-block; border: 1px solid rgba(0,0,0,0.05);">${badgeText}</span>
                        </div>
                    </td>
                    <td>
                        <div>Pub: ${displayDate}</div>
                        ${escUpdatedAt ? `<div style="font-size:0.75rem; color:var(--text-muted); margin-top:0.25rem;">Ed: ${escUpdatedAt}</div>` : ''}
                    </td>
                    <td>
                        <button class="btn btn-sm btn-edit-news" data-id="${escId}" style="padding: 0.35rem 0.6rem; margin-right: 0.5rem; background-color: var(--text-primary); color: var(--bg-primary); border-color: var(--text-primary);">
                            <i data-lucide="edit-3" style="width: 12px; height: 12px;"></i> Editar
                        </button>
                        <button class="btn btn-sm btn-danger btn-delete-news" data-id="${escId}" style="padding: 0.35rem 0.6rem;">
                            <i data-lucide="trash-2" style="width: 12px; height: 12px;"></i> Borrar
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        // Attach event listeners
        tbody.querySelectorAll('.btn-edit-news').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                window.open(`editor.html?id=${id}`, '_blank');
            });
        });

        tbody.querySelectorAll('.btn-delete-news').forEach(btn => {
            btn.addEventListener('click', async () => {
                const ok = await confirmAdminAction({
                    title: 'Esborrar notícia',
                    message: 'Estàs segur que vols esborrar aquesta notícia? Aquesta acció no es pot desfer.',
                    confirmLabel: 'Esborrar',
                    danger: true
                });
                if (ok) {
                    const id = btn.getAttribute('data-id');
                    await window.db.deleteNews(id);
                    if (window.db.logAdminAction) window.db.logAdminAction('news_delete', 'news', id);
                    showAdminToast('Notícia esborrada correctament.', 'success', 3500);
                    loadNewsTable();
                }
            });
        });

        if (window.lucide) window.lucide.createIcons();
    }

    // 4. Populate and Manage Events Table (P1: cercador de text + toggle ocultar actes passats)
    let eventsSearchQuery = '';
    let eventsHidePast = false;
    let eventsFiltersBound = false;

    function bindEventsFiltersOnce() {
        if (eventsFiltersBound) return;
        eventsFiltersBound = true;
        const searchEl = document.getElementById('events-search-input');
        if (searchEl) {
            searchEl.addEventListener('input', () => {
                eventsSearchQuery = searchEl.value.trim().toLowerCase();
                loadEventsTable();
            });
        }
        const hidePastBtn = document.getElementById('events-hide-past-toggle');
        if (hidePastBtn) {
            hidePastBtn.addEventListener('click', () => {
                eventsHidePast = !eventsHidePast;
                hidePastBtn.classList.toggle('active', eventsHidePast);
                hidePastBtn.setAttribute('aria-pressed', eventsHidePast ? 'true' : 'false');
                loadEventsTable();
            });
        }
    }

    async function loadEventsTable() {
        bindEventsFiltersOnce();
        const tbody = document.getElementById('table-events-body');
        if (!tbody) return;

        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Carregant dades...</td></tr>';
        const rawEvents = await window.db.getEvents();
        const events = (rawEvents || []).filter(e => e && e.id && !e.id.includes('config') && e.category !== 'config' && e.date !== '2099-12-31');
        const colors = window.db.getCategoryColors();

        if (events.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No hi ha actes registrats.</td></tr>';
            renderCalendarAdmin([]);
            return;
        }

        // Inicialitzar dates del calendari per defecte si estan buides
        if (currentCalendarYear === null || currentCalendarMonth === null) {
            const today = new Date();
            currentCalendarYear = today.getFullYear();
            currentCalendarMonth = today.getMonth();
        }

        // Control de visibilitat del botó per a netejar el filtre
        const clearBtn = document.getElementById('btn-clear-date-filter');
        if (clearBtn) {
            clearBtn.style.display = selectedDate ? 'block' : 'none';
        }

        // Filtrar els actes segons dia seleccionat, text i ocultar passats
        const todayStr = getMadridTodayStr();
        let eventsToShow = selectedDate ? events.filter(e => e.date === selectedDate) : events;
        if (eventsHidePast && !selectedDate) {
            eventsToShow = eventsToShow.filter(e => (e.date || '') >= todayStr);
        }
        if (eventsSearchQuery) {
            eventsToShow = eventsToShow.filter(e => {
                const hay = `${e.title || ''} ${e.title_es || ''} ${e.location || ''} ${e.category || ''} ${e.description || ''}`.toLowerCase();
                return hay.includes(eventsSearchQuery);
            });
        }

        // Renderitzar el calendari passant tots els actes per dibuixar els punts negres
        renderCalendarAdmin(events);

        if (eventsToShow.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No hi ha actes registrats per a aquest dia.</td></tr>';
            return;
        }

        tbody.innerHTML = eventsToShow.map(item => {
            const escDate = window.db.escapeHTML(item.date);
            const escTime = window.db.escapeHTML(item.time);
            const escTitle = window.db.escapeHTML(item.title);
            const escLoc = window.db.escapeHTML(item.location);
            const escId = window.db.escapeHTML(item.id);
            return `
                <tr>
                    <td>
                        <div class="event-date-cell">
                            <span class="event-date-val">${escDate}</span>
                            <span class="event-time-val"><i data-lucide="clock" style="width:11px; height:11px; display:inline; vertical-align:-1px; margin-right:2px;"></i>${escTime}</span>
                        </div>
                    </td>
                    <td style="font-weight: 500; word-break: break-word;">${escTitle}</td>
                    <td style="color: var(--text-secondary); word-break: break-word;">${escLoc}</td>
                    <td>
                        <div style="display: flex; gap: 0.2rem; flex-wrap: wrap;">
                            ${window.renderCategoryBadges(item.category, 'margin-top:0; padding: 2px 6px; font-size: 0.68rem;')}
                        </div>
                    </td>
                    <td>
                        <div class="event-actions">
                            <button class="btn-action btn-action-edit btn-edit-event" data-id="${escId}" title="Editar acte" aria-label="Editar acte">
                                <i data-lucide="edit-3" style="width: 14px; height: 14px;"></i>
                            </button>
                            <button class="btn-action btn-action-delete btn-delete-event" data-id="${escId}" title="Eliminar acte" aria-label="Eliminar acte">
                                <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        tbody.querySelectorAll('.btn-edit-event').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const item = events.find(e => e.id === id); // buscar en la llista completa
                if (item) {
                    formEvent.reset();
                    document.getElementById('event-id').value = item.id;
                    document.getElementById('event-title').value = item.title;
                    document.getElementById('event-date').value = item.date;
                    document.getElementById('event-time').value = item.time;
                    document.getElementById('event-location').value = item.location;
                    const eventCats = item.category ? item.category.split(',').map(c => c.trim()) : [];
                    const checkboxes = document.querySelectorAll('input[name="event-category-check"]');
                    checkboxes.forEach(cb => {
                        cb.checked = eventCats.includes(cb.value);
                    });
                    document.getElementById('event-description').value = item.description || '';
                    document.getElementById('event-long-description').value = item.long_description || '';
                    document.getElementById('event-image').value = item.image_url || '';
                    
                    // Spanish fields
                    document.getElementById('event-title-es').value = item.title_es || '';
                    document.getElementById('event-location-es').value = item.location_es || '';
                    document.getElementById('event-description-es').value = item.description_es || '';
                    document.getElementById('event-long-description-es').value = item.long_description_es || '';

                    document.getElementById('event-modal-title').textContent = 'Editar Acte';
                    modalEvent.classList.add('active');
                }
            });
        });

        tbody.querySelectorAll('.btn-delete-event').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (confirm('Estàs segur que vols esborrar aquest acte del programa?')) {
                    const id = btn.getAttribute('data-id');
                    await window.db.deleteEvent(id);
                    loadEventsTable(); // recarregar i repopular
                }
            });
        });

        if (window.lucide) window.lucide.createIcons();
    }

    // Funció per a renderitzar el widget de calendari al panell d'admin
    function renderCalendarAdmin(allEvents) {
        const widgetContainer = document.getElementById('admin-calendar-widget');
        if (!widgetContainer) return;

        const todayStr = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
        const monthsCa = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];
        const monthName = monthsCa[currentCalendarMonth];

        // Conjunt de dates que tenen actes en el sistema
        const eventDatesSet = new Set(allEvents.map(e => e.date));

        // Estructura de capçalera del calendari (Disseny Bento)
        let headerHtml = `
            <div class="calendar-header">
                <h3 class="calendar-month-year">${monthName} <span class="calendar-year-muted">${currentCalendarYear}</span></h3>
                <div class="calendar-nav-group">
                    <button type="button" class="calendar-nav-btn" id="admin-calendar-prev-btn" title="Anterior" aria-label="Mes anterior">
                        <i data-lucide="chevron-left"></i>
                    </button>
                    <button type="button" class="calendar-nav-btn" id="admin-calendar-next-btn" title="Següent" aria-label="Mes següent">
                        <i data-lucide="chevron-right"></i>
                    </button>
                </div>
            </div>
        `;

        let weekdaysCa = ['Dl', 'Dm', 'Dx', 'Dj', 'Dv', 'Ds', 'Dg'];
        let highlightWeekdayIdx = -1;
        const hlDateStr = selectedDate || todayStr;
        if (hlDateStr) {
            const hd = new Date(hlDateStr + 'T12:00:00');
            if (!isNaN(hd.getTime()) && hd.getFullYear() === currentCalendarYear && hd.getMonth() === currentCalendarMonth) {
                highlightWeekdayIdx = (hd.getDay() + 6) % 7;
            }
        }
        let bodyHtml = `
            <div class="calendar-weekdays">
                ${weekdaysCa.map((d, idx) => `<div class="${idx === highlightWeekdayIdx ? 'is-highlight' : ''}">${d}</div>`).join('')}
            </div>
            <div class="calendar-days ${calendarAnimationClass}">
        `;

        // Calcular dies
        const daysInMonth = new Date(currentCalendarYear, currentCalendarMonth + 1, 0).getDate();
        const prevMonthDays = new Date(currentCalendarYear, currentCalendarMonth, 0).getDate();
        
        let firstDayIndex = new Date(currentCalendarYear, currentCalendarMonth, 1).getDay(); // 0 = Dg, 1 = Dl...
        let startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

        // Dies del mes anterior
        for (let i = startOffset - 1; i >= 0; i--) {
            const dayNum = prevMonthDays - i;
            let prevMonthIndex = currentCalendarMonth - 1;
            let prevYear = currentCalendarYear;
            if (prevMonthIndex < 0) {
                prevMonthIndex = 11;
                prevYear--;
            }
            const dateStr = `${prevYear}-${String(prevMonthIndex + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const hasEvent = eventDatesSet.has(dateStr);
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            bodyHtml += `<div class="calendar-day other-month ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${hasEvent ? 'has-event' : ''}" data-date="${dateStr}">${dayNum}</div>`;
        }

        // Dies del mes actual
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${currentCalendarYear}-${String(currentCalendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const hasEvent = eventDatesSet.has(dateStr);
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            
            bodyHtml += `<div class="calendar-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${hasEvent ? 'has-event' : ''}" data-date="${dateStr}">${day}</div>`;
        }

        // Dies del mes següent
        const totalRenderedDays = startOffset + daysInMonth;
        const nextMonthDaysNeeded = 42 - totalRenderedDays;
        for (let day = 1; day <= nextMonthDaysNeeded; day++) {
            let nextMonthIndex = currentCalendarMonth + 1;
            let nextYear = currentCalendarYear;
            if (nextMonthIndex > 11) {
                nextMonthIndex = 0;
                nextYear++;
            }
            const dateStr = `${nextYear}-${String(nextMonthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const hasEvent = eventDatesSet.has(dateStr);
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            bodyHtml += `<div class="calendar-day other-month ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${hasEvent ? 'has-event' : ''}" data-date="${dateStr}">${day}</div>`;
        }

        bodyHtml += `</div>`;
        widgetContainer.innerHTML = headerHtml + bodyHtml;
        calendarAnimationClass = '';

        if (window.lucide) {
            window.lucide.createIcons();
        }

        // Navegació de mesos
        document.getElementById('admin-calendar-prev-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            calendarAnimationClass = 'slide-from-left';
            currentCalendarMonth--;
            if (currentCalendarMonth < 0) {
                currentCalendarMonth = 11;
                currentCalendarYear--;
            }
            renderCalendarAdmin(allEvents);
        });

        document.getElementById('admin-calendar-next-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            calendarAnimationClass = 'slide-from-right';
            currentCalendarMonth++;
            if (currentCalendarMonth > 11) {
                currentCalendarMonth = 0;
                currentCalendarYear++;
            }
            renderCalendarAdmin(allEvents);
        });

        // Click en els dies per a filtrar
        widgetContainer.querySelectorAll('.calendar-day').forEach(cell => {
            cell.addEventListener('click', () => {
                const clickedDateStr = cell.getAttribute('data-date');
                
                if (selectedDate === clickedDateStr) {
                    selectedDate = null;
                } else {
                    selectedDate = clickedDateStr;
                    
                    const [cYear, cMonth, cDay] = clickedDateStr.split('-').map(Number);
                    if (cYear !== currentCalendarYear || (cMonth - 1) !== currentCalendarMonth) {
                        currentCalendarYear = cYear;
                        currentCalendarMonth = cMonth - 1;
                    }
                }
                
                loadEventsTable(); // recarregar la taula amb el filtre de data
            });
        });
    }

    // 5. Populate and Manage Photos Table (P1: cercador de text + loading="lazy")
    let photosSearchQuery = '';
    let photosSearchBound = false;

    async function loadPhotosTable() {
        if (!photosSearchBound) {
            photosSearchBound = true;
            const ps = document.getElementById('photos-search-input');
            if (ps) {
                ps.addEventListener('input', () => {
                    photosSearchQuery = ps.value.trim().toLowerCase();
                    loadPhotosTable();
                });
            }
        }
        const tbody = document.getElementById('table-photos-body');
        if (!tbody) return;

        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Carregant dades...</td></tr>';
        const photos = await window.db.getPhotos();

        // Populate category filter dropdown
        const categories = [...new Set(photos.map(p => p.category))].filter(Boolean);
        const filterSelect = document.getElementById('admin-photo-filter');
        const currentFilter = filterSelect ? filterSelect.value : 'all';
        if (filterSelect) {
            let filterHTML = '<option value="all">Totes les categories</option>';
            categories.forEach(cat => {
                const safeCat = window.db.escapeHTML(cat);
                const selected = cat === currentFilter ? 'selected' : '';
                filterHTML += `<option value="${safeCat}" ${selected}>${safeCat}</option>`;
            });
            filterSelect.innerHTML = filterHTML;
        }

        // Populate category select in upload modal
        const selectCategory = document.getElementById('photo-category-select');
        if (selectCategory) {
            let selectHTML = '<option value="" disabled selected>Selecciona una categoria...</option>';
            categories.forEach(cat => {
                const safeCat = window.db.escapeHTML(cat);
                selectHTML += `<option value="${safeCat}">${safeCat}</option>`;
            });
            selectHTML += '<option value="__new__">+ Crear nova categoria...</option>';
            selectCategory.innerHTML = selectHTML;
        }

        const filterValue = filterSelect ? filterSelect.value : 'all';
        let filteredPhotos = filterValue === 'all' 
            ? photos 
            : photos.filter(p => p.category === filterValue);
        if (photosSearchQuery) {
            filteredPhotos = filteredPhotos.filter(p => `${p.title || ''} ${p.category || ''}`.toLowerCase().includes(photosSearchQuery));
        }

        if (filteredPhotos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">No hi ha fotografies amb els filtres actuals.</td></tr>';
            return;
        }

        tbody.innerHTML = filteredPhotos.map(item => {
            const imgUrl = (item.image_url.startsWith('http') || item.image_url.startsWith('data:image') || item.image_url.startsWith('/'))
                ? item.image_url
                : '../' + item.image_url;
            const escImgUrl = window.db.escapeHTML(imgUrl);
            const escTitle = window.db.escapeHTML(item.title);
            const escCat = window.db.escapeHTML(item.category || '');
            const escId = window.db.escapeHTML(item.id);
            return `
                <tr>
                    <td><img class="admin-table-img" src="${escImgUrl}" alt="Foto" loading="lazy"></td>
                    <td style="font-weight: 600;">${escTitle}</td>
                    <td>${escCat}</td>
                    <td>
                        <button class="btn btn-sm btn-danger btn-delete-photo" data-id="${escId}" style="padding: 0.35rem 0.75rem;">
                            <i data-lucide="trash-2" style="width: 12px; height: 12px;"></i> Borrar
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        tbody.querySelectorAll('.btn-delete-photo').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (confirm('Estàs segur que vols eliminar aquesta foto de la galeria?')) {
                    const id = btn.getAttribute('data-id');
                    await window.db.deletePhoto(id);
                    loadPhotosTable();
                }
            });
        });

        if (window.lucide) window.lucide.createIcons();
    }

    // 6. Modal Openers
    if (btnNewNews) {
        btnNewNews.addEventListener('click', () => {
            window.open('editor.html', '_blank');
        });
    }

    if (btnNewEvent) {
        btnNewEvent.addEventListener('click', () => {
            formEvent.reset();
            document.getElementById('event-id').value = '';
            document.getElementById('event-modal-title').textContent = 'Nou Acte';
            // Set default date as today
            document.getElementById('event-date').value = new Date().toISOString().split('T')[0];
            modalEvent.classList.add('active');
        });
    }

    if (btnNewPhoto) {
        btnNewPhoto.addEventListener('click', () => {
            formPhoto.reset();
            const newCategoryGroup = document.getElementById('new-category-group');
            const newCategoryGroupEs = document.getElementById('new-category-group-es');
            if (newCategoryGroup) newCategoryGroup.style.display = 'none';
            if (newCategoryGroupEs) newCategoryGroupEs.style.display = 'none';
            modalPhoto.classList.add('active');
        });
    }

    // Bind event listeners for dropdown category assignment and category filter
    const selectCategory = document.getElementById('photo-category-select');
    const newCategoryGroup = document.getElementById('new-category-group');
    const newCategoryGroupEs = document.getElementById('new-category-group-es');
    const inputNewCategory = document.getElementById('photo-category-new');
    const inputNewCategoryEs = document.getElementById('photo-category-new-es');
    
    if (selectCategory) {
        selectCategory.addEventListener('change', () => {
            if (selectCategory.value === '__new__') {
                if (newCategoryGroup) newCategoryGroup.style.display = 'block';
                if (newCategoryGroupEs) newCategoryGroupEs.style.display = 'block';
                if (inputNewCategory) {
                    inputNewCategory.required = true;
                    inputNewCategory.focus();
                }
                if (inputNewCategoryEs) {
                    inputNewCategoryEs.required = true;
                }
            } else {
                if (newCategoryGroup) newCategoryGroup.style.display = 'none';
                if (newCategoryGroupEs) newCategoryGroupEs.style.display = 'none';
                if (inputNewCategory) inputNewCategory.required = false;
                if (inputNewCategoryEs) inputNewCategoryEs.required = false;
            }
        });
    }

    const adminPhotoFilter = document.getElementById('admin-photo-filter');
    if (adminPhotoFilter) {
        adminPhotoFilter.addEventListener('change', () => {
            loadPhotosTable();
        });
    }

    // 7. Form Submissions (Add Content)


    if (formEvent) {
        formEvent.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = formEvent.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Guardant acte...';

            try {
                const id = document.getElementById('event-id').value;
                const title = document.getElementById('event-title').value;
                const date = document.getElementById('event-date').value;
                const time = document.getElementById('event-time').value;
                const location = document.getElementById('event-location').value;
                const checkboxes = document.querySelectorAll('input[name="event-category-check"]:checked');
                const category = Array.from(checkboxes).map(cb => cb.value).join(', ');

                if (category === '') {
                    alert("Si us plau, selecciona almenys una categoria.");
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Guardar';
                    return;
                }
                const description = document.getElementById('event-description').value;
                const long_description = document.getElementById('event-long-description').value;

                // Spanish fields
                const title_es = document.getElementById('event-title-es').value;
                const location_es = document.getElementById('event-location-es').value;
                const description_es = document.getElementById('event-description-es').value;
                const long_description_es = document.getElementById('event-long-description-es').value;
                
                const fileInput = document.getElementById('event-image-file');
                let image_url = document.getElementById('event-image').value.trim();

                if (fileInput && fileInput.files.length > 0) {
                    image_url = await window.db.uploadImage(fileInput.files[0]);
                }

                const eventData = { 
                    title, 
                    date, 
                    time, 
                    location, 
                    category, 
                    description, 
                    long_description, 
                    image_url,
                    title_es,
                    location_es,
                    description_es,
                    long_description_es
                };

                if (id) {
                    await window.db.editEvent(id, eventData);
                } else {
                    await window.db.addEvent(eventData);
                }
                
                modalEvent.classList.remove('active');
                formEvent.reset();
                loadEventsTable();
                loadOverviewDashboard();
            } catch (err) {
                console.error("Error saving event:", err);
                alert("S'ha produït un error al guardar l'acte.");
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Guardar Acte';
            }
        });
    }

    if (formPhoto) {
        formPhoto.addEventListener('submit', async (e) => {
            e.preventDefault();
            const titleInput = document.getElementById('photo-title').value.trim();
            const fileInput = document.getElementById('photo-file');
            
            let category = selectCategory ? selectCategory.value : '';
            if (category === '__new__' && inputNewCategory) {
                category = inputNewCategory.value.trim();
            }

            if (!category) {
                alert("Si us plau, selecciona o crea una categoria.");
                return;
            }

            const submitBtn = formPhoto.querySelector('button[type="submit"]');
            submitBtn.disabled = true;

            try {
                // If local files are selected, process multiple uploads
                if (fileInput && fileInput.files.length > 0) {
                    const files = fileInput.files;
                    submitBtn.textContent = `Pujant 1/${files.length} imatges...`;
                    
                    for (let i = 0; i < files.length; i++) {
                        const file = files[i];
                        submitBtn.textContent = `Pujant ${i + 1}/${files.length} imatges...`;
                        
                        const fileUrl = await window.db.uploadImage(file);
                        
                        // Determine photo title
                        let photoTitle = titleInput;
                        if (files.length > 1) {
                            if (photoTitle) {
                                photoTitle = `${photoTitle} (${i + 1})`;
                            } else {
                                photoTitle = file.name.split('.').slice(0, -1).join('.') || `Foto ${Date.now()}`;
                            }
                        } else if (!photoTitle) {
                            photoTitle = file.name.split('.').slice(0, -1).join('.') || `Foto ${Date.now()}`;
                        }

                        // Spanish photo title (we can append number just like Valencian)
                        const title_es_val = document.getElementById('photo-title-es').value.trim();
                        let photoTitleEs = title_es_val;
                        if (files.length > 1) {
                            if (photoTitleEs) {
                                photoTitleEs = `${photoTitleEs} (${i + 1})`;
                            } else {
                                photoTitleEs = photoTitle; // Fallback to Valencian title
                            }
                        } else if (!photoTitleEs) {
                            photoTitleEs = photoTitle;
                        }

                        // Spanish Category (if category is custom new category)
                        let category_es = category;
                        const selectCategory = document.getElementById('photo-category-select');
                        const inputNewCategoryEs = document.getElementById('photo-category-new-es');
                        if (selectCategory.value === '__new__' && inputNewCategoryEs) {
                            category_es = inputNewCategoryEs.value.trim() || category;
                        }

                        await window.db.addPhoto({ 
                            title: photoTitle, 
                            title_es: photoTitleEs,
                            image_url: fileUrl, 
                            category,
                            category_es
                        });
                    }
                } else {
                    // Single upload via URL
                    let image_url = document.getElementById('photo-image').value.trim();
                    if (!image_url) {
                        alert("Si us plau, introdueix una URL de la imatge o selecciona un o més fitxers locals.");
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Pujar Imatge';
                        return;
                    }
                    
                    let photoTitle = titleInput || `Foto URL ${Date.now()}`;
                    const title_es_val = document.getElementById('photo-title-es').value.trim();
                    let photoTitleEs = title_es_val || photoTitle;

                    let category_es = category;
                    const selectCategory = document.getElementById('photo-category-select');
                    const inputNewCategoryEs = document.getElementById('photo-category-new-es');
                    if (selectCategory.value === '__new__' && inputNewCategoryEs) {
                        category_es = inputNewCategoryEs.value.trim() || category;
                    }

                    await window.db.addPhoto({ 
                        title: photoTitle, 
                        title_es: photoTitleEs,
                        image_url, 
                        category,
                        category_es
                    });
                }
                
                modalPhoto.classList.remove('active');
                formPhoto.reset();
                const newCategoryGroup = document.getElementById('new-category-group');
                const newCategoryGroupEs = document.getElementById('new-category-group-es');
                if (newCategoryGroup) newCategoryGroup.style.display = 'none';
                if (newCategoryGroupEs) newCategoryGroupEs.style.display = 'none';
                loadPhotosTable();
            } catch (err) {
                console.error("Error adding photo:", err);
                alert("S'ha produït un error en pujar la imatge.");
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Pujar Imatge';
            }
        });
    }

    // Profile Form Event Listeners
    const profileForm = document.getElementById('profile-form');
    const profileNameInput = document.getElementById('profile-name-input');
    const profileAvatarUrlInput = document.getElementById('profile-avatar-url-input');
    const profileAvatarFile = document.getElementById('profile-avatar-file');
    const profilePreviewImg = document.getElementById('profile-preview-img');

    if (profileAvatarUrlInput && profilePreviewImg) {
        profileAvatarUrlInput.addEventListener('input', () => {
            profilePreviewImg.src = profileAvatarUrlInput.value || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=100";
        });
    }

    if (profileAvatarFile && profilePreviewImg && profileAvatarUrlInput) {
        profileAvatarFile.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            profilePreviewImg.style.opacity = "0.5";

            try {
                let url = "";
                // Always use window.db.uploadImage to enable client-side compression & avoid QuotaExceededError in localStorage
                if (window.db && typeof window.db.uploadImage === 'function') {
                    url = await window.db.uploadImage(file);
                    
                    // If Supabase is configured but the returned url is a local Base64 string, the upload to Storage failed
                    if (url.startsWith('data:') && window.db.isSupabaseConfigured()) {
                        throw new Error("No s'ha pogut pujar la imatge al servidor de Supabase (bucket 'photos'). Comprova la teva connexió o els permisos d'emmagatzematge del servidor.");
                    }
                } else {
                    const reader = new FileReader();
                    url = await new Promise((resolve) => {
                        reader.onload = (event) => resolve(event.target.result);
                        reader.readAsDataURL(file);
                    });
                }
                profileAvatarUrlInput.value = url;
                profilePreviewImg.src = url;
            } catch (err) {
                console.error("Error uploading profile photo:", err);
                alert("Error al carregar la foto de perfil: " + err.message);
                profileAvatarFile.value = ""; // clear selected file
            } finally {
                profilePreviewImg.style.opacity = "1";
            }
        });
    }

    if (profileForm) {
        profileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!currentUser) return;

            const submitBtn = profileForm.querySelector('button[type="submit"]');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="spin" data-lucide="loader" style="width: 14px; height: 14px; margin-right: 0.5rem; display: inline-block;"></i> Guardant...';
                if (window.lucide) window.lucide.createIcons();
            }

            try {
                const name = profileNameInput.value.trim();
                const avatarUrl = profileAvatarUrlInput.value.trim();

                await saveProfile(currentUser, name, avatarUrl);

                userGreeting.textContent = getTimeBasedGreeting(name);
                const profileName = document.querySelector('.admin-profile-name');
                const profileAvatar = document.querySelector('.admin-profile-avatar img');
                if (profileName) profileName.textContent = name;
                if (profileAvatar) profileAvatar.src = avatarUrl || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=100";

                if (window.db && typeof window.db.getAdminUsers === 'function') {
                    ovAdminUsers = await window.db.getAdminUsers().catch(() => ovAdminUsers);
                    populateTodoAssigneeSelect();
                    renderOverviewTodos();
                }

                alert("Perfil actualitzat correctament.");
            } catch (err) {
                console.error("Error saving profile:", err);
                alert("S'ha produït un error al guardar el perfil: " + err.message);
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = '<i data-lucide="save" style="width: 14px; height: 14px;"></i> Guardar Canvis';
                    if (window.lucide) window.lucide.createIcons();
                }
            }
        });
    }

    // Backup & Sync listeners
    const btnExportDb = document.getElementById('btn-export-db');
    const inputImportDb = document.getElementById('input-import-db');

    if (btnExportDb) {
        btnExportDb.addEventListener('click', async () => {
            try {
                const data = await window.db.exportLocalData();
                const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
                const downloadAnchor = document.createElement('a');
                downloadAnchor.setAttribute("href", dataStr);
                downloadAnchor.setAttribute("download", `ares_backup_${new Date().toISOString().split('T')[0]}.json`);
                document.body.appendChild(downloadAnchor);
                downloadAnchor.click();
                downloadAnchor.remove();
            } catch (err) {
                alert("Error en exportar la còpia de seguretat: " + err.message);
            }
        });
    }

    if (inputImportDb) {
        inputImportDb.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = async (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    if (!data.news && !data.events && !data.photos) {
                        throw new Error("El fitxer no té el format de còpia de seguretat correcte.");
                    }

                    // F9: Validació profunda de l'esquema de cada ítem abans d'importar
                    function validateNewsItem(item) {
                        if (!item || typeof item !== 'object') return false;
                        if (typeof item.id !== 'string' || item.id.length > 100) return false;
                        if (typeof item.title !== 'string' || item.title.length > 500) return false;
                        if (item.content && typeof item.content !== 'string') return false;
                        if (item.image_url && typeof item.image_url !== 'string') return false;
                        if (item.image_url && item.image_url.length > 2000) return false;
                        return true;
                    }
                    function validateEventItem(item) {
                        if (!item || typeof item !== 'object') return false;
                        if (typeof item.id !== 'string' || item.id.length > 100) return false;
                        if (typeof item.title !== 'string' || item.title.length > 500) return false;
                        if (item.date && !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) return false;
                        return true;
                    }
                    function validatePhotoItem(item) {
                        if (!item || typeof item !== 'object') return false;
                        if (typeof item.id !== 'string' || item.id.length > 100) return false;
                        if (typeof item.image_url !== 'string') return false;
                        return true;
                    }

                    const validNews = (data.news || []).filter(validateNewsItem);
                    const validEvents = (data.events || []).filter(validateEventItem);
                    const validPhotos = (data.photos || []).filter(validatePhotoItem);
                    const skipped = (data.news || []).length - validNews.length +
                                    (data.events || []).length - validEvents.length +
                                    (data.photos || []).length - validPhotos.length;

                    const countNews = validNews.length;
                    const countEvents = validEvents.length;
                    const countPhotos = validPhotos.length;

                    let confirmMsg = `Es restauraran:\n- ${countNews} notícies\n- ${countEvents} actes\n- ${countPhotos} fotos\n`;
                    if (skipped > 0) {
                        confirmMsg += `\n⚠️ ${skipped} ítem(s) descartats per tenir un format invàlid.\n`;
                    }
                    confirmMsg += "\nEstàs segur que vols continuar? Les dades existents es sobreescriuran/actualitzaran.";

                    const ok = await confirmAdminAction({
                        title: 'Previsualització d\'importació (Dry-Run)',
                        message: confirmMsg,
                        confirmLabel: `Importar (${countNews + countEvents + countPhotos} ítems)`,
                        danger: true
                    });
                    if (ok) {
                        // Importar només els ítems validats
                        const safeData = { news: validNews, events: validEvents, photos: validPhotos };
                        const result = await window.db.importBackup(safeData);
                        if (result.success) {
                            showAdminToast("Còpia de seguretat importada correctament!", 'success', 5000);
                            checkAuthState();
                        } else {
                            showAdminToast("Errors durant la importació: " + result.errors.join("; "), 'error', 7000);
                            checkAuthState();
                        }
                    }
                } catch (err) {
                    showAdminToast("Error en llegir o importar el fitxer: " + err.message, 'error', 6000);
                }
                inputImportDb.value = "";
            };
            reader.readAsText(file);
        });
    }

    // Category Colors Management functions & listeners
    function loadCategoryColorsForm() {
        const colors = window.db.getCategoryColors();
        const container = document.getElementById('category-cards-container');
        if (!container) return;

        container.innerHTML = Object.keys(colors).map(cat => {
            const catColors = colors[cat];
            const displayName = cat.charAt(0).toUpperCase() + cat.slice(1);
            const safeCat = window.db.escapeHTML(cat);
            const safeDisplayName = window.db.escapeHTML(displayName);
            const safeBg = window.db.escapeHTML(catColors.bg || '#e4e4e7');
            const safeText = window.db.escapeHTML(catColors.text || '#18181b');
            return `
                <div class="category-card" data-cat="${safeCat}" style="border: 1px solid var(--border-color); padding: 1.25rem; border-radius: 8px; background-color: var(--bg-secondary); position: relative;">
                    <button type="button" class="btn-delete-cat" data-cat="${safeCat}" style="position: absolute; top: 0.75rem; right: 0.75rem; background: none; border: none; color: #ef4444; cursor: pointer; padding: 0.25rem;" title="Eliminar Etiqueta">
                        <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                    </button>
                    <h5 style="margin-bottom: 1rem; text-transform: uppercase; font-size: 0.85rem; letter-spacing: 0.05em; font-family: var(--font-heading); border-left: 3px solid var(--text-primary); padding-left: 0.5rem; padding-right: 2rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${safeDisplayName}</h5>
                    <div class="form-group" style="margin-bottom: 0.75rem;">
                        <label style="font-size: 0.75rem; display: block; margin-bottom: 0.25rem; font-weight: 700; color: var(--text-secondary);">Color de fons</label>
                        <input type="color" class="color-bg-input" value="${safeBg}" style="width: 100%; height: 38px; padding: 0.25rem; border: 1px solid var(--border-color); cursor: pointer; border-radius: 4px; background: none;">
                    </div>
                    <div class="form-group" style="margin-bottom: 0;">
                        <label style="font-size: 0.75rem; display: block; margin-bottom: 0.25rem; font-weight: 700; color: var(--text-secondary);">Color del text</label>
                        <input type="color" class="color-text-input" value="${safeText}" style="width: 100%; height: 38px; padding: 0.25rem; border: 1px solid var(--border-color); cursor: pointer; border-radius: 4px; background: none;">
                    </div>
                </div>
            `;
        }).join('');

        // Re-attach delete listeners
        container.querySelectorAll('.btn-delete-cat').forEach(btn => {
            btn.addEventListener('click', async () => {
                const cat = btn.getAttribute('data-cat');
                if (confirm(`Estàs segur que vols esborrar l'etiqueta "${cat}"? Els actes d'aquesta categoria s'hauran de reassignar.`)) {
                    try {
                        await window.db.deleteCategory(cat);
                        loadCategoryColorsForm();
                        loadCategorySelects();
                        loadEventsTable();
                    } catch (err) {
                        console.error("Error deleting category:", err);
                        alert("Error en esborrar la categoria: " + (err.message || err));
                    }
                }
            });
        });

        if (window.lucide) window.lucide.createIcons();
    }

    function loadCategorySelects() {
        const colors = window.db.getCategoryColors();
        const container = document.getElementById('event-categories-checkboxes');
        if (container) {
            container.innerHTML = Object.keys(colors).map(cat => {
                const displayName = cat.charAt(0).toUpperCase() + cat.slice(1);
                const safeCat = window.db.escapeHTML(cat);
                const safeDisplayName = window.db.escapeHTML(displayName);
                return `
                    <label style="display: inline-flex; align-items: center; gap: 0.5rem; background-color: var(--bg-secondary); border: 1px solid var(--border-color); padding: 0.4rem 0.75rem; border-radius: 6px; cursor: pointer; font-size: 0.85rem; user-select: none;">
                        <input type="checkbox" name="event-category-check" value="${safeCat}" style="cursor: pointer;">
                        <span>${safeDisplayName}</span>
                    </label>
                `;
            }).join('');
        }
    }

    const btnNewCategory = document.getElementById('btn-new-category');
    if (btnNewCategory) {
        btnNewCategory.addEventListener('click', async () => {
            const name = prompt("Introdueix el nom de la nova etiqueta (ej. taurins, jocs, etc.):");
            if (name) {
                try {
                    const key = await window.db.addCategory(name);
                    if (key) {
                        loadCategoryColorsForm();
                        loadCategorySelects();
                    } else {
                        alert("Aquesta etiqueta ja existeix o el nom no és vàlid.");
                    }
                } catch (err) {
                    console.error("Error adding category:", err);
                    alert("Error en afegir la categoria: " + (err.message || err));
                }
            }
        });
    }

    const formColors = document.getElementById('form-category-colors');
    if (formColors) {
        formColors.addEventListener('submit', async (e) => {
            e.preventDefault();
            const colors = {};
            const cards = formColors.querySelectorAll('.category-card');
            cards.forEach(card => {
                const cat = card.getAttribute('data-cat');
                const bg = card.querySelector('.color-bg-input').value;
                const text = card.querySelector('.color-text-input').value;
                colors[cat] = { bg, text };
            });
            try {
                await window.db.saveCategoryColors(colors);
                alert('Colors de categoria guardats correctament.');
                loadEventsTable();
            } catch (err) {
                console.error("Error saving category colors:", err);
                alert("Error en guardar els colors: " + (err.message || err));
            }
        });
    }

    const btnResetColors = document.getElementById('btn-reset-colors');
    if (btnResetColors) {
        btnResetColors.addEventListener('click', async () => {
            if (confirm('Vols restablir els colors per defecte de les categories?')) {
                localStorage.removeItem('ares_category_colors');
                const defaults = window.db.getCategoryColors();
                try {
                    await window.db.saveCategoryColors(defaults);
                    loadCategoryColorsForm();
                    loadCategorySelects();
                    await loadEventsTable();
                } catch (err) {
                    console.error("Error resetting category colors:", err);
                    alert("Error en restablir els colors: " + (err.message || err));
                }
            }
        });
    }

    // Setup event translation button handler
    const btnTranslateEvent = document.getElementById('btn-translate-event');
    if (btnTranslateEvent) {
        btnTranslateEvent.addEventListener('click', async () => {
            const title = document.getElementById('event-title').value.trim();
            const location = document.getElementById('event-location').value.trim();
            const description = document.getElementById('event-description').value.trim();
            const longDesc = document.getElementById('event-long-description').value.trim();

            if (!title && !description) {
                alert("Si us plau, introdueix primer el títol o la descripció de l'acte en Valencià.");
                return;
            }

            const originalHTML = btnTranslateEvent.innerHTML;
            btnTranslateEvent.disabled = true;
            btnTranslateEvent.innerHTML = '<i data-lucide="loader" class="spin" style="width: 14px; height: 14px;"></i> Traduint...';
            if (window.lucide) window.lucide.createIcons();

            try {
                if (title) {
                    document.getElementById('event-title-es').value = await translateText(title);
                }
                if (location) {
                    document.getElementById('event-location-es').value = await translateText(location);
                }
                if (description) {
                    document.getElementById('event-description-es').value = await translateText(description);
                }
                if (longDesc) {
                    document.getElementById('event-long-description-es').value = await translateHTML(longDesc);
                }
            } catch (error) {
                console.error("Error durant la traducció de l'acte:", error);
                alert("S'ha produït un error durant la traducció automàtica: " + error.message);
            } finally {
                btnTranslateEvent.disabled = false;
                btnTranslateEvent.innerHTML = originalHTML;
                if (window.lucide) window.lucide.createIcons();
            }
        });
    }

    function chunkTextBySentences(text, maxLength = 450) {
        if (text.length <= maxLength) return [text];
        
        const sentences = text.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [text];
        const chunks = [];
        let currentChunk = '';
        
        for (const sentence of sentences) {
            if ((currentChunk + sentence).length > maxLength) {
                if (currentChunk.trim()) {
                    chunks.push(currentChunk.trim());
                }
                currentChunk = sentence;
                
                // If a single sentence is still longer than maxLength, force split it
                while (currentChunk.length > maxLength) {
                    let splitIdx = currentChunk.lastIndexOf(' ', maxLength);
                    if (splitIdx === -1) splitIdx = maxLength;
                    chunks.push(currentChunk.substring(0, splitIdx).trim());
                    currentChunk = currentChunk.substring(splitIdx);
                }
            } else {
                currentChunk += sentence;
            }
        }
        
        if (currentChunk.trim()) {
            chunks.push(currentChunk.trim());
        }
        
        return chunks;
    }

    async function translateTextDirect(text) {
        if (!text || !text.trim()) return '';
        try {
            let email = '';
            if (window.db && typeof window.db.getCurrentUser === 'function') {
                const user = await window.db.getCurrentUser();
                if (user && user.email) {
                    email = user.email;
                }
            }
            if (!email) {
                email = 'comissio@aresdelmaestrat.com';
            }
            if (window.db && window.db.supabase) {
                const { data, error } = await window.db.supabase.functions.invoke('translate-text', {
                    body: { text: text, email: email }
                });
                if (error) throw error;
                return data.translatedText;
            } else {
                const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=ca|es&de=${encodeURIComponent(email)}`;
                const res = await fetch(url);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                if (data && data.responseStatus && data.responseStatus !== 200) {
                    throw new Error(data.responseDetails || `API status ${data.responseStatus}`);
                }
                if (data && data.responseData && data.responseData.translatedText) {
                    return data.responseData.translatedText;
                }
                throw new Error('Invalid response format');
            }
        } catch (err) {
            console.error('Translation API call error:', err);
            throw err;
        }
    }

    async function translateText(text) {
        if (!text || !text.trim()) return '';
        
        if (text.length <= 450) {
            return await translateTextDirect(text);
        }
        
        const chunks = chunkTextBySentences(text, 450);
        const translatedChunks = [];
        
        for (const chunk of chunks) {
            if (!chunk.trim()) {
                translatedChunks.push(chunk);
                continue;
            }
            const translated = await translateTextDirect(chunk);
            translatedChunks.push(translated);
        }
        
        return translatedChunks.join(' ');
    }

    async function translateNode(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent;
            if (!text.trim()) return text;
            return await translateText(text);
        }
        
        if (node.nodeType === Node.ELEMENT_NODE) {
            const innerHTML = node.innerHTML;
            if (!innerHTML.trim()) return node.outerHTML;
            
            // Case 1: Fits in a single API query (preserves context and tags perfectly)
            if (innerHTML.length <= 450) {
                const translatedInner = await translateTextDirect(innerHTML);
                const clone = node.cloneNode(false);
                clone.innerHTML = translatedInner;
                return clone.outerHTML;
            }
            
            // Case 2: Exceeds 450 characters.
            // Check if it has any element children.
            const hasElementChildren = Array.from(node.childNodes).some(child => child.nodeType === Node.ELEMENT_NODE);
            
            if (!hasElementChildren) {
                // It's a plain block of text without inline tags, so we can chunk it safely by sentences.
                const translatedInner = await translateText(node.textContent);
                const clone = node.cloneNode(false);
                clone.innerHTML = translatedInner;
                return clone.outerHTML;
            }
            
            // Case 3: It is long and contains inline tags. We must recurse to translate each child separately.
            const clone = node.cloneNode(false);
            for (const child of node.childNodes) {
                clone.innerHTML += await translateNode(child);
            }
            return clone.outerHTML;
        }
        return '';
    }

    async function translateHTML(htmlStr) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlStr;
        let result = '';
        for (const node of tempDiv.childNodes) {
            result += await translateNode(node);
        }
        return result;
    }

    // FAQs Management
    let faqsList = [];

    async function loadFaqsAdmin() {
        try {
            faqsList = await window.db.getFAQs();
            renderFaqsTable();
        } catch (err) {
            console.error("Error loading FAQs in admin:", err);
        }
    }

    function renderFaqsTable() {
        const container = document.getElementById('faqs-list-container');
        if (!container) return;

        if (faqsList.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 2rem; color: var(--text-muted); background-color: var(--bg-secondary); border-radius: 8px; border: 1px dashed var(--border-color);">
                    No hi ha preguntes freqüents configurades.
                </div>
            `;
            return;
        }

        container.innerHTML = faqsList.map((faq, idx) => {
            const escQuestion = window.db.escapeHTML(faq.question);
            const escQuestionEs = window.db.escapeHTML(faq.question_es || faq.question);
            const escAnswer = window.db.escapeHTML(faq.answer);
            const escAnswerEs = window.db.escapeHTML(faq.answer_es || faq.answer);
            const escId = window.db.escapeHTML(faq.id);

            return `
                <div class="faq-admin-card" data-id="${escId}" style="border: 1px solid var(--border-color); border-radius: 8px; background-color: var(--bg-secondary); padding: 1.25rem; display: flex; flex-direction: column; gap: 0.75rem; position: relative;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem;">
                        <div style="flex-grow: 1; min-width: 0;">
                            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
                                <span style="font-size: 0.65rem; background-color: var(--text-primary); color: var(--bg-primary); padding: 0.15rem 0.4rem; border-radius: 4px; font-weight: 700; text-transform: uppercase;">VAL</span>
                                <h4 style="margin: 0; font-size: 0.95rem; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escQuestion}</h4>
                            </div>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <span style="font-size: 0.65rem; background-color: var(--text-muted); color: var(--bg-primary); padding: 0.15rem 0.4rem; border-radius: 4px; font-weight: 700; text-transform: uppercase;">ESP</span>
                                <h4 style="margin: 0; font-size: 0.95rem; font-weight: 700; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escQuestionEs}</h4>
                            </div>
                        </div>
                        <div style="display: flex; gap: 0.35rem; flex-shrink: 0;">
                            <button type="button" class="btn-move-faq-up" data-index="${idx}" ${idx === 0 ? 'disabled' : ''} style="background: none; border: 1px solid var(--border-color); color: var(--text-primary); cursor: pointer; padding: 0.35rem; border-radius: 4px; opacity: ${idx === 0 ? '0.3' : '1'};" title="Pujar">
                                <i data-lucide="arrow-up" style="width: 14px; height: 14px;"></i>
                            </button>
                            <button type="button" class="btn-move-faq-down" data-index="${idx}" ${idx === faqsList.length - 1 ? 'disabled' : ''} style="background: none; border: 1px solid var(--border-color); color: var(--text-primary); cursor: pointer; padding: 0.35rem; border-radius: 4px; opacity: ${idx === faqsList.length - 1 ? '0.3' : '1'};" title="Baixar">
                                <i data-lucide="arrow-down" style="width: 14px; height: 14px;"></i>
                            </button>
                            <button type="button" class="btn-edit-faq" data-id="${escId}" style="background: none; border: 1px solid var(--border-color); color: var(--text-primary); cursor: pointer; padding: 0.35rem; border-radius: 4px;" title="Editar">
                                <i data-lucide="edit-3" style="width: 14px; height: 14px;"></i>
                            </button>
                            <button type="button" class="btn-delete-faq" data-id="${escId}" style="background: none; border: 1px solid #ef4444; color: #ef4444; cursor: pointer; padding: 0.35rem; border-radius: 4px;" title="Eliminar">
                                <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                            </button>
                        </div>
                    </div>
                    <div style="font-size: 0.8rem; line-height: 1.4; color: var(--text-secondary); border-top: 1px solid var(--border-color); padding-top: 0.5rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                        ${escAnswer}
                    </div>
                </div>
            `;
        }).join('');

        // Bind delete buttons
        container.querySelectorAll('.btn-delete-faq').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                if (confirm('Vols esborrar aquesta pregunta freqüent?')) {
                    faqsList = faqsList.filter(f => f.id !== id);
                    renderFaqsTable();
                }
            });
        });

        // Bind edit buttons
        container.querySelectorAll('.btn-edit-faq').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const faq = faqsList.find(f => f.id === id);
                if (faq) {
                    openFaqModal(faq);
                }
            });
        });

        // Bind move buttons
        container.querySelectorAll('.btn-move-faq-up').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.getAttribute('data-index'), 10);
                if (index > 0) {
                    const temp = faqsList[index];
                    faqsList[index] = faqsList[index - 1];
                    faqsList[index - 1] = temp;
                    renderFaqsTable();
                }
            });
        });

        container.querySelectorAll('.btn-move-faq-down').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.getAttribute('data-index'), 10);
                if (index < faqsList.length - 1) {
                    const temp = faqsList[index];
                    faqsList[index] = faqsList[index + 1];
                    faqsList[index + 1] = temp;
                    renderFaqsTable();
                }
            });
        });

        if (window.lucide) window.lucide.createIcons();
    }

    function openFaqModal(faq = null) {
        const modal = document.getElementById('modal-faq');
        const form = document.getElementById('form-faq');
        const modalTitle = document.getElementById('faq-modal-title');
        
        if (!modal || !form) return;

        form.reset();
        
        if (faq) {
            modalTitle.textContent = "Editar FAQ";
            document.getElementById('faq-id').value = faq.id;
            document.getElementById('faq-question').value = faq.question;
            document.getElementById('faq-question-es').value = faq.question_es || faq.question;
            document.getElementById('faq-answer').value = faq.answer;
            document.getElementById('faq-answer-es').value = faq.answer_es || faq.answer;
        } else {
            modalTitle.textContent = "Nova FAQ";
            document.getElementById('faq-id').value = '';
        }

        modal.classList.add('active');
        if (window.lucide) window.lucide.createIcons();
    }

    // Setup FAQ management form and action buttons
    const btnNewFaq = document.getElementById('btn-new-faq');
    if (btnNewFaq) {
        btnNewFaq.addEventListener('click', () => {
            openFaqModal();
        });
    }

    const formFaq = document.getElementById('form-faq');
    if (formFaq) {
        formFaq.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = document.getElementById('faq-id').value;
            const question = document.getElementById('faq-question').value.trim();
            const question_es = document.getElementById('faq-question-es').value.trim();
            const answer = document.getElementById('faq-answer').value.trim();
            const answer_es = document.getElementById('faq-answer-es').value.trim();

            if (id) {
                // Edit existing
                const index = faqsList.findIndex(f => f.id === id);
                if (index !== -1) {
                    faqsList[index] = { id, question, question_es, answer, answer_es };
                }
            } else {
                // Add new
                faqsList.push({
                    id: 'faq-' + Date.now(),
                    question,
                    question_es,
                    answer,
                    answer_es
                });
            }

            closeModal('modal-faq');
            renderFaqsTable();
        });
    }

    const btnSaveFaqs = document.getElementById('btn-save-faqs');
    if (btnSaveFaqs) {
        btnSaveFaqs.addEventListener('click', async () => {
            try {
                btnSaveFaqs.disabled = true;
                const originalText = btnSaveFaqs.innerHTML;
                btnSaveFaqs.innerHTML = '<i data-lucide="loader-2" class="animate-spin" style="width: 16px; height: 16px; margin-right: 0.5rem;"></i> Guardant...';
                if (window.lucide) window.lucide.createIcons();

                await window.db.saveFAQs(faqsList);
                alert('Preguntes freqüents (FAQs) guardades correctament.');

                btnSaveFaqs.innerHTML = originalText;
                btnSaveFaqs.disabled = false;
                if (window.lucide) window.lucide.createIcons();
            } catch (err) {
                console.error("Error saving FAQs:", err);
                alert("Error en guardar les FAQs: " + (err.message || err));
                btnSaveFaqs.disabled = false;
            }
        });
    }

    const btnResetFaqs = document.getElementById('btn-reset-faqs');
    if (btnResetFaqs) {
        btnResetFaqs.addEventListener('click', async () => {
            if (confirm('Vols restablir les FAQs a la configuració per defecte? Es perdran les modificacions actuals.')) {
                localStorage.removeItem('ares_faqs');
                try {
                    btnResetFaqs.disabled = true;
                    faqsList = await window.db.getFAQs();
                    await window.db.saveFAQs(faqsList);
                    renderFaqsTable();
                    alert('FAQs restablides correctament.');
                    btnResetFaqs.disabled = false;
                } catch (err) {
                    console.error("Error resetting FAQs:", err);
                    alert("Error en restablir les FAQs: " + (err.message || err));
                    btnResetFaqs.disabled = false;
                }
            }
        });
    }

    // Countdown Config Management
    async function loadCountdownAdmin() {
        try {
            const config = await window.db.getCountdown();
            const enabledInput = document.getElementById('countdown-enabled');
            const statusText = document.getElementById('countdown-status-text');
            const titleInput = document.getElementById('countdown-title');
            const titleEsInput = document.getElementById('countdown-title-es');
            const targetDateInput = document.getElementById('countdown-target-date');
            const targetTimeInput = document.getElementById('countdown-target-time');
            const descInput = document.getElementById('countdown-description');
            const descEsInput = document.getElementById('countdown-description-es');

            if (enabledInput) {
                enabledInput.checked = config.enabled !== false;
                if (statusText) statusText.textContent = enabledInput.checked ? 'ACTIVAT' : 'DESACTIVAT';
            }
            if (titleInput) titleInput.value = config.title || '';
            if (titleEsInput) titleEsInput.value = config.title_es || '';
            if (descInput) descInput.value = config.description || '';
            if (descEsInput) descEsInput.value = config.description_es || '';

            if (config.target_date) {
                const parts = String(config.target_date).split('T');
                const isoDay = /^\d{4}-\d{2}-\d{2}$/.test(parts[0]) ? parts[0] : '2026-08-16';
                if (targetDateInput) {
                    targetDateInput.value = isoDay;
                    targetDateInput.dispatchEvent(new Event('change', { bubbles: true }));
                }
                if (targetTimeInput && parts[1]) {
                    targetTimeInput.value = parts[1].substring(0, 5) || '00:00';
                } else if (targetTimeInput) {
                    targetTimeInput.value = '00:00';
                }
            } else if (targetDateInput) {
                targetDateInput.value = '2026-08-16';
                targetDateInput.dispatchEvent(new Event('change', { bubbles: true }));
            }
        } catch (err) {
            console.error("Error loading countdown config in admin:", err);
        }
    }

    const countdownEnabledCheckbox = document.getElementById('countdown-enabled');
    if (countdownEnabledCheckbox) {
        countdownEnabledCheckbox.addEventListener('change', () => {
            const statusText = document.getElementById('countdown-status-text');
            if (statusText) {
                statusText.textContent = countdownEnabledCheckbox.checked ? 'ACTIVAT' : 'DESACTIVAT';
            }
        });
    }

    const countdownForm = document.getElementById('countdown-form');
    if (countdownForm) {
        countdownForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSave = document.getElementById('btn-save-countdown');
            try {
                if (btnSave) {
                    btnSave.disabled = true;
                    btnSave.innerHTML = '<i data-lucide="loader-2" class="animate-spin" style="width: 16px; height: 16px;"></i> Guardant...';
                    if (window.lucide) window.lucide.createIcons();
                }

                const enabled = document.getElementById('countdown-enabled').checked;
                const title = document.getElementById('countdown-title').value.trim();
                const title_es = document.getElementById('countdown-title-es').value.trim();
                const dateVal = document.getElementById('countdown-target-date').value;
                const timeVal = document.getElementById('countdown-target-time').value || '00:00';
                const description = document.getElementById('countdown-description').value.trim();
                const description_es = document.getElementById('countdown-description-es').value.trim();

                const target_date = `${dateVal}T${timeVal}:00`;

                const configData = {
                    enabled,
                    title,
                    title_es,
                    target_date,
                    description,
                    description_es
                };

                await window.db.saveCountdown(configData);
                alert('Configuració del compte enrere guardada correctament.');

            } catch (err) {
                console.error("Error saving countdown config:", err);
                alert("Error en guardar la configuració del compte enrere: " + (err.message || err));
            } finally {
                if (btnSave) {
                    btnSave.disabled = false;
                    btnSave.innerHTML = '<i data-lucide="save" style="width: 16px; height: 16px;"></i> Guardar Canvis';
                    if (window.lucide) window.lucide.createIcons();
                }
            }
        });
    }

    const btnResetCountdown = document.getElementById('btn-reset-countdown');
    if (btnResetCountdown) {
        btnResetCountdown.addEventListener('click', async () => {
            if (confirm('Vols restablir el compte enrere a la configuració per defecte?')) {
                localStorage.removeItem('ares_countdown');
                try {
                    const defaults = window.db.getDefaultCountdown();
                    await window.db.saveCountdown(defaults);
                    await loadCountdownAdmin();
                    alert('Compte enrere restablit correctament.');
                } catch (err) {
                    console.error("Error resetting countdown:", err);
                    alert("Error en restablir el compte enrere: " + (err.message || err));
                }
            }
        });
    }

    // Home Layout & Module Management
    const HOME_BLOCK_NAMES = {
        'welcome-section': { name: '📝 Missatge de Benvinguda (Capçalera)', desc: 'Mòdul de text inicial de la portada' },
        'countdown-section': { name: '⏱️ Compte Enrere', desc: 'Temporitzador d\'inici de les festes' },
        'noticies': { name: '📰 Últimes Notícies', desc: 'Carrusel / Llistat de les 3 últimes notícies' },
        'events-highlight-section': { name: '📅 Pròxims Actes Destacats', desc: 'Tarjetes de pròxims actes del programa' },
        'oratge': { name: '☀️ Previsió del Temps', desc: 'Widget del clima a Ares del Maestrat' },
        'faqs-section': { name: '❓ Preguntes Freqüents (FAQs)', desc: 'Acordeó de dubtes habituals' },
        'cta-section': { name: '📣 Banner Final (Crida a l\'Acció)', desc: 'Banner inferior d\'enllaç a la programació' }
    };

    let currentHomeConfig = null;

    async function loadHomeAdmin() {
        try {
            currentHomeConfig = await window.db.getHomeConfig();

            const welcomeInput = document.getElementById('home-welcome-text');
            const welcomeEsInput = document.getElementById('home-welcome-text-es');

            if (welcomeInput) welcomeInput.value = currentHomeConfig.welcome_text || '';
            if (welcomeEsInput) welcomeEsInput.value = currentHomeConfig.welcome_text_es || '';

            renderHomeBlocksList();
        } catch (err) {
            console.error("Error loading home config in admin:", err);
        }
    }

    function renderHomeBlocksList() {
        const container = document.getElementById('home-blocks-reorder-container');
        if (!container || !currentHomeConfig) return;

        const allBlockKeys = Object.keys(HOME_BLOCK_NAMES);
        let blockOrder = currentHomeConfig.block_order || [];
        
        allBlockKeys.forEach(key => {
            if (!blockOrder.includes(key)) {
                blockOrder.push(key);
            }
        });
        currentHomeConfig.block_order = blockOrder;

        const hiddenBlocks = currentHomeConfig.hidden_blocks || [];

        container.innerHTML = blockOrder.map((blockKey, index) => {
            const blockInfo = HOME_BLOCK_NAMES[blockKey] || { name: blockKey, desc: '' };
            const isHidden = hiddenBlocks.includes(blockKey);
            const isFirst = index === 0;
            const isLast = index === blockOrder.length - 1;

            let editBtnHtml = '';
            if (blockKey === 'welcome-section') {
                editBtnHtml = `
                    <button type="button" class="btn btn-sm btn-secondary" onclick="openWelcomeModal()" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 0.35rem;" title="Editar missatge de benvinguda en pop-up">
                        <i data-lucide="edit-3" style="width: 14px; height: 14px;"></i>
                        <span>Editar</span>
                    </button>
                `;
            } else if (blockKey === 'countdown-section') {
                editBtnHtml = `
                    <button type="button" class="btn btn-sm btn-secondary" onclick="openCountdownModal()" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 0.35rem;" title="Editar compte enrere en pop-up">
                        <i data-lucide="edit-3" style="width: 14px; height: 14px;"></i>
                        <span>Editar</span>
                    </button>
                `;
            }

            return `
                <div class="home-block-item ${isHidden ? 'is-hidden-block' : ''}" draggable="true" data-block-key="${blockKey}" style="display: flex; align-items: center; justify-content: space-between; padding: 0.85rem 1.25rem; background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 8px; flex-wrap: wrap; gap: 0.75rem; opacity: ${isHidden ? '0.5' : '1'}; transition: all 0.2s ease; cursor: grab;">
                    <div style="display: flex; align-items: center; gap: 0.75rem; min-width: 250px; user-select: none;">
                        <i data-lucide="grip-vertical" style="width: 18px; height: 18px; color: var(--text-muted); flex-shrink: 0;"></i>
                        <span style="font-size: 0.8rem; font-weight: 700; font-family: var(--font-heading); color: var(--text-muted); width: 24px;">#${index + 1}</span>
                        <div>
                            <strong style="display: block; font-size: 0.95rem; color: var(--text-primary);">${blockInfo.name}</strong>
                            <span style="font-size: 0.8rem; color: var(--text-secondary); font-weight: 300;">${blockInfo.desc}</span>
                        </div>
                    </div>

                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        ${editBtnHtml}

                        <button type="button" class="btn btn-sm ${isHidden ? 'btn-secondary' : ''}" onclick="toggleHomeBlockVisibility('${blockKey}')" style="padding: 0.35rem 0.65rem; font-size: 0.75rem;" title="${isHidden ? 'Mostrar bloc' : 'Ocultar bloc'}">
                            <i data-lucide="${isHidden ? 'eye-off' : 'eye'}" style="width: 14px; height: 14px;"></i>
                            <span>${isHidden ? 'Ocult' : 'Visible'}</span>
                        </button>

                        <button type="button" class="btn btn-sm btn-secondary" onclick="moveHomeBlock('${blockKey}', -1)" ${isFirst ? 'disabled style="opacity:0.4;"' : ''} title="Pujar posició">
                            <i data-lucide="chevron-up" style="width: 14px; height: 14px;"></i>
                        </button>

                        <button type="button" class="btn btn-sm btn-secondary" onclick="moveHomeBlock('${blockKey}', 1)" ${isLast ? 'disabled style="opacity:0.4;"' : ''} title="Baixar posició">
                            <i data-lucide="chevron-down" style="width: 14px; height: 14px;"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        if (window.lucide) window.lucide.createIcons();
        initHomeDragAndDrop();
    }

    function initHomeDragAndDrop() {
        const container = document.getElementById('home-blocks-reorder-container');
        if (!container) return;

        let draggedKey = null;

        const items = container.querySelectorAll('.home-block-item');
        items.forEach(item => {
            item.addEventListener('dragstart', (e) => {
                draggedKey = item.getAttribute('data-block-key');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', draggedKey);
                item.style.opacity = '0.4';
                item.style.transform = 'scale(0.98)';
            });

            item.addEventListener('dragend', () => {
                item.style.opacity = item.classList.contains('is-hidden-block') ? '0.5' : '1';
                item.style.transform = 'none';
                items.forEach(el => el.style.border = '1px solid var(--border-color)');
            });

            item.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                item.style.border = '2px dashed var(--text-primary)';
            });

            item.addEventListener('dragleave', () => {
                item.style.border = '1px solid var(--border-color)';
            });

            item.addEventListener('drop', (e) => {
                e.preventDefault();
                item.style.border = '1px solid var(--border-color)';
                const targetKey = item.getAttribute('data-block-key');

                if (draggedKey && targetKey && draggedKey !== targetKey) {
                    const order = currentHomeConfig.block_order;
                    const fromIdx = order.indexOf(draggedKey);
                    const toIdx = order.indexOf(targetKey);

                    if (fromIdx !== -1 && toIdx !== -1) {
                        order.splice(fromIdx, 1);
                        order.splice(toIdx, 0, draggedKey);
                        renderHomeBlocksList();
                        if (window.db && typeof window.db.saveHomeConfig === 'function') {
                            window.db.saveHomeConfig(currentHomeConfig).catch(console.error);
                        }
                    }
                }
            });
        });
    }

    window.openWelcomeModal = async function() {
        if (!currentHomeConfig) {
            currentHomeConfig = await window.db.getHomeConfig();
        }
        const wIn = document.getElementById('modal-welcome-text');
        const wEsIn = document.getElementById('modal-welcome-text-es');
        if (wIn) wIn.value = currentHomeConfig.welcome_text || '';
        if (wEsIn) wEsIn.value = currentHomeConfig.welcome_text_es || '';
        if (typeof window.openModal === 'function') {
            window.openModal('modal-edit-welcome');
        } else {
            const el = document.getElementById('modal-edit-welcome');
            if (el) el.classList.add('active');
        }
    };

    window.openCountdownModal = async function() {
        const config = await window.db.getCountdown();
        const enabledCb = document.getElementById('modal-countdown-enabled');
        const dateIn = document.getElementById('modal-countdown-date');
        const timeIn = document.getElementById('modal-countdown-time');
        const titleIn = document.getElementById('modal-countdown-title');
        const titleEsIn = document.getElementById('modal-countdown-title-es');
        const descIn = document.getElementById('modal-countdown-desc');
        const descEsIn = document.getElementById('modal-countdown-desc-es');

        if (enabledCb) enabledCb.checked = config.enabled !== false;
        if (dateIn) dateIn.value = config.target_date || '2026-08-16';
        if (timeIn) timeIn.value = config.target_time || '12:00';
        if (titleIn) titleIn.value = config.title || 'FESTES D\'ARES 2026';
        if (titleEsIn) titleEsIn.value = config.title_es || 'FIESTAS DE ARES 2026';
        if (descIn) descIn.value = config.description || '';
        if (descEsIn) descEsIn.value = config.description_es || '';

        if (typeof window.openModal === 'function') {
            window.openModal('modal-edit-countdown');
        } else {
            const el = document.getElementById('modal-edit-countdown');
            if (el) el.classList.add('active');
        }
    };

    window.moveHomeBlock = async function(blockKey, direction) {
        if (!currentHomeConfig || !currentHomeConfig.block_order) return;
        const index = currentHomeConfig.block_order.indexOf(blockKey);
        if (index === -1) return;
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= currentHomeConfig.block_order.length) return;

        const temp = currentHomeConfig.block_order[index];
        currentHomeConfig.block_order[index] = currentHomeConfig.block_order[targetIndex];
        currentHomeConfig.block_order[targetIndex] = temp;

        renderHomeBlocksList();
        try {
            await window.db.saveHomeConfig(currentHomeConfig);
        } catch (e) {
            console.error("Error auto-saving home block order:", e);
        }
    };

    window.toggleHomeBlockVisibility = async function(blockKey) {
        if (!currentHomeConfig) currentHomeConfig = await window.db.getHomeConfig();
        if (!currentHomeConfig.hidden_blocks) currentHomeConfig.hidden_blocks = [];
        const idx = currentHomeConfig.hidden_blocks.indexOf(blockKey);
        if (idx === -1) {
            currentHomeConfig.hidden_blocks.push(blockKey);
        } else {
            currentHomeConfig.hidden_blocks.splice(idx, 1);
        }
        renderHomeBlocksList();
        try {
            await window.db.saveHomeConfig(currentHomeConfig);
        } catch (e) {
            console.error("Error auto-saving home block visibility:", e);
        }
    };

    const btnGoToCountdown = document.getElementById('btn-go-to-countdown');
    if (btnGoToCountdown) {
        btnGoToCountdown.addEventListener('click', () => {
            window.openCountdownModal();
        });
    }

    const formModalWelcome = document.getElementById('form-modal-welcome');
    if (formModalWelcome) {
        formModalWelcome.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btn-save-modal-welcome');
            try {
                if (btn) {
                    btn.disabled = true;
                    btn.innerHTML = '<i data-lucide="loader-2" class="animate-spin" style="width: 16px; height: 16px;"></i> Guardant...';
                    if (window.lucide) window.lucide.createIcons();
                }

                if (!currentHomeConfig) currentHomeConfig = await window.db.getHomeConfig();

                const welcomeVal = document.getElementById('modal-welcome-text').value.trim();
                const welcomeEsVal = document.getElementById('modal-welcome-text-es').value.trim();

                currentHomeConfig.welcome_text = welcomeVal;
                currentHomeConfig.welcome_text_es = welcomeEsVal;

                await window.db.saveHomeConfig(currentHomeConfig);

                const wIn = document.getElementById('home-welcome-text');
                const wEsIn = document.getElementById('home-welcome-text-es');
                if (wIn) wIn.value = welcomeVal;
                if (wEsIn) wEsIn.value = welcomeEsVal;

                const modal = document.getElementById('modal-edit-welcome');
                if (modal) modal.classList.remove('active');

                alert('Missatge de benvinguda actualitzat correctament.');

            } catch (err) {
                console.error("Error saving welcome text from modal:", err);
                alert("Error en guardar el missatge de benvinguda: " + (err.message || err));
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '<i data-lucide="save" style="width: 16px; height: 16px;"></i> Guardar Canvis';
                    if (window.lucide) window.lucide.createIcons();
                }
            }
        });
    }

    const formModalCountdown = document.getElementById('form-modal-countdown');
    if (formModalCountdown) {
        formModalCountdown.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btn-save-modal-countdown');
            try {
                if (btn) {
                    btn.disabled = true;
                    btn.innerHTML = '<i data-lucide="loader-2" class="animate-spin" style="width: 16px; height: 16px;"></i> Guardant...';
                    if (window.lucide) window.lucide.createIcons();
                }

                const updatedConfig = {
                    enabled: document.getElementById('modal-countdown-enabled').checked,
                    target_date: document.getElementById('modal-countdown-date').value,
                    target_time: document.getElementById('modal-countdown-time').value,
                    title: document.getElementById('modal-countdown-title').value.trim(),
                    title_es: document.getElementById('modal-countdown-title-es').value.trim(),
                    description: document.getElementById('modal-countdown-desc').value.trim(),
                    description_es: document.getElementById('modal-countdown-desc-es').value.trim()
                };

                await window.db.saveCountdown(updatedConfig);
                await loadCountdownAdmin();

                const modal = document.getElementById('modal-edit-countdown');
                if (modal) modal.classList.remove('active');

                alert('Compte enrere actualitzat correctament.');

            } catch (err) {
                console.error("Error saving countdown from modal:", err);
                alert("Error en guardar el compte enrere: " + (err.message || err));
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '<i data-lucide="save" style="width: 16px; height: 16px;"></i> Guardar Canvis';
                    if (window.lucide) window.lucide.createIcons();
                }
            }
        });
    }

    const homeForm = document.getElementById('home-form');
    if (homeForm) {
        homeForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSave = document.getElementById('btn-save-home');
            try {
                if (btnSave) {
                    btnSave.disabled = true;
                    btnSave.innerHTML = '<i data-lucide="loader-2" class="animate-spin" style="width: 16px; height: 16px;"></i> Guardant...';
                    if (window.lucide) window.lucide.createIcons();
                }

                if (!currentHomeConfig) currentHomeConfig = await window.db.getHomeConfig();

                const welcomeInput = document.getElementById('home-welcome-text');
                const welcomeEsInput = document.getElementById('home-welcome-text-es');
                if (welcomeInput) currentHomeConfig.welcome_text = welcomeInput.value.trim();
                if (welcomeEsInput) currentHomeConfig.welcome_text_es = welcomeEsInput.value.trim();

                await window.db.saveHomeConfig(currentHomeConfig);
                alert('Configuració de la Home guardada correctament.');

            } catch (err) {
                console.error("Error saving home config:", err);
                alert("Error en guardar la configuració de la home: " + (err.message || err));
            } finally {
                if (btnSave) {
                    btnSave.disabled = false;
                    btnSave.innerHTML = '<i data-lucide="save" style="width: 16px; height: 16px;"></i> Guardar Canvis de la Home';
                    if (window.lucide) window.lucide.createIcons();
                }
            }
        });
    }

    const btnResetHome = document.getElementById('btn-reset-home');
    if (btnResetHome) {
        btnResetHome.addEventListener('click', async () => {
            if (confirm('Vols restablir l\'ordre i els textos de la home per defecte?')) {
                localStorage.removeItem('ares_home_config');
                try {
                    const defaults = window.db.getDefaultHomeConfig();
                    await window.db.saveHomeConfig(defaults);
                    await loadHomeAdmin();
                    alert('Home restablida per defecte correctament.');
                } catch (err) {
                    console.error("Error resetting home config:", err);
                    alert("Error en restablir la home: " + (err.message || err));
                }
            }
        });
    }

    // =============================================
    // CAMISETES / RESERVATIONS MANAGEMENT
    // =============================================
    
    const SIZES_ORDER = ['S','M','L','XL','2XL','3XL','4XL','5XL','6XL','7XL'];
    let reservationsOpen = true;
    let allReservations = [];

    async function loadReservationsTab() {
        await loadShopConfig();
        await loadReservationsTable();
        await loadProductsTable();
    }

    async function loadShopConfig() {
        try {
            const config = await window.db.getShopConfig();
            reservationsOpen = config.open !== false;
            updateReservationsToggleUI();
        } catch (e) {
            reservationsOpen = true;
            updateReservationsToggleUI();
        }
    }

    function updateReservationsToggleUI() {
        const btn = document.getElementById('btn-toggle-reservations');
        const label = document.getElementById('toggle-reservations-label');
        const banner = document.getElementById('reservations-status-banner');
        if (!btn || !label || !banner) return;

        if (reservationsOpen) {
            label.textContent = 'Tancar Reserves';
            btn.style.backgroundColor = '#ef4444';
            btn.style.color = '#fff';
            btn.style.borderColor = '#ef4444';
            banner.style.display = 'block';
            banner.style.background = '#dcfce7';
            banner.style.color = '#15803d';
            banner.style.border = '1px solid #bbf7d0';
            banner.textContent = '✅ Les reserves estan OBERTES. Els usuaris poden fer reserves a la web.';
        } else {
            label.textContent = 'Obrir Reserves';
            btn.style.backgroundColor = '';
            btn.style.color = '';
            btn.style.borderColor = '';
            banner.style.display = 'block';
            banner.style.background = '#fee2e2';
            banner.style.color = '#b91c1c';
            banner.style.border = '1px solid #fecaca';
            banner.textContent = '🔒 Les reserves estan TANCADES. El formulari de reserves no és visible a la web.';
        }
    }

    let selectedProductFilters = [];

    async function populateReservationProductFilter() {
        const container = document.getElementById('product-dropdown-container');
        const itemsContainer = document.getElementById('filter-products-items');
        const dropdownBtn = document.getElementById('filter-products-btn');
        const dropdownContent = document.getElementById('filter-products-dropdown');
        const clearBtn = document.getElementById('filter-products-clear-btn');
        if (!container || !itemsContainer) return;

        try {
            const products = await window.db.getProducts();
            const addedNames = new Set();
            const productNamesList = [];

            if (products && products.length > 0) {
                products.forEach(p => {
                    const name = p.name || p.slug;
                    if (name && !addedNames.has(name.toLowerCase())) {
                        addedNames.add(name.toLowerCase());
                        productNamesList.push(name);
                    }
                });
            }

            // Also inspect allReservations for products or multi-product orders
            if (Array.isArray(allReservations) && allReservations.length > 0) {
                allReservations.forEach(r => {
                    if (r.product_name && !addedNames.has(r.product_name.toLowerCase())) {
                        addedNames.add(r.product_name.toLowerCase());
                        productNamesList.push(r.product_name);
                    }
                    if (Array.isArray(r.items)) {
                        r.items.forEach(it => {
                            const itName = it.name || it.name_es;
                            if (itName && !addedNames.has(itName.toLowerCase())) {
                                addedNames.add(itName.toLowerCase());
                                productNamesList.push(itName);
                            }
                        });
                    }
                });
            }

            // Build checkboxes HTML
            itemsContainer.innerHTML = productNamesList.map(name => {
                const isChecked = selectedProductFilters.includes(name);
                const escName = window.db.escapeHTML ? window.db.escapeHTML(name) : name;
                return `
                    <label class="filter-dropdown-item" style="display:flex;align-items:center;gap:0.65rem;padding:0.5rem 0.75rem;border-radius:8px;cursor:pointer;font-size:0.825rem;color:var(--text-secondary);transition:var(--transition);user-select:none;margin:0;font-family:var(--font-body);">
                        <input type="checkbox" value="${escName}" ${isChecked ? 'checked' : ''} style="cursor:pointer;width:15px;height:15px;accent-color:var(--text-primary);margin:0;flex-shrink:0;">
                        <span style="font-weight:500;flex-grow:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escName}">${escName}</span>
                    </label>
                `;
            }).join('');

            // Update label
            updateProductFilterLabel();

            // Setup listeners once
            if (!container.dataset.listenerAttached) {
                dropdownBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const isShown = dropdownContent.classList.contains('show') || dropdownContent.style.display === 'block';
                    if (isShown) {
                        dropdownContent.style.display = 'none';
                        dropdownContent.classList.remove('show');
                        dropdownBtn.classList.remove('active-dropdown');
                    } else {
                        dropdownContent.style.display = 'block';
                        dropdownContent.classList.add('show');
                        dropdownBtn.classList.add('active-dropdown');
                    }
                });

                dropdownContent.addEventListener('click', (e) => {
                    e.stopPropagation();
                });

                document.addEventListener('click', () => {
                    dropdownContent.style.display = 'none';
                    dropdownContent.classList.remove('show');
                    dropdownBtn.classList.remove('active-dropdown');
                });

                if (clearBtn) {
                    clearBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        selectedProductFilters = [];
                        itemsContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                            cb.checked = false;
                        });
                        updateProductFilterLabel();
                        renderReservationsUI();
                    });
                }

                container.dataset.listenerAttached = 'true';
            }

            // Re-bind checkbox listeners
            itemsContainer.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
                checkbox.addEventListener('change', () => {
                    const val = checkbox.value;
                    if (checkbox.checked) {
                        if (!selectedProductFilters.includes(val)) {
                            selectedProductFilters.push(val);
                        }
                    } else {
                        selectedProductFilters = selectedProductFilters.filter(item => item !== val);
                    }
                    updateProductFilterLabel();
                    renderReservationsUI();
                });
            });

        } catch(e) {
            console.warn('Error populating product filter dropdown:', e);
        }
    }

    function updateProductFilterLabel() {
        const labelEl = document.getElementById('filter-products-label');
        const dropdownBtn = document.getElementById('filter-products-btn');
        if (!labelEl || !dropdownBtn) return;

        if (selectedProductFilters.length === 0) {
            labelEl.textContent = 'Tots els productes';
            dropdownBtn.classList.remove('active-filter');
        } else if (selectedProductFilters.length === 1) {
            const name = selectedProductFilters[0];
            labelEl.textContent = name.length > 20 ? name.substring(0, 18) + '...' : name;
            dropdownBtn.classList.add('active-filter');
        } else {
            labelEl.textContent = `${selectedProductFilters.length} productes`;
            dropdownBtn.classList.add('active-filter');
        }
    }

    async function loadReservationsTab() {
        await loadProductsTable();
        await loadReservationsTable();
        await populateReservationProductFilter();
    }

    async function loadReservationsTable() {
        const tbody = document.getElementById('reservations-tbody');
        if (tbody && (!allReservations || allReservations.length === 0)) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--text-muted);">Carregant...</td></tr>';
        }

        try {
            allReservations = await window.db.getReservations();
            renderReservationsUI();
            await populateReservationProductFilter();
        } catch (err) {
            console.error('Error loading reservations:', err);
            if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:#ef4444;">Error: ${err.message}</td></tr>`;
        }
    }

    let reservationSearchQuery = '';
    let reservationStatusFilter = 'all'; // 'all' | 'pending' | 'paid' | 'cancelled'
    const selectedReservationIds = new Set();
    let reservationsToolbarBound = false;

    function getFilteredReservations(includeStatusAndSearch = true) {
        let list = allReservations || [];
        if (selectedProductFilters.length > 0) {
            list = list.filter(r => {
                return selectedProductFilters.some(filterVal => {
                    const q = filterVal.toLowerCase();
                    const pName = (r.product_name || 'Samarreta homenatge Ares SD').toLowerCase();
                    const pSlug = (r.product_slug || '').toLowerCase();
                    const pConcept = (r.concept || '').toLowerCase();
                    let matchesItem = false;
                    if (Array.isArray(r.items) && r.items.length > 0) {
                        matchesItem = r.items.some(it => {
                            const itName = (it.name || it.name_es || '').toLowerCase();
                            const itSlug = (it.slug || '').toLowerCase();
                            return itName.includes(q) || q.includes(itName) || (itSlug && itSlug.includes(q));
                        });
                    }
                    return pName.includes(q) || q.includes(pName) || pSlug.includes(q) || pConcept.includes(q) || matchesItem;
                });
            });
        }
        if (includeStatusAndSearch) {
            if (reservationStatusFilter === 'paid') {
                list = list.filter(r => r.status === 'paid');
            } else if (reservationStatusFilter === 'cancelled') {
                list = list.filter(r => r.status === 'cancelled');
            } else if (reservationStatusFilter === 'pending') {
                list = list.filter(r => r.status !== 'paid' && r.status !== 'cancelled');
            }
            if (reservationSearchQuery) {
                const sq = reservationSearchQuery.toLowerCase();
                list = list.filter(r => {
                    const hay = `${r.name || ''} ${r.surname || ''} ${r.email || ''} ${r.concept || ''} ${r.product_name || ''} ${r.clean_notes || r.notes || ''}`.toLowerCase();
                    return hay.includes(sq);
                });
            }
        }
        return list;
    }

    function updateReservationsBulkBar() {
        const bar = document.getElementById('reservations-bulk-bar');
        const countEl = document.getElementById('reservations-bulk-count');
        const selectAll = document.getElementById('reservations-select-all');
        if (!bar) return;
        const count = selectedReservationIds.size;
        bar.style.display = count > 0 ? 'flex' : 'none';
        if (countEl) countEl.textContent = `${count} ${count === 1 ? 'seleccionada' : 'seleccionades'}`;
        if (selectAll) {
            const visibleIds = getFilteredReservations(true).map(r => String(r.id));
            selectAll.checked = visibleIds.length > 0 && visibleIds.every(id => selectedReservationIds.has(id));
            selectAll.indeterminate = count > 0 && !selectAll.checked;
        }
    }

    function bindReservationsToolbarOnce() {
        if (reservationsToolbarBound) return;
        reservationsToolbarBound = true;

        const searchInput = document.getElementById('reservations-search-input');
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                reservationSearchQuery = searchInput.value.trim();
                renderReservationsUI();
            });
        }

        document.querySelectorAll('#reservations-status-filters .admin-status-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                document.querySelectorAll('#reservations-status-filters .admin-status-pill').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                reservationStatusFilter = pill.getAttribute('data-res-status') || 'all';
                renderReservationsUI();
            });
        });

        const selectAll = document.getElementById('reservations-select-all');
        if (selectAll) {
            selectAll.addEventListener('change', () => {
                const visible = getFilteredReservations(true);
                if (selectAll.checked) {
                    visible.forEach(r => selectedReservationIds.add(String(r.id)));
                } else {
                    visible.forEach(r => selectedReservationIds.delete(String(r.id)));
                }
                renderReservationsUI();
            });
        }

        const btnClear = document.getElementById('btn-bulk-clear-res');
        if (btnClear) {
            btnClear.addEventListener('click', () => {
                selectedReservationIds.clear();
                renderReservationsUI();
            });
        }

        const btnBulkCsv = document.getElementById('btn-bulk-csv-res');
        if (btnBulkCsv) {
            btnBulkCsv.addEventListener('click', () => {
                const chosen = (allReservations || []).filter(r => selectedReservationIds.has(String(r.id)));
                downloadReservationsCSV(chosen);
            });
        }

        const btnBulkValidate = document.getElementById('btn-bulk-validate-res');
        if (btnBulkValidate) {
            btnBulkValidate.addEventListener('click', async () => {
                const targets = (allReservations || []).filter(r => selectedReservationIds.has(String(r.id)) && r.status !== 'paid');
                if (targets.length === 0) {
                    showAdminToast('Les reserves seleccionades ja estan marcades com a pagades.', 'info', 3500);
                    return;
                }
                const ok = await confirmAdminAction({
                    title: 'Validar pagament en lot',
                    message: `Marcaràs ${targets.length} reserves com a PAGADES i s'enviarà el correu de confirmació als clients corresponents. Vols continuar?`,
                    confirmLabel: `Validar (${targets.length})`
                });
                if (!ok) return;

                btnBulkValidate.disabled = true;
                let okCount = 0;
                let emailFail = 0;
                for (const r of targets) {
                    try {
                        await window.db.updateReservationStatus(r.id, 'paid');
                        r.status = 'paid';
                        okCount++;
                        if (r.email) {
                            try { await window.db.sendPaymentConfirmationEmail(r); } catch (_) { emailFail++; }
                        }
                    } catch (err) {
                        console.error('Bulk validate DB error:', err);
                    }
                }
                selectedReservationIds.clear();
                btnBulkValidate.disabled = false;
                renderReservationsUI();
                showAdminToast(`✓ ${okCount} reserves validades${emailFail > 0 ? ` (${emailFail} correus amb avís)` : ''}.`, okCount > 0 ? 'success' : 'error', 5000);
            });
        }

        const btnBulkCancel = document.getElementById('btn-bulk-cancel-res');
        if (btnBulkCancel) {
            btnBulkCancel.addEventListener('click', async () => {
                const targets = (allReservations || []).filter(r => selectedReservationIds.has(String(r.id)) && r.status !== 'cancelled');
                if (targets.length === 0) return;
                const ok = await confirmAdminAction({
                    title: 'Cancel·lar reserves seleccionades',
                    message: `Estàs a punt de marcar ${targets.length} reserves com a CANCEL·LADES. Vols continuar?`,
                    confirmLabel: `Cancel·lar (${targets.length})`,
                    danger: true
                });
                if (!ok) return;

                btnBulkCancel.disabled = true;
                let okCount = 0;
                for (const r of targets) {
                    try {
                        await window.db.updateReservationStatus(r.id, 'cancelled');
                        r.status = 'cancelled';
                        okCount++;
                    } catch (err) {
                        console.error('Bulk cancel DB error:', err);
                    }
                }
                selectedReservationIds.clear();
                btnBulkCancel.disabled = false;
                renderReservationsUI();
                showAdminToast(`✓ ${okCount} reserves cancel·lades.`, 'success', 4000);
            });
        }
    }

    function renderReservationsUI() {
        bindReservationsToolbarOnce();
        const tbody = document.getElementById('reservations-tbody');
        const statsEl = document.getElementById('reservations-stats');
        if (!tbody) return;

        // Product-filtered list for KPI stats; full filtered list (product + status + search) for table rows
        const productFiltered = getFilteredReservations(false);
        const displayReservations = getFilteredReservations(true);

        if (!allReservations || allReservations.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-muted);">No hi ha reserves encara.</td></tr>';
            if (statsEl) statsEl.innerHTML = '';
            updateReservationsBulkBar();
            return;
        }

        if (displayReservations.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-muted);">No s\'han trobat reserves amb els filtres actuals.</td></tr>';
        } else {
            // Table rows (No horizontal scroll needed)
            tbody.innerHTML = displayReservations.map(r => {
                const isPaid = r.status === 'paid';
                const isCancelled = r.status === 'cancelled';

                let statusBadge = '';
                if (isPaid) {
                    statusBadge = '<span style="font-size:0.72rem;font-weight:700;padding:0.25rem 0.5rem;background:#dcfce7;color:#15803d;border-radius:6px;text-transform:uppercase;white-space:nowrap;display:inline-flex;align-items:center;gap:0.3rem;"><i data-lucide="check-circle-2" style="width:12px;height:12px;"></i> Pagat</span>';
                } else if (isCancelled) {
                    statusBadge = '<span style="font-size:0.72rem;font-weight:700;padding:0.25rem 0.5rem;background:#fee2e2;color:#b91c1c;border-radius:6px;text-transform:uppercase;white-space:nowrap;display:inline-flex;align-items:center;gap:0.3rem;"><i data-lucide="x-circle" style="width:12px;height:12px;"></i> Cancel·lada</span>';
                } else {
                    statusBadge = '<span style="font-size:0.72rem;font-weight:700;padding:0.25rem 0.5rem;background:#fef9c3;color:#854d0e;border-radius:6px;text-transform:uppercase;white-space:nowrap;display:inline-flex;align-items:center;gap:0.3rem;"><i data-lucide="clock" style="width:12px;height:12px;"></i> Pendent</span>';
                }

                const dateStr = r.created_at ? new Date(r.created_at).toLocaleDateString('ca-ES', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : '-';
                const amount = r.amount_cents ? (r.amount_cents / 100).toFixed(2) + '€' : '-';
                const escId = window.db.escapeHTML ? window.db.escapeHTML(String(r.id || '')) : String(r.id || '');
                const escName = window.db.escapeHTML ? window.db.escapeHTML(r.name + ' ' + r.surname) : (r.name + ' ' + r.surname);
                const escEmail = window.db.escapeHTML ? window.db.escapeHTML(r.email || '') : (r.email || '');
                // P0 Fix: Si és una comanda d'un sol article/menú però r.size diu "Vàries talles", mostrar la talla/menú real de l'article
                let rawSize = r.size || '';
                if ((!rawSize || rawSize === 'Vàries talles' || rawSize === 'Varias tallas') && Array.isArray(r.items) && r.items.length === 1 && r.items[0].size) {
                    rawSize = r.items[0].size;
                }
                const escSize = window.db.escapeHTML ? window.db.escapeHTML(rawSize) : rawSize;
                const escProd = window.db.escapeHTML ? window.db.escapeHTML(r.product_name || 'Samarreta homenatge Ares SD') : (r.product_name || 'Samarreta homenatge Ares SD');
                const escNotes = (r.clean_notes || r.notes || '')
                    .replace(/<!--ORDER_METADATA:[\s\S]*?-->/g, '')
                    .replace(/\[(?:Producte|Comanda):\s*[^\]]+\]\s*/gi, '')
                    .replace(/^Observacions:\s*/i, '')
                    .trim();

                let shortSize = escSize;
                let sizeSubtitle = '';
                if (escSize.includes(':')) {
                    const parts = escSize.split(':');
                    shortSize = parts[0].trim();
                    sizeSubtitle = parts.slice(1).join(':').trim();
                } else if (escSize.length > 15) {
                    shortSize = escSize.slice(0, 15) + '…';
                    sizeSubtitle = escSize;
                }

                let prodDetailsHtml = '';
                if (Array.isArray(r.items) && r.items.length > 1) {
                    const itemsList = r.items.map(it => {
                        const itName = window.db.escapeHTML ? window.db.escapeHTML(it.name || it.name_es || 'Producte') : (it.name || it.name_es || 'Producte');
                        const itSize = window.db.escapeHTML ? window.db.escapeHTML(it.size || 'Talla Única') : (it.size || 'Talla Única');
                        return `· ${it.quantity}x ${itName} (${itSize})`;
                    }).join('<br>');
                    prodDetailsHtml = `
                        <div style="font-size:0.75rem;font-weight:700;color:var(--text-primary);margin-top:0.25rem;">
                            📦 ${escProd}
                        </div>
                        <div style="font-size:0.7rem;color:var(--text-secondary);margin-top:0.15rem;line-height:1.3;padding-left:0.5rem;border-left:2px solid var(--border-color);">
                            ${itemsList}
                        </div>
                    `;
                } else if (Array.isArray(r.items) && r.items.length === 1) {
                    const singleItem = r.items[0];
                    const singleName = window.db.escapeHTML ? window.db.escapeHTML(singleItem.name || escProd) : (singleItem.name || escProd);
                    prodDetailsHtml = `
                        <div style="font-size:0.75rem;font-weight:700;color:var(--text-primary);margin-top:0.25rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                            📦 ${singleName}
                        </div>
                    `;
                } else {
                    prodDetailsHtml = `
                        <div style="font-size:0.75rem;font-weight:700;color:var(--text-primary);margin-top:0.25rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                            📦 ${escProd}
                        </div>
                    `;
                }

                let notesBadgeHtml = '';
                if (escNotes) {
                    notesBadgeHtml = `
                        <div style="font-size:0.7rem;color:#b45309;background:#fef3c7;border:1px solid #fde68a;border-radius:4px;padding:0.2rem 0.45rem;margin-top:0.25rem;display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;" title="${window.db.escapeHTML ? window.db.escapeHTML(escNotes) : escNotes}">
                            💬 <em>${window.db.escapeHTML ? window.db.escapeHTML(escNotes) : escNotes}</em>
                        </div>
                    `;
                }

                let actionsHtml = '';
                if (isPaid) {
                    actionsHtml = `
                        <div style="display:flex;gap:3px;align-items:center;justify-content:flex-end;">
                            <button class="btn btn-sm btn-send-pickup-email" data-id="${escId}" data-tooltip="Enviar avís de recollida a aquest client" aria-label="Enviar avís de recollida a aquest client" title="Enviar avís de recollida a aquest client" style="width:28px;height:28px;padding:0;color:#2563eb;border-color:#bfdbfe;background:#eff6ff;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer;flex-shrink:0;">
                                <i data-lucide="package" style="width:14px;height:14px;"></i>
                            </button>
                            <button class="btn btn-sm btn-resend-paid-email" data-id="${escId}" data-tooltip="Reenviar correu de pagament" aria-label="Reenviar correu de pagament" title="Reenviar correu de pagament" style="width:28px;height:28px;padding:0;color:#15803d;border-color:#86efac;background:#f0fdf4;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer;flex-shrink:0;">
                                <i data-lucide="mail" style="width:14px;height:14px;"></i>
                            </button>
                            <button class="btn btn-sm btn-secondary btn-toggle-status" data-id="${escId}" data-target="pending_transfer" data-tooltip="Canviar estat a pendent" aria-label="Canviar estat a pendent" title="Canviar estat a pendent" style="width:28px;height:28px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer;flex-shrink:0;">
                                <i data-lucide="rotate-ccw" style="width:13px;height:13px;"></i>
                            </button>
                            <button class="btn btn-sm btn-secondary btn-toggle-status" data-id="${escId}" data-target="cancelled" data-tooltip="Cancel·lar reserva" aria-label="Cancel·lar reserva" title="Cancel·lar reserva" style="width:28px;height:28px;padding:0;color:#ef4444;border-color:#fca5a5;background:transparent;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer;flex-shrink:0;">
                                <i data-lucide="x" style="width:14px;height:14px;"></i>
                            </button>
                            <button class="btn-action btn-action-delete btn-delete-reservation" data-id="${escId}" data-tooltip="Eliminar del registre" aria-label="Eliminar del registre" title="Eliminar del registre" style="width:28px;height:28px;padding:0;border:1px solid #ef4444;background:transparent;color:#ef4444;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                                <i data-lucide="trash-2" style="width:13px;height:13px;"></i>
                            </button>
                        </div>
                    `;
                } else if (isCancelled) {
                    actionsHtml = `
                        <div style="display:flex;gap:3px;align-items:center;justify-content:flex-end;">
                            <button class="btn btn-sm btn-secondary btn-toggle-status" data-id="${escId}" data-target="pending_transfer" data-tooltip="Reactivar reserva" aria-label="Reactivar reserva" title="Reactivar reserva" style="width:28px;height:28px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer;flex-shrink:0;">
                                <i data-lucide="rotate-ccw" style="width:13px;height:13px;"></i>
                            </button>
                            <button class="btn-action btn-action-delete btn-delete-reservation" data-id="${escId}" data-tooltip="Eliminar del registre" aria-label="Eliminar del registre" title="Eliminar del registre" style="width:28px;height:28px;padding:0;border:1px solid #ef4444;background:transparent;color:#ef4444;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                                <i data-lucide="trash-2" style="width:13px;height:13px;"></i>
                            </button>
                        </div>
                    `;
                } else {
                    actionsHtml = `
                        <div style="display:flex;gap:3px;align-items:center;justify-content:flex-end;">
                            <button class="btn btn-sm btn-toggle-status" data-id="${escId}" data-target="paid" data-tooltip="Validar pagament i enviar correu" aria-label="Validar pagament i enviar correu" title="Validar pagament i enviar correu" style="width:28px;height:28px;padding:0;background:#15803d;color:#fff;border-color:#15803d;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer;flex-shrink:0;">
                                <i data-lucide="check" style="width:15px;height:15px;"></i>
                            </button>
                            <button class="btn btn-sm btn-secondary btn-toggle-status" data-id="${escId}" data-target="cancelled" data-tooltip="Cancel·lar reserva" aria-label="Cancel·lar reserva" title="Cancel·lar reserva" style="width:28px;height:28px;padding:0;color:#ef4444;border-color:#fca5a5;background:transparent;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer;flex-shrink:0;">
                                <i data-lucide="x" style="width:14px;height:14px;"></i>
                            </button>
                            <button class="btn-action btn-action-delete btn-delete-reservation" data-id="${escId}" data-tooltip="Eliminar del registre" aria-label="Eliminar del registre" title="Eliminar del registre" style="width:28px;height:28px;padding:0;border:1px solid #ef4444;background:transparent;color:#ef4444;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                                <i data-lucide="trash-2" style="width:13px;height:13px;"></i>
                            </button>
                        </div>
                    `;
                }

                const isChecked = selectedReservationIds.has(String(r.id));
                return `<tr style="${isCancelled ? 'opacity: 0.6; background: rgba(0,0,0,0.02);' : ''}">
                    <td style="padding:0.5rem 0.5rem;text-align:center;width:34px;">
                        <input type="checkbox" class="res-row-checkbox" data-id="${escId}" ${isChecked ? 'checked' : ''} aria-label="Seleccionar reserva de ${escName}" style="width:16px;height:16px;cursor:pointer;">
                    </td>
                    <td style="padding:0.5rem 0.6rem;max-width:260px;">
                        <div style="font-weight:700;font-size:0.85rem;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escName}</div>
                        <div style="font-size:0.72rem;color:var(--text-secondary);margin-top:0.15rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escEmail}</div>
                        ${prodDetailsHtml}
                        ${notesBadgeHtml}
                    </td>
                    <td style="text-align:center;padding:0.5rem 0.35rem;min-width:90px;max-width:140px;">
                        <div style="font-weight:800;font-size:0.85rem;white-space:nowrap;">
                            ${shortSize} <span style="font-size:0.72rem;color:var(--text-secondary);font-weight:400;">×${r.quantity || 1}</span>
                        </div>
                        ${sizeSubtitle ? `<div style="font-size:0.68rem;color:var(--text-muted);line-height:1.15;margin-top:2px;" title="${escSize}">${sizeSubtitle}</div>` : ''}
                    </td>
                    <td style="font-weight:700;font-size:0.85rem;padding:0.5rem 0.35rem;white-space:nowrap;">${amount}</td>
                    <td style="padding:0.5rem 0.35rem;white-space:nowrap;text-align:center;">${statusBadge}</td>
                    <td style="font-size:0.72rem;color:var(--text-secondary);padding:0.5rem 0.35rem;white-space:nowrap;">${dateStr}</td>
                    <td style="white-space:nowrap;text-align:right;padding:0.5rem 0.6rem;width:155px;flex-shrink:0;">
                        ${actionsHtml}
                    </td>
                </tr>`;
            }).join('');
        }

        // Stats (P0+P1 Fix: basat en filtre de producte i incloent tots els estats pendents)
        const statsSource = productFiltered;
        const activeReservations = statsSource.filter(r => r.status !== 'cancelled');
        const totalUnits = activeReservations.reduce((a, r) => a + (r.quantity || 1), 0);
        const totalRevenue = activeReservations.filter(r => r.status === 'paid').reduce((a, r) => a + (r.amount_cents || 0), 0);
        const paidCount = statsSource.filter(r => r.status === 'paid').length;
        const cancelledCount = statsSource.filter(r => r.status === 'cancelled').length;
        const pendingCount = statsSource.filter(r => r.status !== 'paid' && r.status !== 'cancelled').length;

        const sizeCounts = {};
        activeReservations.forEach(r => {
            if (Array.isArray(r.items) && r.items.length > 0) {
                r.items.forEach(it => {
                    const sz = it.size || 'Talla Única';
                    if (sz !== 'Vàries talles' && sz !== 'Varias tallas') {
                        sizeCounts[sz] = (sizeCounts[sz] || 0) + (parseInt(it.quantity, 10) || 1);
                    }
                });
            } else {
                const sz = r.size || 'Talla Única';
                if (sz !== 'Vàries talles' && sz !== 'Varias tallas') {
                    sizeCounts[sz] = (sizeCounts[sz] || 0) + (parseInt(r.quantity, 10) || 1);
                }
            }
        });
        const topSize = Object.entries(sizeCounts).sort((a, b) => b[1] - a[1])[0];

        if (statsEl) {
            const isFiltered = selectedProductFilters.length > 0;
            statsEl.innerHTML = [
                { icon: 'users', val: statsSource.length, label: isFiltered ? 'Reserves filtrades' : 'Reserves totals' },
                { icon: 'package', val: totalUnits, label: 'Unitats' },
                { icon: 'check-circle-2', val: paidCount, label: 'Pagades' },
                { icon: 'clock', val: pendingCount, label: 'Pendents' },
                { icon: 'x-circle', val: cancelledCount, label: 'Cancel·lades' },
                { icon: 'euro', val: (totalRevenue / 100).toFixed(2) + '€', label: 'Recaptat' },
                { icon: 'tag', val: topSize ? topSize[0] : '-', label: 'Talla + venuda' },
            ].map(s => `
                <div style="border:1px solid var(--border-color);border-radius:12px;padding:0.9rem 0.6rem;background:var(--bg-secondary);text-align:center;box-shadow:0 1px 3px rgba(0,0,0,0.03);display:flex;flex-direction:column;justify-content:center;align-items:center;gap:0.35rem;min-height:75px;">
                    <div style="font-size:1.45rem;font-weight:800;font-family:var(--font-heading);color:var(--text-primary);line-height:1.1;">${s.val}</div>
                    <div style="font-size:0.68rem;text-transform:uppercase;color:var(--text-muted);font-weight:700;letter-spacing:0.4px;">${s.label}</div>
                </div>
            `).join('');
        }

        // Row selection checkboxes
        tbody.querySelectorAll('.res-row-checkbox').forEach(cb => {
            cb.addEventListener('change', () => {
                const id = String(cb.dataset.id);
                if (cb.checked) selectedReservationIds.add(id);
                else selectedReservationIds.delete(id);
                updateReservationsBulkBar();
            });
        });
        updateReservationsBulkBar();

        // P1 Fix: Persistir estat a Supabase ABANS d'enviar correu de pagament (amb rollback si falla la DB)
        tbody.querySelectorAll('.btn-toggle-status').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.dataset.id;
                const targetStatus = btn.dataset.target;
                const target = allReservations.find(r => String(r.id) === String(id));
                const prevStatus = target ? target.status : null;

                btn.disabled = true;
                try {
                    await window.db.updateReservationStatus(id, targetStatus);
                    if (window.db.logAdminAction) window.db.logAdminAction('reservation_status_change', 'reservation', id, { from: prevStatus, to: targetStatus });
                    if (target) {
                        target.status = targetStatus;
                        renderReservationsUI();
                    }
                } catch(e) {
                    console.error('Error actualitzant estat de reserva a Supabase:', e);
                    if (target && prevStatus !== null) {
                        target.status = prevStatus;
                        renderReservationsUI();
                    }
                    showAdminToast(`❌ No s'ha pogut guardar el canvi d'estat: ${e.message || e}`, 'error', 6000);
                    return;
                } finally {
                    btn.disabled = false;
                }

                // 3. Només si la DB s'ha actualitzat correctament i l'estat és 'paid', enviar correu de confirmació
                if (targetStatus === 'paid' && target && target.email) {
                    showAdminToast(`🔄 Pagament guardat! Enviant correu de confirmació a ${target.email}...`, 'info', 3000);
                    try {
                        await window.db.sendPaymentConfirmationEmail(target);
                        showAdminToast(`✉️ Pagament validat! Correu enviat correctament a ${target.email}`, 'success', 5000);
                    } catch(err) {
                        console.error('Error enviant correu de pagament:', err);
                        showAdminToast(`⚠️ Pagament guardat, però no s'ha pogut enviar el correu: ${err.text || err.message || err}`, 'error', 7000);
                    }
                }
            });
        });

        // Attach send pickup notice email listeners
        tbody.querySelectorAll('.btn-send-pickup-email').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.dataset.id;
                const target = allReservations.find(r => String(r.id) === String(id));
                if (!target || !target.email) {
                    showAdminToast("No s'ha trobat l'adreça de correu d'aquesta comanda.", 'error', 4000);
                    return;
                }

                const clientName = `${target.name || ''} ${target.surname || ''}`.trim() || 'el client';
                const targetEmail = prompt(`Vols enviar el correu d'avís de recollida amb les dades reals de la comanda de ${clientName}?\n\nPots deixar el seu correu (${target.email}) o escriure el teu per a rebre la prova a la teua bústia:`, target.email);
                if (!targetEmail || !targetEmail.trim()) return;

                const orderToSend = { ...target, email: targetEmail.trim() };
                btn.disabled = true;
                showAdminToast(`🔄 Enviant avís de recollida a ${targetEmail.trim()}...`, 'info', 3000);
                try {
                    await window.db.sendPickupNotificationEmail(orderToSend);
                    showAdminToast(`✉️ Avís de recollida enviat amb èxit a ${targetEmail.trim()}`, 'success', 5000);
                } catch(err) {
                    console.error('Error enviant avís de recollida:', err);
                    showAdminToast(`⚠️ Error en enviar l'avís de recollida: ${err.text || err.message || err}`, 'error', 7000);
                } finally {
                    btn.disabled = false;
                }
            });
        });

        // Attach resend payment confirmation email listeners
        tbody.querySelectorAll('.btn-resend-paid-email').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.dataset.id;
                const target = allReservations.find(r => String(r.id) === String(id));
                if (!target || !target.email) {
                    showAdminToast("No s'ha trobat l'adreça de correu d'aquesta comanda.", 'error', 4000);
                    return;
                }

                const clientName = `${target.name || ''} ${target.surname || ''}`.trim() || 'el client';
                const ok = await confirmAdminAction({
                    title: 'Reenviar correu de pagament',
                    message: `Vols reenviar el correu de confirmació de pagament a ${clientName} (${target.email})?`,
                    confirmLabel: 'Reenviar'
                });
                if (!ok) return;

                btn.disabled = true;
                showAdminToast(`🔄 Reenviant correu de pagament a ${target.email}...`, 'info', 3000);
                try {
                    await window.db.sendPaymentConfirmationEmail(target);
                    showAdminToast(`✉️ Correu de confirmació reenviat amb èxit a ${target.email}`, 'success', 5000);
                } catch(err) {
                    console.error('Error reenviant correu:', err);
                    showAdminToast(`⚠️ Error en reenviar el correu: ${err.text || err.message || err}`, 'error', 7000);
                } finally {
                    btn.disabled = false;
                }
            });
        });

        // Attach delete listeners with Bento confirmation + DB rollback on error
        tbody.querySelectorAll('.btn-delete-reservation').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.dataset.id;
                const ok = await confirmAdminAction({
                    title: 'Eliminar reserva',
                    message: 'Segur que vols eliminar aquesta reserva del registre? Aquesta acció no es pot desfer.',
                    confirmLabel: 'Eliminar',
                    danger: true
                });
                if (!ok) return;

                try {
                    await window.db.deleteReservation(id);
                    if (window.db.logAdminAction) window.db.logAdminAction('reservation_delete', 'reservation', id);
                    selectedReservationIds.delete(String(id));
                    allReservations = allReservations.filter(r => String(r.id) !== String(id));
                    renderReservationsUI();
                    showAdminToast('Reserva eliminada correctament.', 'success', 3500);
                } catch(e) {
                    console.error('Error eliminant reserva:', e);
                    showAdminToast(`❌ Error eliminant reserva: ${e.message || e}`, 'error', 5000);
                }
            });
        });

        if (window.lucide) window.lucide.createIcons();
    }

    function downloadReservationsCSV(customList) {
        const targetReservations = Array.isArray(customList) ? customList : getFilteredReservations(true);

        if (!targetReservations || targetReservations.length === 0) {
            alert('No hi ha reserves per descarregar per als productes seleccionats.');
            return;
        }

        const headers = ['Producte', 'Talla', 'Quantitat', 'Nom', 'Cognoms', 'Email', 'Import (€)', 'Estat', 'Data', 'Concepte', 'Observacions'];
        const rows = [];

        targetReservations.forEach(r => {
            const cleanNotes = (r.clean_notes || r.notes || '')
                .replace(/<!--ORDER_METADATA:[\s\S]*?-->/g, '')
                .replace(/\[(?:Producte|Comanda):\s*[^\]]+\]\s*/gi, '')
                .replace(/^Observacions:\s*/i, '')
                .trim();

            const statusText = r.status === 'paid' ? 'Pagat' : (r.status === 'cancelled' ? 'Cancel·lada' : 'Pendent Transferència');
            const dateText = r.created_at ? new Date(r.created_at).toLocaleString('ca-ES') : '';
            const conceptText = r.concept || (r.id ? String(r.id) : '');

            // Itemized export for cart/multi-item orders
            if (Array.isArray(r.items) && r.items.length > 0) {
                let itemsToExport = r.items;
                if (selectedProductFilters.length > 0) {
                    const filtered = r.items.filter(it => {
                        const itName = (it.name || it.name_es || '').toLowerCase();
                        const itSlug = (it.slug || '').toLowerCase();
                        return selectedProductFilters.some(f => {
                            const q = f.toLowerCase();
                            return itName.includes(q) || q.includes(itName) || (itSlug && itSlug.includes(q));
                        });
                    });
                    if (filtered.length > 0) {
                        itemsToExport = filtered;
                    }
                }

                itemsToExport.forEach(it => {
                    const prodName = it.name || it.name_es || r.product_name || 'Producte';
                    const size = (it.size && it.size !== 'Vàries talles' && it.size !== 'Varias tallas') 
                        ? it.size 
                        : (r.size && r.size !== 'Vàries talles' && r.size !== 'Varias tallas' ? r.size : 'Talla Única');
                    const qty = parseInt(it.quantity, 10) || 1;
                    let itemAmount = '0.00';
                    if (it.price) {
                        itemAmount = (parseFloat(it.price) * qty).toFixed(2);
                    } else if (r.items.length === 1 && r.amount_cents) {
                        itemAmount = (r.amount_cents / 100).toFixed(2);
                    } else if (r.amount_cents) {
                        itemAmount = ((r.amount_cents / 100) / r.items.length).toFixed(2);
                    }

                    const csvCell = (val) => {
                        let str = String(val ?? '');
                        if (/^[=+\-@\t\r]/.test(str)) str = "'" + str;
                        return `"${str.replace(/"/g, '""')}"`;
                    };

                    rows.push([
                        csvCell(prodName),
                        csvCell(size),
                        qty,
                        csvCell(r.name || ''),
                        csvCell(r.surname || ''),
                        csvCell(r.email || ''),
                        itemAmount,
                        csvCell(statusText),
                        csvCell(dateText),
                        csvCell(conceptText),
                        csvCell(cleanNotes)
                    ]);
                });
            } else {
                // Single legacy reservation
                const prodName = r.product_name || 'Samarreta homenatge Ares SD';
                const size = r.size || 'Talla Única';
                const qty = parseInt(r.quantity, 10) || 1;
                const totalAmount = r.amount_cents ? (r.amount_cents / 100).toFixed(2) : '0.00';
                const csvCell = (val) => {
                    let str = String(val ?? '');
                    if (/^[=+\-@\t\r]/.test(str)) str = "'" + str;
                    return `"${str.replace(/"/g, '""')}"`;
                };

                rows.push([
                    csvCell(prodName),
                    csvCell(size),
                    qty,
                    csvCell(r.name || ''),
                    csvCell(r.surname || ''),
                    csvCell(r.email || ''),
                    totalAmount,
                    csvCell(statusText),
                    csvCell(dateText),
                    csvCell(conceptText),
                    csvCell(cleanNotes)
                ]);
            }
        });
        const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const bom = '\uFEFF'; // UTF-8 BOM for Excel
        const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const slugTag = selectedProductFilters.length > 0 
            ? selectedProductFilters.map(p => p.toLowerCase().replace(/[^a-z0-9]+/g, '-')).join('-') 
            : 'tots-els-productes';
        a.download = `reserves-${slugTag}-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // EmailJS Configuration Handlers
    let emailJSConfigInitialized = false;
    function initEmailJSConfig() {
        if (emailJSConfigInitialized) return;
        emailJSConfigInitialized = true;
        const form = document.getElementById('form-emailjs-config');
        if (!form) return;

        const inputService = document.getElementById('emailjs-service-id');
        const inputKey = document.getElementById('emailjs-public-key');
        const inputTemplate = document.getElementById('emailjs-paid-template-id');
        const inputPickupTemplate = document.getElementById('emailjs-pickup-template-id');
        const inputFoodTemplate = document.getElementById('emailjs-food-template-id');

        if (inputService) inputService.value = localStorage.getItem('ares_emailjs_service_id') || 'service_hu53lep';
        if (inputKey) inputKey.value = localStorage.getItem('ares_emailjs_public_key') || 'KJ16ReAN9A8vk7rQg';
        if (inputTemplate) inputTemplate.value = localStorage.getItem('ares_emailjs_paid_template_id') || 'template_s9dtrrv';
        if (inputPickupTemplate) inputPickupTemplate.value = localStorage.getItem('ares_emailjs_pickup_template_id') || 'template_recollida';
        if (inputFoodTemplate) inputFoodTemplate.value = localStorage.getItem('ares_emailjs_food_template_id') || 'template_abrasam';

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            if (inputService) localStorage.setItem('ares_emailjs_service_id', inputService.value.trim());
            if (inputKey) localStorage.setItem('ares_emailjs_public_key', inputKey.value.trim());
            if (inputTemplate) localStorage.setItem('ares_emailjs_paid_template_id', inputTemplate.value.trim());
            if (inputPickupTemplate) localStorage.setItem('ares_emailjs_pickup_template_id', inputPickupTemplate.value.trim());
            if (inputFoodTemplate) localStorage.setItem('ares_emailjs_food_template_id', inputFoodTemplate.value.trim());
            showAdminToast("✓ Configuració d'EmailJS desada correctament.", 'success', 4000);
        });

        const btnTest = document.getElementById('btn-test-paid-email');
        if (btnTest) {
            btnTest.addEventListener('click', async () => {
                const user = (window.db && window.db.getUser) ? window.db.getUser() : null;
                const defaultEmail = (user && user.email) ? user.email : "comissio@aresdelmaestrat.com";
                const testEmail = prompt("Introdueix l'adreça de correu per a rebre l'email de prova de confirmació de pagament:", defaultEmail);
                if (!testEmail || !testEmail.trim()) return;

                const dummyReservation = {
                    name: 'Usuari de Prova',
                    surname: "d'Ares",
                    email: testEmail.trim(),
                    size: 'Vàries talles',
                    quantity: 2,
                    amount_cents: 4700,
                    concept: 'Comanda Multi-producte - Prova',
                    product_name: 'Comanda Multi-producte',
                    items: [
                        {
                            name: 'Samarreta «El mirador del Maestrat»',
                            size: 'L',
                            quantity: 1,
                            price: '35.00',
                            image_url: 'https://www.comiares.es/img/camiseta-1.webp'
                        },
                        {
                            name: 'Bossa de tela / Tote Bag',
                            size: 'Talla Única',
                            quantity: 1,
                            price: '12.00',
                            image_url: 'https://www.comiares.es/img/camiseta-1.webp'
                        }
                    ]
                };

                btnTest.disabled = true;
                showAdminToast(`🔄 Enviant correu de prova a ${testEmail.trim()}...`, 'info', 3000);
                try {
                    await window.db.sendPaymentConfirmationEmail(dummyReservation);
                    showAdminToast(`✉️ Correu de prova enviat amb èxit a ${testEmail.trim()}! Revisa la teua bústia.`, 'success', 6000);
                } catch(err) {
                    console.error('Error enviant correu de prova:', err);
                    alert(`Error enviant el correu de prova amb EmailJS:\n${err.text || err.message || JSON.stringify(err)}\n\nRecorda crear la plantilla a EmailJS i comprovar que el Template ID coincideix.`);
                } finally {
                    btnTest.disabled = false;
                }
            });
        }

        const btnTestPickup = document.getElementById('btn-test-pickup-email');
        if (btnTestPickup) {
            btnTestPickup.addEventListener('click', async () => {
                const user = (window.db && window.db.getUser) ? window.db.getUser() : null;
                const defaultEmail = (user && user.email) ? user.email : "comissio@aresdelmaestrat.com";
                const testEmail = prompt("Introdueix l'adreça per a rebre l'email de prova d'AVÍS DE RECOLLIDA (Abrasa'm / Ajuntament):", defaultEmail);
                if (!testEmail || !testEmail.trim()) return;

                const dummyReservation = {
                    name: 'Usuari de Prova',
                    surname: "d'Ares",
                    email: testEmail.trim(),
                    size: 'L',
                    quantity: 1,
                    amount_cents: 3500,
                    concept: 'Samarreta «El mirador del Maestrat» - Prova',
                    product_name: 'Samarreta «El mirador del Maestrat»',
                    items: [
                        {
                            name: 'Samarreta «El mirador del Maestrat»',
                            size: 'L',
                            quantity: 1,
                            price: '35.00',
                            image_url: 'https://www.comiares.es/img/camiseta-1.webp'
                        }
                    ]
                };

                btnTestPickup.disabled = true;
                showAdminToast(`🔄 Enviant correu de prova d'avís de recollida a ${testEmail.trim()}...`, 'info', 3000);
                try {
                    await window.db.sendPickupNotificationEmail(dummyReservation);
                    showAdminToast(`✉️ Correu de prova de recollida enviat amb èxit a ${testEmail.trim()}!`, 'success', 6000);
                } catch(err) {
                    console.error('Error enviant correu de recollida:', err);
                    alert(`Error enviant el correu de prova d'avís de recollida amb EmailJS:\n${err.text || err.message || JSON.stringify(err)}\n\nRecorda comprovar el Template ID de Recollida a EmailJS.`);
                } finally {
                    btnTestPickup.disabled = false;
                }
            });
        }

        // P3: Botó de prova per a la plantilla EmailJS del Dinar Abrasa'm
        const btnTestFood = document.getElementById('btn-test-food-email');
        if (btnTestFood) {
            btnTestFood.addEventListener('click', async () => {
                const defaultEmail = (currentUser && currentUser.email) ? currentUser.email : '';
                const testEmail = prompt("Escriu el correu on vols rebre la prova del Dinar Abrasa'm:", defaultEmail);
                if (!testEmail || !testEmail.trim()) return;

                const foodTemplateId = (document.getElementById('emailjs-food-template-id')?.value || localStorage.getItem('ares_emailjs_food_template_id') || 'template_abrasam').trim();
                const dummyFoodReservation = {
                    id: 'res-test-abrasam',
                    name: 'Prova',
                    surname: 'Comissió',
                    email: testEmail.trim(),
                    product_name: "Dinar Jornades Gastronòmiques «Abrasa'm»",
                    product_slug: 'dinar-abrasam',
                    size: 'Menú A (Adult)',
                    quantity: 2,
                    amount_cents: 3000,
                    concept: 'PROVA-ABRASAM',
                    notes: 'Sense gluten (prova)',
                    items: [{ name: "Dinar Jornades Gastronòmiques «Abrasa'm»", size: 'Menú A (Adult)', quantity: 2, price: 15, is_food: true }]
                };

                btnTestFood.disabled = true;
                showAdminToast(`🔄 Enviant correu de prova Abrasa'm a ${testEmail.trim()}...`, 'info', 3000);
                try {
                    await window.db.sendPickupNotificationEmail(dummyFoodReservation, foodTemplateId);
                    showAdminToast(`✉️ Correu de prova Abrasa'm enviat amb èxit a ${testEmail.trim()}!`, 'success', 6000);
                } catch (err) {
                    console.error("Error enviant correu de prova Abrasa'm:", err);
                    showAdminToast(`❌ Error EmailJS (Abrasa'm): ${err.text || err.message || err}`, 'error', 7000);
                } finally {
                    btnTestFood.disabled = false;
                }
            });
        }
    }

    // Modal de Notificació Massiva d'Avís de Recollida (P1: guard anti-duplicats + respecta filtre de producte)
    let pickupBroadcastInitialized = false;
    function initPickupBroadcastModal() {
        if (pickupBroadcastInitialized) return;
        pickupBroadcastInitialized = true;
        const btnOpen = document.getElementById('btn-open-pickup-broadcast-modal');
        const modal = document.getElementById('modal-broadcast-pickup');
        const summary = document.getElementById('pickup-broadcast-summary');
        const btnStart = document.getElementById('btn-start-pickup-broadcast');
        const btnCancel = document.getElementById('btn-cancel-pickup-broadcast');
        const progressContainer = document.getElementById('pickup-broadcast-progress-container');
        const progressBar = document.getElementById('pickup-progress-bar');
        const progressCounter = document.getElementById('pickup-progress-counter');
        const progressLabel = document.getElementById('pickup-progress-label');
        const progressLog = document.getElementById('pickup-progress-log');

        if (!btnOpen || !modal) return;

        btnOpen.addEventListener('click', () => {
            const paidReservations = getFilteredReservations(false).filter(r => r.status === 'paid' && r.email && r.email.trim());
            
            if (paidReservations.length === 0) {
                summary.innerHTML = `<div style="color: #b45309; font-weight: 600;">⚠️ No s'ha trobat cap comanda amb estat <strong>"Pagat"</strong> i adreça de correu vàlida registrada.</div>`;
                if (btnStart) btnStart.disabled = true;
            } else {
                const totalAmount = paidReservations.reduce((sum, r) => sum + (parseFloat(r.amount_cents ? (r.amount_cents/100) : (r.total || 0)) || 0), 0);
                summary.innerHTML = `
                    <div style="margin-bottom: 0.6rem; color: var(--text-primary); font-size: 0.9rem;">
                        ✓ S'han trobat <strong>${paidReservations.length} comandes pagades</strong> (${totalAmount.toFixed(2)} € en total).
                    </div>
                    <div style="font-size: 0.78rem; color: var(--text-secondary); max-height: 120px; overflow-y: auto; background: var(--bg-primary); padding: 0.6rem; border-radius: 6px; border: 1px solid var(--border-color); line-height: 1.6;">
                        ${paidReservations.map((r, idx) => `<div><strong>${idx + 1}.</strong> ${window.db.escapeHTML ? window.db.escapeHTML(r.name || 'Client') : r.name} &lt;${window.db.escapeHTML ? window.db.escapeHTML(r.email) : r.email}&gt; — <em>${window.db.escapeHTML ? window.db.escapeHTML(r.concept || r.product_name || 'Comanda') : (r.concept || 'Comanda')}</em></div>`).join('')}
                    </div>
                `;
                if (btnStart) btnStart.disabled = false;
            }

            if (progressContainer) progressContainer.style.display = 'none';
            if (progressBar) progressBar.style.width = '0%';
            if (progressLog) progressLog.innerHTML = '';
            if (btnCancel) {
                btnCancel.disabled = false;
                btnCancel.textContent = "Cancel·lar";
            }

            if (typeof openModal === 'function') {
                openModal('modal-broadcast-pickup');
            } else {
                modal.classList.add('active');
            }
        });

        if (btnStart) {
            btnStart.addEventListener('click', async () => {
                const paidReservations = getFilteredReservations(false).filter(r => r.status === 'paid' && r.email && r.email.trim());
                if (paidReservations.length === 0) {
                    showAdminToast("No hi ha cap comanda pagada a qui enviar el correu.", 'info', 4000);
                    return;
                }

                const serviceId = localStorage.getItem('ares_emailjs_service_id') || 'service_hu53lep';
                const publicKey = localStorage.getItem('ares_emailjs_public_key') || 'KJ16ReAN9A8vk7rQg';
                const templateId = localStorage.getItem('ares_emailjs_pickup_template_id') || 'template_recollida';

                if (!serviceId || !publicKey || !templateId) {
                    showAdminToast("Cal configurar primer els identificadors d'EmailJS a la secció inferior.", 'error', 5000);
                    return;
                }

                const ok = await confirmAdminAction({
                    title: 'Confirmar enviament massiu',
                    message: `Estàs a punt d'enviar el correu d'avís de recollida a ${paidReservations.length} clients amb comandes pagades${selectedProductFilters.length > 0 ? ' (filtre de producte actiu)' : ''}. Vols continuar?`,
                    confirmLabel: `Enviar (${paidReservations.length})`
                });
                if (!ok) return;

                btnStart.disabled = true;
                btnCancel.disabled = true;
                if (progressContainer) progressContainer.style.display = 'block';
                if (progressLog) progressLog.innerHTML = `<div style="color: #2563eb; font-weight: 700;">🚀 Iniciant enviament massiu (${paidReservations.length} destinataris)...</div>`;

                let successCount = 0;
                let failCount = 0;

                for (let i = 0; i < paidReservations.length; i++) {
                    const res = paidReservations[i];
                    const clientName = `${res.name || ''} ${res.surname || ''}`.trim() || 'Client';
                    const pct = Math.round(((i + 1) / paidReservations.length) * 100);

                    if (progressBar) progressBar.style.width = `${pct}%`;
                    if (progressCounter) progressCounter.textContent = `${i + 1} / ${paidReservations.length}`;
                    if (progressLabel) progressLabel.textContent = `Enviant a ${clientName}...`;

                    try {
                        await window.db.sendPickupNotificationEmail(res, templateId);
                        successCount++;
                        if (progressLog) {
                            const entry = document.createElement('div');
                            entry.style.color = '#15803d';
                            entry.textContent = `✓ [${i + 1}/${paidReservations.length}] ${clientName} (${res.email}) - Enviat`;
                            progressLog.appendChild(entry);
                            progressLog.scrollTop = progressLog.scrollHeight;
                        }
                    } catch(err) {
                        failCount++;
                        console.error(`Error enviant a ${res.email}:`, err);
                        if (progressLog) {
                            const entry = document.createElement('div');
                            entry.style.color = '#dc2626';
                            entry.textContent = `❌ [${i + 1}/${paidReservations.length}] ${clientName} (${res.email}) - Error: ${err.text || err.message || err}`;
                            progressLog.appendChild(entry);
                            progressLog.scrollTop = progressLog.scrollHeight;
                        }
                    }

                    // Pausa de seguretat entre peticions per no sobrepassar límits d'EmailJS (800ms)
                    if (i < paidReservations.length - 1) {
                        await new Promise(r => setTimeout(r, 800));
                    }
                }

                if (progressLabel) progressLabel.textContent = `Enviament completat`;
                btnCancel.disabled = false;
                btnCancel.textContent = "Tancar";

                const msg = `Enviament finalitzat:\n• ${successCount} correus enviats correctament\n• ${failCount} errors`;
                showAdminToast(`✓ Enviament massiu finalitzat! ${successCount} enviats amb èxit.`, successCount > 0 ? 'success' : 'error', 6000);
                alert(msg);
            });
        }
    }

    // P1 Fix: Eliminat listener duplicat de tab-camisetes (ja gestionat a activateAdminTab)

    // Toggle reservations button (P0 Fix: merge existing config so product_order & inactive_products are preserved)
    const btnToggle = document.getElementById('btn-toggle-reservations');
    if (btnToggle) {
        btnToggle.addEventListener('click', async () => {
            btnToggle.disabled = true;
            btnToggle.innerHTML = '<span style="display:inline-block;animation:spin 1s linear infinite;">⟳</span> Actualitzant...';
            reservationsOpen = !reservationsOpen;
            try {
                const currentCfg = (await window.db.getShopConfig()) || {};
                await window.db.saveShopConfig({ ...currentCfg, open: reservationsOpen }, true);
                updateReservationsToggleUI();
                await loadProductsTable();
            } catch(e) {
                alert('Error en canviar l\'estat de les reserves: ' + e.message);
                reservationsOpen = !reservationsOpen; // revert
                updateReservationsToggleUI();
            } finally {
                btnToggle.disabled = false;
            }
        });
    }

    // Download CSV button
    const btnDownloadCsv = document.getElementById('btn-download-reservations-csv');
    if (btnDownloadCsv) {
        btnDownloadCsv.addEventListener('click', downloadReservationsCSV);
    }

    // =============================================
    // PRODUCT CATALOG MANAGEMENT
    // =============================================
    async function loadProductsTable() {
        const tbody = document.getElementById('products-tbody');
        if (!tbody) return;

        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-muted);">Carregant productes...</td></tr>';

        try {
            const products = await window.db.getProducts();

            if (!products || products.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-muted);">No hi ha productes al catàleg.</td></tr>';
                return;
            }

            tbody.innerHTML = products.map((p, idx) => {
                const imgUrl = (!p.image_url)
                    ? 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=400'
                    : (p.image_url.startsWith('http') || p.image_url.startsWith('data:image') || p.image_url.startsWith('/'))
                        ? p.image_url
                        : '../' + p.image_url;

                const escImgUrl = window.db.escapeHTML ? window.db.escapeHTML(imgUrl) : imgUrl;
                const escName = window.db.escapeHTML ? window.db.escapeHTML(p.name || '') : (p.name || '');
                const escCat = window.db.escapeHTML ? window.db.escapeHTML(p.category || '-') : (p.category || '-');
                const priceFormatted = (typeof p.price === 'number') ? p.price.toFixed(2) + ' €' : (p.price ? p.price + ' €' : '0.00 €');
                const escId = window.db.escapeHTML ? window.db.escapeHTML(String(p.id || p.slug)) : String(p.id || p.slug);
                const isActive = p.active !== false;

                let statusBadge = '';
                if (p.status === 'open') {
                    statusBadge = '<span style="font-size:0.68rem;font-weight:700;padding:0.2rem 0.45rem;background:#dcfce7;color:#15803d;border-radius:4px;text-transform:uppercase;border:1px solid #bbf7d0;">Reserves Obertes</span>';
                } else if (p.status === 'closed') {
                    statusBadge = '<span style="font-size:0.68rem;font-weight:700;padding:0.2rem 0.45rem;background:#fee2e2;color:#b91c1c;border-radius:4px;text-transform:uppercase;border:1px solid #fecaca;">Reserves Tancades</span>';
                } else if (p.status === 'sold_out') {
                    statusBadge = '<span style="font-size:0.68rem;font-weight:700;padding:0.2rem 0.45rem;background:#fef9c3;color:#854d0e;border-radius:4px;text-transform:uppercase;border:1px solid #fef08a;">Esgotat</span>';
                } else {
                    statusBadge = `<span style="font-size:0.68rem;font-weight:700;padding:0.2rem 0.45rem;background:#e2e8f0;color:#475569;border-radius:4px;text-transform:uppercase;">${window.db.escapeHTML ? window.db.escapeHTML(p.status || '') : (p.status || '')}</span>`;
                }

                const visibilityBadge = isActive
                    ? '<span style="font-size:0.68rem;font-weight:700;padding:0.2rem 0.45rem;background:#f0fdf4;color:#166534;border:1px solid #bbf7d0;border-radius:4px;display:inline-flex;align-items:center;gap:0.25rem;"><span style="width:6px;height:6px;border-radius:50%;background:#22c55e;"></span>Actiu</span>'
                    : '<span style="font-size:0.68rem;font-weight:700;padding:0.2rem 0.45rem;background:#fef3c7;color:#92400e;border:1px solid #fde68a;border-radius:4px;display:inline-flex;align-items:center;gap:0.25rem;"><span style="width:6px;height:6px;border-radius:50%;background:#f59e0b;"></span>Desactivat (Ocult)</span>';

                return `<tr class="admin-product-row">
                    <!-- Col 1: Ordre Up / Down -->
                    <td class="prod-col-order" style="text-align:center; white-space:nowrap;">
                        <div class="prod-order-controls" style="display:inline-flex; flex-direction:column; gap:2px; align-items:center;">
                            <button type="button" class="btn-prod-order btn-move-prod-up" data-index="${idx}" ${idx === 0 ? 'disabled' : ''} title="Pujar de posició al catàleg" data-tooltip="Pujar posició">
                                <i data-lucide="chevron-up" style="width:12px; height:12px;"></i>
                            </button>
                            <button type="button" class="btn-prod-order btn-move-prod-down" data-index="${idx}" ${idx === products.length - 1 ? 'disabled' : ''} title="Baixar de posició al catàleg" data-tooltip="Baixar posició">
                                <i data-lucide="chevron-down" style="width:12px; height:12px;"></i>
                            </button>
                        </div>
                    </td>

                    <!-- Col 2: Imatge -->
                    <td class="prod-col-img" style="text-align:center;"><img class="admin-table-img" src="${escImgUrl}" alt="${escName}"></td>

                    <!-- Col 3: Nom del Producte -->
                    <td class="prod-col-name">
                        <div class="prod-name-title" style="font-weight:600; color:var(--text-primary);">${escName}</div>
                        <div class="prod-name-slug" style="font-size:0.75rem; color:var(--text-muted); font-family:monospace;">/tenda/${window.db.escapeHTML ? window.db.escapeHTML(p.slug || '') : (p.slug || '')}</div>
                    </td>

                    <!-- Col 4: Categoria -->
                    <td class="prod-col-cat" style="font-size:0.85rem;color:var(--text-secondary);">${escCat}</td>

                    <!-- Col 5: Preu -->
                    <td class="prod-col-price" style="font-weight:700;">${priceFormatted}</td>

                    <!-- Col 6: Estat (Reserves + Visibilitat) -->
                    <td class="prod-col-status">
                        <div class="prod-status-badges" style="display:flex; flex-direction:column; gap:0.3rem; align-items:flex-start;">
                            ${statusBadge}
                            ${visibilityBadge}
                        </div>
                    </td>

                    <!-- Col 7: Accions (Obrir/Tancar, Desactivar/Activar, Editar, Borrar) -->
                    <td class="prod-col-actions" style="text-align:right;">
                        <div class="product-actions">
                            <!-- Obrir / Tancar Reserves -->
                            <button type="button" class="btn-prod-action btn-toggle-product-status" data-id="${escId}" data-status="${p.status === 'open' ? 'closed' : 'open'}" title="${p.status === 'open' ? 'Tancar reserves d\'aquest producte' : 'Obrir reserves d\'aquest producte'}" data-tooltip="${p.status === 'open' ? 'Tancar reserves' : 'Obrir reserves'}" style="background-color:${p.status === 'open' ? '#fee2e2' : '#dcfce7'}; color:${p.status === 'open' ? '#991b1b' : '#166534'}; border-color:${p.status === 'open' ? '#fecaca' : '#bbf7d0'};">
                                <i data-lucide="${p.status === 'open' ? 'lock' : 'unlock'}" style="width:14px; height:14px;"></i>
                            </button>

                            <!-- Desactivar / Activar Producte -->
                            <button type="button" class="btn-prod-action btn-toggle-product-active" data-id="${escId}" data-active="${isActive ? 'true' : 'false'}" title="${isActive ? 'Desactivar (ocultar de la tenda)' : 'Activar (mostrar a la tenda)'}" data-tooltip="${isActive ? 'Desactivar' : 'Activar'}" style="background-color:${isActive ? '#fef3c7' : '#e0e7ff'}; color:${isActive ? '#92400e' : '#3730a3'}; border-color:${isActive ? '#fde68a' : '#c7d2fe'};">
                                <i data-lucide="${isActive ? 'eye-off' : 'eye'}" style="width:14px; height:14px;"></i>
                            </button>

                            <!-- Editar Producte -->
                            <button type="button" class="btn-prod-action btn-edit-product" data-id="${escId}" title="Editar dades del producte" data-tooltip="Editar producte" style="background-color:var(--text-primary); color:var(--bg-primary);">
                                <i data-lucide="edit-3" style="width:14px; height:14px;"></i>
                            </button>

                            <!-- Borrar Producte -->
                            <button type="button" class="btn-prod-action btn-delete-product" data-id="${escId}" title="Eliminar producte del catàleg" data-tooltip="Eliminar producte" style="background-color:#fee2e2; color:#b91c1c; border-color:#fca5a5;">
                                <i data-lucide="trash-2" style="width:14px; height:14px;"></i>
                            </button>
                        </div>
                    </td>
                </tr>`;
            }).join('');

            // Attach Up & Down reordering listeners
            tbody.querySelectorAll('.btn-move-prod-up').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const index = parseInt(btn.getAttribute('data-index'), 10);
                    if (index > 0) {
                        btn.disabled = true;
                        const temp = products[index];
                        products[index] = products[index - 1];
                        products[index - 1] = temp;
                        const orderedIds = products.map(p => p.id || p.slug);
                        try {
                            await window.db.saveProductsOrder(orderedIds);
                            if (typeof showAdminToast === 'function') {
                                showAdminToast('✓ Ordre dels productes actualitzat!', 'success', 3000);
                            }
                            await loadProductsTable();
                        } catch(err) {
                            alert('Error en desar l\'ordre: ' + err.message);
                            await loadProductsTable();
                        }
                    }
                });
            });

            tbody.querySelectorAll('.btn-move-prod-down').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const index = parseInt(btn.getAttribute('data-index'), 10);
                    if (index < products.length - 1) {
                        btn.disabled = true;
                        const temp = products[index];
                        products[index] = products[index + 1];
                        products[index + 1] = temp;
                        const orderedIds = products.map(p => p.id || p.slug);
                        try {
                            await window.db.saveProductsOrder(orderedIds);
                            if (typeof showAdminToast === 'function') {
                                showAdminToast('✓ Ordre dels productes actualitzat!', 'success', 3000);
                            }
                            await loadProductsTable();
                        } catch(err) {
                            alert('Error en desar l\'ordre: ' + err.message);
                            await loadProductsTable();
                        }
                    }
                });
            });

            // Attach toggle product status listeners (Obrir / Tancar)
            tbody.querySelectorAll('.btn-toggle-product-status').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const targetStatus = btn.getAttribute('data-status');
                    btn.disabled = true;
                    try {
                        await window.db.toggleProductStatus(id, targetStatus);
                        if (typeof showAdminToast === 'function') {
                            showAdminToast(targetStatus === 'open' ? '🔓 Reserves obertes per a aquest producte' : '🔒 Reserves tancades per a aquest producte', 'success', 4000);
                        }
                        await loadProductsTable();
                    } catch (e) {
                        if (typeof showAdminToast === 'function') {
                            showAdminToast('Error en canviar l\'estat: ' + e.message, 'error', 5000);
                        } else {
                            alert('Error: ' + e.message);
                        }
                        btn.disabled = false;
                    }
                });
            });

            // Attach toggle active listeners (Desactivar / Activar)
            tbody.querySelectorAll('.btn-toggle-product-active').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const currentlyActive = btn.getAttribute('data-active') === 'true';
                    const newActive = !currentlyActive;
                    btn.disabled = true;
                    try {
                        await window.db.toggleProductActive(id, newActive);
                        if (typeof showAdminToast === 'function') {
                            showAdminToast(newActive ? '👁️ Producte activat (visible a la tenda)' : '🙈 Producte desactivat (ocult a la tenda)', 'success', 4000);
                        }
                        await loadProductsTable();
                    } catch (e) {
                        alert('Error en canviar visibilitat del producte: ' + e.message);
                        btn.disabled = false;
                    }
                });
            });

            // Attach edit listeners
            tbody.querySelectorAll('.btn-edit-product').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const productsList = await window.db.getProducts();
                    const prod = productsList.find(item => String(item.id) === id || item.slug === id);
                    if (prod) {
                        document.getElementById('product-id').value = prod.id || '';
                        document.getElementById('product-name').value = prod.name || '';
                        document.getElementById('product-name-es').value = prod.name_es || '';
                        document.getElementById('product-slug').value = prod.slug || '';
                        document.getElementById('product-category').value = prod.category || '';
                        document.getElementById('product-category-es').value = prod.category_es || '';
                        document.getElementById('product-price').value = (prod.price !== undefined && prod.price !== null) ? prod.price : '';
                        document.getElementById('product-status').value = prod.status || 'open';
                        if (document.getElementById('product-active')) {
                            document.getElementById('product-active').value = (prod.active !== false) ? 'true' : 'false';
                        }
                        document.getElementById('product-image-url').value = prod.image_url || '';
                        document.getElementById('product-images').value = Array.isArray(prod.images) ? prod.images.join(', ') : (prod.images || '');
                        document.getElementById('product-description').value = prod.description || '';
                        document.getElementById('product-description-es').value = prod.description_es || '';

                        const fileMain = document.getElementById('product-file-main');
                        if (fileMain) fileMain.value = '';
                        const fileExtra = document.getElementById('product-files-extra');
                        if (fileExtra) fileExtra.value = '';

                        const preview = document.getElementById('product-preview-main');
                        if (preview) {
                            if (prod.image_url) {
                                preview.src = prod.image_url;
                                preview.style.display = 'block';
                            } else {
                                preview.style.display = 'none';
                            }
                        }

                        renderProductGalleryPreviews();

                        const titleEl = document.getElementById('product-modal-title');
                        if (titleEl) titleEl.textContent = 'Editar Producte';

                        const modal = document.getElementById('modal-product');
                        if (modal) modal.classList.add('active');
                        if (typeof openModal === 'function') openModal('modal-product');
                    }
                });
            });

            // Attach delete listeners
            tbody.querySelectorAll('.btn-delete-product').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    if (confirm('Estàs segur que vols eliminar aquest producte del catàleg?')) {
                        btn.disabled = true;
                        try {
                            await window.db.deleteProduct(id);
                            if (typeof showAdminToast === 'function') {
                                showAdminToast('✓ Producte eliminat del catàleg', 'success', 4000);
                            }
                            await loadProductsTable();
                        } catch (e) {
                            alert('Error en eliminar el producte: ' + e.message);
                            btn.disabled = false;
                        }
                    }
                });
            });

            if (window.lucide) window.lucide.createIcons();

        } catch (err) {
            console.error('Error loading products table:', err);
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:#ef4444;">Error: ${err.message}</td></tr>`;
        }
    }

    function renderProductGalleryPreviews() {
        const container = document.getElementById('product-gallery-previews');
        const imagesInput = document.getElementById('product-images');
        const mainUrlInput = document.getElementById('product-image-url');
        const mainPreview = document.getElementById('product-preview-main');
        if (!container || !imagesInput) return;

        let urls = imagesInput.value.split(',').map(s => s.trim().replace(/^["'{]+|["'}]+$/g, '')).filter(Boolean);
        urls = [...new Set(urls)];
        container.innerHTML = '';
        if (urls.length === 0) {
            container.style.display = 'none';
            if (mainUrlInput) mainUrlInput.value = '';
            if (mainPreview) mainPreview.style.display = 'none';
            return;
        }

        // Sync main image with 1st gallery image
        if (mainUrlInput) mainUrlInput.value = urls[0];
        if (mainPreview) {
            mainPreview.src = urls[0];
            mainPreview.style.display = 'block';
        }

        container.style.display = 'flex';
        urls.forEach((url, idx) => {
            const wrap = document.createElement('div');
            wrap.style.cssText = 'position:relative; width:58px; height:58px; border-radius:8px; border:1px solid var(--border-color); overflow:hidden; background:var(--bg-secondary); flex-shrink:0;';
            wrap.innerHTML = `
                <img src="${url}" alt="" style="width:100%; height:100%; object-fit:contain; background:#fff;">
                ${idx === 0 ? '<span style="position:absolute; top:2px; left:2px; background:rgba(0,0,0,0.75); color:#fbbf24; font-size:8px; font-weight:800; padding:1px 3px; border-radius:3px; line-height:1;">★ 1a</span>' : ''}
                <button type="button" data-idx="${idx}" title="Eliminar imatge" style="position:absolute; top:2px; right:2px; width:18px; height:18px; border-radius:50%; background:#ef4444; color:#fff; border:none; cursor:pointer; font-size:12px; line-height:18px; text-align:center; padding:0; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 3px rgba(0,0,0,0.3);">&times;</button>
            `;
            wrap.querySelector('button').addEventListener('click', (e) => {
                e.stopPropagation();
                urls.splice(idx, 1);
                imagesInput.value = urls.join(', ');
                if (urls.length > 0) {
                    if (mainUrlInput) mainUrlInput.value = urls[0];
                    if (mainPreview) {
                        mainPreview.src = urls[0];
                        mainPreview.style.display = 'block';
                    }
                } else {
                    if (mainUrlInput) mainUrlInput.value = '';
                    if (mainPreview) mainPreview.style.display = 'none';
                }
                renderProductGalleryPreviews();
            });
            container.appendChild(wrap);
        });
    }

    const productImagesInput = document.getElementById('product-images');
    if (productImagesInput) {
        productImagesInput.addEventListener('input', renderProductGalleryPreviews);
    }

    const btnNewProduct = document.getElementById('btn-new-product');
    if (btnNewProduct) {
        btnNewProduct.addEventListener('click', () => {
            const form = document.getElementById('form-product');
            if (form) form.reset();
            const idInput = document.getElementById('product-id');
            if (idInput) idInput.value = '';
            if (document.getElementById('product-active')) {
                document.getElementById('product-active').value = 'true';
            }
            const preview = document.getElementById('product-preview-main');
            if (preview) preview.style.display = 'none';
            renderProductGalleryPreviews();
            const titleEl = document.getElementById('product-modal-title');
            if (titleEl) titleEl.textContent = 'Nou Producte';
            const modal = document.getElementById('modal-product');
            if (modal) modal.classList.add('active');
            if (typeof openModal === 'function') openModal('modal-product');
        });
    }

    // Live preview for main product image file input
    const fileMainInput = document.getElementById('product-file-main');
    if (fileMainInput) {
        fileMainInput.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            const preview = document.getElementById('product-preview-main');
            if (file && preview) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    preview.src = ev.target.result;
                    preview.style.display = 'block';
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Live preview for additional gallery images
    const extraFilesInput = document.getElementById('product-files-extra');
    if (extraFilesInput) {
        extraFilesInput.addEventListener('change', (e) => {
            const container = document.getElementById('product-gallery-previews');
            if (!container) return;
            container.style.display = 'flex';
            const files = e.target.files;
            if (files && files.length > 0) {
                Array.from(files).forEach((file) => {
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                        const wrap = document.createElement('div');
                        wrap.style.cssText = 'position:relative; width:58px; height:58px; border-radius:8px; border:2px dashed #10b981; overflow:hidden; background:var(--bg-secondary); flex-shrink:0;';
                        wrap.title = 'Pendent de pujar: ' + file.name;
                        wrap.innerHTML = `
                            <img src="${ev.target.result}" alt="" style="width:100%; height:100%; object-fit:contain; background:#fff;">
                            <span style="position:absolute; bottom:1px; right:1px; background:#10b981; color:#fff; font-size:9px; padding:1px 3px; border-radius:3px; font-weight:bold;">NOU</span>
                        `;
                        container.appendChild(wrap);
                    };
                    reader.readAsDataURL(file);
                });
            }
        });
    }

    const formProduct = document.getElementById('form-product');
    if (formProduct) {
        formProduct.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSave = document.getElementById('btn-save-product');
            const originalBtnText = btnSave ? btnSave.innerHTML : 'Guardar Producte';
            try {
                if (btnSave) {
                    btnSave.disabled = true;
                    btnSave.innerHTML = '<span style="display:inline-block;animation:spin 1s linear infinite;">⟳</span> Guardant...';
                }

                const id = document.getElementById('product-id').value;
                const name = document.getElementById('product-name').value.trim();
                const name_es = document.getElementById('product-name-es').value.trim();
                const slug = document.getElementById('product-slug').value.trim();
                const category = document.getElementById('product-category').value.trim();
                const category_es = document.getElementById('product-category-es').value.trim();
                const price = parseFloat(document.getElementById('product-price').value) || 0;
                const status = document.getElementById('product-status').value;
                const activeEl = document.getElementById('product-active');
                const activeVal = activeEl ? activeEl.value === 'true' : true;
                const imagesRaw = document.getElementById('product-images').value.trim();
                let images = imagesRaw ? imagesRaw.split(',').map(s => s.trim().replace(/^["'{]+|["'}]+$/g, '')).filter(Boolean) : [];
                const description = document.getElementById('product-description').value.trim();
                const description_es = document.getElementById('product-description-es').value.trim();

                // 1. Upload main image file if selected
                const mainFileInput = document.getElementById('product-file-main');
                if (mainFileInput && mainFileInput.files && mainFileInput.files[0]) {
                    try {
                        const newMainUrl = await window.db.uploadImage(mainFileInput.files[0]);
                        if (newMainUrl) {
                            images.unshift(newMainUrl);
                        }
                    } catch (uploadErr) {
                        console.warn("Could not upload main image to storage, using fallback:", uploadErr);
                    }
                }

                // 2. Upload extra gallery image files if selected
                const extraFilesInput = document.getElementById('product-files-extra');
                if (extraFilesInput && extraFilesInput.files && extraFilesInput.files.length > 0) {
                    for (let i = 0; i < extraFilesInput.files.length; i++) {
                        try {
                            const extraUrl = await window.db.uploadImage(extraFilesInput.files[i]);
                            if (extraUrl && !images.includes(extraUrl)) {
                                images.push(extraUrl);
                            }
                        } catch (uploadErr) {
                            console.warn("Could not upload extra image:", uploadErr);
                        }
                    }
                }

                // Clean deduplication
                images = [...new Set(images.filter(Boolean))];
                const primaryImageUrl = images.length > 0 ? images[0] : '';

                // Retrieve existing product to preserve properties like sizes, created_at, etc.
                const existingProducts = await window.db.getProducts();
                const existing = id ? existingProducts.find(p => String(p.id) === String(id) || (slug && p.slug === slug)) : null;

                const productData = {
                    ...(existing || {}),
                    name,
                    name_es,
                    slug,
                    category,
                    category_es,
                    price,
                    status,
                    active: activeVal,
                    image_url: primaryImageUrl,
                    images,
                    description,
                    description_es
                };

                if (id) {
                    productData.id = id;
                }

                await window.db.saveProduct(productData);

                const modal = document.getElementById('modal-product');
                if (modal) modal.classList.remove('active');
                if (typeof closeModal === 'function') closeModal('modal-product');

                if (typeof showAdminToast === 'function') {
                    showAdminToast('✓ Producte desat correctament!', 'success', 4000);
                }

                await loadProductsTable();
                await loadOverviewDashboard();

            } catch (err) {
                console.error("Error saving product:", err);
                alert("Error en desar el producte: " + (err.message || err));
            } finally {
                if (btnSave) {
                    btnSave.disabled = false;
                    btnSave.innerHTML = originalBtnText;
                }
            }
        });
    }

    // =========================================================================
    // 12. OVERVIEW DASHBOARD (HOME DEL PANEL D'ADMIN)
    // =========================================================================
    let ovInitialized = false;
    let ovCalYear = null;
    let ovCalMonth = null; // 0-indexed
    let ovFilterDate = null; // YYYY-MM-DD when user clicks a specific day
    let ovEventsScope = 'upcoming'; // 'upcoming' | 'all'
    let ovTodoFilter = 'all'; // 'all' | 'mine' | 'pending'
    let ovActiveSubtaskTodoId = null;
    let ovCachedEvents = [];
    let ovTodos = [];
    let ovAdminUsers = [];
    let ovTodosRealtimeChannel = null;
    let ovActiveDropdownAnchor = null;
    let ovDropdownListenersBound = false;

    function buildUserAvatarChipHtml(userObj, sizePx = 20, invertWhenDark = false) {
        if (!userObj) {
            const iconSz = Math.max(10, Math.round(sizePx * 0.58));
            return `
                <span class="ov-user-chip-icon" style="width:${sizePx}px;height:${sizePx}px;">
                    <svg width="${iconSz}" height="${iconSz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                </span>
            `;
        }
        const avatar = (userObj.avatar_url || '').trim();
        if (avatar) {
            return `<img src="${window.db.escapeHTML(avatar)}" alt="" class="ov-user-chip-img" style="width:${sizePx}px;height:${sizePx}px;">`;
        }
        const name = (userObj.display_name || userObj.email || 'U').trim();
        const initial = name.charAt(0).toUpperCase();
        const bg = invertWhenDark ? 'rgba(255,255,255,0.22)' : '#18181b';
        return `<span class="ov-user-chip-initial" style="width:${sizePx}px;height:${sizePx}px;background:${bg};font-size:${Math.max(9, Math.round(sizePx * 0.5))}px;">${window.db.escapeHTML(initial)}</span>`;
    }

    function populateTodoAssigneeSelect() {
        const hiddenInput = document.getElementById('ov-todo-input-assignee');
        const btnContent = document.getElementById('ov-todo-assignee-btn-content');
        if (!hiddenInput || !btnContent) return;

        const currentEmail = (currentUser && currentUser.email ? currentUser.email : '').toLowerCase();
        const selectedEmail = (hiddenInput.value || '').trim().toLowerCase();
        const matched = selectedEmail
            ? ovAdminUsers.find(u => (u.email || '').toLowerCase() === selectedEmail)
            : null;

        if (!matched) {
            hiddenInput.value = '';
            btnContent.innerHTML = `${buildUserAvatarChipHtml(null, 20)}<span class="ov-assignee-trigger-text">Tots (Comissió)</span>`;
        } else {
            const nm = (matched.display_name || matched.email.split('@')[0] || 'Usuari').trim();
            const isMe = currentEmail && (matched.email || '').toLowerCase() === currentEmail;
            btnContent.innerHTML = `${buildUserAvatarChipHtml(matched, 20)}<span class="ov-assignee-trigger-text">${window.db.escapeHTML(nm)}${isMe ? ' <span class="ov-me-muted">(Tu)</span>' : ''}</span>`;
        }
    }

    function closeBentoAssigneeMenu() {
        const menu = document.getElementById('ov-bento-dropdown');
        if (menu) {
            menu.classList.remove('open');
        }
        if (ovActiveDropdownAnchor) {
            ovActiveDropdownAnchor.classList.remove('is-open');
            ovActiveDropdownAnchor.setAttribute('aria-expanded', 'false');
            ovActiveDropdownAnchor = null;
        }
    }

    function openBentoAssigneeMenu(anchorBtn, selectedEmail, onSelect) {
        if (!anchorBtn) return;
        if (ovActiveDropdownAnchor === anchorBtn) {
            closeBentoAssigneeMenu();
            return;
        }
        closeBentoAssigneeMenu();

        let menu = document.getElementById('ov-bento-dropdown');
        if (!menu) {
            menu = document.createElement('div');
            menu.id = 'ov-bento-dropdown';
            menu.className = 'ov-bento-dropdown';
            menu.setAttribute('role', 'listbox');
            document.body.appendChild(menu);
        }

        if (!ovDropdownListenersBound) {
            ovDropdownListenersBound = true;
            document.addEventListener('mousedown', (ev) => {
                const m = document.getElementById('ov-bento-dropdown');
                if (!m || !m.classList.contains('open')) return;
                if (m.contains(ev.target)) return;
                if (ovActiveDropdownAnchor && ovActiveDropdownAnchor.contains(ev.target)) return;
                closeBentoAssigneeMenu();
            });
            document.addEventListener('keydown', (ev) => {
                if (ev.key === 'Escape') closeBentoAssigneeMenu();
            });
            window.addEventListener('resize', closeBentoAssigneeMenu);
            window.addEventListener('scroll', (ev) => {
                const m = document.getElementById('ov-bento-dropdown');
                if (m && ev && m.contains(ev.target)) return;
                closeBentoAssigneeMenu();
            }, true);
        }

        const normSelected = (selectedEmail || '').trim().toLowerCase();
        const currentEmail = (currentUser && currentUser.email ? currentUser.email : '').toLowerCase();
        const checkIcon = `<svg class="ov-bento-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

        const itemsHtml = [
            `
                <button type="button" class="ov-bento-option ${!normSelected ? 'is-selected' : ''}" data-email="">
                    <span class="ov-bento-option-left">
                        ${buildUserAvatarChipHtml(null, 24)}
                        <span class="ov-bento-option-label">Tots (Comissió)</span>
                    </span>
                    ${!normSelected ? checkIcon : ''}
                </button>
            `,
            ...ovAdminUsers.map(u => {
                const em = (u.email || '').trim().toLowerCase();
                const nm = (u.display_name || em.split('@')[0] || 'Usuari').trim();
                const isSelected = Boolean(normSelected && normSelected === em);
                const isMe = Boolean(currentEmail && currentEmail === em);
                return `
                    <button type="button" class="ov-bento-option ${isSelected ? 'is-selected' : ''}" data-email="${window.db.escapeHTML(em)}">
                        <span class="ov-bento-option-left">
                            ${buildUserAvatarChipHtml(u, 24)}
                            <span class="ov-bento-option-label">${window.db.escapeHTML(nm)}</span>
                            ${isMe ? '<span class="ov-bento-me-tag">Tu</span>' : ''}
                        </span>
                        ${isSelected ? checkIcon : ''}
                    </button>
                `;
            })
        ].join('');

        menu.innerHTML = `
            <div class="ov-bento-dropdown-header">Responsable</div>
            <div class="ov-bento-dropdown-list">${itemsHtml}</div>
        `;

        menu.querySelectorAll('.ov-bento-option').forEach(optBtn => {
            optBtn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                const chosen = optBtn.getAttribute('data-email') || '';
                closeBentoAssigneeMenu();
                if (typeof onSelect === 'function') onSelect(chosen);
            });
        });

        ovActiveDropdownAnchor = anchorBtn;
        anchorBtn.classList.add('is-open');
        anchorBtn.setAttribute('aria-expanded', 'true');

        // Position dynamically relative to viewport without clipping
        menu.style.visibility = 'hidden';
        menu.classList.add('open');

        const rect = anchorBtn.getBoundingClientRect();
        const menuWidth = Math.min(Math.max(rect.width, 215), window.innerWidth - 24);
        menu.style.width = `${menuWidth}px`;

        const menuHeight = menu.offsetHeight || 170;
        let left = rect.left;
        if (left + menuWidth > window.innerWidth - 12) {
            left = window.innerWidth - menuWidth - 12;
        }
        if (left < 12) left = 12;

        let top = rect.bottom + 6;
        if (top + menuHeight > window.innerHeight - 12 && rect.top - menuHeight - 6 >= 12) {
            top = rect.top - menuHeight - 6;
        }

        menu.style.left = `${Math.round(left)}px`;
        menu.style.top = `${Math.round(top)}px`;
        menu.style.visibility = '';
    }

    function resolveTodoAssignee(todo) {
        if (!todo) return { user: null, label: 'Tots', email: '', id: '', isShared: true, isMine: false };
        const rawName = (todo.assignee || '').trim();
        const rawEmail = (todo.assignee_email || '').trim().toLowerCase();
        const rawId = (todo.assignee_id || '').trim();

        if (!rawName && !rawEmail && !rawId) {
            return { user: null, label: 'Tots', email: '', id: '', isShared: true, isMine: false };
        }
        const lowerName = rawName.toLowerCase();
        if (!rawEmail && !rawId && (lowerName === 'tots' || lowerName === 'comissió' || lowerName === 'comissio')) {
            return { user: null, label: 'Tots', email: '', id: '', isShared: true, isMine: false };
        }

        const matchedUser = ovAdminUsers.find(u =>
            (rawId && u.id === rawId) ||
            (rawEmail && (u.email || '').toLowerCase() === rawEmail) ||
            (lowerName && (u.display_name || '').trim().toLowerCase() === lowerName)
        ) || null;

        const currentEmail = (currentUser && currentUser.email ? currentUser.email : '').toLowerCase();
        const currentId = currentUser && currentUser.id ? String(currentUser.id) : '';
        const currentName = currentUser ? (getProfile(currentUser).name || '').trim().toLowerCase() : '';

        const resolvedEmail = matchedUser ? (matchedUser.email || '').toLowerCase() : rawEmail;
        const resolvedId = matchedUser ? String(matchedUser.id || '') : rawId;
        const resolvedLabel = matchedUser ? (matchedUser.display_name || rawName) : (rawName || rawEmail);

        const isMine = Boolean(
            (currentId && resolvedId && currentId === resolvedId) ||
            (currentEmail && resolvedEmail && currentEmail === resolvedEmail) ||
            (currentName && resolvedLabel && currentName === resolvedLabel.trim().toLowerCase())
        );

        return {
            user: matchedUser,
            label: resolvedLabel || 'Tots',
            email: resolvedEmail,
            id: resolvedId,
            isShared: false,
            isMine
        };
    }

    const MONTHS_CA = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];
    const MONTHS_SHORT_CA = ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.'];
    const WEEKDAYS_CA = ['DL', 'DT', 'DC', 'DJ', 'DV', 'DS', 'DG'];
    const WEEKDAYS_SHORT_EVENT = ['DG', 'DL', 'DT', 'DC', 'DJ', 'DV', 'DS'];

    function getMadridTodayStr() {
        try {
            return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
        } catch (e) {
            return new Date().toISOString().split('T')[0];
        }
    }

    function switchAdminTab(tabId) {
        const targetBtn = document.querySelector(`.admin-tab-btn[data-tab="${tabId}"]`);
        if (targetBtn) targetBtn.click();
    }

    function openEventModalForEdit(ev) {
        if (!ev || !modalEvent || !formEvent) return;
        formEvent.reset();
        document.getElementById('event-id').value = ev.id || '';
        document.getElementById('event-modal-title').textContent = 'Editar Acte';
        document.getElementById('event-title').value = ev.title || '';
        document.getElementById('event-date').value = ev.date || '';
        document.getElementById('event-time').value = ev.time || '';
        document.getElementById('event-location').value = ev.location || '';
        document.getElementById('event-description').value = ev.description || '';
        document.getElementById('event-long-description').value = ev.long_description || '';
        document.getElementById('event-image').value = ev.image_url || '';

        const titleEsEl = document.getElementById('event-title-es');
        const locEsEl = document.getElementById('event-location-es');
        const descEsEl = document.getElementById('event-description-es');
        const longDescEsEl = document.getElementById('event-long-description-es');
        if (titleEsEl) titleEsEl.value = ev.title_es || '';
        if (locEsEl) locEsEl.value = ev.location_es || '';
        if (descEsEl) descEsEl.value = ev.description_es || '';
        if (longDescEsEl) longDescEsEl.value = ev.long_description_es || '';

        const catList = (ev.category || '').split(',').map(c => c.trim().toLowerCase()).filter(Boolean);
        document.querySelectorAll('input[name="event-category-check"]').forEach(cb => {
            cb.checked = catList.includes(cb.value.toLowerCase());
        });

        modalEvent.classList.add('active');
    }

    function initOverviewDashboard() {
        if (ovInitialized) return;
        ovInitialized = true;

        // Top view pill tabs (Resum | Analítica | Calendari | Tasques -> Kanban)
        document.querySelectorAll('.ov-pill-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                const view = btn.getAttribute('data-ov-view');
                if (view === 'todos') {
                    // Open dedicated Kanban workspace while keeping Overview ready on 'Resum'
                    document.querySelectorAll('.ov-pill-tab').forEach(b => {
                        b.classList.toggle('active', b.getAttribute('data-ov-view') === 'all');
                    });
                    const calSecReset = document.getElementById('ov-section-calendar');
                    const botSecReset = document.getElementById('ov-section-bottom');
                    const anaSecReset = document.getElementById('ov-section-analytics');
                    const prodCardReset = document.getElementById('ov-card-products');
                    const todoCardReset = document.getElementById('ov-card-todos');
                    if (calSecReset) calSecReset.style.display = '';
                    if (botSecReset) { botSecReset.style.display = ''; botSecReset.style.gridTemplateColumns = ''; }
                    if (prodCardReset) prodCardReset.style.display = '';
                    if (todoCardReset) todoCardReset.style.display = '';
                    if (anaSecReset) anaSecReset.style.display = '';
                    switchAdminTab('tab-tasks');
                    return;
                }

                document.querySelectorAll('.ov-pill-tab').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const calSec = document.getElementById('ov-section-calendar');
                const botSec = document.getElementById('ov-section-bottom');
                const anaSec = document.getElementById('ov-section-analytics');
                const prodCard = document.getElementById('ov-card-products');
                const todoCard = document.getElementById('ov-card-todos');

                if (view === 'analytics') {
                    if (calSec) calSec.style.display = 'none';
                    if (botSec) botSec.style.display = 'none';
                    if (anaSec) anaSec.style.display = 'flex';
                } else if (view === 'calendar') {
                    if (calSec) calSec.style.display = 'grid';
                    if (botSec) botSec.style.display = 'none';
                    if (anaSec) anaSec.style.display = 'none';
                } else {
                    if (calSec) calSec.style.display = '';
                    if (botSec) {
                        botSec.style.display = '';
                        botSec.style.gridTemplateColumns = '';
                    }
                    if (prodCard) prodCard.style.display = '';
                    if (todoCard) todoCard.style.display = '';
                    if (anaSec) anaSec.style.display = '';
                }
            });
        });

        const btnOpenKanban = document.getElementById('ov-btn-open-kanban');
        if (btnOpenKanban) {
            btnOpenKanban.addEventListener('click', () => switchAdminTab('tab-tasks'));
        }

        // Quick action: + Notícia
        const btnQuickNews = document.getElementById('ov-btn-quick-news');
        if (btnQuickNews) {
            btnQuickNews.addEventListener('click', () => {
                window.open('editor.html', '_blank');
            });
        }

        // Calendar navigation
        const btnPrev = document.getElementById('ov-cal-prev');
        const btnNext = document.getElementById('ov-cal-next');
        const btnJumpNext = document.getElementById('ov-cal-jump-next');

        if (btnPrev) {
            btnPrev.addEventListener('click', () => {
                if (ovCalMonth === null) return;
                ovCalMonth--;
                if (ovCalMonth < 0) { ovCalMonth = 11; ovCalYear--; }
                renderOverviewCalendarAndEvents();
            });
        }
        if (btnNext) {
            btnNext.addEventListener('click', () => {
                if (ovCalMonth === null) return;
                ovCalMonth++;
                if (ovCalMonth > 11) { ovCalMonth = 0; ovCalYear++; }
                renderOverviewCalendarAndEvents();
            });
        }
        if (btnJumpNext) {
            btnJumpNext.addEventListener('click', () => {
                ovFilterDate = null;
                const today = getMadridTodayStr();
                const nextEv = ovCachedEvents.find(e => e.date >= today);
                const refDate = nextEv ? new Date(nextEv.date + 'T12:00:00') : new Date();
                ovCalYear = refDate.getFullYear();
                ovCalMonth = refDate.getMonth();
                renderOverviewCalendarAndEvents();
            });
        }

        // Events scope toggle (Pròxims | Tots)
        const btnScope = document.getElementById('ov-events-toggle-scope');
        if (btnScope) {
            btnScope.addEventListener('click', () => {
                ovFilterDate = null;
                ovEventsScope = (ovEventsScope === 'upcoming') ? 'all' : 'upcoming';
                const lbl = document.getElementById('ov-events-scope-label');
                if (lbl) lbl.textContent = (ovEventsScope === 'upcoming') ? 'Pròxims' : 'Tots';
                renderOverviewCalendarAndEvents();
            });
        }

        // + Afegir acte button
        const btnAddEv = document.getElementById('ov-btn-add-event');
        if (btnAddEv && modalEvent && formEvent) {
            btnAddEv.addEventListener('click', () => {
                loadCategorySelects();
                formEvent.reset();
                document.getElementById('event-id').value = '';
                document.getElementById('event-modal-title').textContent = 'Nou Acte';
                document.getElementById('event-date').value = ovFilterDate || getMadridTodayStr();
                modalEvent.classList.add('active');
            });
        }

        // Go to Shop button
        const btnGoShop = document.getElementById('ov-btn-go-shop');
        if (btnGoShop) {
            btnGoShop.addEventListener('click', () => switchAdminTab('tab-camisetes'));
        }

        // Todo composer toggle & submit
        const btnToggleTodoForm = document.getElementById('ov-btn-toggle-todo-form');
        const todoForm = document.getElementById('ov-todo-form');
        if (btnToggleTodoForm && todoForm) {
            btnToggleTodoForm.addEventListener('click', () => {
                todoForm.classList.toggle('open');
                if (todoForm.classList.contains('open')) {
                    const input = document.getElementById('ov-todo-input-title');
                    if (input) input.focus();
                }
            });
        }

        // Custom Bento date picker in Overview new task composer
        const btnComposerDate = document.getElementById('ov-todo-date-btn');
        const inputComposerDate = document.getElementById('ov-todo-input-date');
        const lblComposerDate = document.getElementById('ov-todo-date-btn-label');
        if (btnComposerDate && inputComposerDate) {
            btnComposerDate.addEventListener('click', () => {
                openBentoDatePicker(btnComposerDate, inputComposerDate.value, (chosenDate) => {
                    inputComposerDate.value = chosenDate || '';
                    if (lblComposerDate) {
                        lblComposerDate.textContent = chosenDate ? formatTodoHumanDate(chosenDate) : 'Sense data';
                    }
                });
            });
        }

        // Custom Bento assignee dropdown in new task composer
        const btnComposerAssignee = document.getElementById('ov-todo-assignee-btn');
        const inputComposerAssignee = document.getElementById('ov-todo-input-assignee');
        if (btnComposerAssignee && inputComposerAssignee) {
            btnComposerAssignee.addEventListener('click', () => {
                openBentoAssigneeMenu(btnComposerAssignee, inputComposerAssignee.value, (chosenEmail) => {
                    inputComposerAssignee.value = chosenEmail;
                    populateTodoAssigneeSelect();
                });
            });
        }

        if (todoForm) {
            todoForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const titleEl = document.getElementById('ov-todo-input-title');
                const dateEl = document.getElementById('ov-todo-input-date');
                const assigneeEl = document.getElementById('ov-todo-input-assignee');
                const title = (titleEl.value || '').trim();
                if (!title) return;

                const selectedEmail = (assigneeEl.value || '').trim().toLowerCase();
                const matchedUser = selectedEmail
                    ? ovAdminUsers.find(u => (u.email || '').toLowerCase() === selectedEmail)
                    : null;

                const creatorProfile = currentUser ? getProfile(currentUser) : { name: 'Admin' };

                const newTodo = {
                    id: 'todo-' + Date.now(),
                    title,
                    status: 'todo',
                    done: false,
                    project: 'General',
                    tags: [],
                    description: '',
                    due_date: dateEl.value || '',
                    assignee: matchedUser ? matchedUser.display_name : 'Tots',
                    assignee_email: matchedUser ? matchedUser.email : '',
                    assignee_id: matchedUser ? matchedUser.id : '',
                    created_by: creatorProfile.name || '',
                    created_by_email: (currentUser && currentUser.email) ? currentUser.email : '',
                    subtasks: [],
                    comments: [],
                    order: 0,
                    created_at: new Date().toISOString()
                };

                titleEl.value = '';
                dateEl.value = '';
                if (lblComposerDate) lblComposerDate.textContent = 'Sense data';
                assigneeEl.value = '';
                populateTodoAssigneeSelect();
                closeBentoAssigneeMenu();
                closeBentoDatePicker();
                todoForm.classList.remove('open');

                ovTodos = [newTodo, ...ovTodos];
                syncRenderAllTaskViews();

                ovTodos = await window.db.updateAdminTodos(latest => {
                    const filtered = latest.filter(t => t.id !== newTodo.id);
                    return [newTodo, ...filtered];
                });
                syncRenderAllTaskViews();
            });
        }

        // Todo filter toggle (Totes | Les meues | Pendents)
        const btnTodoFilter = document.getElementById('ov-todos-filter-btn');
        if (btnTodoFilter) {
            btnTodoFilter.addEventListener('click', () => {
                const order = ['all', 'mine', 'pending'];
                const labels = { all: 'Totes', mine: 'Les meues', pending: 'Pendents' };
                const nextIdx = (order.indexOf(ovTodoFilter) + 1) % order.length;
                ovTodoFilter = order[nextIdx];
                btnTodoFilter.textContent = labels[ovTodoFilter];
                renderOverviewTodos();
            });
        }

        // Real-time cloud sync of tasks across users (e.g. Andreu -> Marc)
        if (!ovTodosRealtimeChannel && window.db && window.db.isSupabaseConfigured && window.db.isSupabaseConfigured() && window.db.supabase) {
            try {
                ovTodosRealtimeChannel = window.db.supabase
                    .channel('ov-admin-todos-live')
                    .on(
                        'postgres_changes',
                        { event: '*', schema: 'public', table: 'events', filter: 'id=eq.event-config-admin-todos' },
                        async (payload) => {
                            try {
                                if (payload && payload.new && payload.new.long_description) {
                                    const parsed = JSON.parse(payload.new.long_description);
                                    if (Array.isArray(parsed)) {
                                        ovTodos = parsed;
                                        localStorage.setItem('ares_admin_todos', JSON.stringify(parsed));
                                        syncRenderAllTaskViews();
                                        return;
                                    }
                                }
                                ovTodos = await window.db.getAdminTodos();
                                syncRenderAllTaskViews();
                            } catch (err) {}
                        }
                    )
                    .subscribe();
            } catch (e) {}
        }

        // Refresh todos & users when switching back to browser tab
        document.addEventListener('visibilitychange', async () => {
            if (document.visibilityState === 'visible' && currentUser) {
                try {
                    const [freshTodos, freshUsers] = await Promise.all([
                        window.db.getAdminTodos().catch(() => null),
                        window.db.getAdminUsers ? window.db.getAdminUsers().catch(() => null) : Promise.resolve(null)
                    ]);
                    if (Array.isArray(freshUsers) && freshUsers.length > 0) {
                        ovAdminUsers = freshUsers;
                        populateTodoAssigneeSelect();
                    }
                    if (Array.isArray(freshTodos)) {
                        ovTodos = freshTodos;
                        syncRenderAllTaskViews();
                    }
                } catch (e) {}
            }
        });

        // Live refresh of Web Analytics when another tab browses/clicks on the website
        if (typeof BroadcastChannel !== 'undefined') {
            try {
                const bc = new BroadcastChannel('ares_analytics_live');
                bc.onmessage = async () => {
                    if (window.db && typeof window.db.getWebAnalytics === 'function') {
                        const stats = await window.db.getWebAnalytics(7);
                        renderOverviewAnalytics(stats);
                    }
                };
            } catch (e) {}
        }
    }

    async function loadOverviewDashboard() {
        try {
            const [rawEvents, products, reservations, todos, adminUsers, analytics] = await Promise.all([
                window.db.getEvents().catch(() => []),
                window.db.getProducts().catch(() => []),
                window.db.getReservations().catch(() => []),
                window.db.getAdminTodos().catch(() => []),
                window.db.getAdminUsers ? window.db.getAdminUsers().catch(() => []) : Promise.resolve([]),
                window.db.getWebAnalytics ? window.db.getWebAnalytics(7).catch(() => null) : Promise.resolve(null)
            ]);

            if (Array.isArray(adminUsers) && adminUsers.length > 0) {
                ovAdminUsers = adminUsers;
            }
            populateTodoAssigneeSelect();

            ovCachedEvents = (rawEvents || [])
                .filter(e => e && e.id && !e.id.includes('config') && e.category !== 'config' && e.date !== '2099-12-31')
                .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));

            ovTodos = Array.isArray(todos) ? todos : [];

            const today = getMadridTodayStr();
            const nextEv = ovCachedEvents.find(e => e.date >= today);

            if (ovCalYear === null || ovCalMonth === null) {
                const anchor = nextEv ? new Date(nextEv.date + 'T12:00:00') : new Date();
                ovCalYear = anchor.getFullYear();
                ovCalMonth = anchor.getMonth();
            }

            renderOverviewCalendarAndEvents();
            renderOverviewActiveProducts(products || [], reservations || []);
            syncRenderAllTaskViews();
            if (analytics) renderOverviewAnalytics(analytics);

            if (window.lucide) window.lucide.createIcons();
        } catch (err) {
            console.error("Error loading overview dashboard:", err);
        }
    }

    function renderOverviewAnalytics(stats) {
        const container = document.getElementById('ov-analytics-body');
        if (!container || !stats) return;

        const ctr = stats.totalViews > 0 ? Math.round((stats.totalClicks / stats.totalViews) * 100) : 0;
        const totalDevices = (stats.totalMobile || 0) + (stats.totalDesktop || 0);
        const mobilePct = totalDevices > 0 ? Math.round((stats.totalMobile / totalDevices) * 100) : 0;
        const topPage = (stats.topPages && stats.topPages[0]) ? stats.topPages[0].path : '—';

        const maxBarVal = Math.max(1, ...(stats.series || []).map(s => Math.max(s.views || 0, s.clicks || 0)));

        const barsHtml = (stats.series || []).map(day => {
            const dObj = new Date(day.date + 'T12:00:00');
            const label = !isNaN(dObj.getTime()) ? WEEKDAYS_SHORT_EVENT[dObj.getDay()] : day.date.slice(-2);
            const vPct = day.views > 0 ? Math.max(4, Math.round((day.views / maxBarVal) * 100)) : 2;
            const cPct = day.clicks > 0 ? Math.max(4, Math.round((day.clicks / maxBarVal) * 100)) : 2;
            const tooltip = `${day.date}: ${day.views} impressions · ${day.clicks} clics`;
            return `
                <div class="ov-chart-col" title="${window.db.escapeHTML(tooltip)}">
                    <div class="ov-chart-pair">
                        <div class="ov-bar-views" style="height: ${vPct}%;"></div>
                        <div class="ov-bar-clicks" style="height: ${cPct}%;"></div>
                    </div>
                    <span class="ov-chart-day">${label}</span>
                </div>
            `;
        }).join('');

        const topPagesHtml = (stats.topPages && stats.topPages.length > 0)
            ? stats.topPages.slice(0, 3).map(p => `
                <div class="ov-rank-row">
                    <span class="ov-rank-name">${window.db.escapeHTML(p.path === '/' ? '/ (Inici)' : p.path)}</span>
                    <span class="ov-rank-count">${p.count} vistes</span>
                </div>
            `).join('')
            : `<div style="font-size: 0.78rem; color: #a1a1aa; padding: 0.4rem 0;">Navega per la web pública per registrar les primeres impressions.</div>`;

        const topTargetsHtml = (stats.topTargets && stats.topTargets.length > 0)
            ? stats.topTargets.slice(0, 3).map(t => `
                <div class="ov-rank-row">
                    <span class="ov-rank-name">${window.db.escapeHTML(t.target)}</span>
                    <span class="ov-rank-count">${t.count} clics</span>
                </div>
            `).join('')
            : `<div style="font-size: 0.78rem; color: #a1a1aa; padding: 0.4rem 0;">Fes clic en botons o seccions de la web per vore les interaccions.</div>`;

        const syncBadge = stats.hasRemoteTable
            ? `<span class="ov-badge ov-badge-today">● En viu (Supabase)</span>`
            : `<span class="ov-badge ov-badge-upcoming">● Tracker actiu en PRE (prova obrint la web en una altra pestanya)</span>`;

        container.innerHTML = `
            <div class="ov-kpi-grid" style="margin-bottom: 10px;">
                <div class="ov-kpi-card">
                    <div class="ov-kpi-label">
                        <span>Impressions (7d)</span>
                        <i data-lucide="eye" style="width: 14px; height: 14px; color: #a1a1aa;"></i>
                    </div>
                    <div class="ov-kpi-val">${stats.totalViews}</div>
                    <div class="ov-kpi-sub">Avui: <strong>${stats.todayViews}</strong> pàgines vistes</div>
                </div>
                <div class="ov-kpi-card">
                    <div class="ov-kpi-label">
                        <span>Visitants únics</span>
                        <i data-lucide="users" style="width: 14px; height: 14px; color: #a1a1aa;"></i>
                    </div>
                    <div class="ov-kpi-val">${stats.totalUniques}</div>
                    <div class="ov-kpi-sub">${totalDevices > 0 ? `${mobilePct}% mòbil · ${100 - mobilePct}% PC` : 'Sense galetes (RGPD)'}</div>
                </div>
                <div class="ov-kpi-card">
                    <div class="ov-kpi-label">
                        <span>Clics registrats</span>
                        <i data-lucide="mouse-pointer-click" style="width: 14px; height: 14px; color: #a1a1aa;"></i>
                    </div>
                    <div class="ov-kpi-val">${stats.totalClicks}</div>
                    <div class="ov-kpi-sub">Avui: <strong>${stats.todayClicks}</strong> · Ràtio: ${ctr}%</div>
                </div>
                <div class="ov-kpi-card">
                    <div class="ov-kpi-label">
                        <span>Pàgina més vista</span>
                        <i data-lucide="trending-up" style="width: 14px; height: 14px; color: #a1a1aa;"></i>
                    </div>
                    <div class="ov-kpi-val" style="font-size: 1.05rem; padding: 0.25rem 0;" title="${window.db.escapeHTML(topPage)}">${window.db.escapeHTML(topPage === '/' ? 'Inici (/)' : topPage)}</div>
                    <div class="ov-kpi-sub">Últims 7 dies</div>
                </div>
            </div>

            <div class="ov-analytics-details">
                <div class="ov-card">
                    <div class="ov-card-header" style="margin-bottom: 0.5rem;">
                        <h3 class="ov-card-title" style="font-size: 0.98rem;">Activitat diària (Impressions vs Clics)</h3>
                        <div style="display: flex; align-items: center; gap: 0.65rem; font-size: 0.72rem; color: #71717a;">
                            <span style="display: inline-flex; align-items: center; gap: 4px;"><span style="width: 8px; height: 8px; border-radius: 2px; background: #111111; display: inline-block;"></span> Impressions</span>
                            <span style="display: inline-flex; align-items: center; gap: 4px;"><span style="width: 8px; height: 8px; border-radius: 2px; background: #c7d2fe; display: inline-block;"></span> Clics</span>
                        </div>
                    </div>
                    <div style="margin-bottom: 0.4rem;">${syncBadge}</div>
                    <div class="ov-chart-bars">${barsHtml}</div>
                </div>

                <div class="ov-card">
                    <div class="ov-card-header" style="margin-bottom: 0.65rem;">
                        <h3 class="ov-card-title" style="font-size: 0.98rem;">Contingut i clics destacats</h3>
                    </div>
                    <div style="font-size: 0.68rem; font-weight: 700; text-transform: uppercase; color: #a1a1aa; margin-bottom: 0.35rem;">Pàgines més visitades</div>
                    <div class="ov-rank-list" style="margin-bottom: 0.85rem;">${topPagesHtml}</div>
                    <div style="font-size: 0.68rem; font-weight: 700; text-transform: uppercase; color: #a1a1aa; margin-bottom: 0.35rem;"> Elements amb més clics</div>
                    <div class="ov-rank-list">${topTargetsHtml}</div>
                </div>
            </div>
        `;

        if (window.lucide) window.lucide.createIcons();
    }

    function renderOverviewCalendarAndEvents() {
        const calContainer = document.getElementById('ov-calendar-container');
        const monthLabel = document.getElementById('ov-cal-month-label');
        const eventsListEl = document.getElementById('ov-events-list');
        const filterBadge = document.getElementById('ov-events-filter-badge');
        if (!calContainer || !eventsListEl) return;

        const today = getMadridTodayStr();
        const nextEvent = ovCachedEvents.find(e => e.date >= today) || null;
        const highlightedDate = ovFilterDate || (nextEvent ? nextEvent.date : today);

        if (monthLabel) {
            monthLabel.innerHTML = `${MONTHS_CA[ovCalMonth]} <span class="ov-year-muted">${ovCalYear}</span>`;
        }

        // Determine highlighted weekday column (Monday=0 .. Sunday=6)
        let highlightWeekdayIdx = -1;
        if (highlightedDate) {
            const hd = new Date(highlightedDate + 'T12:00:00');
            if (!isNaN(hd.getTime()) && hd.getFullYear() === ovCalYear && hd.getMonth() === ovCalMonth) {
                highlightWeekdayIdx = (hd.getDay() + 6) % 7;
            }
        }

        const eventDatesSet = new Set(ovCachedEvents.map(e => e.date));

        // Build Monday-first 6-row or 5-row calendar grid
        const firstDayOfMonth = new Date(ovCalYear, ovCalMonth, 1);
        const startOffset = (firstDayOfMonth.getDay() + 6) % 7; // 0 = Monday
        const daysInMonth = new Date(ovCalYear, ovCalMonth + 1, 0).getDate();
        const prevMonthDays = new Date(ovCalYear, ovCalMonth, 0).getDate();

        const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
        let cellsHtml = '';

        for (let i = 0; i < totalCells; i++) {
            let cellYear = ovCalYear;
            let cellMonth = ovCalMonth;
            let dayNum = 0;
            let isOutside = false;

            if (i < startOffset) {
                dayNum = prevMonthDays - startOffset + 1 + i;
                cellMonth = ovCalMonth - 1;
                if (cellMonth < 0) { cellMonth = 11; cellYear--; }
                isOutside = true;
            } else if (i >= startOffset + daysInMonth) {
                dayNum = i - (startOffset + daysInMonth) + 1;
                cellMonth = ovCalMonth + 1;
                if (cellMonth > 11) { cellMonth = 0; cellYear++; }
                isOutside = true;
            } else {
                dayNum = i - startOffset + 1;
            }

            const dateStr = `${cellYear}-${String(cellMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const hasEvent = eventDatesSet.has(dateStr);
            const isSelected = (dateStr === highlightedDate);
            const isToday = (dateStr === today);

            const classes = [
                'ov-cal-day',
                isOutside ? 'is-outside' : '',
                isToday ? 'is-today' : '',
                isSelected ? 'is-selected' : ''
            ].filter(Boolean).join(' ');

            cellsHtml += `
                <button type="button" class="${classes}" data-date="${dateStr}" title="${hasEvent ? 'Veure actes del dia ' + dateStr : dateStr}">
                    ${hasEvent ? '<span class="ov-cal-dot"></span>' : '<span class="ov-cal-dot-spacer"></span>'}
                    <span>${dayNum}</span>
                </button>
            `;
        }

        const weekdaysHtml = WEEKDAYS_CA.map((w, idx) =>
            `<div class="ov-cal-weekday ${idx === highlightWeekdayIdx ? 'is-highlight' : ''}">${w}</div>`
        ).join('');

        calContainer.innerHTML = `
            <div class="ov-cal-weekdays">${weekdaysHtml}</div>
            <div class="ov-cal-days">${cellsHtml}</div>
        `;

        // Attach day click listeners
        calContainer.querySelectorAll('.ov-cal-day').forEach(btn => {
            btn.addEventListener('click', () => {
                const clicked = btn.getAttribute('data-date');
                if (ovFilterDate === clicked) {
                    ovFilterDate = null;
                } else {
                    ovFilterDate = clicked;
                    const d = new Date(clicked + 'T12:00:00');
                    ovCalYear = d.getFullYear();
                    ovCalMonth = d.getMonth();
                }
                renderOverviewCalendarAndEvents();
            });
        });

        // Filter badge when a specific day is clicked
        if (filterBadge) {
            if (ovFilterDate) {
                const [y, m, d] = ovFilterDate.split('-');
                filterBadge.style.display = 'inline-flex';
                filterBadge.style.cursor = 'pointer';
                filterBadge.title = 'Clica per treure el filtre de dia';
                filterBadge.textContent = `${d}/${m}/${y} ×`;
                filterBadge.onclick = () => {
                    ovFilterDate = null;
                    renderOverviewCalendarAndEvents();
                };
            } else {
                filterBadge.style.display = 'none';
            }
        }

        // Render right-hand events list
        let listToShow = [];
        if (ovFilterDate) {
            listToShow = ovCachedEvents.filter(e => e.date === ovFilterDate);
        } else if (ovEventsScope === 'upcoming') {
            listToShow = ovCachedEvents.filter(e => e.date >= today);
        } else {
            listToShow = [...ovCachedEvents].reverse();
        }

        if (listToShow.length === 0) {
            const emptyMsg = ovFilterDate
                ? `No hi ha cap acte programat per al dia seleccionat.`
                : `No hi ha pròxims actes programats en aquest moment.`;
            eventsListEl.innerHTML = `
                <div style="padding: 2.2rem 1rem; text-align: center; color: #71717a; background: #fafafc; border-radius: 16px; border: 1px dashed #e4e4e7;">
                    <div style="font-weight: 700; color: #27272a; margin-bottom: 0.3rem; font-size: 0.9rem;">Cap esdeveniment</div>
                    <div style="font-size: 0.8rem;">${window.db.escapeHTML(emptyMsg)}</div>
                </div>
            `;
            return;
        }

        eventsListEl.innerHTML = listToShow.slice(0, 8).map(ev => {
            const dObj = new Date((ev.date || today) + 'T12:00:00');
            const dayNum = !isNaN(dObj.getTime()) ? String(dObj.getDate()).padStart(2, '0') : '--';
            const weekShort = !isNaN(dObj.getTime()) ? WEEKDAYS_SHORT_EVENT[dObj.getDay()] : '';
            const monthShort = !isNaN(dObj.getTime()) ? MONTHS_SHORT_CA[dObj.getMonth()] : '';
            const isNext = nextEvent && ev.id === nextEvent.id;

            let badgeClass = 'ov-badge-scheduled';
            let badgeText = 'Programat';

            if (ev.date === today) {
                badgeClass = 'ov-badge-today';
                badgeText = 'Avui';
            } else if (ev.date < today) {
                badgeClass = 'ov-badge-past';
                badgeText = 'Realitzat';
            } else if (isNext) {
                const diffDays = Math.round((new Date(ev.date + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000);
                badgeClass = 'ov-badge-upcoming';
                badgeText = diffDays === 1 ? 'Pròxim · Demà' : `Pròxim · En ${diffDays} dies`;
            }

            const escTitle = window.db.escapeHTML(ev.title || 'Acte');
            const escTime = window.db.escapeHTML(ev.time || '');
            const escLoc = window.db.escapeHTML(ev.location || 'Ares del Maestrat');
            const dateLabel = `${parseInt(dayNum, 10)} ${monthShort}${escTime ? ` a les ${escTime} h` : ''}`;

            return `
                <div class="ov-event-item ${isNext ? 'is-next-featured' : ''}" data-event-id="${window.db.escapeHTML(ev.id)}" title="Clica per editar aquest acte">
                    <div class="ov-event-datebox">
                        <span class="ov-event-daynum">${dayNum}</span>
                        <span class="ov-event-weekday">${weekShort}</span>
                    </div>
                    <div class="ov-event-body">
                        <div class="ov-event-title">${escTitle}</div>
                        <div class="ov-event-meta">
                            <span class="ov-badge ${badgeClass}">${badgeText}</span>
                            <span class="ov-meta-item">
                                <i data-lucide="calendar" style="width: 12px; height: 12px;"></i>
                                ${dateLabel}
                            </span>
                            <span class="ov-meta-item">
                                <i data-lucide="map-pin" style="width: 12px; height: 12px;"></i>
                                ${escLoc}
                            </span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        eventsListEl.querySelectorAll('.ov-event-item').forEach(row => {
            row.addEventListener('click', () => {
                const evId = row.getAttribute('data-event-id');
                const found = ovCachedEvents.find(x => String(x.id) === String(evId));
                if (found) openEventModalForEdit(found);
            });
        });

        if (window.lucide) window.lucide.createIcons();
    }

    function doesItemMatchProduct(itemOrRes, prod) {
        if (!itemOrRes || !prod) return false;
        const pId = String(prod.id || '').toLowerCase();
        const pSlug = String(prod.slug || '').toLowerCase();
        const pName = String(prod.name || '').toLowerCase();
        const pNameEs = String(prod.name_es || '').toLowerCase();

        const rId = String(itemOrRes.product_id || itemOrRes.id || '').toLowerCase();
        const rSlug = String(itemOrRes.product_slug || itemOrRes.slug || '').toLowerCase();
        const rName = String(itemOrRes.product_name || itemOrRes.name || '').toLowerCase();

        if (pId && rId === pId) return true;
        if (pSlug && rSlug === pSlug) return true;
        if (pName && rName && (rName.includes(pName) || pName.includes(rName))) return true;
        if (pNameEs && rName && (rName.includes(pNameEs) || pNameEs.includes(rName))) return true;
        return false;
    }

    function renderOverviewActiveProducts(products, reservations) {
        const container = document.getElementById('ov-active-products-body');
        if (!container) return;

        const validReservations = (reservations || []).filter(r => r && r.status !== 'cancelled');
        const openProducts = (products || []).filter(p => p && p.active !== false && p.status === 'open');

        if (openProducts.length === 0) {
            container.innerHTML = `
                <div style="padding: 2rem 1.25rem; text-align: center; background: #fafafc; border-radius: 16px; border: 1px dashed #e4e4e7;">
                    <div style="font-weight: 700; color: #27272a; font-size: 0.9rem; margin-bottom: 0.3rem;">Cap producte obert ara mateix</div>
                    <div style="font-size: 0.8rem; color: #71717a; margin-bottom: 0.9rem;">
                        Actualment no hi ha cap producte amb les reserves obertes a la tenda (${validReservations.length} reserves històriques registrades).
                    </div>
                    <button type="button" class="ov-icon-pill" id="ov-empty-open-shop">Gestionar productes →</button>
                </div>
            `;
            const btnEmpty = document.getElementById('ov-empty-open-shop');
            if (btnEmpty) btnEmpty.onclick = () => switchAdminTab('tab-camisetes');
            return;
        }

        const productCardsHtml = openProducts.map(prod => {
            let matchingOrders = 0;
            let totalUnits = 0;
            let paidOrders = 0;
            let pendingOrders = 0;
            let totalEuros = 0;
            const sizeCounts = {};

            validReservations.forEach(res => {
                const items = Array.isArray(res.items) && res.items.length > 0 ? res.items : null;
                let matchedInRes = false;
                let unitsInRes = 0;

                if (items) {
                    items.forEach(it => {
                        if (doesItemMatchProduct(it, prod) || (items.length === 1 && doesItemMatchProduct(res, prod))) {
                            matchedInRes = true;
                            const q = parseInt(it.quantity, 10) || 1;
                            unitsInRes += q;
                            const sz = (it.size || 'Única').split(':')[0].trim();
                            sizeCounts[sz] = (sizeCounts[sz] || 0) + q;
                        }
                    });
                } else if (doesItemMatchProduct(res, prod)) {
                    matchedInRes = true;
                    const q = parseInt(res.quantity, 10) || 1;
                    unitsInRes += q;
                    const sz = (res.size || 'Única').split(':')[0].trim();
                    sizeCounts[sz] = (sizeCounts[sz] || 0) + q;
                }

                if (matchedInRes) {
                    matchingOrders++;
                    totalUnits += unitsInRes;
                    if (res.status === 'paid') paidOrders++;
                    else pendingOrders++;
                    totalEuros += unitsInRes * (parseFloat(prod.price) || 0);
                }
            });

            const rawThumb = prod.image_url || (Array.isArray(prod.images) && prod.images[0]) || '/img/logo.svg';
            const thumbSrc = (rawThumb.startsWith('http') || rawThumb.startsWith('/')) ? rawThumb : '../' + rawThumb;
            const unitWord = prod.is_food ? 'menús' : 'unitats';

            const sizeChips = Object.entries(sizeCounts)
                .map(([sz, count]) => `<span class="ov-chip">${window.db.escapeHTML(sz)}: <strong>${count}</strong></span>`)
                .join('');

            return `
                <div class="ov-prod-highlight">
                    <div class="ov-prod-top">
                        <img class="ov-prod-thumb" src="${window.db.escapeHTML(thumbSrc)}" alt="">
                        <div class="ov-prod-info">
                            <div class="ov-prod-name">${window.db.escapeHTML(prod.name || 'Producte Actiu')}</div>
                            <div class="ov-prod-sub">
                                <span style="display: inline-flex; align-items: center; gap: 4px; color: #15803d; font-weight: 700;">
                                    <span style="width: 7px; height: 7px; border-radius: 50%; background: #16a34a; display: inline-block; flex-shrink: 0;"></span>
                                    Actiu
                                </span>
                                <span class="ov-prod-sep">·</span>
                                <span>${matchingOrders} ${matchingOrders === 1 ? 'comanda' : 'comandes'}</span>
                                <span class="ov-prod-sep">·</span>
                                <span>${totalEuros.toFixed(0)} €</span>
                            </div>
                        </div>
                        <div class="ov-prod-counter">
                            <div class="ov-prod-counter-num">${totalUnits}</div>
                            <div class="ov-prod-counter-label">${unitWord} reservats</div>
                        </div>
                    </div>
                    <div class="ov-prod-chips">
                        <span class="ov-chip" style="background: #dcfce7; border-color: #bbf7d0; color: #166534;">Pagades: ${paidOrders}</span>
                        <span class="ov-chip" style="background: #fef3c7; border-color: #fde68a; color: #92400e;">Pendents: ${pendingOrders}</span>
                        ${sizeChips}
                    </div>
                </div>
            `;
        }).join('');

        // Recent reservations feed for active open products
        const activeRecentRes = validReservations.filter(res =>
            openProducts.some(prod =>
                doesItemMatchProduct(res, prod) ||
                (Array.isArray(res.items) && res.items.some(it => doesItemMatchProduct(it, prod)))
            )
        ).slice(0, 4);

        let recentHtml = '';
        if (activeRecentRes.length > 0) {
            recentHtml = `
                <div style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #a1a1aa; margin: 0.2rem 0 0.45rem 0.25rem;">Últimes reserves rebudes</div>
                <div class="ov-res-feed">
                    ${activeRecentRes.map(r => {
                        const fullName = `${r.name || ''} ${r.surname || ''}`.trim() || 'Client';
                        const initials = fullName.split(/\s+/).slice(0, 2).map(p => p.charAt(0).toUpperCase()).join('') || 'C';
                        let timeStr = '';
                        if (r.created_at) {
                            const d = new Date(r.created_at);
                            if (!isNaN(d.getTime())) {
                                timeStr = d.toLocaleDateString('ca-ES', { day: '2-digit', month: 'short' });
                            }
                        }
                        const summary = Array.isArray(r.items) && r.items.length > 0
                            ? r.items.map(i => `${i.quantity || 1}x ${(i.size || i.name || '').split(':')[0]}`).join(', ')
                            : `${r.quantity || 1}x ${(r.size || r.product_name || '').split(':')[0]}`;
                        const statusText = r.status === 'paid' ? '✓ Pagat' : 'Pendent';

                        return `
                            <div class="ov-res-row">
                                <div class="ov-avatar-initials">${window.db.escapeHTML(initials)}</div>
                                <div class="ov-res-info">
                                    <div class="ov-res-top">
                                        <span class="ov-res-name">${window.db.escapeHTML(fullName)}</span>
                                        <span class="ov-res-time">${window.db.escapeHTML(timeStr)}</span>
                                    </div>
                                    <div class="ov-res-detail">${window.db.escapeHTML(summary)} · ${statusText}</div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        container.innerHTML = productCardsHtml + recentHtml;
    }

    function formatTodoShortDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr + 'T12:00:00');
        if (isNaN(d.getTime())) return '';
        const day = String(d.getDate()).padStart(2, '0');
        const mon = MONTHS_SHORT_CA[d.getMonth()].replace('.', '').toUpperCase();
        return `${day} ${mon}`;
    }

    const KANBAN_COLUMNS = [
        { id: 'todo', label: 'Per fer', emptyText: 'Cap tasca pendent d\'iniciar' },
        { id: 'in_progress', label: 'En curs', emptyText: 'Arrossega una tasca ací' },
        { id: 'in_review', label: 'En revisió', emptyText: 'Cap tasca en revisió' },
        { id: 'done', label: 'Completades', emptyText: 'Encara no hi ha completades' }
    ];

    const KANBAN_PRESET_TAGS = ['Logística', 'Tenda', 'Xarxes', 'Disseny', 'Música', 'Ajuntament', 'Economia', 'Urgent'];

    let kbInitialized = false;
    let kbCurrentView = 'board'; // 'board' | 'list' | 'timeline' | 'due'
    let kbSearchQuery = '';
    let kbMemberFilter = ''; // '' (all) | '__mine__' | '__shared__' | user email
    let kbInlineAddColumn = null; // column id currently showing quick composer
    let kbDraggedTodoId = null;

    // Modal working state for task / nested subtask navigation, attachments, subtasks, tags, and comments
    let kbModalPath = []; // e.g. ['todo-1'] or ['todo-1', 'sub-2']
    let kbModalSelectedTags = [];
    let kbModalAttachments = [];
    let kbModalSubtasks = [];
    let kbModalComments = [];
    let kbPendingCommentAttachments = [];

    function getTodoNormalizedStatus(todo) {
        if (!todo) return 'todo';
        const valid = ['todo', 'in_progress', 'in_review', 'done'];
        if (todo.status && valid.includes(todo.status)) {
            return todo.status;
        }
        if (todo.done) return 'done';
        const subs = Array.isArray(todo.subtasks) ? todo.subtasks : [];
        if (subs.length > 0 && subs.some(s => s.done)) return 'in_progress';
        return 'todo';
    }

    function normalizeTaskNodeRecursive(node, idx = 0, isSubtask = false) {
        if (!node) return;
        const st = getTodoNormalizedStatus(node);
        node.status = st;
        node.done = (st === 'done');
        if (!Array.isArray(node.subtasks)) node.subtasks = [];
        if (!Array.isArray(node.tags)) node.tags = [];
        if (!Array.isArray(node.comments)) node.comments = [];
        if (!Array.isArray(node.attachments)) node.attachments = [];
        if (typeof node.description !== 'string') node.description = '';
        if (!isSubtask && (typeof node.project !== 'string' || !node.project.trim())) node.project = 'General';
        if (typeof node.order !== 'number') node.order = idx;
        node.subtasks.forEach((child, cIdx) => normalizeTaskNodeRecursive(child, cIdx, true));
    }

    function normalizeTodoListInPlace(list) {
        if (!Array.isArray(list)) return [];
        list.forEach((t, idx) => normalizeTaskNodeRecursive(t, idx, false));
        return list;
    }

    function findNodeAndChainByPath(rootList, pathIds) {
        if (!Array.isArray(rootList) || !Array.isArray(pathIds) || pathIds.length === 0) {
            return { node: null, chain: [] };
        }
        let currentLevel = rootList;
        const chain = [];
        for (let i = 0; i < pathIds.length; i++) {
            const found = Array.isArray(currentLevel) ? currentLevel.find(x => x && x.id === pathIds[i]) : null;
            if (!found) return { node: null, chain };
            chain.push(found);
            currentLevel = found.subtasks;
        }
        return { node: chain[chain.length - 1] || null, chain };
    }

    function syncRenderAllTaskViews() {
        normalizeTodoListInPlace(ovTodos);
        const pendingCount = ovTodos.filter(t => !t.done).length;
        const sidebarBadge = document.getElementById('sidebar-tasks-badge');
        if (sidebarBadge) {
            if (pendingCount > 0) {
                sidebarBadge.style.display = 'inline-flex';
                sidebarBadge.textContent = String(pendingCount);
            } else {
                sidebarBadge.style.display = 'none';
            }
        }
        renderOverviewMentionsInbox();
        renderOverviewTodos();
        renderKanbanWorkspace();
    }

    function getKanbanTagClass(tag) {
        const lower = (tag || '').trim().toLowerCase();
        if (lower.includes('logís') || lower.includes('logis') || lower === 'web') return 'kb-tag-blue';
        if (lower.includes('tenda') || lower.includes('bar') || lower.includes('menjar')) return 'kb-tag-amber';
        if (lower.includes('xarx') || lower.includes('disseny') || lower.includes('comunic')) return 'kb-tag-purple';
        if (lower.includes('econom') || lower.includes('ajuntament') || lower.includes('músic') || lower.includes('music')) return 'kb-tag-emerald';
        if (lower.includes('urgent') || lower.includes('import')) return 'kb-tag-rose';
        const palette = ['kb-tag-blue', 'kb-tag-amber', 'kb-tag-purple', 'kb-tag-emerald', 'kb-tag-slate'];
        let hash = 0;
        for (let i = 0; i < lower.length; i++) hash = (hash + lower.charCodeAt(i)) % palette.length;
        return palette[hash];
    }

    function computeTodoProgress(todo) {
        const st = getTodoNormalizedStatus(todo);
        if (st === 'done') return 100;
        const subs = Array.isArray(todo.subtasks) ? todo.subtasks : [];
        if (subs.length > 0) {
            const doneCount = subs.filter(s => s.done).length;
            return Math.round((doneCount / subs.length) * 100);
        }
        if (st === 'in_review') return 80;
        if (st === 'in_progress') return 50;
        return 0;
    }

    function computeDueBadgeInfo(dueDateStr, isDone) {
        if (!dueDateStr) return null;
        const todayStr = getMadridTodayStr();
        const dueObj = new Date(dueDateStr + 'T12:00:00');
        const todayObj = new Date(todayStr + 'T12:00:00');
        if (isNaN(dueObj.getTime()) || isNaN(todayObj.getTime())) return null;

        const diffDays = Math.round((dueObj.getTime() - todayObj.getTime()) / 86400000);
        if (isDone) {
            return { text: formatTodoShortDate(dueDateStr), cls: '' };
        }
        if (diffDays < 0) {
            const abs = Math.abs(diffDays);
            return { text: abs === 1 ? 'Ahir' : `-${abs}d`, cls: 'is-overdue', diffDays };
        }
        if (diffDays === 0) {
            return { text: 'Hui', cls: 'is-soon', diffDays };
        }
        if (diffDays <= 14) {
            return { text: `${diffDays}d`, cls: diffDays <= 2 ? 'is-soon' : '', diffDays };
        }
        return { text: formatTodoShortDate(dueDateStr), cls: '', diffDays };
    }

    function buildProgressRingSvg(pct) {
        const radius = 5.5;
        const circ = +(2 * Math.PI * radius).toFixed(2);
        const offset = +(circ - (Math.min(100, Math.max(0, pct)) / 100) * circ).toFixed(2);
        const strokeCol = pct >= 100 ? '#10b981' : (pct > 0 ? '#18181b' : '#c4c4cc');
        return `
            <svg width="13" height="13" viewBox="0 0 14 14" style="transform: rotate(-90deg); flex-shrink: 0;">
                <circle cx="7" cy="7" r="${radius}" fill="none" stroke="#e4e4ea" stroke-width="1.8"></circle>
                <circle cx="7" cy="7" r="${radius}" fill="none" stroke="${strokeCol}" stroke-width="1.8" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" stroke-linecap="round"></circle>
            </svg>
        `;
    }

    function renderOverviewTodos() {
        const listEl = document.getElementById('ov-todos-list');
        const countBadge = document.getElementById('ov-todos-count-badge');
        const mineBadge = document.getElementById('ov-todos-mine-badge');
        if (!listEl) return;

        normalizeTodoListInPlace(ovTodos);

        const pendingCount = ovTodos.filter(t => !t.done).length;
        const myPendingCount = ovTodos.filter(t => !t.done && resolveTodoAssignee(t).isMine).length;

        if (countBadge) {
            countBadge.textContent = `${pendingCount} ${pendingCount === 1 ? 'pendent' : 'pendents'}`;
        }
        if (mineBadge) {
            if (myPendingCount > 0) {
                mineBadge.style.display = 'inline-flex';
                mineBadge.textContent = `${myPendingCount} per a tu`;
            } else {
                mineBadge.style.display = 'none';
            }
        }

        let filteredTodos = ovTodos;
        if (ovTodoFilter === 'pending') {
            filteredTodos = ovTodos.filter(t => !t.done);
        } else if (ovTodoFilter === 'mine') {
            filteredTodos = ovTodos.filter(t => {
                const meta = resolveTodoAssignee(t);
                return meta.isMine || meta.isShared;
            });
        }

        // Prioritize unfinished tasks assigned directly to the logged-in user at the top
        const visibleTodos = [...filteredTodos].sort((a, b) => {
            if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
            const aMine = resolveTodoAssignee(a).isMine ? 1 : 0;
            const bMine = resolveTodoAssignee(b).isMine ? 1 : 0;
            if (!a.done && aMine !== bMine) return bMine - aMine;
            return (a.order || 0) - (b.order || 0);
        });

        if (visibleTodos.length === 0) {
            listEl.innerHTML = `
                <div style="padding: 2rem 1rem; text-align: center; color: #71717a; background: #fafafc; border-radius: 16px; border: 1px dashed #e4e4e7;">
                    <div style="font-weight: 700; color: #27272a; font-size: 0.9rem; margin-bottom: 0.25rem;">Tot al dia!</div>
                    <div style="font-size: 0.8rem;">No hi ha tasques pendents en aquesta vista.</div>
                </div>
            `;
            return;
        }

        const checkSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

        const statusMiniBadges = {
            in_progress: '<span class="kb-tag kb-tag-amber" style="font-size:0.63rem;padding:1px 6px;">En curs</span>',
            in_review: '<span class="kb-tag kb-tag-purple" style="font-size:0.63rem;padding:1px 6px;">En revisió</span>'
        };

        listEl.innerHTML = visibleTodos.map(todo => {
            const subtasks = Array.isArray(todo.subtasks) ? todo.subtasks : [];
            const dueFormatted = formatTodoShortDate(todo.due_date);
            const isAddingSub = (ovActiveSubtaskTodoId === todo.id);
            const assigneeMeta = resolveTodoAssignee(todo);
            const st = getTodoNormalizedStatus(todo);

            // Build inline Bento assignee pill trigger
            const currentVal = assigneeMeta.user ? (assigneeMeta.user.email || '').toLowerCase() : '';
            const pillLabel = assigneeMeta.isShared
                ? 'Tots'
                : `${assigneeMeta.label}${assigneeMeta.isMine ? ' (Tu)' : ''}`;
            const pillChipHtml = buildUserAvatarChipHtml(assigneeMeta.user, 16, assigneeMeta.isMine);

            const assignedByNote = (assigneeMeta.isMine && todo.created_by && todo.created_by_email && currentUser && todo.created_by_email.toLowerCase() !== (currentUser.email || '').toLowerCase())
                ? `<span class="ov-todo-from">de ${window.db.escapeHTML(todo.created_by)}</span>`
                : '';

            const statusBadgeHtml = statusMiniBadges[st] || '';

            const subtasksHtml = subtasks.length > 0 ? `
                <div class="ov-subtodo-list">
                    ${subtasks.map(sub => `
                        <div class="ov-subtodo-row">
                            <button type="button" class="ov-check-btn btn-toggle-subtodo ${sub.done ? 'is-done' : ''}" data-todo-id="${window.db.escapeHTML(todo.id)}" data-sub-id="${window.db.escapeHTML(sub.id)}" aria-label="Marcar subtasca">
                                ${checkSvg}
                            </button>
                            <span class="ov-subtodo-text ${sub.done ? 'is-done' : ''}">${window.db.escapeHTML(sub.title)}</span>
                            <button type="button" class="ov-todo-del btn-del-subtodo" data-todo-id="${window.db.escapeHTML(todo.id)}" data-sub-id="${window.db.escapeHTML(sub.id)}" title="Eliminar subtasca">&times;</button>
                        </div>
                    `).join('')}
                </div>
            ` : '';

            const subComposerHtml = isAddingSub ? `
                <div class="ov-subtodo-composer">
                    <input type="text" class="ov-subtodo-input" data-todo-id="${window.db.escapeHTML(todo.id)}" placeholder="Nova subtasca..." style="flex: 1; min-width: 0; padding: 0.35rem 0.6rem; font-size: 0.78rem; border: 1px solid #d4d4d8; border-radius: 8px; background: #ffffff;">
                    <button type="button" class="ov-btn-black btn-save-subtodo" data-todo-id="${window.db.escapeHTML(todo.id)}" style="padding: 0.32rem 0.7rem; font-size: 0.72rem; flex-shrink: 0;">Afegir</button>
                </div>
            ` : '';

            return `
                <div class="ov-todo-card ${subtasks.length > 0 ? 'has-subtasks' : ''} ${assigneeMeta.isMine && !todo.done ? 'is-assigned-me' : ''}">
                    <div class="ov-todo-main">
                        <button type="button" class="ov-check-btn btn-toggle-todo ${todo.done ? 'is-done' : ''}" data-todo-id="${window.db.escapeHTML(todo.id)}" aria-label="Marcar tasca com a feta">
                            ${checkSvg}
                        </button>
                        <div class="ov-todo-body">
                            <span class="ov-todo-title ${todo.done ? 'is-done' : ''}" data-open-kb-id="${window.db.escapeHTML(todo.id)}" style="cursor: pointer;" title="Obrir detall de la tasca">${window.db.escapeHTML(todo.title)}</span>
                            <div class="ov-todo-badges">
                                ${statusBadgeHtml}
                                <button type="button" class="ov-todo-assignee-pill ${assigneeMeta.isMine ? 'is-mine' : ''}" data-todo-id="${window.db.escapeHTML(todo.id)}" data-current-email="${window.db.escapeHTML(currentVal)}" aria-haspopup="listbox" aria-expanded="false" title="Canviar responsable">
                                    ${pillChipHtml}
                                    <span>${window.db.escapeHTML(pillLabel)}</span>
                                    <svg class="ov-assignee-chevron" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                                </button>
                                ${assignedByNote}
                                ${dueFormatted ? `<span class="ov-todo-due">${window.db.escapeHTML(dueFormatted)}</span>` : ''}
                            </div>
                        </div>
                        <button type="button" class="ov-todo-del btn-del-todo" data-todo-id="${window.db.escapeHTML(todo.id)}" title="Eliminar tasca">&times;</button>
                    </div>
                    ${subtasksHtml}
                    ${subComposerHtml}
                    <div class="ov-todo-footer">
                        <button type="button" class="ov-subtodo-trigger btn-open-subtodo" data-todo-id="${window.db.escapeHTML(todo.id)}">
                            <span style="width: 8px; height: 8px; border: 1.5px solid currentColor; border-radius: 50%; display: inline-block;"></span>
                            <span>Subtasca</span>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // Click task title in Overview to open full detail modal
        listEl.querySelectorAll('[data-open-kb-id]').forEach(el => {
            el.addEventListener('click', () => {
                openKanbanTaskModal(el.getAttribute('data-open-kb-id'));
            });
        });

        // Reassign responsible user inline via Bento popover
        listEl.querySelectorAll('.ov-todo-assignee-pill').forEach(pillBtn => {
            pillBtn.addEventListener('click', () => {
                const id = pillBtn.getAttribute('data-todo-id');
                const currentEmail = pillBtn.getAttribute('data-current-email') || '';
                openBentoAssigneeMenu(pillBtn, currentEmail, async (chosenEmail) => {
                    const selectedEmail = (chosenEmail || '').trim().toLowerCase();
                    const matchedUser = selectedEmail
                        ? ovAdminUsers.find(u => (u.email || '').toLowerCase() === selectedEmail)
                        : null;
                    const assignerProfile = currentUser ? getProfile(currentUser) : { name: 'Admin' };

                    const applyChange = (list) => {
                        const t = list.find(item => item.id === id);
                        if (t) {
                            t.assignee = matchedUser ? matchedUser.display_name : 'Tots';
                            t.assignee_email = matchedUser ? matchedUser.email : '';
                            t.assignee_id = matchedUser ? matchedUser.id : '';
                            t.created_by = assignerProfile.name || t.created_by || '';
                            t.created_by_email = (currentUser && currentUser.email) ? currentUser.email : (t.created_by_email || '');
                        }
                        return list;
                    };

                    applyChange(ovTodos);
                    syncRenderAllTaskViews();
                    ovTodos = await window.db.updateAdminTodos(applyChange);
                    syncRenderAllTaskViews();
                    showAdminToast(matchedUser ? `Tasca assignada a ${matchedUser.display_name}` : 'Tasca assignada a Tots');
                });
            });
        });

        // Main todo toggle
        listEl.querySelectorAll('.btn-toggle-todo').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-todo-id');
                const target = ovTodos.find(t => t.id === id);
                if (target) {
                    const newDone = !target.done;
                    const newStatus = newDone ? 'done' : 'todo';
                    target.done = newDone;
                    target.status = newStatus;
                    syncRenderAllTaskViews();
                    ovTodos = await window.db.updateAdminTodos(list => {
                        const item = list.find(x => x.id === id);
                        if (item) {
                            item.done = newDone;
                            item.status = newStatus;
                        }
                        return list;
                    });
                    syncRenderAllTaskViews();
                }
            });
        });

        // Delete main todo
        listEl.querySelectorAll('.btn-del-todo').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-todo-id');
                ovTodos = ovTodos.filter(t => t.id !== id);
                syncRenderAllTaskViews();
                ovTodos = await window.db.updateAdminTodos(list => list.filter(t => t.id !== id));
                syncRenderAllTaskViews();
            });
        });

        // Subtask toggle
        listEl.querySelectorAll('.btn-toggle-subtodo').forEach(btn => {
            btn.addEventListener('click', async () => {
                const todoId = btn.getAttribute('data-todo-id');
                const subId = btn.getAttribute('data-sub-id');
                const parent = ovTodos.find(t => t.id === todoId);
                if (parent && Array.isArray(parent.subtasks)) {
                    const sub = parent.subtasks.find(s => s.id === subId);
                    if (sub) {
                        const newDone = !sub.done;
                        sub.done = newDone;
                        syncRenderAllTaskViews();
                        ovTodos = await window.db.updateAdminTodos(list => {
                            const p = list.find(x => x.id === todoId);
                            if (p && Array.isArray(p.subtasks)) {
                                const s = p.subtasks.find(y => y.id === subId);
                                if (s) s.done = newDone;
                            }
                            return list;
                        });
                        syncRenderAllTaskViews();
                    }
                }
            });
        });

        // Delete subtask
        listEl.querySelectorAll('.btn-del-subtodo').forEach(btn => {
            btn.addEventListener('click', async () => {
                const todoId = btn.getAttribute('data-todo-id');
                const subId = btn.getAttribute('data-sub-id');
                const parent = ovTodos.find(t => t.id === todoId);
                if (parent && Array.isArray(parent.subtasks)) {
                    parent.subtasks = parent.subtasks.filter(s => s.id !== subId);
                    syncRenderAllTaskViews();
                    ovTodos = await window.db.updateAdminTodos(list => {
                        const p = list.find(x => x.id === todoId);
                        if (p && Array.isArray(p.subtasks)) {
                            p.subtasks = p.subtasks.filter(s => s.id !== subId);
                        }
                        return list;
                    });
                    syncRenderAllTaskViews();
                }
            });
        });

        // Open inline subtask input
        listEl.querySelectorAll('.btn-open-subtodo').forEach(btn => {
            btn.addEventListener('click', () => {
                const todoId = btn.getAttribute('data-todo-id');
                ovActiveSubtaskTodoId = (ovActiveSubtaskTodoId === todoId) ? null : todoId;
                renderOverviewTodos();
                if (ovActiveSubtaskTodoId) {
                    const inp = listEl.querySelector(`.ov-subtodo-input[data-todo-id="${todoId}"]`);
                    if (inp) inp.focus();
                }
            });
        });

        // Save subtask (button click or Enter key)
        const saveSubtaskFor = async (todoId) => {
            const inp = listEl.querySelector(`.ov-subtodo-input[data-todo-id="${todoId}"]`);
            const val = inp ? inp.value.trim() : '';
            if (!val) return;
            const newSub = { id: 'sub-' + Date.now(), title: val, done: false };
            const parent = ovTodos.find(t => t.id === todoId);
            if (parent) {
                if (!Array.isArray(parent.subtasks)) parent.subtasks = [];
                parent.subtasks.push(newSub);
                ovActiveSubtaskTodoId = null;
                syncRenderAllTaskViews();
                ovTodos = await window.db.updateAdminTodos(list => {
                    const p = list.find(x => x.id === todoId);
                    if (p) {
                        if (!Array.isArray(p.subtasks)) p.subtasks = [];
                        if (!p.subtasks.some(s => s.id === newSub.id)) {
                            p.subtasks.push(newSub);
                        }
                    }
                    return list;
                });
                syncRenderAllTaskViews();
            }
        };

        listEl.querySelectorAll('.btn-save-subtodo').forEach(btn => {
            btn.addEventListener('click', () => saveSubtaskFor(btn.getAttribute('data-todo-id')));
        });

        listEl.querySelectorAll('.ov-subtodo-input').forEach(inp => {
            inp.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    saveSubtaskFor(inp.getAttribute('data-todo-id'));
                } else if (e.key === 'Escape') {
                    ovActiveSubtaskTodoId = null;
                    renderOverviewTodos();
                }
            });
        });
    }

    // =========================================================================
    // 13. KANBAN TASKS WORKSPACE, BENTO CALENDAR, @MENTIONS & ASANA DRAWER
    // =========================================================================
    let bdpActiveAnchor = null;
    let bdpViewYear = null;
    let bdpViewMonth = null;
    let bdpListenersBound = false;
    let asanaAutoSaveTimer = null;
    let kbMentionCandidates = [];
    let kbMentionActiveIndex = 0;
    let kbKnownUnreadMentionIds = new Set();
    let kbInitialMentionsSeeded = false;

    function formatTodoHumanDate(dateStr) {
        if (!dateStr) return 'Sense data de venciment';
        const d = new Date(dateStr + 'T12:00:00');
        if (isNaN(d.getTime())) return dateStr;
        const today = getMadridTodayStr();
        const tObj = new Date(today + 'T12:00:00');
        const diff = Math.round((d.getTime() - tObj.getTime()) / 86400000);
        const base = `${d.getDate()} ${MONTHS_SHORT_CA[d.getMonth()]} ${d.getFullYear()}`;
        if (diff === 0) return `Hui · ${base}`;
        if (diff === 1) return `Demà · ${base}`;
        if (diff === -1) return `Ahir · ${base}`;
        return base;
    }

    function addDaysToDateStr(baseDateStr, days) {
        const d = new Date(baseDateStr + 'T12:00:00');
        d.setDate(d.getDate() + days);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    }

    function closeBentoDatePicker() {
        if (window.BentoDatePicker) {
            window.BentoDatePicker.close();
        }
    }

    function openBentoDatePicker(anchorBtn, selectedDateStr, onSelect) {
        if (!anchorBtn || !window.BentoDatePicker) return;
        closeBentoAssigneeMenu();
        window.BentoDatePicker.open(anchorBtn, selectedDateStr, onSelect, { allowClear: true, lang: 'ca' });
    }

    // -------------------------------------------------------------------------
    // @Mentions Helpers & Inici Notification Inbox
    // -------------------------------------------------------------------------
    function stripAccentsLower(str) {
        return (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    }

    function getMentionableUsersList() {
        const list = ovAdminUsers.map(u => {
            const em = (u.email || '').trim().toLowerCase();
            const rawName = (u.display_name || em.split('@')[0] || 'Usuari').trim();
            const handle = rawName.replace(/\s+/g, '');
            return { handle, label: rawName, email: em, user: u };
        });
        list.push({ handle: 'Tots', label: 'Tots (Tota la Comissió)', email: '*', user: null });
        return list;
    }

    function extractMentionedEmailsFromText(text) {
        if (!text) return [];
        const candidates = getMentionableUsersList();
        const found = new Set();
        const regex = /(?:^|\s)@([^\s@.,;:!?()[\]{}<>]+)/g;
        let match;
        while ((match = regex.exec(text)) !== null) {
            const token = stripAccentsLower(match[1]);
            if (token === 'tots' || token === 'comissio') {
                found.add('*');
                continue;
            }
            candidates.forEach(c => {
                if (c.email === '*') return;
                const hNorm = stripAccentsLower(c.handle);
                const lblNorm = stripAccentsLower(c.label);
                const prefixNorm = stripAccentsLower(c.email.split('@')[0]);
                if (token === hNorm || token === lblNorm || token === prefixNorm) {
                    found.add(c.email);
                }
            });
        }
        return Array.from(found);
    }

    function formatCommentWithMentionChips(rawText) {
        const escaped = window.db.escapeHTML(rawText || '');
        const candidates = getMentionableUsersList();
        const myEmail = (currentUser && currentUser.email ? currentUser.email : '').toLowerCase();

        return escaped.replace(/(^|\s)(@[^\s@.,;:!?()[\]{}&<>]+)/g, (full, space, atWord) => {
            const cleanToken = stripAccentsLower(atWord.slice(1));
            const matched = candidates.find(c => {
                if (c.email === '*') return cleanToken === 'tots' || cleanToken === 'comissio';
                return cleanToken === stripAccentsLower(c.handle)
                    || cleanToken === stripAccentsLower(c.label)
                    || cleanToken === stripAccentsLower(c.email.split('@')[0]);
            });
            if (!matched) return full;
            const isMe = matched.email === '*' || (myEmail && matched.email === myEmail);
            return `${space}<span class="kb-mention-chip ${isMe ? 'is-me' : ''}">${atWord}</span>`;
        });
    }

    function isCommentUnreadMentionForCurrentUser(comment) {
        if (!comment || !currentUser || !currentUser.email) return false;
        const myEmail = currentUser.email.toLowerCase();
        const authorEmail = (comment.author_email || '').toLowerCase();
        if (authorEmail && authorEmail === myEmail) return false;

        const readBy = Array.isArray(comment.read_by) ? comment.read_by.map(x => String(x).toLowerCase()) : [];
        if (readBy.includes(myEmail)) return false;

        const mentions = Array.isArray(comment.mentions)
            ? comment.mentions.map(x => String(x).toLowerCase())
            : extractMentionedEmailsFromText(comment.text || '');

        return mentions.includes('*') || mentions.includes(myEmail);
    }

    function isDescriptionUnreadMentionForCurrentUser(node) {
        if (!node || !node.description || !currentUser || !currentUser.email) return false;
        const myEmail = currentUser.email.toLowerCase();
        const authorEmail = (node.description_author_email || node.created_by_email || '').toLowerCase();
        if (authorEmail && authorEmail === myEmail) return false;

        const readBy = Array.isArray(node.description_read_by) ? node.description_read_by.map(x => String(x).toLowerCase()) : [];
        if (readBy.includes(myEmail)) return false;

        const mentions = Array.isArray(node.description_mentions)
            ? node.description_mentions.map(x => String(x).toLowerCase())
            : extractMentionedEmailsFromText(node.description || '');

        return mentions.includes('*') || mentions.includes(myEmail);
    }

    function collectUnreadMentionsRecursive(nodes, parentPath, rootTodo, out) {
        if (!Array.isArray(nodes)) return;
        nodes.forEach(node => {
            if (!node) return;
            const currentPath = [...parentPath, node.id];
            const topTodo = rootTodo || node;
            const isSub = currentPath.length > 1;

            if (isDescriptionUnreadMentionForCurrentUser(node)) {
                out.push({
                    uid: `desc-${node.id}-${node.description_updated_at || ''}`,
                    kind: 'description',
                    isSubtask: isSub,
                    path: currentPath,
                    rootTodo: topTodo,
                    node,
                    author: node.description_author || node.created_by || 'Comissió',
                    author_email: node.description_author_email || node.created_by_email || '',
                    text: node.description || '',
                    created_at: node.description_updated_at || node.created_at || ''
                });
            }

            if (Array.isArray(node.comments)) {
                node.comments.forEach(com => {
                    if (isCommentUnreadMentionForCurrentUser(com)) {
                        out.push({
                            uid: `com-${com.id}`,
                            kind: 'comment',
                            isSubtask: isSub,
                            commentId: com.id,
                            path: currentPath,
                            rootTodo: topTodo,
                            node,
                            author: com.author || 'Comissió',
                            author_email: com.author_email || '',
                            text: com.text || '',
                            created_at: com.created_at || ''
                        });
                    }
                });
            }

            if (Array.isArray(node.subtasks) && node.subtasks.length > 0) {
                collectUnreadMentionsRecursive(node.subtasks, currentPath, topTodo, out);
            }
        });
    }

    function renderOverviewMentionsInbox() {
        const inboxEl = document.getElementById('ov-mentions-inbox');
        const sbBadge = document.getElementById('sidebar-mentions-badge');
        if (!currentUser || !currentUser.email) {
            if (inboxEl) inboxEl.style.display = 'none';
            if (sbBadge) sbBadge.style.display = 'none';
            return;
        }

        const unreadItems = [];
        collectUnreadMentionsRecursive(ovTodos, [], null, unreadItems);
        unreadItems.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

        // Live toast if a brand new mention arrived after initial load
        const currentIds = new Set(unreadItems.map(x => x.uid));
        if (kbInitialMentionsSeeded) {
            unreadItems.forEach(item => {
                if (!kbKnownUnreadMentionIds.has(item.uid)) {
                    showAdminToast(`💬 ${item.author || 'Un company'} t'ha citat a «${item.node.title}»`);
                }
            });
        }
        kbKnownUnreadMentionIds = currentIds;
        kbInitialMentionsSeeded = true;

        if (sbBadge) {
            if (unreadItems.length > 0) {
                sbBadge.style.display = 'inline-flex';
                sbBadge.textContent = `@${unreadItems.length}`;
            } else {
                sbBadge.style.display = 'none';
            }
        }

        if (!inboxEl) return;
        if (unreadItems.length === 0) {
            inboxEl.style.display = 'none';
            inboxEl.innerHTML = '';
            return;
        }

        inboxEl.style.display = 'block';
        const titleTxt = unreadItems.length === 1
            ? 'Tens 1 menció pendent en Tasques'
            : `Tens ${unreadItems.length} mencions pendents en Tasques`;

        inboxEl.innerHTML = `
            <div class="ov-mentions-head">
                <div class="ov-mentions-title">
                    <span class="ov-mentions-dot"></span>
                    <span>${titleTxt}</span>
                </div>
                ${unreadItems.length > 1 ? `<button type="button" class="ov-icon-pill" id="ov-btn-read-all-mentions" style="font-size:0.73rem;padding:0.25rem 0.7rem;">Marcar totes com a llegides</button>` : ''}
            </div>
            <div class="ov-mentions-list">
                ${unreadItems.map((item, idx) => {
                    const authorUser = ovAdminUsers.find(u => (u.email || '').toLowerCase() === (item.author_email || '').toLowerCase()) || { display_name: item.author || 'Comissió' };
                    const dt = item.created_at ? new Date(item.created_at) : null;
                    const timeStr = (dt && !isNaN(dt.getTime()))
                        ? dt.toLocaleDateString('ca-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                        : '';
                    const whereTxt = item.kind === 'description'
                        ? (item.isSubtask ? 'en la descripció de la subtasca' : 'en la descripció de')
                        : (item.isSubtask ? 'en la subtasca' : 'en');
                    const pathAttr = window.db.escapeHTML(JSON.stringify(item.path));
                    return `
                        <div class="ov-mention-item" data-mention-idx="${idx}">
                            <div class="ov-mention-left" data-open-mention-path="${pathAttr}">
                                ${buildUserAvatarChipHtml(authorUser, 30)}
                                <div class="ov-mention-body">
                                    <div class="ov-mention-headline">
                                        <strong>${window.db.escapeHTML(item.author || 'Comissió')}</strong> t'ha citat ${whereTxt} <strong>«${window.db.escapeHTML(item.node.title)}»</strong>
                                        ${timeStr ? `<span style="color:#9ca3af;font-size:0.72rem;margin-left:0.35rem;">· ${window.db.escapeHTML(timeStr)}</span>` : ''}
                                    </div>
                                    <div class="ov-mention-snippet">${formatCommentWithMentionChips(item.text || '')}</div>
                                </div>
                            </div>
                            <div class="ov-mention-actions">
                                <button type="button" class="kb-btn-outline btn-open-mention-task" data-open-mention-path="${pathAttr}" style="height:30px;padding:0 0.65rem !important;font-size:0.74rem !important;">Obrir →</button>
                                <button type="button" class="kb-btn-outline btn-dismiss-mention" data-mention-idx="${idx}" style="height:30px;padding:0 0.55rem !important;font-size:0.74rem !important;" title="Marcar com a llegit">✓</button>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

        const markMentionItemRead = async (item) => {
            if (!item || !currentUser || !currentUser.email) return;
            const myEmail = currentUser.email.toLowerCase();
            const mutator = (list) => {
                const { node } = findNodeAndChainByPath(list, item.path);
                if (!node) return list;
                if (item.kind === 'description') {
                    if (!Array.isArray(node.description_read_by)) node.description_read_by = [];
                    if (!node.description_read_by.map(x => String(x).toLowerCase()).includes(myEmail)) {
                        node.description_read_by.push(myEmail);
                    }
                } else if (item.commentId && Array.isArray(node.comments)) {
                    const c = node.comments.find(y => y.id === item.commentId);
                    if (c) {
                        if (!Array.isArray(c.read_by)) c.read_by = [];
                        if (!c.read_by.map(x => String(x).toLowerCase()).includes(myEmail)) {
                            c.read_by.push(myEmail);
                        }
                    }
                }
                return list;
            };
            mutator(ovTodos);
            syncRenderAllTaskViews();
            ovTodos = await window.db.updateAdminTodos(mutator);
            syncRenderAllTaskViews();
        };

        inboxEl.querySelectorAll('[data-open-mention-path]').forEach(el => {
            el.addEventListener('click', () => {
                try {
                    const pathArr = JSON.parse(el.getAttribute('data-open-mention-path'));
                    if (Array.isArray(pathArr) && pathArr.length > 0) {
                        switchAdminTab('tab-tasks');
                        setTimeout(() => openKanbanTaskByPath(pathArr), 50);
                    }
                } catch (e) {}
            });
        });

        inboxEl.querySelectorAll('.btn-dismiss-mention').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.getAttribute('data-mention-idx'), 10);
                if (unreadItems[idx]) markMentionItemRead(unreadItems[idx]);
            });
        });

        const btnReadAll = document.getElementById('ov-btn-read-all-mentions');
        if (btnReadAll) {
            btnReadAll.addEventListener('click', async () => {
                const myEmail = currentUser.email.toLowerCase();
                const markAllNode = (nodes) => {
                    if (!Array.isArray(nodes)) return;
                    nodes.forEach(n => {
                        if (isDescriptionUnreadMentionForCurrentUser(n)) {
                            if (!Array.isArray(n.description_read_by)) n.description_read_by = [];
                            if (!n.description_read_by.map(x => String(x).toLowerCase()).includes(myEmail)) {
                                n.description_read_by.push(myEmail);
                            }
                        }
                        if (Array.isArray(n.comments)) {
                            n.comments.forEach(c => {
                                if (isCommentUnreadMentionForCurrentUser(c)) {
                                    if (!Array.isArray(c.read_by)) c.read_by = [];
                                    if (!c.read_by.map(x => String(x).toLowerCase()).includes(myEmail)) {
                                        c.read_by.push(myEmail);
                                    }
                                }
                            });
                        }
                        if (Array.isArray(n.subtasks)) markAllNode(n.subtasks);
                    });
                };
                const mutator = (list) => { markAllNode(list); return list; };
                mutator(ovTodos);
                syncRenderAllTaskViews();
                ovTodos = await window.db.updateAdminTodos(mutator);
                syncRenderAllTaskViews();
            });
        }
    }

    // -------------------------------------------------------------------------
    // File Attachments Helpers & Asana Pop-up Navigation (Tasks + Subtasks)
    // -------------------------------------------------------------------------
    function formatAttachmentSize(bytes) {
        const b = Number(bytes) || 0;
        if (b <= 0) return '';
        if (b < 1024) return `${b} B`;
        if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
        return `${(b / (1024 * 1024)).toFixed(1)} MB`;
    }

    function isAttachmentImage(att) {
        if (!att) return false;
        const tp = (att.type || '').toLowerCase();
        if (tp.startsWith('image/')) return true;
        const nm = (att.name || att.url || '').toLowerCase();
        return /\.(jpe?g|png|webp|gif|svg)(\?|$)/.test(nm);
    }

    function getAttachmentExtInfo(att) {
        const nm = (att && att.name ? att.name : '').toLowerCase();
        const ext = nm.includes('.') ? nm.split('.').pop().slice(0, 4).toUpperCase() : 'DOC';
        let cls = '';
        if (ext === 'PDF') cls = 'is-pdf';
        else if (['XLS', 'XLSX', 'CSV'].includes(ext)) cls = 'is-sheet';
        return { ext, cls };
    }

    function buildAttachmentsGridHtml(attachments, removeAttrName = '') {
        if (!Array.isArray(attachments) || attachments.length === 0) return '';
        return attachments.map(att => {
            const safeUrl = window.db.escapeHTML(att.url || '#');
            const safeName = window.db.escapeHTML(att.name || 'Arxiu adjunt');
            const sizeStr = formatAttachmentSize(att.size);
            const isImg = isAttachmentImage(att);
            const { ext, cls } = getAttachmentExtInfo(att);
            const previewHtml = isImg
                ? `<img src="${safeUrl}" alt="${safeName}" class="kb-att-thumb">`
                : `<span class="kb-att-ext-badge ${cls}">${window.db.escapeHTML(ext)}</span>`;

            return `
                <div class="kb-att-card">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" download="${safeName}" class="kb-att-link" title="Obrir o descarregar ${safeName}">
                        ${previewHtml}
                        <div class="kb-att-info">
                            <div class="kb-att-name">${safeName}</div>
                            ${sizeStr ? `<div class="kb-att-size">${window.db.escapeHTML(sizeStr)}</div>` : ''}
                        </div>
                    </a>
                    ${removeAttrName ? `<button type="button" class="ov-todo-del" ${removeAttrName}="${window.db.escapeHTML(att.id)}" title="Eliminar adjunt">&times;</button>` : ''}
                </div>
            `;
        }).join('');
    }

    function renderDescriptionAttachmentsList() {
        const container = document.getElementById('kb-desc-attachments-list');
        if (!container) return;
        container.innerHTML = buildAttachmentsGridHtml(kbModalAttachments, 'data-del-desc-att');
        container.querySelectorAll('[data-del-desc-att]').forEach(btn => {
            btn.addEventListener('click', () => {
                const aid = btn.getAttribute('data-del-desc-att');
                kbModalAttachments = kbModalAttachments.filter(a => a.id !== aid);
                renderDescriptionAttachmentsList();
                persistOpenAsanaTaskIfEditing();
            });
        });
    }

    function renderDescriptionMentionsBar() {
        const bar = document.getElementById('kb-desc-mentions-bar');
        const descEl = document.getElementById('kb-task-desc');
        if (!bar || !descEl) return;
        const emails = extractMentionedEmailsFromText(descEl.value || '');
        if (emails.length === 0) {
            bar.style.display = 'none';
            bar.innerHTML = '';
            return;
        }
        const myEmail = (currentUser && currentUser.email ? currentUser.email : '').toLowerCase();
        const chips = emails.map(em => {
            if (em === '*') return `<span class="kb-mention-chip is-me">@Tots</span>`;
            const u = ovAdminUsers.find(x => (x.email || '').toLowerCase() === em);
            const nm = u ? (u.display_name || em.split('@')[0]) : em;
            return `<span class="kb-mention-chip ${em === myEmail ? 'is-me' : ''}">@${window.db.escapeHTML(nm)}</span>`;
        }).join(' ');
        bar.style.display = 'flex';
        bar.innerHTML = `<span>Citats a la descripció:</span> ${chips}`;
    }

    function renderPendingCommentFiles() {
        const wrap = document.getElementById('kb-comment-pending-files');
        if (!wrap) return;
        if (kbPendingCommentAttachments.length === 0) {
            wrap.style.display = 'none';
            wrap.innerHTML = '';
            return;
        }
        wrap.style.display = 'flex';
        wrap.innerHTML = kbPendingCommentAttachments.map(att => `
            <span class="kb-pending-chip">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>
                <span>${window.db.escapeHTML(att.name)}</span>
                <button type="button" class="ov-todo-del" data-del-pending-att="${window.db.escapeHTML(att.id)}" style="width:16px;height:16px;min-width:16px;font-size:0.85rem;">&times;</button>
            </span>
        `).join('');

        wrap.querySelectorAll('[data-del-pending-att]').forEach(btn => {
            btn.addEventListener('click', () => {
                const aid = btn.getAttribute('data-del-pending-att');
                kbPendingCommentAttachments = kbPendingCommentAttachments.filter(a => a.id !== aid);
                renderPendingCommentFiles();
            });
        });
    }

    function renderAsanaSubtaskBreadcrumb() {
        const bcEl = document.getElementById('asana-subtask-breadcrumb');
        if (!bcEl) return;
        if (!Array.isArray(kbModalPath) || kbModalPath.length <= 1) {
            bcEl.style.display = 'none';
            bcEl.innerHTML = '';
            return;
        }
        const { chain } = findNodeAndChainByPath(ovTodos, kbModalPath);
        if (chain.length <= 1) {
            bcEl.style.display = 'none';
            return;
        }
        const parentNode = chain[chain.length - 2];
        const parentPath = kbModalPath.slice(0, -1);

        bcEl.style.display = 'flex';
        bcEl.innerHTML = `
            <button type="button" class="asana-bc-back-btn" id="asana-btn-go-parent" title="Tornar a ${window.db.escapeHTML(parentNode.title || 'Tasca pare')}">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                <span>${window.db.escapeHTML(parentNode.title || 'Tasca principal')}</span>
            </button>
            <span>/</span>
            <span class="asana-bc-sub-badge">Subtasca</span>
        `;

        const backBtn = document.getElementById('asana-btn-go-parent');
        if (backBtn) {
            backBtn.addEventListener('click', async () => {
                await persistOpenAsanaTaskIfEditing();
                openKanbanTaskByPath(parentPath);
            });
        }
    }

    function showAsanaSavedPulse() {
        const el = document.getElementById('asana-save-status');
        if (!el) return;
        el.textContent = '✓ Guardat';
        clearTimeout(el._fadeTimer);
        el._fadeTimer = setTimeout(() => {
            el.textContent = '';
        }, 1800);
    }

    function autoResizeAsanaTitle() {
        const titleEl = document.getElementById('kb-task-title');
        if (!titleEl) return;
        titleEl.style.height = 'auto';
        titleEl.style.height = `${Math.max(36, titleEl.scrollHeight)}px`;
    }

    function updateAsanaStatusAndCompleteUI(statusVal) {
        const st = statusVal || 'todo';
        const hiddenSt = document.getElementById('kb-task-status');
        const dot = document.getElementById('kb-modal-status-dot');
        const lbl = document.getElementById('kb-modal-status-label');
        const compBtn = document.getElementById('asana-complete-btn');
        const compLbl = document.getElementById('asana-complete-label');

        if (hiddenSt) hiddenSt.value = st;
        if (dot) dot.className = `kb-status-dot is-${st}`;
        const colObj = KANBAN_COLUMNS.find(c => c.id === st);
        if (lbl) lbl.textContent = colObj ? colObj.label : 'Per fer';

        const isDone = (st === 'done');
        if (compBtn) compBtn.classList.toggle('is-completed', isDone);
        if (compLbl) compLbl.textContent = isDone ? 'Completada' : 'Marcar com a completada';
    }

    function updateAsanaDueUI(dateStr, isDone = false) {
        const hiddenDue = document.getElementById('kb-task-due');
        const lbl = document.getElementById('kb-modal-due-label');
        const iconCircle = document.getElementById('kb-modal-due-icon');
        const clearBtn = document.getElementById('kb-modal-due-clear');

        if (hiddenDue) hiddenDue.value = dateStr || '';
        if (lbl) lbl.textContent = formatTodoHumanDate(dateStr);
        if (clearBtn) clearBtn.style.display = dateStr ? 'inline-flex' : 'none';

        if (iconCircle) {
            iconCircle.classList.remove('has-date', 'is-overdue');
            if (dateStr) {
                const today = getMadridTodayStr();
                if (!isDone && dateStr < today) {
                    iconCircle.classList.add('is-overdue');
                } else {
                    iconCircle.classList.add('has-date');
                }
            }
        }
    }

    function populateModalAssigneeButton(selectedEmailRaw) {
        const hiddenInput = document.getElementById('kb-task-assignee');
        const btnContent = document.getElementById('kb-modal-assignee-content');
        if (!hiddenInput || !btnContent) return;

        const currentEmail = (currentUser && currentUser.email ? currentUser.email : '').toLowerCase();
        const selectedEmail = (selectedEmailRaw || '').trim().toLowerCase();
        const matched = selectedEmail
            ? ovAdminUsers.find(u => (u.email || '').toLowerCase() === selectedEmail)
            : null;

        if (!matched) {
            hiddenInput.value = '';
            btnContent.innerHTML = `${buildUserAvatarChipHtml(null, 24)}<span class="ov-assignee-trigger-text">Tots (Comissió)</span>`;
        } else {
            hiddenInput.value = matched.email;
            const nm = (matched.display_name || matched.email.split('@')[0] || 'Usuari').trim();
            const isMe = currentEmail && (matched.email || '').toLowerCase() === currentEmail;
            btnContent.innerHTML = `${buildUserAvatarChipHtml(matched, 24)}<span class="ov-assignee-trigger-text">${window.db.escapeHTML(nm)}${isMe ? ' <span class="ov-me-muted">(Tu)</span>' : ''}</span>`;
        }
    }

    async function persistOpenAsanaTaskIfEditing() {
        if (!Array.isArray(kbModalPath) || kbModalPath.length === 0) return;

        const title = (document.getElementById('kb-task-title')?.value || '').trim();
        if (!title) return;

        const status = document.getElementById('kb-task-status')?.value || 'todo';
        const project = (document.getElementById('kb-task-project')?.value || '').trim() || 'General';
        const due_date = document.getElementById('kb-task-due')?.value || '';
        const description = (document.getElementById('kb-task-desc')?.value || '').trim();
        const selectedEmail = (document.getElementById('kb-task-assignee')?.value || '').trim().toLowerCase();
        const matchedUser = selectedEmail
            ? ovAdminUsers.find(u => (u.email || '').toLowerCase() === selectedEmail)
            : null;

        const myProfile = currentUser ? getProfile(currentUser) : { name: 'Comissió' };
        const myEmail = (currentUser && currentUser.email) ? currentUser.email.toLowerCase() : '';
        const newDescMentions = extractMentionedEmailsFromText(description);

        const pathCopy = [...kbModalPath];
        const isRoot = pathCopy.length === 1;
        const tagsCopy = [...kbModalSelectedTags];
        const attachmentsCopy = JSON.parse(JSON.stringify(kbModalAttachments));
        const subtasksCopy = JSON.parse(JSON.stringify(kbModalSubtasks));
        const commentsCopy = JSON.parse(JSON.stringify(kbModalComments));

        const applyEdit = (list) => {
            const { node: target } = findNodeAndChainByPath(list, pathCopy);
            if (target) {
                const descChanged = (target.description || '') !== description;
                const prevMentions = Array.isArray(target.description_mentions) ? target.description_mentions.map(x => String(x).toLowerCase()) : [];
                const prevReadBy = Array.isArray(target.description_read_by) ? target.description_read_by.map(x => String(x).toLowerCase()) : [];

                target.title = title;
                target.status = status;
                target.done = (status === 'done');
                if (isRoot) target.project = project;
                target.due_date = due_date;
                target.description = description;
                target.description_mentions = newDescMentions;
                if (descChanged) {
                    target.description_author = myProfile.name || 'Comissió';
                    target.description_author_email = myEmail;
                    target.description_updated_at = new Date().toISOString();
                    // Keep read state only for users who were already mentioned previously, plus the author
                    const keptReads = prevReadBy.filter(em => prevMentions.includes(em));
                    if (myEmail && !keptReads.includes(myEmail)) keptReads.push(myEmail);
                    target.description_read_by = keptReads;
                }
                target.assignee = matchedUser ? matchedUser.display_name : 'Tots';
                target.assignee_email = matchedUser ? matchedUser.email : '';
                target.assignee_id = matchedUser ? matchedUser.id : '';
                target.tags = tagsCopy;
                target.attachments = attachmentsCopy;
                target.subtasks = subtasksCopy;
                target.comments = commentsCopy;
            }
            return list;
        };

        applyEdit(ovTodos);
        syncRenderAllTaskViews();
        ovTodos = await window.db.updateAdminTodos(applyEdit);
        syncRenderAllTaskViews();
        showAsanaSavedPulse();
    }

    function scheduleAsanaAutoSave() {
        if (!Array.isArray(kbModalPath) || kbModalPath.length === 0) return;
        clearTimeout(asanaAutoSaveTimer);
        asanaAutoSaveTimer = setTimeout(() => {
            persistOpenAsanaTaskIfEditing();
        }, 450);
    }

    function renderModalTagsSelector() {
        const container = document.getElementById('kb-modal-tags-selector');
        if (!container) return;

        const allTags = Array.from(new Set([...KANBAN_PRESET_TAGS, ...kbModalSelectedTags]));
        container.innerHTML = allTags.map(tag => {
            const selected = kbModalSelectedTags.includes(tag);
            return `
                <button type="button" class="kb-tag-toggle ${selected ? 'is-selected' : ''}" data-tag="${window.db.escapeHTML(tag)}">
                    <span>${selected ? '✓ ' : ''}${window.db.escapeHTML(tag)}</span>
                </button>
            `;
        }).join('');

        container.querySelectorAll('.kb-tag-toggle').forEach(btn => {
            btn.addEventListener('click', () => {
                const tg = btn.getAttribute('data-tag');
                if (kbModalSelectedTags.includes(tg)) {
                    kbModalSelectedTags = kbModalSelectedTags.filter(x => x !== tg);
                } else {
                    kbModalSelectedTags.push(tg);
                }
                renderModalTagsSelector();
                persistOpenAsanaTaskIfEditing();
            });
        });
    }

    function renderModalSubtasksList() {
        const listEl = document.getElementById('kb-modal-subtasks-list');
        const fillEl = document.getElementById('kb-modal-progress-fill');
        const lblEl = document.getElementById('kb-modal-progress-label');
        const statusSel = document.getElementById('kb-task-status');
        if (!listEl) return;

        const st = statusSel ? statusSel.value : 'todo';
        const pct = st === 'done'
            ? 100
            : (kbModalSubtasks.length > 0
                ? Math.round((kbModalSubtasks.filter(s => s.done).length / kbModalSubtasks.length) * 100)
                : (st === 'in_review' ? 80 : (st === 'in_progress' ? 50 : 0)));

        if (fillEl) fillEl.style.width = `${pct}%`;
        if (lblEl) lblEl.textContent = kbModalSubtasks.length > 0
            ? `${kbModalSubtasks.filter(s => s.done).length}/${kbModalSubtasks.length} · ${pct}%`
            : `${pct}%`;

        if (kbModalSubtasks.length === 0) {
            listEl.innerHTML = '';
            return;
        }

        const checkSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
        const canDrillIntoSubtask = Array.isArray(kbModalPath) && kbModalPath.length > 0;

        listEl.innerHTML = kbModalSubtasks.map(sub => {
            const subAssignee = resolveTodoAssignee(sub);
            const subDue = formatTodoShortDate(sub.due_date);
            const subComCount = Array.isArray(sub.comments) ? sub.comments.length : 0;
            const subAttCount = (Array.isArray(sub.attachments) ? sub.attachments.length : 0)
                + (Array.isArray(sub.comments) ? sub.comments.reduce((acc, c) => acc + (Array.isArray(c.attachments) ? c.attachments.length : 0), 0) : 0);

            return `
                <div class="asana-subtask-row">
                    <button type="button" class="ov-check-btn ${sub.done ? 'is-done' : ''}" data-sub-id="${window.db.escapeHTML(sub.id)}" style="width:18px;height:18px;min-width:18px;">
                        ${checkSvg}
                    </button>
                    <div class="asana-subtask-open-area" data-open-sub-id="${window.db.escapeHTML(sub.id)}" title="${canDrillIntoSubtask ? 'Obrir fitxa de la subtasca (descripció, comentaris, adjunts...)' : 'Guarda primer la tasca per entrar a la subtasca'}">
                        <span class="asana-subtask-title ${sub.done ? 'is-done' : ''}">${window.db.escapeHTML(sub.title)}</span>
                        <div class="asana-subtask-meta">
                            ${!subAssignee.isShared ? buildUserAvatarChipHtml(subAssignee.user, 18) : ''}
                            ${subDue ? `<span class="ov-todo-due" style="font-size:0.62rem;padding:1px 5px;">${window.db.escapeHTML(subDue)}</span>` : ''}
                            ${subAttCount > 0 ? `<span style="font-size:0.7rem;color:#71717a;">📎 ${subAttCount}</span>` : ''}
                            ${subComCount > 0 ? `<span style="font-size:0.7rem;color:#71717a;">💬 ${subComCount}</span>` : ''}
                            ${canDrillIntoSubtask ? `<span class="asana-subtask-open-pill">Obrir ›</span>` : ''}
                        </div>
                    </div>
                    <button type="button" class="ov-todo-del" data-del-sub="${window.db.escapeHTML(sub.id)}" title="Eliminar subtasca">&times;</button>
                </div>
            `;
        }).join('');

        listEl.querySelectorAll('[data-sub-id]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const sid = btn.getAttribute('data-sub-id');
                const found = kbModalSubtasks.find(s => s.id === sid);
                if (found) {
                    found.done = !found.done;
                    found.status = found.done ? 'done' : 'todo';
                    renderModalSubtasksList();
                    persistOpenAsanaTaskIfEditing();
                }
            });
        });

        listEl.querySelectorAll('[data-open-sub-id]').forEach(area => {
            area.addEventListener('click', async () => {
                const sid = area.getAttribute('data-open-sub-id');
                if (!sid) return;
                if (!canDrillIntoSubtask) {
                    showAdminToast('Prem primer «Crear tasca» per poder entrar a les subtasques');
                    return;
                }
                await persistOpenAsanaTaskIfEditing();
                openKanbanTaskByPath([...kbModalPath, sid]);
            });
        });

        listEl.querySelectorAll('[data-del-sub]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const sid = btn.getAttribute('data-del-sub');
                kbModalSubtasks = kbModalSubtasks.filter(s => s.id !== sid);
                renderModalSubtasksList();
                persistOpenAsanaTaskIfEditing();
            });
        });
    }

    function renderModalCommentsList() {
        const listEl = document.getElementById('kb-modal-comments-list');
        const countEl = document.getElementById('kb-modal-comments-count');
        if (!listEl) return;

        if (countEl) countEl.textContent = String(kbModalComments.length);

        if (kbModalComments.length === 0) {
            listEl.innerHTML = `<div style="font-size: 0.78rem; color: #9ca3af; padding: 0.15rem 0;">Encara no hi ha comentaris. Escriu a sota, adjunta arxius o usa <strong>@nom</strong> per avisar un company.</div>`;
            return;
        }

        listEl.innerHTML = kbModalComments.map(c => {
            const dt = c.created_at ? new Date(c.created_at) : null;
            const dateTxt = (dt && !isNaN(dt.getTime()))
                ? dt.toLocaleDateString('ca-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                : '';
            const authorUser = ovAdminUsers.find(u => (u.email || '').toLowerCase() === (c.author_email || '').toLowerCase()) || { display_name: c.author || 'Comissió' };
            const comAttsHtml = Array.isArray(c.attachments) && c.attachments.length > 0
                ? `<div class="kb-attachments-grid" style="margin-top:0.5rem;">${buildAttachmentsGridHtml(c.attachments)}</div>`
                : '';
            return `
                <div class="asana-comment-card">
                    ${buildUserAvatarChipHtml(authorUser, 28)}
                    <div class="asana-comment-bubble">
                        <div class="asana-comment-head">
                            <strong>${window.db.escapeHTML(c.author || 'Comissió')}</strong>
                            <div style="display:inline-flex;align-items:center;gap:0.4rem;">
                                <span>${window.db.escapeHTML(dateTxt)}</span>
                                <button type="button" class="ov-todo-del" data-del-com="${window.db.escapeHTML(c.id)}" style="width:18px;height:18px;min-width:18px;font-size:0.9rem;" title="Eliminar comentari">&times;</button>
                            </div>
                        </div>
                        ${c.text ? `<div class="asana-comment-text">${formatCommentWithMentionChips(c.text)}</div>` : ''}
                        ${comAttsHtml}
                    </div>
                </div>
            `;
        }).join('');

        listEl.querySelectorAll('[data-del-com]').forEach(btn => {
            btn.addEventListener('click', () => {
                const cid = btn.getAttribute('data-del-com');
                kbModalComments = kbModalComments.filter(c => c.id !== cid);
                renderModalCommentsList();
                persistOpenAsanaTaskIfEditing();
            });
        });
    }

    function closeAsanaDrawer() {
        clearTimeout(asanaAutoSaveTimer);
        closeBentoAssigneeMenu();
        closeBentoDatePicker();
        const mentionMenu = document.getElementById('kb-mention-menu');
        const descMentionMenu = document.getElementById('kb-desc-mention-menu');
        if (mentionMenu) mentionMenu.style.display = 'none';
        if (descMentionMenu) descMentionMenu.style.display = 'none';
        const drawerBackdrop = document.getElementById('modal-kanban-task');
        if (drawerBackdrop && drawerBackdrop.classList.contains('active')) {
            persistOpenAsanaTaskIfEditing();
            drawerBackdrop.classList.remove('active');
            drawerBackdrop.setAttribute('aria-hidden', 'true');
            kbModalPath = [];
        }
    }

    async function openKanbanTaskByPath(pathIds, defaultStatus = 'todo') {
        const modal = document.getElementById('modal-kanban-task');
        const form = document.getElementById('form-kanban-task');
        if (!modal || !form) return;

        normalizeTodoListInPlace(ovTodos);
        closeBentoAssigneeMenu();
        closeBentoDatePicker();
        const mentionMenu = document.getElementById('kb-mention-menu');
        const descMentionMenu = document.getElementById('kb-desc-mention-menu');
        if (mentionMenu) mentionMenu.style.display = 'none';
        if (descMentionMenu) descMentionMenu.style.display = 'none';
        const saveStat = document.getElementById('asana-save-status');
        if (saveStat) saveStat.textContent = '';

        kbPendingCommentAttachments = [];
        renderPendingCommentFiles();

        const validPath = Array.isArray(pathIds) && pathIds.length > 0 ? pathIds : [];
        const { node: existing, chain } = validPath.length > 0 ? findNodeAndChainByPath(ovTodos, validPath) : { node: null, chain: [] };

        const delBtn = document.getElementById('kb-modal-delete-btn');
        const createBar = document.getElementById('asana-create-bar');
        const createdMetaEl = document.getElementById('asana-created-meta');
        const myAvatarEl = document.getElementById('asana-comment-my-avatar');
        const idEl = document.getElementById('kb-task-id');
        const titleEl = document.getElementById('kb-task-title');
        const projEl = document.getElementById('kb-task-project');
        const descEl = document.getElementById('kb-task-desc');
        const comInp = document.getElementById('kb-modal-comment-input');
        if (comInp) comInp.value = '';

        if (myAvatarEl) {
            const meObj = currentUser
                ? (ovAdminUsers.find(u => (u.email || '').toLowerCase() === (currentUser.email || '').toLowerCase()) || { display_name: getProfile(currentUser).name, avatar_url: getProfile(currentUser).avatarUrl })
                : null;
            myAvatarEl.innerHTML = buildUserAvatarChipHtml(meObj, 28);
        }

        if (existing) {
            kbModalPath = [...validPath];
            const isSubtask = kbModalPath.length > 1;
            const rootTask = chain[0] || existing;

            // Auto-mark unread @mentions (both description and comments) on this node as read for the logged-in user
            if (currentUser && currentUser.email) {
                const myEmail = currentUser.email.toLowerCase();
                let markedAny = false;
                if (isDescriptionUnreadMentionForCurrentUser(existing)) {
                    if (!Array.isArray(existing.description_read_by)) existing.description_read_by = [];
                    existing.description_read_by.push(myEmail);
                    markedAny = true;
                }
                if (Array.isArray(existing.comments)) {
                    existing.comments.forEach(c => {
                        if (isCommentUnreadMentionForCurrentUser(c)) {
                            if (!Array.isArray(c.read_by)) c.read_by = [];
                            c.read_by.push(myEmail);
                            markedAny = true;
                        }
                    });
                }
                if (markedAny) {
                    const targetPathCopy = [...kbModalPath];
                    window.db.updateAdminTodos(list => {
                        const { node: target } = findNodeAndChainByPath(list, targetPathCopy);
                        if (target) {
                            if (isDescriptionUnreadMentionForCurrentUser(target)) {
                                if (!Array.isArray(target.description_read_by)) target.description_read_by = [];
                                target.description_read_by.push(myEmail);
                            }
                            if (Array.isArray(target.comments)) {
                                target.comments.forEach(c => {
                                    if (isCommentUnreadMentionForCurrentUser(c)) {
                                        if (!Array.isArray(c.read_by)) c.read_by = [];
                                        c.read_by.push(myEmail);
                                    }
                                });
                            }
                        }
                        return list;
                    }).then(updated => {
                        ovTodos = updated;
                        renderOverviewMentionsInbox();
                    }).catch(() => {});
                    renderOverviewMentionsInbox();
                }
            }

            const st = getTodoNormalizedStatus(existing);
            const assigneeMeta = resolveTodoAssignee(existing);
            idEl.value = existing.id;
            if (delBtn) delBtn.style.display = 'inline-flex';
            if (createBar) createBar.style.display = 'none';
            titleEl.value = existing.title || '';
            projEl.value = isSubtask ? (rootTask.project || 'General') : (existing.project || 'General');
            projEl.disabled = isSubtask;
            descEl.value = existing.description || '';
            populateModalAssigneeButton(assigneeMeta.user ? assigneeMeta.user.email : '');
            updateAsanaStatusAndCompleteUI(st);
            updateAsanaDueUI(existing.due_date || '', st === 'done');
            kbModalSelectedTags = Array.isArray(existing.tags) ? [...existing.tags] : [];
            kbModalAttachments = Array.isArray(existing.attachments) ? JSON.parse(JSON.stringify(existing.attachments)) : [];
            kbModalSubtasks = Array.isArray(existing.subtasks) ? JSON.parse(JSON.stringify(existing.subtasks)) : [];
            kbModalComments = Array.isArray(existing.comments) ? JSON.parse(JSON.stringify(existing.comments)) : [];

            if (createdMetaEl) {
                const cDate = existing.created_at ? new Date(existing.created_at) : null;
                const cDateStr = (cDate && !isNaN(cDate.getTime()))
                    ? cDate.toLocaleDateString('ca-ES', { day: 'numeric', month: 'short', year: 'numeric' })
                    : '';
                const labelKind = isSubtask ? 'subtasca' : 'tasca';
                const creatorTxt = existing.created_by ? `${window.db.escapeHTML(existing.created_by)} ha creat aquesta ${labelKind}` : `Fitxa de ${labelKind} registrada`;
                createdMetaEl.innerHTML = `${creatorTxt}${cDateStr ? ` · ${window.db.escapeHTML(cDateStr)}` : ''}`;
            }
        } else {
            kbModalPath = [];
            idEl.value = '';
            if (delBtn) delBtn.style.display = 'none';
            if (createBar) createBar.style.display = 'flex';
            titleEl.value = '';
            projEl.value = 'General';
            projEl.disabled = false;
            descEl.value = '';
            populateModalAssigneeButton('');
            updateAsanaStatusAndCompleteUI(defaultStatus || 'todo');
            updateAsanaDueUI('', false);
            kbModalSelectedTags = [];
            kbModalAttachments = [];
            kbModalSubtasks = [];
            kbModalComments = [];
            if (createdMetaEl) createdMetaEl.textContent = 'Nova tasca en creació';
        }

        renderAsanaSubtaskBreadcrumb();
        renderModalTagsSelector();
        renderDescriptionMentionsBar();
        renderDescriptionAttachmentsList();
        renderModalSubtasksList();
        renderModalCommentsList();

        modal.classList.add('active');
        modal.setAttribute('aria-hidden', 'false');
        const scrollArea = modal.querySelector('.asana-drawer-scroll');
        if (scrollArea) scrollArea.scrollTop = 0;

        setTimeout(() => {
            autoResizeAsanaTitle();
            if (!existing && titleEl) titleEl.focus();
        }, 60);
    }

    async function openKanbanTaskModal(todoId = null, defaultStatus = 'todo') {
        if (!todoId) {
            return openKanbanTaskByPath([], defaultStatus);
        }
        return openKanbanTaskByPath([todoId], defaultStatus);
    }

    function openBentoStatusMenu(anchorBtn, currentStatus, onSelect) {
        if (!anchorBtn) return;
        if (ovActiveDropdownAnchor === anchorBtn) {
            closeBentoAssigneeMenu();
            return;
        }
        closeBentoAssigneeMenu();
        closeBentoDatePicker();

        let menu = document.getElementById('ov-bento-dropdown');
        if (!menu) {
            menu = document.createElement('div');
            menu.id = 'ov-bento-dropdown';
            menu.className = 'ov-bento-dropdown';
            document.body.appendChild(menu);
        }

        const checkIcon = `<svg class="ov-bento-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

        menu.innerHTML = `
            <div class="ov-bento-dropdown-header">Columna / Estat</div>
            <div class="ov-bento-dropdown-list">
                ${KANBAN_COLUMNS.map(col => {
                    const sel = col.id === currentStatus;
                    return `
                        <button type="button" class="ov-bento-option ${sel ? 'is-selected' : ''}" data-status-opt="${col.id}">
                            <span class="ov-bento-option-left">
                                <span class="kb-status-dot is-${col.id}"></span>
                                <span class="ov-bento-option-label">${window.db.escapeHTML(col.label)}</span>
                            </span>
                            ${sel ? checkIcon : ''}
                        </button>
                    `;
                }).join('')}
            </div>
        `;

        menu.querySelectorAll('[data-status-opt]').forEach(btn => {
            btn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                const chosen = btn.getAttribute('data-status-opt') || 'todo';
                closeBentoAssigneeMenu();
                if (typeof onSelect === 'function') onSelect(chosen);
            });
        });

        ovActiveDropdownAnchor = anchorBtn;
        anchorBtn.classList.add('is-open');
        menu.style.visibility = 'hidden';
        menu.classList.add('open');

        const rect = anchorBtn.getBoundingClientRect();
        menu.style.width = '205px';
        menu.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - 217))}px`;
        menu.style.top = `${Math.round(rect.bottom + 6)}px`;
        menu.style.visibility = '';
    }

    function openKanbanMemberFilterMenu(anchorBtn) {
        if (!anchorBtn) return;
        if (ovActiveDropdownAnchor === anchorBtn) {
            closeBentoAssigneeMenu();
            return;
        }
        closeBentoAssigneeMenu();

        let menu = document.getElementById('ov-bento-dropdown');
        if (!menu) {
            menu = document.createElement('div');
            menu.id = 'ov-bento-dropdown';
            menu.className = 'ov-bento-dropdown';
            document.body.appendChild(menu);
        }

        const checkIcon = `<svg class="ov-bento-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
        const currentEmail = (currentUser && currentUser.email ? currentUser.email : '').toLowerCase();

        const options = [
            { val: '', label: 'Tots els membres', chip: buildUserAvatarChipHtml(null, 22) },
            { val: '__mine__', label: 'Les meues tasques', chip: buildUserAvatarChipHtml(ovAdminUsers.find(u => (u.email || '').toLowerCase() === currentEmail) || null, 22) },
            ...ovAdminUsers.map(u => {
                const em = (u.email || '').trim().toLowerCase();
                const nm = (u.display_name || em.split('@')[0] || 'Usuari').trim();
                return { val: em, label: nm, chip: buildUserAvatarChipHtml(u, 22) };
            })
        ];

        menu.innerHTML = `
            <div class="ov-bento-dropdown-header">Filtrar per responsable</div>
            <div class="ov-bento-dropdown-list">
                ${options.map(opt => {
                    const sel = kbMemberFilter === opt.val;
                    return `
                        <button type="button" class="ov-bento-option ${sel ? 'is-selected' : ''}" data-filter-val="${window.db.escapeHTML(opt.val)}">
                            <span class="ov-bento-option-left">
                                ${opt.chip}
                                <span class="ov-bento-option-label">${window.db.escapeHTML(opt.label)}</span>
                            </span>
                            ${sel ? checkIcon : ''}
                        </button>
                    `;
                }).join('')}
            </div>
        `;

        menu.querySelectorAll('[data-filter-val]').forEach(b => {
            b.addEventListener('click', (ev) => {
                ev.stopPropagation();
                kbMemberFilter = b.getAttribute('data-filter-val') || '';
                const lbl = document.getElementById('kb-filter-member-label');
                const chosenOpt = options.find(o => o.val === kbMemberFilter);
                if (lbl) lbl.textContent = chosenOpt ? chosenOpt.label : 'Tots els membres';
                closeBentoAssigneeMenu();
                renderKanbanWorkspace();
            });
        });

        ovActiveDropdownAnchor = anchorBtn;
        anchorBtn.classList.add('is-open');
        menu.style.visibility = 'hidden';
        menu.classList.add('open');

        const rect = anchorBtn.getBoundingClientRect();
        const menuWidth = Math.max(rect.width, 220);
        menu.style.width = `${menuWidth}px`;
        let left = Math.min(rect.left, window.innerWidth - menuWidth - 12);
        if (left < 12) left = 12;
        menu.style.left = `${Math.round(left)}px`;
        menu.style.top = `${Math.round(rect.bottom + 6)}px`;
        menu.style.visibility = '';
    }

    function openColumnContextMenu(anchorBtn, colId) {
        if (!anchorBtn) return;
        if (ovActiveDropdownAnchor === anchorBtn) {
            closeBentoAssigneeMenu();
            return;
        }
        closeBentoAssigneeMenu();

        let menu = document.getElementById('ov-bento-dropdown');
        if (!menu) {
            menu = document.createElement('div');
            menu.id = 'ov-bento-dropdown';
            menu.className = 'ov-bento-dropdown';
            document.body.appendChild(menu);
        }

        const colMeta = KANBAN_COLUMNS.find(c => c.id === colId);
        const hasDoneTasks = colId === 'done' && ovTodos.some(t => getTodoNormalizedStatus(t) === 'done');

        menu.innerHTML = `
            <div class="ov-bento-dropdown-header">${window.db.escapeHTML(colMeta ? colMeta.label : 'Accions')}</div>
            <div class="ov-bento-dropdown-list">
                <button type="button" class="ov-bento-option" data-col-act="new">
                    <span class="ov-bento-option-left"><span class="ov-bento-option-label">+ Nova tasca detallada ací</span></span>
                </button>
                <button type="button" class="ov-bento-option" data-col-act="sort-due">
                    <span class="ov-bento-option-left"><span class="ov-bento-option-label">Ordenar per data límit</span></span>
                </button>
                ${hasDoneTasks ? `
                    <button type="button" class="ov-bento-option" data-col-act="clear-done" style="color:#dc2626;">
                        <span class="ov-bento-option-left"><span class="ov-bento-option-label">Netejar completades</span></span>
                    </button>
                ` : ''}
            </div>
        `;

        menu.querySelectorAll('[data-col-act]').forEach(btn => {
            btn.addEventListener('click', async (ev) => {
                ev.stopPropagation();
                const act = btn.getAttribute('data-col-act');
                closeBentoAssigneeMenu();
                if (act === 'new') {
                    openKanbanTaskModal(null, colId);
                } else if (act === 'sort-due') {
                    const sortCol = (list) => {
                        normalizeTodoListInPlace(list);
                        const inCol = list.filter(t => t.status === colId).sort((a, b) => {
                            const da = a.due_date || '9999-12-31';
                            const db = b.due_date || '9999-12-31';
                            return da.localeCompare(db);
                        });
                        inCol.forEach((item, idx) => { item.order = idx; });
                        return list;
                    };
                    sortCol(ovTodos);
                    syncRenderAllTaskViews();
                    ovTodos = await window.db.updateAdminTodos(sortCol);
                    syncRenderAllTaskViews();
                    showAdminToast('Columna ordenada per data límit');
                } else if (act === 'clear-done') {
                    if (!confirm('Vols eliminar definitivament totes les tasques completades?')) return;
                    ovTodos = ovTodos.filter(t => getTodoNormalizedStatus(t) !== 'done');
                    syncRenderAllTaskViews();
                    ovTodos = await window.db.updateAdminTodos(list => list.filter(t => getTodoNormalizedStatus(t) !== 'done'));
                    syncRenderAllTaskViews();
                    showAdminToast('Tasques completades netejades');
                }
            });
        });

        ovActiveDropdownAnchor = anchorBtn;
        anchorBtn.classList.add('is-open');
        menu.style.visibility = 'hidden';
        menu.classList.add('open');

        const rect = anchorBtn.getBoundingClientRect();
        const menuWidth = 215;
        menu.style.width = `${menuWidth}px`;
        let left = rect.right - menuWidth;
        if (left < 12) left = 12;
        menu.style.left = `${Math.round(left)}px`;
        menu.style.top = `${Math.round(rect.bottom + 6)}px`;
        menu.style.visibility = '';
    }

    function initKanbanWorkspace() {
        if (kbInitialized) return;
        kbInitialized = true;

        // Breadcrumb back to Overview
        const bcHome = document.getElementById('kb-bc-home');
        if (bcHome) {
            bcHome.addEventListener('click', () => switchAdminTab('tab-overview'));
        }

        // View tabs (Tauler | Llista | Cronograma | Venciments)
        const viewLabels = { board: 'Tauler', list: 'Llista', timeline: 'Cronograma', due: 'Venciments' };
        document.querySelectorAll('.kb-view-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.kb-view-tab').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                kbCurrentView = btn.getAttribute('data-kb-view') || 'board';
                const bcView = document.getElementById('kb-bc-active-view');
                if (bcView) bcView.textContent = viewLabels[kbCurrentView] || 'Tauler';
                renderKanbanWorkspace();
            });
        });

        // Search input
        const searchInput = document.getElementById('kb-search-input');
        const searchClear = document.getElementById('kb-search-clear');
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                kbSearchQuery = (searchInput.value || '').trim();
                if (searchClear) searchClear.style.display = kbSearchQuery ? 'inline-flex' : 'none';
                renderKanbanWorkspace();
            });
        }
        if (searchClear && searchInput) {
            searchClear.addEventListener('click', () => {
                searchInput.value = '';
                kbSearchQuery = '';
                searchClear.style.display = 'none';
                renderKanbanWorkspace();
            });
        }

        // Member filter dropdown
        const filterMemberBtn = document.getElementById('kb-filter-member-btn');
        if (filterMemberBtn) {
            filterMemberBtn.addEventListener('click', () => openKanbanMemberFilterMenu(filterMemberBtn));
        }

        // + Nova tasca button
        const btnNewTask = document.getElementById('kb-btn-new-task');
        if (btnNewTask) {
            btnNewTask.addEventListener('click', () => openKanbanTaskModal(null, 'todo'));
        }

        // Asana Drawer Controls, Custom Date Picker, @Mentions & Auto-save
        const drawerBackdrop = document.getElementById('modal-kanban-task');
        const closeDrawerBtn = document.getElementById('asana-close-btn');
        const cancelNewBtn = document.getElementById('asana-cancel-new-btn');
        if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeAsanaDrawer);
        if (cancelNewBtn) cancelNewBtn.addEventListener('click', closeAsanaDrawer);
        if (drawerBackdrop) {
            drawerBackdrop.addEventListener('mousedown', (e) => {
                if (e.target === drawerBackdrop) closeAsanaDrawer();
            });
        }
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const bdp = document.getElementById('bento-datepicker');
                const bdd = document.getElementById('ov-bento-dropdown');
                const mMenu = document.getElementById('kb-mention-menu');
                if (mMenu && mMenu.style.display !== 'none') {
                    mMenu.style.display = 'none';
                    return;
                }
                if ((bdp && bdp.classList.contains('open')) || (bdd && bdd.classList.contains('open'))) return;
                if (drawerBackdrop && drawerBackdrop.classList.contains('active')) {
                    closeAsanaDrawer();
                }
            }
        });

        // Asana top "Marcar com a completada" button
        const completeBtn = document.getElementById('asana-complete-btn');
        if (completeBtn) {
            completeBtn.addEventListener('click', () => {
                const statusEl = document.getElementById('kb-task-status');
                const currentSt = statusEl ? statusEl.value : 'todo';
                const nextSt = currentSt === 'done' ? 'todo' : 'done';
                updateAsanaStatusAndCompleteUI(nextSt);
                updateAsanaDueUI(document.getElementById('kb-task-due')?.value || '', nextSt === 'done');
                renderModalSubtasksList();
                persistOpenAsanaTaskIfEditing();
            });
        }

        // Asana Status Pill dropdown
        const statusBtn = document.getElementById('kb-modal-status-btn');
        if (statusBtn) {
            statusBtn.addEventListener('click', () => {
                const currentSt = document.getElementById('kb-task-status')?.value || 'todo';
                openBentoStatusMenu(statusBtn, currentSt, (chosenSt) => {
                    updateAsanaStatusAndCompleteUI(chosenSt);
                    updateAsanaDueUI(document.getElementById('kb-task-due')?.value || '', chosenSt === 'done');
                    renderModalSubtasksList();
                    persistOpenAsanaTaskIfEditing();
                });
            });
        }

        // Asana Due Date Custom Bento Calendar
        const modalDueBtn = document.getElementById('kb-modal-due-btn');
        const modalDueClear = document.getElementById('kb-modal-due-clear');
        if (modalDueBtn) {
            modalDueBtn.addEventListener('click', () => {
                const curDue = document.getElementById('kb-task-due')?.value || '';
                openBentoDatePicker(modalDueBtn, curDue, (chosenDate) => {
                    const isDone = (document.getElementById('kb-task-status')?.value === 'done');
                    updateAsanaDueUI(chosenDate, isDone);
                    persistOpenAsanaTaskIfEditing();
                });
            });
        }
        if (modalDueClear) {
            modalDueClear.addEventListener('click', (e) => {
                e.stopPropagation();
                updateAsanaDueUI('', false);
                persistOpenAsanaTaskIfEditing();
            });
        }

        // Asana Assignee Picker
        const modalAssigneeBtn = document.getElementById('kb-modal-assignee-btn');
        const modalAssigneeInput = document.getElementById('kb-task-assignee');
        if (modalAssigneeBtn && modalAssigneeInput) {
            modalAssigneeBtn.addEventListener('click', () => {
                openBentoAssigneeMenu(modalAssigneeBtn, modalAssigneeInput.value, (chosenEmail) => {
                    populateModalAssigneeButton(chosenEmail);
                    persistOpenAsanaTaskIfEditing();
                });
            });
        }

        // Reusable @mention autocomplete binder for both Description & Comment textareas
        const attachMentionAutocomplete = (textareaEl, menuEl, triggerBtnEl, onAfterChange) => {
            if (!textareaEl || !menuEl) return;
            let localCandidates = [];
            let localActiveIdx = 0;

            const insertHandle = (handleStr) => {
                const val = textareaEl.value;
                const caret = textareaEl.selectionStart || val.length;
                const before = val.slice(0, caret);
                const after = val.slice(caret);
                const replacedBefore = before.replace(/(^|\s)@([^\s@]*)$/, `$1@${handleStr} `);
                textareaEl.value = replacedBefore + after;
                const newPos = replacedBefore.length;
                textareaEl.focus();
                textareaEl.setSelectionRange(newPos, newPos);
                menuEl.style.display = 'none';
                if (typeof onAfterChange === 'function') onAfterChange();
            };

            const refreshMenu = () => {
                const caret = textareaEl.selectionStart || 0;
                const before = textareaEl.value.slice(0, caret);
                const match = before.match(/(?:^|\s)@([^\s@]*)$/);
                if (!match) {
                    menuEl.style.display = 'none';
                    return;
                }
                const q = stripAccentsLower(match[1] || '');
                localCandidates = getMentionableUsersList().filter(c =>
                    !q || stripAccentsLower(c.handle).includes(q) || stripAccentsLower(c.label).includes(q) || stripAccentsLower(c.email).includes(q)
                );
                if (localCandidates.length === 0) {
                    menuEl.style.display = 'none';
                    return;
                }
                if (localActiveIdx >= localCandidates.length) localActiveIdx = 0;

                menuEl.innerHTML = `
                    <div class="ov-bento-dropdown-header">Citar membre (@)</div>
                    ${localCandidates.map((c, idx) => `
                        <button type="button" class="kb-mention-option ${idx === localActiveIdx ? 'is-active' : ''}" data-mention-handle="${window.db.escapeHTML(c.handle)}">
                            ${buildUserAvatarChipHtml(c.user, 22)}
                            <span>@${window.db.escapeHTML(c.handle)}</span>
                            <span style="color:#8e8e98;font-weight:500;font-size:0.74rem;margin-left:auto;">${window.db.escapeHTML(c.label)}</span>
                        </button>
                    `).join('')}
                `;
                menuEl.style.display = 'block';

                menuEl.querySelectorAll('[data-mention-handle]').forEach(opt => {
                    opt.addEventListener('mousedown', (ev) => {
                        ev.preventDefault();
                        insertHandle(opt.getAttribute('data-mention-handle'));
                    });
                });
            };

            if (triggerBtnEl) {
                triggerBtnEl.addEventListener('click', () => {
                    const cur = textareaEl.value;
                    const needsSpace = cur.length > 0 && !/\s$/.test(cur);
                    textareaEl.value = cur + (needsSpace ? ' @' : '@');
                    textareaEl.focus();
                    textareaEl.setSelectionRange(textareaEl.value.length, textareaEl.value.length);
                    localActiveIdx = 0;
                    refreshMenu();
                });
            }

            textareaEl.addEventListener('input', refreshMenu);
            textareaEl.addEventListener('click', refreshMenu);
            textareaEl.addEventListener('blur', () => {
                setTimeout(() => { menuEl.style.display = 'none'; }, 150);
            });
            textareaEl.addEventListener('keydown', (e) => {
                if (menuEl.style.display !== 'none' && localCandidates.length > 0) {
                    if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        localActiveIdx = (localActiveIdx + 1) % localCandidates.length;
                        refreshMenu();
                        return;
                    }
                    if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        localActiveIdx = (localActiveIdx - 1 + localCandidates.length) % localCandidates.length;
                        refreshMenu();
                        return;
                    }
                    if (e.key === 'Enter' || e.key === 'Tab') {
                        e.preventDefault();
                        e.stopImmediatePropagation();
                        const chosen = localCandidates[localActiveIdx];
                        if (chosen) insertHandle(chosen.handle);
                    }
                }
            });
        };

        // Title, Project & Description live auto-save + Description @mentions + Description File Attachments
        const titleField = document.getElementById('kb-task-title');
        const projField = document.getElementById('kb-task-project');
        const descField = document.getElementById('kb-task-desc');
        const descMentionMenu = document.getElementById('kb-desc-mention-menu');
        const descAtBtn = document.getElementById('kb-btn-desc-at');
        const btnAttachDesc = document.getElementById('kb-btn-attach-desc');
        const lblAttachDesc = document.getElementById('kb-btn-attach-desc-label');
        const fileInputDesc = document.getElementById('kb-file-desc');

        if (titleField) {
            titleField.addEventListener('input', () => {
                autoResizeAsanaTitle();
                scheduleAsanaAutoSave();
            });
            titleField.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (!Array.isArray(kbModalPath) || kbModalPath.length === 0) {
                        document.getElementById('kb-modal-save-btn')?.click();
                    } else {
                        titleField.blur();
                        persistOpenAsanaTaskIfEditing();
                    }
                }
            });
        }
        if (projField) projField.addEventListener('input', scheduleAsanaAutoSave);

        if (descField) {
            attachMentionAutocomplete(descField, descMentionMenu, descAtBtn, () => {
                renderDescriptionMentionsBar();
                scheduleAsanaAutoSave();
            });
            descField.addEventListener('input', () => {
                renderDescriptionMentionsBar();
                scheduleAsanaAutoSave();
            });

            // Support pasting screenshots/images directly into Description
            descField.addEventListener('paste', async (e) => {
                const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
                const imgItems = items.filter(it => it.type && it.type.startsWith('image/'));
                if (imgItems.length === 0) return;
                for (const it of imgItems) {
                    const file = it.getAsFile();
                    if (!file) continue;
                    try {
                        if (lblAttachDesc) lblAttachDesc.textContent = 'Pujant...';
                        const uploaded = await window.db.uploadTaskAttachment(file);
                        kbModalAttachments.push(uploaded);
                        renderDescriptionAttachmentsList();
                        await persistOpenAsanaTaskIfEditing();
                    } catch (err) {
                        showAdminToast(err.message || 'Error pujant imatge', 'error');
                    } finally {
                        if (lblAttachDesc) lblAttachDesc.textContent = 'Adjuntar arxiu';
                    }
                }
            });
        }

        if (btnAttachDesc && fileInputDesc) {
            btnAttachDesc.addEventListener('click', () => fileInputDesc.click());
            fileInputDesc.addEventListener('change', async () => {
                const files = fileInputDesc.files ? Array.from(fileInputDesc.files) : [];
                if (files.length === 0) return;
                btnAttachDesc.disabled = true;
                if (lblAttachDesc) lblAttachDesc.textContent = 'Pujant...';
                try {
                    for (const f of files) {
                        const uploaded = await window.db.uploadTaskAttachment(f);
                        kbModalAttachments.push(uploaded);
                    }
                    renderDescriptionAttachmentsList();
                    await persistOpenAsanaTaskIfEditing();
                    showAdminToast('📎 Arxiu adjuntat a la descripció');
                } catch (err) {
                    showAdminToast(err.message || 'Error en adjuntar arxiu', 'error');
                } finally {
                    fileInputDesc.value = '';
                    btnAttachDesc.disabled = false;
                    if (lblAttachDesc) lblAttachDesc.textContent = 'Adjuntar arxiu';
                }
            });
        }

        // Add subtask inside Asana pop-up (rich subtask structure)
        const subInput = document.getElementById('kb-modal-subtask-input');
        const subAddBtn = document.getElementById('kb-modal-subtask-add-btn');
        const addModalSubtask = () => {
            if (!subInput) return;
            const txt = subInput.value.trim();
            if (!txt) return;
            const creatorProf = currentUser ? getProfile(currentUser) : { name: 'Admin' };
            kbModalSubtasks.push({
                id: 'sub-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                title: txt,
                status: 'todo',
                done: false,
                description: '',
                due_date: '',
                assignee: 'Tots',
                assignee_email: '',
                assignee_id: '',
                attachments: [],
                subtasks: [],
                comments: [],
                created_by: creatorProf.name || 'Comissió',
                created_by_email: (currentUser && currentUser.email) ? currentUser.email : '',
                created_at: new Date().toISOString()
            });
            subInput.value = '';
            renderModalSubtasksList();
            persistOpenAsanaTaskIfEditing();
        };
        if (subAddBtn) subAddBtn.addEventListener('click', addModalSubtask);
        if (subInput) {
            subInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    addModalSubtask();
                }
            });
        }

        // Add comment with @mentions autocomplete + File Attachments inside Asana pop-up
        const comInput = document.getElementById('kb-modal-comment-input');
        const comAddBtn = document.getElementById('kb-modal-comment-add-btn');
        const insertAtBtn = document.getElementById('kb-btn-insert-at');
        const mentionMenu = document.getElementById('kb-mention-menu');
        const btnAttachCom = document.getElementById('kb-btn-attach-comment');
        const lblAttachCom = document.getElementById('kb-btn-attach-comment-label');
        const fileInputCom = document.getElementById('kb-file-comment');

        if (comInput && mentionMenu) {
            attachMentionAutocomplete(comInput, mentionMenu, insertAtBtn, null);
        }

        if (btnAttachCom && fileInputCom) {
            btnAttachCom.addEventListener('click', () => fileInputCom.click());
            fileInputCom.addEventListener('change', async () => {
                const files = fileInputCom.files ? Array.from(fileInputCom.files) : [];
                if (files.length === 0) return;
                btnAttachCom.disabled = true;
                if (lblAttachCom) lblAttachCom.textContent = 'Pujant...';
                try {
                    for (const f of files) {
                        const uploaded = await window.db.uploadTaskAttachment(f);
                        kbPendingCommentAttachments.push(uploaded);
                    }
                    renderPendingCommentFiles();
                } catch (err) {
                    showAdminToast(err.message || 'Error en adjuntar arxiu', 'error');
                } finally {
                    fileInputCom.value = '';
                    btnAttachCom.disabled = false;
                    if (lblAttachCom) lblAttachCom.textContent = 'Adjuntar';
                }
            });
        }

        const addModalComment = async () => {
            if (!comInput) return;
            const txt = comInput.value.trim();
            if (!txt && kbPendingCommentAttachments.length === 0) return;
            const prof = currentUser ? getProfile(currentUser) : { name: 'Admin' };
            const myEmail = (currentUser && currentUser.email) ? currentUser.email.toLowerCase() : '';
            const mentions = extractMentionedEmailsFromText(txt);

            kbModalComments.push({
                id: 'com-' + Date.now(),
                author: prof.name || 'Comissió',
                author_email: myEmail,
                text: txt,
                attachments: JSON.parse(JSON.stringify(kbPendingCommentAttachments)),
                mentions,
                read_by: myEmail ? [myEmail] : [],
                created_at: new Date().toISOString()
            });
            comInput.value = '';
            kbPendingCommentAttachments = [];
            renderPendingCommentFiles();
            if (mentionMenu) mentionMenu.style.display = 'none';
            renderModalCommentsList();

            const scrollBox = document.querySelector('#modal-kanban-task .asana-drawer-scroll');
            if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;

            await persistOpenAsanaTaskIfEditing();
            if (mentions.length > 0) {
                showAdminToast('💬 Comentari publicat i avís enviat als citats');
            }
        };

        if (comAddBtn) comAddBtn.addEventListener('click', addModalComment);
        if (comInput) {
            comInput.addEventListener('keydown', (e) => {
                if (mentionMenu && mentionMenu.style.display !== 'none') return;
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    addModalComment();
                }
            });
        }

        // Delete button inside Asana pop-up (handles both root task & nested subtask!)
        const modalDelBtn = document.getElementById('kb-modal-delete-btn');
        if (modalDelBtn) {
            modalDelBtn.addEventListener('click', async () => {
                if (!Array.isArray(kbModalPath) || kbModalPath.length === 0) return;
                const isSub = kbModalPath.length > 1;
                if (!confirm(isSub ? 'Segur que vols eliminar aquesta subtasca?' : 'Segur que vols eliminar aquesta tasca?')) return;

                if (isSub) {
                    const parentPath = kbModalPath.slice(0, -1);
                    const subIdToDel = kbModalPath[kbModalPath.length - 1];
                    const delMutator = (list) => {
                        const { node: parentNode } = findNodeAndChainByPath(list, parentPath);
                        if (parentNode && Array.isArray(parentNode.subtasks)) {
                            parentNode.subtasks = parentNode.subtasks.filter(s => s.id !== subIdToDel);
                        }
                        return list;
                    };
                    delMutator(ovTodos);
                    syncRenderAllTaskViews();
                    ovTodos = await window.db.updateAdminTodos(delMutator);
                    syncRenderAllTaskViews();
                    showAdminToast('Subtasca eliminada');
                    openKanbanTaskByPath(parentPath);
                } else {
                    const rootId = kbModalPath[0];
                    const drawer = document.getElementById('modal-kanban-task');
                    if (drawer) drawer.classList.remove('active');
                    kbModalPath = [];
                    ovTodos = ovTodos.filter(t => t.id !== rootId);
                    syncRenderAllTaskViews();
                    ovTodos = await window.db.updateAdminTodos(list => list.filter(t => t.id !== rootId));
                    syncRenderAllTaskViews();
                    showAdminToast('Tasca eliminada');
                }
            });
        }

        // Create New Task button & form submit
        const createBtn = document.getElementById('kb-modal-save-btn');
        const modalForm = document.getElementById('form-kanban-task');
        const handleCreateNewTask = async (e) => {
            if (e) e.preventDefault();
            if (Array.isArray(kbModalPath) && kbModalPath.length > 0) {
                await persistOpenAsanaTaskIfEditing();
                closeAsanaDrawer();
                return;
            }

            if (subInput && subInput.value.trim()) addModalSubtask();
            if (comInput && (comInput.value.trim() || kbPendingCommentAttachments.length > 0)) await addModalComment();

            const title = (document.getElementById('kb-task-title').value || '').trim();
            if (!title) {
                document.getElementById('kb-task-title')?.focus();
                return;
            }

            const status = document.getElementById('kb-task-status').value || 'todo';
            const project = (document.getElementById('kb-task-project').value || '').trim() || 'General';
            const due_date = document.getElementById('kb-task-due').value || '';
            const description = (document.getElementById('kb-task-desc').value || '').trim();
            const selectedEmail = (document.getElementById('kb-task-assignee').value || '').trim().toLowerCase();
            const matchedUser = selectedEmail
                ? ovAdminUsers.find(u => (u.email || '').toLowerCase() === selectedEmail)
                : null;
            const creatorProfile = currentUser ? getProfile(currentUser) : { name: 'Admin' };
            const myEmail = (currentUser && currentUser.email) ? currentUser.email.toLowerCase() : '';
            const descMentions = extractMentionedEmailsFromText(description);

            const newTodo = {
                id: 'todo-' + Date.now(),
                title,
                status,
                done: status === 'done',
                project,
                tags: [...kbModalSelectedTags],
                description,
                description_mentions: descMentions,
                description_read_by: myEmail ? [myEmail] : [],
                description_author: creatorProfile.name || 'Comissió',
                description_author_email: myEmail,
                description_updated_at: new Date().toISOString(),
                attachments: JSON.parse(JSON.stringify(kbModalAttachments)),
                due_date,
                assignee: matchedUser ? matchedUser.display_name : 'Tots',
                assignee_email: matchedUser ? matchedUser.email : '',
                assignee_id: matchedUser ? matchedUser.id : '',
                created_by: creatorProfile.name || '',
                created_by_email: myEmail,
                subtasks: JSON.parse(JSON.stringify(kbModalSubtasks)),
                comments: JSON.parse(JSON.stringify(kbModalComments)),
                order: -1,
                created_at: new Date().toISOString()
            };

            const drawer = document.getElementById('modal-kanban-task');
            if (drawer) drawer.classList.remove('active');
            kbModalPath = [];

            ovTodos = [newTodo, ...ovTodos];
            syncRenderAllTaskViews();
            ovTodos = await window.db.updateAdminTodos(latest => {
                const filtered = latest.filter(t => t.id !== newTodo.id);
                return [newTodo, ...filtered];
            });
            syncRenderAllTaskViews();
            showAdminToast('✓ Nova tasca creada', 'success', 3000);
        };

        if (createBtn) createBtn.addEventListener('click', handleCreateNewTask);
        if (modalForm) modalForm.addEventListener('submit', handleCreateNewTask);
    }

    function getFilteredKanbanTodos() {
        normalizeTodoListInPlace(ovTodos);
        const q = kbSearchQuery.toLowerCase();

        return ovTodos.filter(t => {
            if (kbMemberFilter) {
                const meta = resolveTodoAssignee(t);
                if (kbMemberFilter === '__mine__') {
                    if (!meta.isMine && !meta.isShared) return false;
                } else {
                    if ((meta.email || '').toLowerCase() !== kbMemberFilter.toLowerCase()) return false;
                }
            }
            if (q) {
                const hay = [
                    t.title || '',
                    t.project || '',
                    t.description || '',
                    t.assignee || '',
                    ...(Array.isArray(t.tags) ? t.tags : [])
                ].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    function renderKanbanHeaderMetrics() {
        const el = document.getElementById('kb-header-metrics');
        if (!el) return;
        const total = ovTodos.length;
        const inProg = ovTodos.filter(t => {
            const st = getTodoNormalizedStatus(t);
            return st === 'in_progress' || st === 'in_review';
        }).length;
        const doneCount = ovTodos.filter(t => getTodoNormalizedStatus(t) === 'done').length;
        const minePending = ovTodos.filter(t => !t.done && resolveTodoAssignee(t).isMine).length;

        el.innerHTML = `
            <span class="kb-metric-pill">${total} en total</span>
            <span class="kb-metric-pill">${inProg} en marxa</span>
            <span class="kb-metric-pill">${doneCount} completades</span>
            ${minePending > 0 ? `<span class="kb-metric-pill is-mine">${minePending} assignades a tu</span>` : ''}
        `;
    }

    function buildKanbanCardHtml(todo) {
        const st = getTodoNormalizedStatus(todo);
        const assigneeMeta = resolveTodoAssignee(todo);
        const currentVal = assigneeMeta.user ? (assigneeMeta.user.email || '').toLowerCase() : '';
        const assigneeLabel = assigneeMeta.isShared ? 'Tots' : assigneeMeta.label;
        const avatarHtml = buildUserAvatarChipHtml(assigneeMeta.user, 18, false);

        const subtasks = Array.isArray(todo.subtasks) ? todo.subtasks : [];
        const comments = Array.isArray(todo.comments) ? todo.comments : [];
        const totalAtts = (Array.isArray(todo.attachments) ? todo.attachments.length : 0)
            + comments.reduce((acc, c) => acc + (Array.isArray(c.attachments) ? c.attachments.length : 0), 0);
        const tags = Array.isArray(todo.tags) ? todo.tags : [];
        const pct = computeTodoProgress(todo);
        const dueInfo = computeDueBadgeInfo(todo.due_date, st === 'done');

        const tagsHtml = tags.map(tg => `<span class="kb-tag ${getKanbanTagClass(tg)}">${window.db.escapeHTML(tg)}</span>`).join('');

        const subStatLabel = subtasks.length > 0
            ? `${subtasks.filter(s => s.done).length}/${subtasks.length}`
            : '0';

        // Next status quick cycle button for touch/fast click
        const colIds = KANBAN_COLUMNS.map(c => c.id);
        const nextStatus = colIds[(colIds.indexOf(st) + 1) % colIds.length];
        const nextColLabel = KANBAN_COLUMNS.find(c => c.id === nextStatus)?.label || '';

        return `
            <article class="kb-card is-status-${st} ${assigneeMeta.isMine && st !== 'done' ? 'is-mine-highlight' : ''}" draggable="true" data-todo-id="${window.db.escapeHTML(todo.id)}">
                <div class="kb-card-top">
                    <span class="kb-card-area">Àrea: <strong>${window.db.escapeHTML(todo.project || 'General')}</strong></span>
                    <div class="kb-card-top-actions">
                        <button type="button" class="kb-card-mini-btn btn-kb-advance" data-todo-id="${window.db.escapeHTML(todo.id)}" data-next-status="${nextStatus}" title="Moure a: ${window.db.escapeHTML(nextColLabel)}">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </button>
                        <button type="button" class="kb-card-mini-btn btn-kb-edit" data-todo-id="${window.db.escapeHTML(todo.id)}" title="Editar tasca">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                        </button>
                    </div>
                </div>

                <div class="kb-card-body" data-open-card="${window.db.escapeHTML(todo.id)}">
                    <h4 class="kb-card-title">${window.db.escapeHTML(todo.title)}</h4>
                    ${todo.description ? `<p class="kb-card-desc-preview">${window.db.escapeHTML(todo.description)}</p>` : ''}
                    <div class="kb-card-meta-row">
                        <button type="button" class="kb-card-assignee-btn ${assigneeMeta.isMine ? 'is-mine' : ''}" data-kb-assignee-id="${window.db.escapeHTML(todo.id)}" data-current-email="${window.db.escapeHTML(currentVal)}" title="Canviar responsable">
                            ${avatarHtml}
                            <span>${window.db.escapeHTML(assigneeLabel)}</span>
                        </button>
                        ${tagsHtml}
                    </div>
                </div>

                <div class="kb-card-footer" data-open-card="${window.db.escapeHTML(todo.id)}">
                    <div class="kb-card-stats">
                        <span class="kb-stat-item" title="Subtasques">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="7" y1="9" x2="17" y2="9"></line><line x1="7" y1="14" x2="13" y2="14"></line></svg>
                            <span>${subStatLabel}</span>
                        </span>
                        <span class="kb-stat-item ${pct >= 100 ? 'is-complete' : ''}" title="Progrés">
                            ${buildProgressRingSvg(pct)}
                            <span>${pct}%</span>
                        </span>
                        <span class="kb-stat-item" title="Comentaris">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                            <span>${comments.length}</span>
                        </span>
                        ${totalAtts > 0 ? `
                            <span class="kb-stat-item" title="Arxius adjunts">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>
                                <span>${totalAtts}</span>
                            </span>
                        ` : ''}
                    </div>
                    ${dueInfo ? `
                        <span class="kb-due-chip ${dueInfo.cls}" title="Data límit: ${window.db.escapeHTML(todo.due_date || '')}">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                            <span>${window.db.escapeHTML(dueInfo.text)}</span>
                        </span>
                    ` : '<span></span>'}
                </div>
            </article>
        `;
    }

    function getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.kb-card:not(.is-dragging)')];
        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset, element: child };
            }
            return closest;
        }, { offset: Number.NEGATIVE_INFINITY, element: null }).element;
    }

    function renderKanbanBoardView(workspace, filtered) {
        const columnsHtml = KANBAN_COLUMNS.map(col => {
            const cards = filtered
                .filter(t => getTodoNormalizedStatus(t) === col.id)
                .sort((a, b) => (a.order || 0) - (b.order || 0));

            const isQuickAdding = (kbInlineAddColumn === col.id);

            const quickAddHtml = isQuickAdding ? `
                <div class="kb-quick-composer" data-quick-col="${col.id}">
                    <input type="text" class="kb-quick-title-input" placeholder="Títol de la tasca..." autocomplete="off">
                    <div class="kb-quick-composer-actions">
                        <div style="display:inline-flex;gap:0.35rem;">
                            <button type="button" class="kb-btn-primary btn-kb-quick-save" data-col="${col.id}" style="height:30px;padding:0 0.7rem !important;font-size:0.75rem !important;">Afegir</button>
                            <button type="button" class="kb-btn-outline btn-kb-quick-cancel" style="height:30px;padding:0 0.6rem !important;font-size:0.75rem !important;">Cancel·lar</button>
                        </div>
                        <button type="button" class="kb-col-icon-btn btn-kb-quick-expand" data-col="${col.id}" title="Obrir formulari complet" style="width:auto;padding:0 6px !important;font-size:0.72rem !important;font-weight:600 !important;">Detalls ↗</button>
                    </div>
                </div>
            ` : `
                <button type="button" class="kb-add-card-trigger btn-kb-open-quick" data-col="${col.id}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    <span>Afegir tasca</span>
                </button>
            `;

            return `
                <section class="kb-column" data-col-id="${col.id}">
                    <div class="kb-col-header">
                        <div class="kb-col-header-left">
                            <span class="kb-col-accent is-${col.id}"></span>
                            <span class="kb-col-title">${window.db.escapeHTML(col.label)}</span>
                            <span class="kb-col-count">${cards.length}</span>
                        </div>
                        <div class="kb-col-actions">
                            <button type="button" class="kb-col-icon-btn btn-kb-col-plus" data-col="${col.id}" title="Afegir tasca en ${window.db.escapeHTML(col.label)}">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                            </button>
                            <button type="button" class="kb-col-icon-btn btn-kb-col-menu" data-col="${col.id}" title="Més opcions">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>
                            </button>
                        </div>
                    </div>

                    <div class="kb-cards-stack" data-stack-col="${col.id}">
                        ${cards.length > 0 ? cards.map(buildKanbanCardHtml).join('') : `<div class="kb-empty-col">${col.emptyText}</div>`}
                    </div>

                    ${quickAddHtml}
                </section>
            `;
        }).join('');

        workspace.innerHTML = `<div class="kb-board">${columnsHtml}</div>`;

        // Bind card clicks (open detail modal)
        workspace.querySelectorAll('[data-open-card]').forEach(el => {
            el.addEventListener('click', (e) => {
                if (e.target.closest('button')) return;
                openKanbanTaskModal(el.getAttribute('data-open-card'));
            });
        });

        workspace.querySelectorAll('.btn-kb-edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openKanbanTaskModal(btn.getAttribute('data-todo-id'));
            });
        });

        // Quick status advance button
        workspace.querySelectorAll('.btn-kb-advance').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-todo-id');
                const nextSt = btn.getAttribute('data-next-status') || 'todo';
                const applyMove = (list) => {
                    const t = list.find(x => x.id === id);
                    if (t) {
                        t.status = nextSt;
                        t.done = (nextSt === 'done');
                    }
                    return list;
                };
                applyMove(ovTodos);
                syncRenderAllTaskViews();
                ovTodos = await window.db.updateAdminTodos(applyMove);
                syncRenderAllTaskViews();
                const colLbl = KANBAN_COLUMNS.find(c => c.id === nextSt)?.label || nextSt;
                showAdminToast(`Moguda a «${colLbl}»`);
            });
        });

        // Inline assignee popover on card
        workspace.querySelectorAll('[data-kb-assignee-id]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-kb-assignee-id');
                const currentEmail = btn.getAttribute('data-current-email') || '';
                openBentoAssigneeMenu(btn, currentEmail, async (chosenEmail) => {
                    const sel = (chosenEmail || '').trim().toLowerCase();
                    const matchedUser = sel ? ovAdminUsers.find(u => (u.email || '').toLowerCase() === sel) : null;
                    const assignerProfile = currentUser ? getProfile(currentUser) : { name: 'Admin' };
                    const applyAssignee = (list) => {
                        const t = list.find(item => item.id === id);
                        if (t) {
                            t.assignee = matchedUser ? matchedUser.display_name : 'Tots';
                            t.assignee_email = matchedUser ? matchedUser.email : '';
                            t.assignee_id = matchedUser ? matchedUser.id : '';
                            t.created_by = assignerProfile.name || t.created_by || '';
                            t.created_by_email = (currentUser && currentUser.email) ? currentUser.email : (t.created_by_email || '');
                        }
                        return list;
                    };
                    applyAssignee(ovTodos);
                    syncRenderAllTaskViews();
                    ovTodos = await window.db.updateAdminTodos(applyAssignee);
                    syncRenderAllTaskViews();
                    showAdminToast(matchedUser ? `Tasca assignada a ${matchedUser.display_name}` : 'Tasca assignada a Tots');
                });
            });
        });

        // Column + and quick add triggers
        const openQuickFor = (colId) => {
            kbInlineAddColumn = colId;
            renderKanbanWorkspace();
            const inp = workspace.querySelector(`.kb-quick-composer[data-quick-col="${colId}"] .kb-quick-title-input`);
            if (inp) inp.focus();
        };

        workspace.querySelectorAll('.btn-kb-open-quick, .btn-kb-col-plus').forEach(btn => {
            btn.addEventListener('click', () => openQuickFor(btn.getAttribute('data-col')));
        });

        workspace.querySelectorAll('.btn-kb-col-menu').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openColumnContextMenu(btn, btn.getAttribute('data-col'));
            });
        });

        workspace.querySelectorAll('.btn-kb-quick-cancel').forEach(btn => {
            btn.addEventListener('click', () => {
                kbInlineAddColumn = null;
                renderKanbanWorkspace();
            });
        });

        workspace.querySelectorAll('.btn-kb-quick-expand').forEach(btn => {
            btn.addEventListener('click', () => {
                const colId = btn.getAttribute('data-col') || 'todo';
                const inp = workspace.querySelector(`.kb-quick-composer[data-quick-col="${colId}"] .kb-quick-title-input`);
                const draftTitle = inp ? inp.value.trim() : '';
                kbInlineAddColumn = null;
                renderKanbanWorkspace();
                openKanbanTaskModal(null, colId);
                if (draftTitle) {
                    const modalTitle = document.getElementById('kb-task-title');
                    if (modalTitle) modalTitle.value = draftTitle;
                }
            });
        });

        const submitQuickCard = async (colId) => {
            const inp = workspace.querySelector(`.kb-quick-composer[data-quick-col="${colId}"] .kb-quick-title-input`);
            const title = inp ? inp.value.trim() : '';
            if (!title) return;
            const creatorProfile = currentUser ? getProfile(currentUser) : { name: 'Admin' };
            const newTodo = {
                id: 'todo-' + Date.now(),
                title,
                status: colId,
                done: colId === 'done',
                project: 'General',
                tags: [],
                description: '',
                due_date: '',
                assignee: 'Tots',
                assignee_email: '',
                assignee_id: '',
                created_by: creatorProfile.name || '',
                created_by_email: (currentUser && currentUser.email) ? currentUser.email : '',
                subtasks: [],
                comments: [],
                order: ovTodos.filter(t => getTodoNormalizedStatus(t) === colId).length,
                created_at: new Date().toISOString()
            };
            kbInlineAddColumn = null;
            ovTodos = [...ovTodos, newTodo];
            syncRenderAllTaskViews();
            ovTodos = await window.db.updateAdminTodos(latest => {
                const filteredList = latest.filter(t => t.id !== newTodo.id);
                return [...filteredList, newTodo];
            });
            syncRenderAllTaskViews();
        };

        workspace.querySelectorAll('.btn-kb-quick-save').forEach(btn => {
            btn.addEventListener('click', () => submitQuickCard(btn.getAttribute('data-col')));
        });

        workspace.querySelectorAll('.kb-quick-title-input').forEach(inp => {
            inp.addEventListener('keydown', (e) => {
                const colId = inp.closest('.kb-quick-composer')?.getAttribute('data-quick-col') || 'todo';
                if (e.key === 'Enter') {
                    e.preventDefault();
                    submitQuickCard(colId);
                } else if (e.key === 'Escape') {
                    kbInlineAddColumn = null;
                    renderKanbanWorkspace();
                }
            });
        });

        // HTML5 Drag & Drop across columns + vertical reordering
        workspace.querySelectorAll('.kb-card').forEach(cardEl => {
            cardEl.addEventListener('dragstart', (e) => {
                kbDraggedTodoId = cardEl.getAttribute('data-todo-id');
                if (e.dataTransfer) {
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', kbDraggedTodoId);
                }
                requestAnimationFrame(() => cardEl.classList.add('is-dragging'));
            });

            cardEl.addEventListener('dragend', () => {
                cardEl.classList.remove('is-dragging');
                workspace.querySelectorAll('.kb-column.is-drag-over').forEach(c => c.classList.remove('is-drag-over'));
                kbDraggedTodoId = null;
            });
        });

        workspace.querySelectorAll('.kb-column').forEach(colEl => {
            const targetStatus = colEl.getAttribute('data-col-id');
            const stackEl = colEl.querySelector('.kb-cards-stack');

            colEl.addEventListener('dragover', (e) => {
                e.preventDefault();
                if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
                colEl.classList.add('is-drag-over');

                const draggingEl = workspace.querySelector('.kb-card.is-dragging');
                if (!draggingEl || !stackEl) return;

                const emptyPlaceholder = stackEl.querySelector('.kb-empty-col');
                if (emptyPlaceholder) emptyPlaceholder.remove();

                const afterElement = getDragAfterElement(stackEl, e.clientY);
                if (!afterElement) {
                    stackEl.appendChild(draggingEl);
                } else {
                    stackEl.insertBefore(draggingEl, afterElement);
                }
            });

            colEl.addEventListener('dragleave', (e) => {
                if (!colEl.contains(e.relatedTarget)) {
                    colEl.classList.remove('is-drag-over');
                }
            });

            colEl.addEventListener('drop', async (e) => {
                e.preventDefault();
                colEl.classList.remove('is-drag-over');
                const droppedId = kbDraggedTodoId || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : '');
                if (!droppedId || !stackEl) return;

                const orderedIdsInCol = [...stackEl.querySelectorAll('.kb-card')].map(el => el.getAttribute('data-todo-id'));

                const applyDrop = (list) => {
                    normalizeTodoListInPlace(list);
                    const moved = list.find(t => t.id === droppedId);
                    if (moved) {
                        moved.status = targetStatus;
                        moved.done = (targetStatus === 'done');
                    }
                    orderedIdsInCol.forEach((id, index) => {
                        const item = list.find(t => t.id === id);
                        if (item) item.order = index;
                    });
                    return list;
                };

                applyDrop(ovTodos);
                syncRenderAllTaskViews();
                ovTodos = await window.db.updateAdminTodos(applyDrop);
                syncRenderAllTaskViews();
            });
        });
    }

    function renderKanbanGroupedRowsView(workspace, groups) {
        const checkSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

        if (groups.every(g => g.items.length === 0)) {
            workspace.innerHTML = `
                <div style="padding: 3rem 1.5rem; text-align: center; background: #ffffff; border: 1px dashed #dcdce4; border-radius: 18px; color: #71717a;">
                    <div style="font-weight: 700; color: #18181b; font-size: 0.98rem; margin-bottom: 0.3rem;">Cap tasca trobada</div>
                    <div style="font-size: 0.83rem;">Prova a netejar els filtres o crea una nova tasca.</div>
                </div>
            `;
            return;
        }

        workspace.innerHTML = groups.filter(g => g.items.length > 0).map(g => `
            <div class="kb-list-group">
                <div class="kb-list-group-head">
                    <div style="display:inline-flex;align-items:center;gap:0.55rem;">
                        <span class="kb-col-accent ${g.accentCls || 'is-todo'}"></span>
                        <strong class="kb-list-group-title" style="font-size:0.88rem;color:var(--adm-text, #18181b);">${window.db.escapeHTML(g.title)}</strong>
                        <span class="kb-col-count">${g.items.length}</span>
                    </div>
                </div>
                <div>
                    ${g.items.map(todo => {
                        const st = getTodoNormalizedStatus(todo);
                        const assigneeMeta = resolveTodoAssignee(todo);
                        const pct = computeTodoProgress(todo);
                        const dueInfo = computeDueBadgeInfo(todo.due_date, st === 'done');
                        const tags = Array.isArray(todo.tags) ? todo.tags.slice(0, 2) : [];
                        return `
                            <div class="kb-list-row" data-list-open="${window.db.escapeHTML(todo.id)}">
                                <button type="button" class="ov-check-btn btn-kb-list-toggle ${st === 'done' ? 'is-done' : ''}" data-todo-id="${window.db.escapeHTML(todo.id)}">
                                    ${checkSvg}
                                </button>
                                <div style="min-width:0;">
                                    <div class="kb-list-row-title" style="font-weight:700;font-size:0.86rem;color:${st === 'done' ? 'var(--adm-text-muted, #a1a1aa)' : 'var(--adm-text, #18181b)'};${st === 'done' ? 'text-decoration:line-through;' : ''}white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                                        ${window.db.escapeHTML(todo.title)}
                                    </div>
                                    <div style="display:flex;gap:0.35rem;margin-top:3px;flex-wrap:wrap;">
                                        ${tags.map(tg => `<span class="kb-tag ${getKanbanTagClass(tg)}" style="font-size:0.63rem;padding:1px 6px;">${window.db.escapeHTML(tg)}</span>`).join('')}
                                    </div>
                                </div>
                                <div class="kb-list-col-hide-md" style="font-size:0.76rem;color:var(--adm-text-muted, #71717a);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                                    ${window.db.escapeHTML(todo.project || 'General')}
                                </div>
                                <div class="kb-list-col-hide-md" style="display:inline-flex;align-items:center;gap:0.4rem;font-size:0.76rem;font-weight:600;color:var(--adm-text-secondary, #3f3f46);">
                                    ${buildUserAvatarChipHtml(assigneeMeta.user, 20)}
                                    <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${window.db.escapeHTML(assigneeMeta.isShared ? 'Tots' : assigneeMeta.label)}</span>
                                </div>
                                <div class="kb-list-col-hide-md" style="display:inline-flex;align-items:center;gap:0.4rem;font-size:0.75rem;font-weight:600;color:#71717a;">
                                    ${buildProgressRingSvg(pct)}
                                    <span>${pct}%</span>
                                </div>
                                <div>
                                    ${dueInfo ? `<span class="kb-due-chip ${dueInfo.cls}">${window.db.escapeHTML(dueInfo.text)}</span>` : '<span style="font-size:0.73rem;color:#c4c4cc;">Sense data</span>'}
                                </div>
                                <button type="button" class="kb-card-mini-btn" title="Editar">
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                                </button>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `).join('');

        workspace.querySelectorAll('.btn-kb-list-toggle').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-todo-id');
                const applyToggle = (list) => {
                    const item = list.find(x => x.id === id);
                    if (item) {
                        const nextDone = !item.done;
                        item.done = nextDone;
                        item.status = nextDone ? 'done' : 'todo';
                    }
                    return list;
                };
                applyToggle(ovTodos);
                syncRenderAllTaskViews();
                ovTodos = await window.db.updateAdminTodos(applyToggle);
                syncRenderAllTaskViews();
            });
        });

        workspace.querySelectorAll('[data-list-open]').forEach(row => {
            row.addEventListener('click', (e) => {
                if (e.target.closest('.btn-kb-list-toggle')) return;
                openKanbanTaskModal(row.getAttribute('data-list-open'));
            });
        });
    }

    function renderKanbanWorkspace() {
        const workspace = document.getElementById('kb-workspace');
        if (!workspace) return;

        renderKanbanHeaderMetrics();
        const filtered = getFilteredKanbanTodos();

        if (kbCurrentView === 'board') {
            renderKanbanBoardView(workspace, filtered);
            return;
        }

        if (kbCurrentView === 'list') {
            const groups = KANBAN_COLUMNS.map(col => ({
                title: col.label,
                accentCls: `is-${col.id}`,
                items: filtered.filter(t => getTodoNormalizedStatus(t) === col.id).sort((a, b) => (a.order || 0) - (b.order || 0))
            }));
            renderKanbanGroupedRowsView(workspace, groups);
            return;
        }

        if (kbCurrentView === 'timeline') {
            const today = getMadridTodayStr();
            const d7 = new Date(today + 'T12:00:00');
            d7.setDate(d7.getDate() + 7);
            const next7Str = d7.toISOString().split('T')[0];

            const sortByDate = (arr) => [...arr].sort((a, b) => (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31'));

            const groups = [
                { title: 'Aquesta setmana (pròxims 7 dies)', accentCls: 'is-in_progress', items: sortByDate(filtered.filter(t => t.due_date && t.due_date <= next7Str)) },
                { title: 'Pròximes setmanes', accentCls: 'is-todo', items: sortByDate(filtered.filter(t => t.due_date && t.due_date > next7Str)) },
                { title: 'Sense data assignada', accentCls: 'is-in_review', items: filtered.filter(t => !t.due_date) }
            ];
            renderKanbanGroupedRowsView(workspace, groups);
            return;
        }

        if (kbCurrentView === 'due') {
            const today = getMadridTodayStr();
            const d3 = new Date(today + 'T12:00:00');
            d3.setDate(d3.getDate() + 3);
            const soonStr = d3.toISOString().split('T')[0];
            const activeWithDue = filtered.filter(t => !t.done && t.due_date).sort((a, b) => a.due_date.localeCompare(b.due_date));

            const groups = [
                { title: 'Vençudes (Urgent)', accentCls: 'is-in_progress', items: activeWithDue.filter(t => t.due_date < today) },
                { title: 'Vencen hui o en ≤ 3 dies', accentCls: 'is-in_review', items: activeWithDue.filter(t => t.due_date >= today && t.due_date <= soonStr) },
                { title: 'Pròxims venciments', accentCls: 'is-todo', items: activeWithDue.filter(t => t.due_date > soonStr) }
            ];
            renderKanbanGroupedRowsView(workspace, groups);
        }
    }

});

