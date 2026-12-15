// js/programacio.js

document.addEventListener('DOMContentLoaded', () => {
    let allEvents = [];
    let activeFilteredEvents = [];
    let selectedCategories = [];
    let searchQuery = '';

    // Calendar state
    let selectedDate = null;
    let currentCalendarYear = null;
    let currentCalendarMonth = null; // 0-indexed
    let calendarAnimationClass = '';
    let calendarViewMode = 'month'; // 'month' or 'week'
    let weekAnchorDate = new Date(); // Date object for tracking week view

    function getLocalDateStr(offsetDays = 0) {
        const d = new Date();
        if (offsetDays !== 0) { d.setDate(d.getDate() + offsetDays); }
        return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
    }

    // Wait for DB initialization
    setTimeout(async () => {
        await initProgramacio();
    }, 100);

    // === SEO: Schema.org Event structured data injection ===
    function injectEventSchema(events) {
        // Remove existing schema if already injected
        const old = document.getElementById('events-schema-jsonld');
        if (old) old.remove();

        if (!events || events.length === 0) return;

        const isEs = window.location.pathname.includes('/es/');
        const baseUrl = 'https://www.comiares.es';

        // Filter only future events (or all if none upcoming)
        const today = new Date().toISOString().split('T')[0];
        const futureEvents = events.filter(e => e.date >= today);
        const eventsToSchema = (futureEvents.length > 0 ? futureEvents : events).slice(0, 20);

        const schemaEvents = eventsToSchema.map(ev => {
            const title = isEs ? (ev.title_es || ev.title) : ev.title;
            const desc = isEs ? (ev.description_es || ev.description) : ev.description;
            const timeMatch = String(ev.time || '').trim().match(/^(\d{1,2}):(\d{2})$/);
            const resolvedTime = timeMatch
                ? `${String(timeMatch[1]).padStart(2, '0')}:${timeMatch[2]}`
                : (String(ev.time || '').toLowerCase().includes('vesprada') || String(ev.time || '').toLowerCase().includes('tarde')
                    ? '17:00'
                    : (String(ev.time || '').toLowerCase().includes('matí') || String(ev.time || '').toLowerCase().includes('mañana') ? '10:00' : ''));
            const startDateTime = resolvedTime ? `${ev.date}T${resolvedTime}:00` : ev.date;
            return {
                "@type": "Event",
                "name": title,
                "description": desc || '',
                "startDate": startDateTime,
                "location": {
                    "@type": "Place",
                    "name": ev.location || "Ares del Maestrat",
                    "address": {
                        "@type": "PostalAddress",
                        "addressLocality": "Ares del Maestrat",
                        "addressRegion": "Castellón",
                        "addressCountry": "ES"
                    }
                },
                "organizer": {
                    "@type": "Organization",
                    "name": "Comissió de Festes d'Ares del Maestrat",
                    "url": baseUrl
                },
                "eventStatus": "https://schema.org/EventScheduled",
                "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
                "url": `${baseUrl}${isEs ? '/es' : ''}/programacio`
            };
        });

        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.id = 'events-schema-jsonld';
        script.textContent = JSON.stringify({
            "@context": "https://schema.org",
            "@graph": schemaEvents
        }, null, 2);
        document.head.appendChild(script);
    }

    async function initProgramacio() {
        try {
            allEvents = await window.db.getEvents();
            // Safety filter: ensure config items never enter programacio
            allEvents = (allEvents || []).filter(e => e && e.id && !e.id.includes('config') && e.category !== 'config' && e.date !== '2099-12-31');
            
            // Render category filters dynamically
            renderCategoryDropdown();

            // Initialize calendar
            initCalendar();

            renderEvents();

            // Inject Event structured data for SEO (Google rich results)
            injectEventSchema(allEvents);

            // Set up search box input
            const searchInput = document.getElementById('search-input');
            if (searchInput) {
                searchInput.addEventListener('input', (e) => {
                    searchQuery = e.target.value.toLowerCase().trim();
                    renderEvents();
                });
            }

            // Set up download calendar button
            const downloadCalBtn = document.getElementById('btn-download-full-calendar');
            if (downloadCalBtn) {
                downloadCalBtn.addEventListener('click', () => {
                    const isEs = window.location.pathname.includes('/es/');
                    if (activeFilteredEvents.length === 0) {
                        const alertMsg = isEs ? "No hay actos para exportar." : "No hi ha actes per exportar.";
                        alert(alertMsg);
                        return;
                    }
                    downloadICS(activeFilteredEvents, 'programa-festes-ares.ics');

                    // Visual confirmation micro-interaction
                    const originalHTML = downloadCalBtn.innerHTML;
                    const successText = isEs ? '¡Exportado!' : 'Exportat!';
                    downloadCalBtn.innerHTML = `<i data-lucide="check" style="width: 14px; height: 14px;"></i> <span>${successText}</span>`;
                    downloadCalBtn.classList.remove('btn-secondary');
                    downloadCalBtn.style.backgroundColor = '#10b981'; // Success Green
                    downloadCalBtn.style.color = '#ffffff';
                    downloadCalBtn.style.borderColor = '#10b981';
                    downloadCalBtn.style.pointerEvents = 'none';

                    if (window.lucide) {
                        window.lucide.createIcons();
                    }

                    setTimeout(() => {
                        downloadCalBtn.innerHTML = originalHTML;
                        downloadCalBtn.classList.add('btn-secondary');
                        downloadCalBtn.style.backgroundColor = '';
                        downloadCalBtn.style.color = '';
                        downloadCalBtn.style.borderColor = '';
                        downloadCalBtn.style.pointerEvents = 'auto';
                        if (window.lucide) {
                            window.lucide.createIcons();
                        }
                    }, 2500);
                });
            }
        } catch (error) {
            console.error("Error initializing programacio:", error);
            const isEs = window.location.pathname.includes('/es/');
            const errorMsg = isEs 
                ? 'Error al cargar los actos. Reinténtalo más tarde.'
                : 'Error al carregar els actes. Reintenta-ho més tard.';
            document.getElementById('events-timeline').innerHTML = 
                `<div style="text-align: center; color: red; padding: 2rem;">${errorMsg}</div>`;
        }
    }

    function renderEvents() {
        const timeline = document.getElementById('events-timeline');
        if (!timeline) return;

        const colors = window.db.getCategoryColors();
        const isEs = window.location.pathname.includes('/es/');

        const todayStr = getLocalDateStr();

        // Filter events
        activeFilteredEvents = allEvents.filter(e => {
            const title = isEs && e.title_es ? e.title_es : e.title;
            const desc = isEs && e.description_es ? e.description_es : e.description;
            const loc = isEs && e.location_es ? e.location_es : e.location;

            const eventCategories = e.category ? e.category.split(',').map(c => c.trim()) : [];
            const matchesCategory = selectedCategories.length === 0 || 
                                    eventCategories.some(cat => selectedCategories.includes(cat));
            const matchesSearch = (title || '').toLowerCase().includes(searchQuery) || 
                                  (desc || '').toLowerCase().includes(searchQuery) ||
                                  (loc || '').toLowerCase().includes(searchQuery);

            let matchesDate = false;
            if (selectedDate) {
                matchesDate = (e.date === selectedDate);
            } else {
                matchesDate = (e.date >= todayStr);
            }

            return matchesCategory && matchesSearch && matchesDate;
        });

        if (activeFilteredEvents.length === 0) {
            let emptyIcon = 'calendar-clock';
            let emptyTitle = '';
            let emptyDesc = '';
            let showResetBtn = false;
            let showPastEventsBtn = false;

            if (selectedDate) {
                emptyIcon = 'calendar-x';
                emptyTitle = isEs ? 'No hay ningún acto programado para este día' : 'No hi ha cap acte programat per a aquest dia';
                emptyDesc = isEs 
                    ? 'Selecciona otra fecha marcada con un punto en el calendario o haz clic en «Limpiar filtro».' 
                    : 'Selecciona una altra data marcada amb un punt al calendari o fes clic a «Netejar filtre».';
                showResetBtn = true;
            } else if (searchQuery || selectedCategories.length > 0) {
                emptyIcon = 'search-x';
                emptyTitle = isEs ? 'No se ha encontrado ningún acto' : "No s'ha trobat cap acte";
                emptyDesc = isEs 
                    ? 'No hay ningún acto que coincida con los criterios de búsqueda o los filtros seleccionados.' 
                    : "No hi ha cap acte que coincidisca amb els criteris de cerca o filtres seleccionats.";
                showResetBtn = true;
            } else {
                emptyIcon = 'calendar-clock';
                emptyTitle = isEs ? 'No hay nada programado próximamente' : 'No hi ha res programat pròximament';
                emptyDesc = isEs 
                    ? 'Actualmente no hay actos previstos en la programación. Permanece atento a nuestras noticias y redes sociales para conocer las próximas novedades.' 
                    : 'Actualment no hi ha actes previstos en la programació. Estigues atent a les nostres notícies i xarxes socials per a conèixer les pròximes novetats.';
                if (allEvents.length > 0) {
                    showPastEventsBtn = true;
                }
            }

            timeline.innerHTML = `
                <div class="empty-events-card animate-fade-in-up" style="text-align: center; padding: 3.5rem 2rem; background: var(--bg-card, #ffffff); border: 1px solid rgba(0,0,0,0.06); border-radius: 20px; box-shadow: 0 4px 20px rgba(0,0,0,0.02); margin-top: 0.5rem;">
                    <div style="width: 64px; height: 64px; border-radius: 50%; background: #f3f4f6; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 1.25rem; color: #6b7280;">
                        <i data-lucide="${emptyIcon}" style="width: 32px; height: 32px;"></i>
                    </div>
                    <h3 style="font-size: 1.25rem; font-weight: 700; color: var(--text-primary, #111827); margin-bottom: 0.5rem;">${emptyTitle}</h3>
                    <p style="font-size: 0.95rem; color: var(--text-muted, #6b7280); max-width: 480px; margin: 0 auto; line-height: 1.5;">${emptyDesc}</p>
                    ${showResetBtn ? `
                        <div style="margin-top: 1.5rem;">
                            <button id="btn-reset-filters-empty" class="btn btn-secondary" style="display: inline-flex; align-items: center; gap: 0.5rem; border-radius: 999px; padding: 0.6rem 1.25rem; font-size: 0.875rem; cursor: pointer;">
                                <i data-lucide="rotate-ccw" style="width: 14px; height: 14px;"></i>
                                <span>${isEs ? 'Restablecer filtros' : 'Restablir filtres'}</span>
                            </button>
                        </div>
                    ` : ''}
                    ${showPastEventsBtn ? `
                        <div style="margin-top: 1.5rem;">
                            <button id="btn-view-past-events" class="btn btn-secondary" style="display: inline-flex; align-items: center; gap: 0.5rem; border-radius: 999px; padding: 0.6rem 1.25rem; font-size: 0.875rem; cursor: pointer;">
                                <i data-lucide="history" style="width: 14px; height: 14px;"></i>
                                <span>${isEs ? 'Ver actos anteriores' : 'Veure actes anteriors'}</span>
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
            if (window.lucide) window.lucide.createIcons();

            const resetBtn = document.getElementById('btn-reset-filters-empty');
            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    selectedDate = null;
                    searchQuery = '';
                    selectedCategories = [];
                    const searchInput = document.getElementById('search-input');
                    if (searchInput) searchInput.value = '';
                    renderCategoryDropdown();
                    renderCalendar(currentCalendarYear, currentCalendarMonth);
                    renderEvents();
                });
            }

            const pastBtn = document.getElementById('btn-view-past-events');
            if (pastBtn) {
                pastBtn.addEventListener('click', () => {
                    const lastEvent = allEvents[allEvents.length - 1];
                    if (lastEvent) {
                        const parts = lastEvent.date.split('-');
                        currentCalendarYear = parseInt(parts[0]);
                        currentCalendarMonth = parseInt(parts[1]) - 1;
                        selectedDate = lastEvent.date;
                        weekAnchorDate = new Date(currentCalendarYear, currentCalendarMonth, parseInt(parts[2]));
                        renderCalendar(currentCalendarYear, currentCalendarMonth);
                        renderEvents();
                    }
                });
            }

            // Update events header info
            updateEventsHeader();

            // Refresh calendar widget to show selected date & active dots
            renderCalendar(currentCalendarYear, currentCalendarMonth);
            return;
        }

        // Group filtered events by date
        const grouped = {};
        activeFilteredEvents.forEach(event => {
            if (!grouped[event.date]) {
                grouped[event.date] = [];
            }
            grouped[event.date].push(event);
        });

        // Sort dates chronologically (using safe parser to prevent UTC shifts)
        const sortedDates = Object.keys(grouped).sort((a, b) => {
            const partsA = a.split('-').map(Number);
            const partsB = b.split('-').map(Number);
            return new Date(partsA[0], partsA[1] - 1, partsA[2]) - new Date(partsB[0], partsB[1] - 1, partsB[2]);
        });

        let timelineHTML = '';
        sortedDates.forEach(dateStr => {
            const events = grouped[dateStr];
            const parts = dateStr.split('-').map(Number);
            const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
            
            const daysCa = ['Diumenge', 'Dilluns', 'Dimarts', 'Dimecres', 'Dijous', 'Divendres', 'Dissabte'];
            const daysEs = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
            const monthsCa = ['de Gener', 'de Febrer', 'de Març', 'd\'Abril', 'de Maig', 'de Juny', 'de Juliol', 'd\'Agost', 'de Setembre', 'd\'Octubre', 'de Novembre', 'de Desembre'];
            const monthsEs = ['de Enero', 'de Febrero', 'de Marzo', 'de Abril', 'de Mayo', 'de Junio', 'de Julio', 'de Agosto', 'de Septiembre', 'de Octubre', 'de Noviembre', 'de Diciembre'];
            
            const dayOfWeek = isEs ? daysEs[dateObj.getDay()] : daysCa[dateObj.getDay()];
            const dayOfMonth = dateObj.getDate();
            const monthName = isEs ? monthsEs[dateObj.getMonth()] : monthsCa[dateObj.getMonth()];
            const year = dateObj.getFullYear();

            timelineHTML += `
                <div class="timeline-day-group animate-fade-in-up">
                    <div class="timeline-date-container">
                        <h3 class="timeline-date-full">${dayOfMonth} ${monthName} ${year}</h3>
                        <p class="timeline-date-day">${dayOfWeek}</p>
                    </div>
                    <div class="timeline-events-list">
                        ${events.map((event, idx) => {
                            const title = isEs && event.title_es ? event.title_es : event.title;
                            const desc = isEs && event.description_es ? event.description_es : event.description;
                            const loc = isEs && event.location_es ? event.location_es : event.location;

                            const escTitle = window.db.escapeHTML(title);
                            const formattedTime = window.formatEventTime ? window.formatEventTime(event.time, isEs) : `${event.time} h`;
                            const escTime = window.db.escapeHTML(formattedTime);
                            const escDesc = window.db.escapeHTML(desc || '');
                            const escLoc = window.db.escapeHTML(loc || '');
                            const escId = window.db.escapeHTML(event.id);
                            const addText = isEs ? "Añadir" : "Afegir";
                            return `
                                <div class="event-row" data-id="${escId}" style="cursor: pointer;">
                                    <div class="event-content-col">
                                        <div class="event-title-row">
                                            <h3>${escTitle}</h3>
                                            <div style="display: flex; gap: 0.25rem; flex-wrap: wrap;">
                                                ${window.renderCategoryBadges(event.category)}
                                            </div>
                                        </div>
                                        <div class="event-meta-row">
                                            <span class="event-meta-time">${escTime}</span>
                                            <span class="event-meta-separator">•</span>
                                            <div class="event-meta-location">
                                                <i data-lucide="map-pin" style="width: 12px; height: 12px;"></i>
                                                <span>${escLoc}</span>
                                            </div>
                                        </div>
                                        ${escDesc ? `<p class="event-desc">${escDesc}</p>` : ''}
                                    </div>
                                    <div class="event-actions-col">
                                        <button class="btn-add-cal" data-id="${escId}">
                                            <i data-lucide="calendar-plus" style="width: 12px; height: 12px;"></i>
                                            <span>${addText}</span>
                                        </button>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        });

        timeline.innerHTML = timelineHTML;

        // Bind click events to open event detail modal
        timeline.querySelectorAll('.event-row').forEach(row => {
            row.addEventListener('click', (e) => {
                if (e.target.closest('.event-actions-col') || e.target.closest('.btn-add-cal')) {
                    return;
                }
                const id = row.getAttribute('data-id');
                const selectedEvent = allEvents.find(event => event.id === id);
                if (selectedEvent) {
                    openEventModal(selectedEvent);
                }
            });
        });

        // Bind click events for individual event downloads
        timeline.querySelectorAll('.btn-add-cal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // Avoid triggering details modal
                const id = btn.getAttribute('data-id');
                const selectedEvent = allEvents.find(event => event.id === id);
                if (selectedEvent) {
                    downloadICS([selectedEvent], `${selectedEvent.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}.ics`);

                    // Visual confirmation
                    const originalHTML = btn.innerHTML;
                    const successText = isEs ? '¡Añadido!' : 'Afegit!';
                    btn.innerHTML = `<i data-lucide="check" style="width: 12px; height: 12px;"></i> <span>${successText}</span>`;
                    btn.style.backgroundColor = '#d1fae5'; // Soft green background
                    btn.style.color = '#065f46'; // Dark green text
                    btn.style.borderColor = '#34d399';
                    btn.style.pointerEvents = 'none';

                    if (window.lucide) {
                        window.lucide.createIcons();
                    }

                    setTimeout(() => {
                        btn.innerHTML = originalHTML;
                        btn.style.backgroundColor = '';
                        btn.style.color = '';
                        btn.style.borderColor = '';
                        btn.style.pointerEvents = 'auto';
                        if (window.lucide) {
                            window.lucide.createIcons();
                        }
                    }, 2000);
                }
            });
        });

        // Initialize any new Lucide icons
        if (window.lucide) {
            window.lucide.createIcons();
        }

        // Update events header info
        updateEventsHeader();

        // Refresh calendar widget to show selected date & active dots
        renderCalendar(currentCalendarYear, currentCalendarMonth);
    }

    function downloadICS(events, filename) {
        let icsContent = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Comissio de Festes d Ares//NONSGML//CA\r\nCALSCALE:GREGORIAN\r\n";
        const isEs = window.location.pathname.includes('/es/');

        events.forEach(e => {
            // Parse date & time safely (supports descriptive times like "Vesprada")
            const dateParts = e.date.split('-');
            const rawTime = String(e.time || '').trim();
            const timeMatch = rawTime.match(/^(\d{1,2}):(\d{2})$/);
            let hour = '12';
            let minute = '00';
            if (timeMatch) {
                hour = String(timeMatch[1]).padStart(2, '0');
                minute = timeMatch[2];
            } else if (rawTime.toLowerCase().includes('vesprada') || rawTime.toLowerCase().includes('tarde')) {
                hour = '17';
            } else if (rawTime.toLowerCase().includes('matí') || rawTime.toLowerCase().includes('mañana')) {
                hour = '10';
            }
            const year = dateParts[0];
            const month = dateParts[1];
            const day = dateParts[2];
            
            const dtStart = `${year}${month}${day}T${hour}${minute}00`;
            
            // End time: start + 2 hours (default for a festival event)
            let endHour = parseInt(hour) + 2;
            let endDateStr = `${year}${month}${day}`;
            
            if (endHour >= 24) {
                endHour = endHour - 24;
                // Add 1 day
                const eventDate = new Date(e.date);
                const nextDay = new Date(eventDate.getTime() + 24 * 60 * 60 * 1000);
                endDateStr = nextDay.toISOString().split('T')[0].replace(/-/g, '');
            }
            
            const endTimeStr = String(endHour).padStart(2, '0') + String(minute).padStart(2, '0') + '00';
            const dtEnd = `${endDateStr}T${endTimeStr}`;

            const title = isEs && e.title_es ? e.title_es : e.title;
            const desc = isEs && e.description_es ? e.description_es : e.description;
            const loc = isEs && e.location_es ? e.location_es : e.location;
            
            icsContent += "BEGIN:VEVENT\r\n";
            icsContent += `UID:${e.id}@comissiodefestesares.cat\r\n`;
            icsContent += `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z\r\n`;
            icsContent += `DTSTART;TZID=Europe/Madrid:${dtStart}\r\n`;
            icsContent += `DTEND;TZID=Europe/Madrid:${dtEnd}\r\n`;
            icsContent += `SUMMARY:${title.replace(/,/g, '\\,')}\r\n`;
            icsContent += `DESCRIPTION:${desc.replace(/,/g, '\\,')}\r\n`;
            icsContent += `LOCATION:${loc.replace(/,/g, '\\,')}\r\n`;
            icsContent += "END:VEVENT\r\n";
        });
        
        icsContent += "END:VCALENDAR";
        
        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement("a");
        if (link.download !== undefined) {
            link.setAttribute("href", url);
            link.setAttribute("download", filename);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    }

    function formatFullDate(dateStr) {
        const isEs = window.location.pathname.includes('/es/');
        const parts = dateStr.split('-').map(Number);
        const date = new Date(parts[0], parts[1] - 1, parts[2]);

        if (isEs) {
            const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
            const months = [
                'de Enero', 'de Febrero', 'de Marzo', 'de Abril', 'de Mayo', 'de Junio', 
                'de Julio', 'de Agosto', 'de Septiembre', 'de Octubre', 'de Noviembre', 'de Diciembre'
            ];
            
            const dayOfWeek = days[date.getDay()];
            const dayOfMonth = date.getDate();
            const monthName = months[date.getMonth()];
            const year = date.getFullYear();

            return `${dayOfWeek}, ${dayOfMonth} ${monthName} ${year}`;
        } else {
            const days = ['Diumenge', 'Dilluns', 'Dimarts', 'Dimecres', 'Dijous', 'Divendres', 'Dissabte'];
            const months = [
                'de Gener', 'de Febrer', 'de Març', 'd\'Abril', 'de Maig', 'de Juny', 
                'de Juliol', 'd\'Agost', 'de Setembre', 'd\'Octubre', 'de Novembre', 'de Desembre'
            ];
            
            const dayOfWeek = days[date.getDay()];
            const dayOfMonth = date.getDate();
            const monthName = months[date.getMonth()];
            const year = date.getFullYear();

            return `${dayOfWeek}, ${dayOfMonth} ${monthName} ${year}`;
        }
    }

    function renderCategoryDropdown() {
        const dropdownBtn = document.getElementById('filter-dropdown-btn');
        const dropdownContent = document.getElementById('filter-dropdown-content');
        const dropdownLabel = document.getElementById('filter-dropdown-label');
        if (!dropdownBtn || !dropdownContent) return;

        const colors = window.db.getCategoryColors();
        const isEs = window.location.pathname.includes('/es/');

        // Populate dropdown items
        let html = '';
        Object.keys(colors).filter(cat => cat.toLowerCase() !== 'config').forEach(cat => {
            const displayName = window.getCategoryName(cat);
            const safeCat = window.db.escapeHTML(cat);
            const safeDisplayName = window.db.escapeHTML(displayName);
            const isChecked = selectedCategories.includes(cat);
            html += `
                <label class="filter-dropdown-item">
                    <input type="checkbox" value="${safeCat}" ${isChecked ? 'checked' : ''}>
                    <span>${safeDisplayName}</span>
                </label>
            `;
        });

        // Add clear button
        const clearText = isEs ? 'Limpiar filtros' : 'Netejar filtres';
        html += `
            <div class="filter-dropdown-clear">
                <button class="filter-dropdown-clear-btn" id="filter-dropdown-clear-btn">${clearText}</button>
            </div>
        `;

        dropdownContent.innerHTML = html;

        // Toggle dropdown open/close on button click
        dropdownBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdownContent.classList.toggle('show');
            dropdownBtn.classList.toggle('active-dropdown');
        });

        // Prevent dropdown from closing when clicking inside content
        dropdownContent.addEventListener('click', (e) => {
            e.stopPropagation();
        });

        // Handle checkbox changes
        dropdownContent.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', () => {
                const val = checkbox.value;
                if (checkbox.checked) {
                    if (!selectedCategories.includes(val)) {
                        selectedCategories.push(val);
                    }
                } else {
                    selectedCategories = selectedCategories.filter(c => c !== val);
                }
                updateDropdownButtonUI();
                renderEvents();
            });
        });

        // Handle clear button
        const clearBtn = document.getElementById('filter-dropdown-clear-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                selectedCategories = [];
                dropdownContent.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
                    checkbox.checked = false;
                });
                updateDropdownButtonUI();
                renderEvents();
            });
        }

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!dropdownBtn.contains(e.target) && !dropdownContent.contains(e.target)) {
                dropdownContent.classList.remove('show');
                dropdownBtn.classList.remove('active-dropdown');
            }
        });

        function updateDropdownButtonUI() {
            if (selectedCategories.length === 0) {
                dropdownLabel.textContent = isEs ? 'Categorías' : 'Categories';
                dropdownBtn.classList.remove('active-filter');
            } else if (selectedCategories.length === 1) {
                const displayName = window.getCategoryName(selectedCategories[0]);
                dropdownLabel.textContent = displayName;
                dropdownBtn.classList.add('active-filter');
            } else {
                dropdownLabel.textContent = isEs 
                    ? `Categorías (${selectedCategories.length})` 
                    : `Categories (${selectedCategories.length})`;
                dropdownBtn.classList.add('active-filter');
            }
        }
        
        // Run initial button text configuration
        updateDropdownButtonUI();
    }

    // Event Modal functions
    function openEventModal(event) {
        const modal = document.getElementById('event-detail-modal');
        const modalBody = document.getElementById('event-detail-modal-body');
        if (!modal || !modalBody) return;

        const isEs = window.location.pathname.includes('/es/');

        const title = isEs && event.title_es ? event.title_es : event.title;
        const desc = isEs && event.description_es ? event.description_es : event.description;
        const longDesc = isEs && event.long_description_es ? event.long_description_es : event.long_description;
        const loc = isEs && event.location_es ? event.location_es : event.location;

        const escTitle = window.db.escapeHTML(title);
        const formattedModalTime = window.formatEventTime ? window.formatEventTime(event.time, isEs) : `${event.time}h`;
        const escTime = window.db.escapeHTML(formattedModalTime);
        const escDate = formatFullDate(event.date);
        const escDesc = window.db.escapeHTML(desc || '');
        const sanitizedLongDesc = window.db.sanitizeHTML(longDesc || '');
        const escLoc = window.db.escapeHTML(loc || '');

        let imageHTML = '';
        if (event.image_url) {
            const escImg = window.db.escapeHTML(window.getAssetPath(event.image_url));
            const isLocal = event.image_url.startsWith('img/') || event.image_url.startsWith('/img/') || (!event.image_url.startsWith('http') && !event.image_url.startsWith('data:'));
            
            if (isLocal) {
                let webpImg = escImg;
                const lastDot = escImg.lastIndexOf('.');
                if (lastDot !== -1) {
                    const ext = escImg.substring(lastDot).toLowerCase();
                    if (ext === '.jpg' || ext === '.jpeg' || ext === '.png') {
                        webpImg = escImg.substring(0, lastDot) + '.webp';
                    }
                }
                imageHTML = `
                    <div class="event-modal-img-wrapper">
                        <picture>
                            <source srcset="${webpImg}" type="image/webp">
                            <img src="${escImg}" alt="${escTitle}" style="width: 100%; height: auto; display: block; max-height: 320px; object-fit: cover;">
                        </picture>
                    </div>
                `;
            } else {
                imageHTML = `
                    <div class="event-modal-img-wrapper">
                        <img src="${escImg}" alt="${escTitle}" style="width: 100%; height: auto; display: block; max-height: 320px; object-fit: cover;">
                    </div>
                `;
            }
        }

        modalBody.innerHTML = `
            ${imageHTML}
            <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem; flex-wrap: wrap;">
                <div style="display: flex; gap: 0.25rem; flex-wrap: wrap;">
                    ${window.renderCategoryBadges(event.category, 'margin-top: 0;')}
                </div>
                <span style="font-size: 0.85rem; color: var(--text-secondary); font-weight: 700;">${escDate} — ${escTime}</span>
            </div>
            <h2 style="font-family: var(--font-heading); font-size: 1.75rem; margin-bottom: 1rem; color: var(--text-primary); text-transform: uppercase;">${escTitle}</h2>
            
            <div style="display: flex; align-items: center; gap: 0.5rem; color: var(--text-secondary); margin-bottom: 1.5rem; font-size: 0.9rem;">
                <i data-lucide="map-pin" style="width: 16px; height: 16px;"></i>
                <span>${escLoc}</span>
            </div>

            <p style="font-size: 1rem; line-height: 1.6; color: var(--text-primary); margin-bottom: 1.5rem; font-weight: 300;">
                ${escDesc}
            </p>

            ${sanitizedLongDesc ? `
                <div style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color); font-size: 0.95rem; line-height: 1.7; color: var(--text-secondary); font-weight: 300;">
                    ${sanitizedLongDesc}
                </div>
            ` : ''}
        `;

        modal.classList.add('active');
        document.body.style.overflow = 'hidden';

        if (window.lucide) window.lucide.createIcons();
    }

    function closeEventModal() {
        const modal = document.getElementById('event-detail-modal');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    // Modal Close event listeners
    const modalCloseBtn = document.getElementById('event-detail-close');
    const modalOverlay = document.getElementById('event-detail-modal');
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeEventModal);
    if (modalOverlay) {
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) closeEventModal();
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeEventModal();
    });

    // ==========================================
    // CALENDAR WIDGET LOGIC
    // ==========================================

    function initCalendar() {
        const todayStr = getLocalDateStr();
        const isEs = window.location.pathname.includes('/es/');
        
        // Find the first upcoming event (date >= todayStr)
        const upcomingEvent = allEvents.find(e => e.date >= todayStr);
        let targetDate = new Date();
        
        if (upcomingEvent) {
            const parts = upcomingEvent.date.split('-');
            currentCalendarYear = parseInt(parts[0]);
            currentCalendarMonth = parseInt(parts[1]) - 1; // 0-indexed
            targetDate = new Date(currentCalendarYear, currentCalendarMonth, parseInt(parts[2]));
        } else {
            // Fallback to today (current month/year) if no upcoming events
            const parts = todayStr.split('-');
            currentCalendarYear = parseInt(parts[0]);
            currentCalendarMonth = parseInt(parts[1]) - 1;
            targetDate = new Date();
        }

        weekAnchorDate = targetDate;

        // Set up touch swipe gestures on the calendar widget for mobile
        let touchStartX = 0;
        let touchStartY = 0;
        let touchEndX = 0;
        let touchEndY = 0;

        const calendarElement = document.getElementById('calendar-widget');
        if (calendarElement) {
            calendarElement.addEventListener('touchstart', (e) => {
                touchStartX = e.changedTouches[0].screenX;
                touchStartY = e.changedTouches[0].screenY;
            }, { passive: true });

            calendarElement.addEventListener('touchend', (e) => {
                touchEndX = e.changedTouches[0].screenX;
                touchEndY = e.changedTouches[0].screenY;
                
                const deltaX = touchEndX - touchStartX;
                const deltaY = touchEndY - touchStartY;
                
                // Swipe threshold of 50px, horizontal dominant
                if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY)) {
                    if (deltaX < 0) {
                        // Swipe left -> Next month/week
                        const nextBtn = document.getElementById('calendar-next-btn');
                        if (nextBtn) nextBtn.click();
                    } else {
                        // Swipe right -> Prev month/week
                        const prevBtn = document.getElementById('calendar-prev-btn');
                        if (prevBtn) prevBtn.click();
                    }
                }
            }, { passive: true });
        }

        // Set up clear day filter button
        const clearBtn = document.getElementById('btn-clear-day-filter');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                selectedDate = null;
                // Re-render calendar to clear selection dot
                renderCalendar(currentCalendarYear, currentCalendarMonth);
                renderEvents();
            });
        }
    }

    function renderCalendar(year, month) {
        const widgetContainer = document.getElementById('calendar-widget');
        if (!widgetContainer) return;

        const isEs = window.location.pathname.includes('/es/');
        const todayStr = getLocalDateStr();

        const monthsCa = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];
        const monthsEs = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        const monthName = isEs ? monthsEs[month] : monthsCa[month];

        // Get matching events for dots (respecting active category and search filter)
        const eventsForDots = allEvents.filter(e => {
            const title = isEs && e.title_es ? e.title_es : e.title;
            const desc = isEs && e.description_es ? e.description_es : e.description;
            const loc = isEs && e.location_es ? e.location_es : e.location;

            const eventCategories = e.category ? e.category.split(',').map(c => c.trim()) : [];
            const matchesCategory = selectedCategories.length === 0 || 
                                    eventCategories.some(cat => selectedCategories.includes(cat));
            const matchesSearch = (title || '').toLowerCase().includes(searchQuery) || 
                                  (desc || '').toLowerCase().includes(searchQuery) ||
                                  (loc || '').toLowerCase().includes(searchQuery);
            return matchesCategory && matchesSearch;
        });

        // Set of date strings that have events matching current filters
        const eventDatesSet = new Set(eventsForDots.map(e => e.date));

        // Create the header HTML (Bento Design with Mes/Setmana toggle)
        let headerHtml = `
            <div class="calendar-header">
                <div class="calendar-title-toggle-group">
                    <h3 class="calendar-month-year" id="calendar-month-year">${monthName} <span class="calendar-year-muted">${year}</span></h3>
                    <!-- View toggle visible on mobile -->
                    <div class="calendar-mode-toggle">
                        <button class="mode-toggle-btn ${calendarViewMode === 'month' ? 'active' : ''}" data-mode="month">${isEs ? 'Mes' : 'Mes'}</button>
                        <button class="mode-toggle-btn ${calendarViewMode === 'week' ? 'active' : ''}" data-mode="week">${isEs ? 'Semana' : 'Setmana'}</button>
                    </div>
                </div>
                <div class="calendar-nav-group">
                    <button class="calendar-nav-btn" id="calendar-prev-btn" title="${isEs ? 'Anterior' : 'Anterior'}" aria-label="${isEs ? 'Mes anterior' : 'Mes anterior'}">
                        <i data-lucide="chevron-left"></i>
                    </button>
                    <button class="calendar-nav-btn" id="calendar-next-btn" title="${isEs ? 'Siguiente' : 'Següent'}" aria-label="${isEs ? 'Mes siguiente' : 'Mes següent'}">
                        <i data-lucide="chevron-right"></i>
                    </button>
                </div>
            </div>
        `;

        let bodyHtml = '';

        if (calendarViewMode === 'month') {
            const weekdaysCa = ['Dl', 'Dm', 'Dx', 'Dj', 'Dv', 'Ds', 'Dg'];
            const weekdaysEs = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
            const weekdays = isEs ? weekdaysEs : weekdaysCa;

            let highlightWeekdayIdx = -1;
            const hlDateStr = selectedDate || todayStr;
            if (hlDateStr) {
                const hd = new Date(hlDateStr + 'T12:00:00');
                if (!isNaN(hd.getTime()) && hd.getFullYear() === year && hd.getMonth() === month) {
                    highlightWeekdayIdx = (hd.getDay() + 6) % 7;
                }
            }

            bodyHtml = `
                <div class="calendar-weekdays">
                    ${weekdays.map((d, idx) => `<div class="${idx === highlightWeekdayIdx ? 'is-highlight' : ''}">${d}</div>`).join('')}
                </div>
                <div class="calendar-days ${calendarAnimationClass}">
            `;

            // Calculate days
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const prevMonthDays = new Date(year, month, 0).getDate();
            
            let firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun, 1 = Mon...
            let startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

            // Days from previous month
            for (let i = startOffset - 1; i >= 0; i--) {
                const dayNum = prevMonthDays - i;
                let prevMonthIndex = month - 1;
                let prevYear = year;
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

            // Days from current month
            for (let day = 1; day <= daysInMonth; day++) {
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const hasEvent = eventDatesSet.has(dateStr);
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;
                bodyHtml += `<div class="calendar-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${hasEvent ? 'has-event' : ''}" data-date="${dateStr}">${day}</div>`;
            }

            // Days from next month (fill up grid to 42 cells)
            const totalRenderedDays = startOffset + daysInMonth;
            const nextMonthDaysNeeded = 42 - totalRenderedDays;
            for (let day = 1; day <= nextMonthDaysNeeded; day++) {
                let nextMonthIndex = month + 1;
                let nextYear = year;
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
        } else {
            // Week View: 7 days horizontal layout
            bodyHtml = `
                <div class="calendar-week-row ${calendarAnimationClass}">
            `;

            // Calculate Mon-Sun for weekAnchorDate
            const anchor = new Date(weekAnchorDate.getTime());
            const dayOfWeek = anchor.getDay(); // 0 = Sun, 1 = Mon...
            const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
            
            const monday = new Date(anchor.getTime());
            monday.setDate(anchor.getDate() + daysToMonday);

            const weekdaysShortCa = ['Dl', 'Dm', 'Dx', 'Dj', 'Dv', 'Ds', 'Dg'];
            const weekdaysShortEs = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
            const weekdaysShort = isEs ? weekdaysShortEs : weekdaysShortCa;

            for (let i = 0; i < 7; i++) {
                const dayDate = new Date(monday.getTime());
                dayDate.setDate(monday.getDate() + i);
                
                const dateStr = dayDate.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
                const dayNum = dayDate.getDate();
                const weekdayLabel = weekdaysShort[i];

                const hasEvent = eventDatesSet.has(dateStr);
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;
                const isOtherMonth = dayDate.getMonth() !== currentCalendarMonth;

                bodyHtml += `
                    <div class="calendar-week-day ${isOtherMonth ? 'other-month' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${hasEvent ? 'has-event' : ''}" data-date="${dateStr}">
                        <span class="week-day-num">${dayNum}</span>
                        <span class="week-day-label">${weekdayLabel}</span>
                    </div>
                `;
            }

            bodyHtml += `</div>`;
        }

        widgetContainer.innerHTML = headerHtml + bodyHtml;
        calendarAnimationClass = '';

        // Recreate icons inside calendar navigation
        if (window.lucide) {
            window.lucide.createIcons();
        }

        // Bind navigation events
        document.getElementById('calendar-prev-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            if (calendarViewMode === 'month') {
                calendarAnimationClass = 'slide-from-left';
                currentCalendarMonth--;
                if (currentCalendarMonth < 0) {
                    currentCalendarMonth = 11;
                    currentCalendarYear--;
                }
                renderCalendar(currentCalendarYear, currentCalendarMonth);
            } else {
                calendarAnimationClass = 'slide-from-left';
                weekAnchorDate.setDate(weekAnchorDate.getDate() - 7);
                // Sync month/year text to week anchor
                currentCalendarMonth = weekAnchorDate.getMonth();
                currentCalendarYear = weekAnchorDate.getFullYear();
                renderCalendar(currentCalendarYear, currentCalendarMonth);
            }
        });

        document.getElementById('calendar-next-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            if (calendarViewMode === 'month') {
                calendarAnimationClass = 'slide-from-right';
                currentCalendarMonth++;
                if (currentCalendarMonth > 11) {
                    currentCalendarMonth = 0;
                    currentCalendarYear++;
                }
                renderCalendar(currentCalendarYear, currentCalendarMonth);
            } else {
                calendarAnimationClass = 'slide-from-right';
                weekAnchorDate.setDate(weekAnchorDate.getDate() + 7);
                // Sync month/year text to week anchor
                currentCalendarMonth = weekAnchorDate.getMonth();
                currentCalendarYear = weekAnchorDate.getFullYear();
                renderCalendar(currentCalendarYear, currentCalendarMonth);
            }
        });

        // Bind mode toggles
        const toggleButtons = widgetContainer.querySelectorAll('.mode-toggle-btn');
        toggleButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const mode = btn.getAttribute('data-mode');
                if (mode !== calendarViewMode) {
                    calendarViewMode = mode;
                    // If switching to week view, anchor it on the selectedDate or today
                    if (calendarViewMode === 'week') {
                        if (selectedDate) {
                            const parts = selectedDate.split('-');
                            weekAnchorDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
                        } else {
                            weekAnchorDate = new Date();
                        }
                        currentCalendarMonth = weekAnchorDate.getMonth();
                        currentCalendarYear = weekAnchorDate.getFullYear();
                    }
                    renderCalendar(currentCalendarYear, currentCalendarMonth);
                }
            });
        });

        // Day click listeners (handles both normal month cells and week cells)
        const cellSelector = calendarViewMode === 'month' ? '.calendar-day' : '.calendar-week-day';
        widgetContainer.querySelectorAll(cellSelector).forEach(cell => {
            cell.addEventListener('click', () => {
                const clickedDateStr = cell.getAttribute('data-date');
                
                // Toggle selection
                if (selectedDate === clickedDateStr) {
                    selectedDate = null;
                } else {
                    selectedDate = clickedDateStr;
                    
                    // If clicked date belongs to another month, adjust the calendar visible month
                    const [cYear, cMonth, cDay] = clickedDateStr.split('-').map(Number);
                    if (cYear !== currentCalendarYear || (cMonth - 1) !== currentCalendarMonth) {
                        currentCalendarYear = cYear;
                        currentCalendarMonth = cMonth - 1;
                    }
                    
                    // Update week anchor to the clicked day
                    weekAnchorDate = new Date(cYear, cMonth - 1, cDay);
                }
                
                // Keep view mode state but force re-render of calendar to show selection dot/active background
                renderCalendar(currentCalendarYear, currentCalendarMonth);
                renderEvents();
            });
        });
    }

    function updateEventsHeader() {
        const viewTitle = document.getElementById('events-view-title');
        const clearBtn = document.getElementById('btn-clear-day-filter');
        if (!viewTitle) return;

        const isEs = window.location.pathname.includes('/es/');

        if (selectedDate) {
            const formatted = formatFullDate(selectedDate);
            viewTitle.textContent = isEs ? `Actos del ${formatted}` : `Actes del ${formatted}`;
            if (clearBtn) clearBtn.style.display = 'flex';
        } else {
            viewTitle.textContent = isEs ? 'Próximos actos' : 'Pròxims actes';
            if (clearBtn) clearBtn.style.display = 'none';
        }
    }
});
