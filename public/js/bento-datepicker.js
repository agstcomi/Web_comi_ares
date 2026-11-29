/**
 * Shared Bento / Taskk Floating Date Picker & Native Input Enhancer
 * Comissió de Festes d'Ares del Maestrat
 *
 * Provides:
 *  - window.BentoDatePicker.open(anchorBtn, selectedDateStr, onSelect, options)
 *  - window.BentoDatePicker.close()
 *  - window.BentoDatePicker.formatDateLabel(isoDateStr, lang)
 *  - window.BentoDatePicker.enhanceDateInput(inputEl, options)
 *  - window.BentoDatePicker.enhanceAll(root, options)
 */
(function () {
    'use strict';

    const MONTHS_CA = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];
    const MONTHS_CA_SHORT = ['gen', 'feb', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'des'];
    const WEEKDAYS_CA = ['Dl', 'Dm', 'Dx', 'Dj', 'Dv', 'Ds', 'Dg'];

    const MONTHS_ES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const MONTHS_ES_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const WEEKDAYS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

    const SUPPORTS_POPOVER = typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

    let activeAnchor = null;
    let viewYear = new Date().getFullYear();
    let viewMonth = new Date().getMonth();
    let globalListenersBound = false;

    function getMadridTodayStr() {
        return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
    }

    function addDaysToDateStr(dateStr, days) {
        const d = new Date(dateStr + 'T12:00:00');
        d.setDate(d.getDate() + days);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    }

    function formatDateLabel(isoDateStr, lang) {
        if (!isoDateStr || typeof isoDateStr !== 'string') return '';
        const clean = isoDateStr.split('T')[0];
        const parts = clean.split('-').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) return isoDateStr;
        const [y, m, d] = parts;
        const shortMonths = lang === 'es' ? MONTHS_ES_SHORT : MONTHS_CA_SHORT;
        const mon = shortMonths[m - 1] || '';
        return `${d} ${mon} ${y}`;
    }

    function getPopoverEl() {
        let pop = document.getElementById('bento-datepicker');
        if (!pop) {
            pop = document.createElement('div');
            pop.id = 'bento-datepicker';
            pop.className = 'bento-datepicker';
            pop.setAttribute('role', 'dialog');
            pop.setAttribute('aria-label', 'Selector de data');
            if (SUPPORTS_POPOVER) {
                pop.setAttribute('popover', 'auto');
                pop.addEventListener('toggle', (ev) => {
                    if (ev.newState === 'closed') {
                        pop.classList.remove('open');
                        if (activeAnchor) {
                            activeAnchor.classList.remove('is-open');
                            activeAnchor.setAttribute('aria-expanded', 'false');
                            activeAnchor = null;
                        }
                    }
                });
            }
            document.body.appendChild(pop);
        }
        return pop;
    }

    function close() {
        const pop = document.getElementById('bento-datepicker');
        if (pop) {
            pop.classList.remove('open');
            if (SUPPORTS_POPOVER && pop.matches(':popover-open')) {
                try { pop.hidePopover(); } catch (_) { /* ignore */ }
            }
        }
        if (activeAnchor) {
            activeAnchor.classList.remove('is-open');
            activeAnchor.setAttribute('aria-expanded', 'false');
            activeAnchor = null;
        }
    }

    function bindGlobalListeners() {
        if (globalListenersBound) return;
        globalListenersBound = true;

        if (!SUPPORTS_POPOVER) {
            document.addEventListener('mousedown', (ev) => {
                const p = document.getElementById('bento-datepicker');
                if (!p || !p.classList.contains('open')) return;
                if (p.contains(ev.target)) return;
                if (activeAnchor && activeAnchor.contains(ev.target)) return;
                close();
            });
            document.addEventListener('keydown', (ev) => {
                if (ev.key === 'Escape') close();
            });
        }

        window.addEventListener('resize', close);
        window.addEventListener('scroll', (ev) => {
            const p = document.getElementById('bento-datepicker');
            if (!p) return;
            const isOpen = SUPPORTS_POPOVER ? p.matches(':popover-open') : p.classList.contains('open');
            if (!isOpen) return;
            if (ev && p.contains(ev.target)) return;
            close();
        }, true);
    }

    function positionPopover(pop, anchorBtn) {
        const rect = anchorBtn.getBoundingClientRect();
        const popW = Math.min(286, window.innerWidth - 24);
        const popH = pop.offsetHeight || 310;

        let left = rect.left;
        if (left + popW > window.innerWidth - 12) left = window.innerWidth - popW - 12;
        if (left < 12) left = 12;

        let top = rect.bottom + 6;
        if (top + popH > window.innerHeight - 12 && rect.top - popH - 6 >= 12) {
            top = rect.top - popH - 6;
        }
        if (top < 12) top = 12;

        pop.style.left = `${Math.round(left)}px`;
        pop.style.top = `${Math.round(top)}px`;
    }

    function open(anchorBtn, selectedDateStr, onSelect, options) {
        if (!anchorBtn) return;
        const opts = options || {};
        const allowClear = opts.allowClear !== false;
        const lang = opts.lang || 'ca';
        const isEs = lang === 'es';
        const months = isEs ? MONTHS_ES : MONTHS_CA;
        const weekdays = isEs ? WEEKDAYS_ES : WEEKDAYS_CA;

        if (activeAnchor === anchorBtn) {
            close();
            return;
        }

        close();
        bindGlobalListeners();

        const pop = getPopoverEl();
        const cleanSelected = selectedDateStr ? String(selectedDateStr).split('T')[0] : '';
        const todayStr = getMadridTodayStr();
        const refDate = cleanSelected ? new Date(cleanSelected + 'T12:00:00') : new Date(todayStr + 'T12:00:00');
        const safeRef = isNaN(refDate.getTime()) ? new Date() : refDate;
        viewYear = safeRef.getFullYear();
        viewMonth = safeRef.getMonth();

        const renderGrid = () => {
            const firstOfMonth = new Date(viewYear, viewMonth, 1);
            const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
            const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
            const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();

            const cells = [];
            for (let i = startOffset - 1; i >= 0; i--) {
                const dayNum = daysInPrev - i;
                const dObj = new Date(viewYear, viewMonth - 1, dayNum);
                const iso = `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                cells.push({ dayNum, iso, outside: true });
            }
            for (let d = 1; d <= daysInMonth; d++) {
                const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                cells.push({ dayNum: d, iso, outside: false });
            }
            while (cells.length % 7 !== 0) {
                const nextIdx = cells.length - (startOffset + daysInMonth) + 1;
                const dObj = new Date(viewYear, viewMonth + 1, nextIdx);
                const iso = `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(dObj.getDate()).padStart(2, '0')}`;
                cells.push({ dayNum: dObj.getDate(), iso, outside: true });
            }

            // Highlight weekday column for selected date (or today if in view)
            let highlightWeekdayIdx = -1;
            const hlDateStr = cleanSelected || todayStr;
            if (hlDateStr) {
                const hd = new Date(hlDateStr + 'T12:00:00');
                if (!isNaN(hd.getTime()) && hd.getFullYear() === viewYear && hd.getMonth() === viewMonth) {
                    highlightWeekdayIdx = (hd.getDay() + 6) % 7;
                }
            }

            pop.innerHTML = `
                <div class="bdp-presets">
                    <button type="button" class="bdp-preset-btn" data-preset="${todayStr}">${isEs ? 'Hoy' : 'Hui'}</button>
                    <button type="button" class="bdp-preset-btn" data-preset="${addDaysToDateStr(todayStr, 1)}">${isEs ? 'Mañana' : 'Demà'}</button>
                    <button type="button" class="bdp-preset-btn" data-preset="${addDaysToDateStr(todayStr, 7)}">${isEs ? '+7 días' : '+7 dies'}</button>
                    ${allowClear && cleanSelected ? `<button type="button" class="bdp-preset-btn is-clear" data-preset="">${isEs ? 'Borrar' : 'Esborrar'}</button>` : ''}
                </div>
                <div class="bdp-header">
                    <div class="bdp-month-label">${months[viewMonth]} <span>${viewYear}</span></div>
                    <div class="bdp-nav">
                        <button type="button" class="bdp-nav-btn" data-bdp-nav="-1" aria-label="${isEs ? 'Mes anterior' : 'Mes anterior'}">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
                        </button>
                        <button type="button" class="bdp-nav-btn" data-bdp-nav="1" aria-label="${isEs ? 'Mes siguiente' : 'Mes següent'}">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </button>
                    </div>
                </div>
                <div class="bdp-weekdays">
                    ${weekdays.map((w, idx) => `<span class="bdp-weekday ${idx === highlightWeekdayIdx ? 'is-highlight' : ''}">${w}</span>`).join('')}
                </div>
                <div class="bdp-days">
                    ${cells.map(c => {
                        const isSel = cleanSelected && c.iso === cleanSelected;
                        const isTod = c.iso === todayStr;
                        return `<button type="button" class="bdp-day ${c.outside ? 'is-outside' : ''} ${isTod ? 'is-today' : ''} ${isSel ? 'is-selected' : ''}" data-bdp-date="${c.iso}">${c.dayNum}</button>`;
                    }).join('')}
                </div>
            `;

            pop.querySelectorAll('[data-bdp-nav]').forEach(navBtn => {
                navBtn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    const delta = parseInt(navBtn.getAttribute('data-bdp-nav'), 10);
                    viewMonth += delta;
                    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
                    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
                    renderGrid();
                });
            });

            pop.querySelectorAll('[data-preset]').forEach(pBtn => {
                pBtn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    const chosen = pBtn.getAttribute('data-preset') || '';
                    close();
                    if (typeof onSelect === 'function') onSelect(chosen);
                });
            });

            pop.querySelectorAll('[data-bdp-date]').forEach(dBtn => {
                dBtn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    const chosen = dBtn.getAttribute('data-bdp-date') || '';
                    close();
                    if (typeof onSelect === 'function') onSelect(chosen);
                });
            });
        };

        renderGrid();
        activeAnchor = anchorBtn;
        anchorBtn.classList.add('is-open');
        anchorBtn.setAttribute('aria-expanded', 'true');

        pop.style.visibility = 'hidden';
        if (SUPPORTS_POPOVER) {
            try { pop.showPopover(); } catch (_) { /* fallback below */ }
        }
        pop.classList.add('open');
        positionPopover(pop, anchorBtn);
        pop.style.visibility = '';
    }

    /**
     * Enhances a native <input type="date"> or <input type="datetime-local">
     * with a Bento trigger button + Bento floating calendar popover, keeping the
     * underlying input's .value, required attribute, and change/input events intact.
     */
    function enhanceDateInput(inputEl, options) {
        if (!inputEl || inputEl.dataset.bentoEnhanced === '1') return;
        const type = (inputEl.getAttribute('type') || '').toLowerCase();
        if (type !== 'date' && type !== 'datetime-local') return;

        inputEl.dataset.bentoEnhanced = '1';
        const opts = options || {};
        const isDateTime = type === 'datetime-local';
        const isRequired = inputEl.hasAttribute('required');
        const allowClear = opts.allowClear !== undefined ? opts.allowClear : !isRequired;
        const placeholder = opts.placeholder || (isRequired ? 'Seleccionar data' : 'Sense data');

        const wrap = document.createElement('div');
        wrap.className = isDateTime ? 'bento-date-field-wrap is-datetime' : 'bento-date-field-wrap';
        inputEl.parentNode.insertBefore(wrap, inputEl);
        wrap.appendChild(inputEl);

        // Visually hide native input while keeping it focusable/validatable in forms
        inputEl.classList.add('bento-native-date-hidden');
        inputEl.setAttribute('tabindex', '-1');
        inputEl.setAttribute('aria-hidden', 'true');

        const triggerBtn = document.createElement('button');
        triggerBtn.type = 'button';
        triggerBtn.className = 'bento-date-field-trigger';
        triggerBtn.setAttribute('aria-expanded', 'false');
        triggerBtn.innerHTML = `
            <span class="bento-date-field-left">
                <svg class="bento-date-field-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                <span class="bento-date-field-text"></span>
            </span>
            <svg class="bento-date-field-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
        `;
        wrap.appendChild(triggerBtn);

        let timeInput = null;
        if (isDateTime) {
            timeInput = document.createElement('input');
            timeInput.type = 'time';
            timeInput.className = 'bento-date-time-input';
            timeInput.setAttribute('aria-label', 'Hora');
            wrap.appendChild(timeInput);
        }

        const textEl = triggerBtn.querySelector('.bento-date-field-text');

        // Hook into prototype .value setter so programmatic assignments update the UI
        const valueDescriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
        const getRawVal = () => valueDescriptor.get.call(inputEl);
        const setRawVal = (v) => valueDescriptor.set.call(inputEl, v);

        const syncUI = () => {
            const raw = getRawVal() || '';
            const [datePart, timePart] = raw.split('T');
            if (datePart) {
                textEl.textContent = formatDateLabel(datePart, opts.lang || 'ca');
                triggerBtn.classList.add('has-value');
            } else {
                textEl.textContent = placeholder;
                triggerBtn.classList.remove('has-value');
            }
            if (timeInput) {
                timeInput.value = timePart ? timePart.slice(0, 5) : '';
            }
        };

        Object.defineProperty(inputEl, 'value', {
            configurable: true,
            get() {
                return getRawVal();
            },
            set(newVal) {
                setRawVal(newVal);
                syncUI();
            }
        });

        // Clicking associated <label for="..."> focuses the hidden input -> open Bento picker
        inputEl.addEventListener('focus', () => {
            triggerBtn.focus();
        });

        inputEl.addEventListener('change', syncUI);
        inputEl.addEventListener('input', syncUI);

        triggerBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const currentDate = (getRawVal() || '').split('T')[0] || '';
            open(triggerBtn, currentDate, (chosenDate) => {
                if (isDateTime) {
                    if (!chosenDate) {
                        setRawVal('');
                    } else {
                        const existingTime = (timeInput && timeInput.value) || (getRawVal().split('T')[1] || '').slice(0, 5) || '12:00';
                        setRawVal(`${chosenDate}T${existingTime}`);
                    }
                } else {
                    setRawVal(chosenDate || '');
                }
                syncUI();
                inputEl.dispatchEvent(new Event('input', { bubbles: true }));
                inputEl.dispatchEvent(new Event('change', { bubbles: true }));
            }, { allowClear, lang: opts.lang || 'ca' });
        });

        if (timeInput) {
            timeInput.addEventListener('change', () => {
                const existingDate = (getRawVal() || '').split('T')[0] || getMadridTodayStr();
                const tVal = timeInput.value || '00:00';
                setRawVal(`${existingDate}T${tVal}`);
                syncUI();
                inputEl.dispatchEvent(new Event('input', { bubbles: true }));
                inputEl.dispatchEvent(new Event('change', { bubbles: true }));
            });
        }

        syncUI();
    }

    function enhanceAll(root, options) {
        const scope = root || document;
        scope.querySelectorAll('input[type="date"]:not([data-bento-skip]), input[type="datetime-local"]:not([data-bento-skip])').forEach(el => {
            enhanceDateInput(el, options);
        });
    }

    window.BentoDatePicker = {
        open,
        close,
        formatDateLabel,
        enhanceDateInput,
        enhanceAll,
        getMadridTodayStr,
        addDaysToDateStr
    };
})();
