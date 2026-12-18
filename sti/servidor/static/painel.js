const state = {
      devices: [],
      currentView: 'overview',
      kiosk: false,
      kioskPreviousView: 'overview',
      kioskFullscreen: false,
      tvFilter: 'all',
      tvSort: 'status',
      tvAlerts: [],
      search: '',
      statusFilter: 'all',
      connected: false,
      lastFocus: null,
      organizationFilters: { department: '', room: '', responsible: '' },
      groupBy: '',
      organizationEditor: { ip: null, dirty: false, saving: false, revision: '' },
      chart: null,
      sparkChart: null,
      snapshots: [],
      historyRange: 24,
      logType: 'all',
      paletteIndex: 0,
      paletteItems: [],
      currentDevice: null,
      soundEnabled: false,
      audioCtx: null,
      soundBuffer: null,
      soundName: '',
      soundVolume: 70,
      soundSources: [],
      soundGain: null,
      soundLoading: false,
      previousStatus: {},
      eventLogs: [],
      serverEvents: [],
      logFilter: '',
      firstLoad: true
    };

    const el = {
      navItems: () => document.querySelectorAll('#nav .nav-i'),
      views: () => document.querySelectorAll('.view'),
      searchInput: document.getElementById('searchInput'),
      devicesGrid: document.getElementById('devicesGrid'),
      segmentsGrid: document.getElementById('segmentsGrid'),
      mappingSegmentsGrid: document.getElementById('mappingSegmentsGrid'),
      mapGroups: document.getElementById('mapGroups'),
      historyLogList: document.getElementById('historyLogList'),
      toast: document.getElementById('toast'),
      toasts: document.getElementById('toasts'),
      deviceModalOverlay: document.getElementById('deviceModalOverlay'),
      historyChart: document.getElementById('historyChart'),
      healthCircle: document.getElementById('healthCircle'),
      healthPercent: document.getElementById('healthPercent'),
      healthBadge: document.getElementById('healthBadge'),
      devPanel: document.getElementById('devPanel')
    };

    const icons = {
      search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>`,
      user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21a8 8 0 0 0-16 0"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
      ip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"></path><path d="M4 12h16"></path><path d="M4 17h16"></path></svg>`,
      chip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="7" width="10" height="10" rx="2"></rect><path d="M9 1v3"></path><path d="M15 1v3"></path><path d="M9 20v3"></path><path d="M15 20v3"></path><path d="M20 9h3"></path><path d="M20 14h3"></path><path d="M1 9h3"></path><path d="M1 14h3"></path></svg>`,
      network: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a9 9 0 0 1 12 0"></path><path d="M9 12a5 5 0 0 1 6 0"></path><path d="M12 16h.01"></path></svg>`,
      clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path></svg>`,
      win: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 4.3 10.8 3v8.6H2V4.3Zm10.1-1.5L22 1v10.6H12.1V2.8ZM2 12.5h8.8V21L2 19.7v-7.2Zm10.1 0H22V23l-9.9-1.4v-9.1Z"/></svg>`,
      linux: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c-2.2 0-3.8 1.9-3.8 4.6 0 1.7.6 2.9 1.2 4-.9 1-2.2 2.5-2.2 4.4 0 2.8 2 5 4.8 5s4.8-2.2 4.8-5c0-1.9-1.3-3.4-2.2-4.4.6-1.1 1.2-2.3 1.2-4 0-2.7-1.6-4.6-3.8-4.6Zm-1.7 5.1a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm3.4 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2ZM12 10.8c.9 0 1.7.7 1.7 1.7S12.9 14.2 12 14.2s-1.7-.7-1.7-1.7.8-1.7 1.7-1.7Z"/><path d="M9.1 17.2c.9.6 1.9.9 2.9.9 1 0 2-.3 2.9-.9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
      apple: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.9 12.2c0-2.1 1.7-3.2 1.8-3.2-1-1.5-2.5-1.7-3.1-1.8-1.3-.1-2.5.8-3.2.8-.7 0-1.7-.8-2.9-.8-1.5 0-2.9.9-3.6 2.2-1.6 2.8-.4 6.9 1.1 9 0.7 1 1.6 2.2 2.8 2.2 1.1 0 1.6-.7 3-.7s1.8.7 3 .7c1.2 0 2-1.1 2.7-2.1.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.8-1.1-2.8-4Zm-2.2-6.6c.6-.8 1-1.8.9-2.9-.9.1-2 .6-2.7 1.4-.6.7-1.1 1.8-.9 2.8 1 0 2.1-.5 2.7-1.3Z"/></svg>`,
      android: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="m17.6 9.5 1.9-3.3c.1-.3 0-.6-.3-.8-.3-.1-.6 0-.8.3L16.5 9A10.9 10.9 0 0 0 12 8c-1.6 0-3.1.3-4.5 1L5.6 5.7c-.2-.3-.5-.4-.8-.2-.3.2-.4.5-.2.8l1.9 3.2A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.5ZM8 14.8A1.3 1.3 0 1 1 8 12a1.3 1.3 0 0 1 0 2.7Zm8 0A1.3 1.3 0 1 1 16 12a1.3 1.3 0 0 1 0 2.7Z"/></svg>`,
      unknown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"></path><path d="M12 17h.01"></path></svg>`
    };


function init() {

   bindEvents();
   placeDevPanel('overview');
   initNotifications();
   initAlertSoundControls();
   initSoundSettings();
   initReleaseControls();
   initAppearance();
   initPalette();
   initHistoryRange();
   initLogFilters();
   initQuickLinks();
   initLogout();
   initUsuarioLogado();

    updateClock();

    setInterval(
        updateClock,
        1000
    );

    loadDevices();

    loadHistory();

    loadEvents();
    pollCommands();
    setInterval(pollCommands, 5000);

    setInterval(
        loadDevices,
        5000
    );

    setInterval(
        loadHistory,
        20000
    );

    setInterval(
        loadEvents,
        10000
    );

    const logSearch = document.getElementById('logSearch');
    if (logSearch) logSearch.addEventListener('input', event => {

        state.logFilter = event.target.value
            .trim()
            .toLowerCase();

        renderLogs();

    });

    const logReload = document.getElementById('logReload');
    if (logReload) logReload.addEventListener('click', () => {

        loadEvents();

    });

    renderLogs();
    renderLatest();
    document.body.classList.remove('intro');

}


    function bindEvents() {
      el.navItems().forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.view)));
      el.searchInput.addEventListener('input', e => {
        state.search = e.target.value.toLowerCase();
        renderAll();
      });
      document.getElementById('btnExport').addEventListener('click', exportCSV);
      document.getElementById('btnMobileNav').addEventListener('click', () => toggleMobileNav(!document.getElementById('adminSidebar').classList.contains('is-open')));
      document.getElementById('navBackdrop').addEventListener('click', () => toggleMobileNav(false));
      document.querySelectorAll('[data-status]').forEach(button => {
        button.addEventListener('click', () => setStatusFilter(button.dataset.status));
        if (button.tagName !== 'BUTTON') button.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setStatusFilter(button.dataset.status); }
        });
      });
      document.addEventListener('keydown', handlePremiumKeys);
      document.addEventListener('pointerdown', event => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const button = event.target.closest('.btn,.chip,.nav-i,.tool-btn,.copy-ip-btn');
        if (!button || button.disabled) return;
        const bounds = button.getBoundingClientRect(), size = Math.max(bounds.width, bounds.height) * 2;
        const ripple = document.createElement('span');
        ripple.className = 'rip';
        ripple.setAttribute('aria-hidden', 'true');
        Object.assign(ripple.style, {width:`${size}px`,height:`${size}px`,left:`${event.clientX-bounds.left-size/2}px`,top:`${event.clientY-bounds.top-size/2}px`});
        button.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
      });
      document.getElementById('btnScan').addEventListener('click', scanNetwork);
      document.getElementById('btnRemap').addEventListener('click', remapNetwork);
      document.getElementById('btnTv').addEventListener('click', toggleKiosk);
      document.getElementById('exitTv').addEventListener('click', toggleKiosk);
      document.getElementById('fsBtn')?.addEventListener('click', toggleTvFullscreen);
      document.querySelectorAll('[data-tv-filter]').forEach(button => {
        button.addEventListener('click', () => setTvFilter(button.dataset.tvFilter));
      });
      const tvSort = document.getElementById('tvSortSelect');
      if (tvSort) tvSort.addEventListener('change', () => {
        state.tvSort = tvSort.value || 'status';
        renderDevices();
      });
      document.getElementById('tvNotificationStack').addEventListener('click', event => {
        const button = event.target.closest('[data-tv-alert-close]');
        if (button) removeTvAlert(Number(button.dataset.tvAlertClose));
      });
      document.addEventListener('fullscreenchange', () => {
        syncFullscreenButton();
        if (state.kiosk && state.kioskFullscreen && !document.fullscreenElement) setKioskMode(false);
      });
      document.getElementById('modalClose').addEventListener('click', closeModal);
      const modalFooterClose = document.getElementById('modalFooterClose');
      if (modalFooterClose) modalFooterClose.addEventListener('click', closeModal);
      const btnCopySummary = document.getElementById('btnCopySummary');
      if (btnCopySummary) btnCopySummary.addEventListener('click', copyDeviceSummary);
      el.deviceModalOverlay.addEventListener('click', (e) => { if (e.target === el.deviceModalOverlay) closeModal(); });
      document.getElementById('btnRestart').addEventListener('click', () => sendCommand('restart'));
      document.getElementById('btnShutdown').addEventListener('click', () => sendCommand('shutdown'));
      document.getElementById('btnChat').addEventListener('click', () => sendCommand('msg'));
      document.getElementById('btnCopyModalIp').addEventListener('click', copyModalIp);
      document.querySelectorAll('[data-modal-tab]').forEach(button => {
        button.addEventListener('click', () => setModalTab(button.dataset.modalTab));
      });
      document.getElementById('btnDeviceHistory').addEventListener('click', loadDeviceHistory);
      document.getElementById('btnReconcileIdentity').addEventListener('click', reconcileIdentity);
      document.getElementById('organizationForm').addEventListener('submit', saveOrganization);
      for (const field of DEVICE_PROFILE_FIELDS) {
        document.getElementById(ORGANIZATION_INPUTS[field]).addEventListener('input', () => {
          state.organizationEditor.dirty = true;
          document.getElementById('organizationSaveStatus').textContent = 'Alterações não salvas';
        });
        if (ORGANIZATION_FILTERS[field]) {
          document.getElementById(ORGANIZATION_FILTERS[field]).addEventListener('change', event => {
            state.organizationFilters[field] = event.target.value;
            renderAll();
          });
        }
      }
      document.getElementById('organizationGroupBy').addEventListener('change', event => {
        state.groupBy = ORGANIZATION_FIELDS.includes(event.target.value) ? event.target.value : event.target.value === 'os' ? 'os' : '';
        renderDevices();
      });
      document.getElementById('clearOrganizationFilters').addEventListener('click', () => {
        state.search = '';
        state.statusFilter = 'all';
        syncStatusFilters();
        el.searchInput.value = '';
        state.organizationFilters = { department: '', room: '', responsible: '' };
        state.groupBy = '';
        document.getElementById('organizationGroupBy').value = '';
        updateOrganizationFilters();
        renderAll();
      });
    }

    async function enableAudioContext() {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) throw new Error('Audio não suportado neste navegador.');
      if (!state.audioCtx) state.audioCtx = new AudioContextCtor();
      if (state.audioCtx.state === 'suspended') await state.audioCtx.resume();
      if (state.audioCtx.state !== 'running') throw new Error('Áudio bloqueado pelo navegador.');
    }

    function updateClock() {
      const now = new Date();
      document.getElementById('liveTime').textContent = now.toLocaleTimeString('pt-BR');
      document.getElementById('liveDate').textContent = now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
      const tvTime = document.getElementById('tvLiveTime');
      if (tvTime) {
        tvTime.textContent = now.toLocaleTimeString('pt-BR', {hour12: false});
        tvTime.dateTime = now.toISOString();
        document.getElementById('tvLiveDate').textContent = now.toLocaleDateString('pt-BR', {weekday: 'long', day: '2-digit', month: 'long'});
      }
    }

    function switchView(view) {
      state.currentView = view;
      document.body.dataset.currentView = view;
      el.navItems().forEach(btn => {
        const active = btn.dataset.view === view;
        btn.classList.toggle('active', active);
        if (active) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });
      requestAnimationFrame(() => {
        const current = document.querySelector('#nav .nav-i.active');
        const indicator = document.getElementById('navInd');
        if (current && indicator) indicator.style.transform = `translateY(${current.offsetTop}px)`;
      });
      toggleMobileNav(false);
      el.views().forEach(section => section.classList.remove('on'));
      const actualView = ['116','117','118','119'].includes(view) ? 'seg' : view;
      const section = document.getElementById(`view-${actualView}`);
      if (section) section.classList.add('on');
      placeDevPanel(view);
      updateSegHeader(view);
      updateFilterPill();
      renderAll();
      if (view === 'updates') loadReleases();
      const viewNames = {overview:'Visão Geral','116':'Faixa IP 116','117':'Faixa IP 117','118':'Faixa IP 118','119':'Rede Servidor 119',mapping:'Mapeamento',rooms:'Mapa por sala',history:'Histórico de Log',updates:'Atualizações'};
      addEventLog('info', 'Navegação do painel', `A visualização foi alterada para ${viewNames[view] || view}.`, new Date());
    }

    function placeDevPanel(view) {
      const panel = el.devPanel;
      if (!panel) return;
      if (state.kiosk) {
        const tvSlot = document.getElementById('tvGridSlot');
        if (tvSlot && panel.parentElement !== tvSlot) tvSlot.appendChild(panel);
        panel.hidden = false;
        return;
      }
      const isSegment = ['116','117','118','119'].includes(view);
      if (view === 'overview') {
        const slot = document.getElementById('slot-overview');
        if (slot && panel.parentElement !== slot) slot.appendChild(panel);
        panel.hidden = false;
      } else if (isSegment) {
        const slot = document.getElementById('slot-seg');
        if (slot && panel.parentElement !== slot) slot.appendChild(panel);
        panel.hidden = false;
      } else {
        panel.hidden = true;
      }
    }

    function updateSegHeader(view) {
      if (!['116','117','118','119'].includes(view)) return;
      const devices = state.devices.filter(device => String(device.ip || '').startsWith(`10.2.${view}.`));
      const online = devices.filter(device => device.online).length;
      const attention = devices.filter(device => device.online && Number(device.latency || 0) > 100).length;
      const title = document.getElementById('segTitle');
      const description = document.getElementById('segDescription');
      const chips = document.getElementById('segChips');
      if (title) title.textContent = view === '119' ? 'Servidores · 10.2.119.x' : `Faixa 10.2.${view}.x`;
      if (description) description.textContent = `${devices.length} dispositivos · ${online} online · ${devices.length - online} offline`;
      if (chips) chips.innerHTML = `<span class="pill"><span class="dot"></span>${online} online</span><span class="pill bad"><span class="dot"></span>${devices.length - online} offline</span>${attention ? `<span class="pill warn"><span class="dot"></span>${attention} atenção</span>` : ''}`;
    }

    function updateFilterPill() {
      const pill = document.getElementById('filterPill');
      if (!pill) return;
      const labels = {
        overview: 'Todos os dispositivos',
        '116': 'Faixa 10.2.116.x',
        '117': 'Faixa 10.2.117.x',
        '118': 'Faixa 10.2.118.x',
        '119': 'Rede Servidor 10.2.119.x',
        mapping: 'Visualização por rede',
        rooms: 'Mapa por sala',
        history: 'Eventos e logs',
        updates: 'Versões e releases'
      };
      pill.textContent = labels[state.currentView] || 'Todos os dispositivos';
    }

    async function loadDevices() {
      try {
        const response = await checkedFetch('/api/devices');
        const data = await response.json();
        const devices = Array.isArray(data.devices) ? data.devices : [];
        updateSyncStatus(true);
        updateScanState(data.scan || {});
        processStatusChanges(devices);
        state.devices = devices;
        if (state.currentView === 'updates') renderReleaseDevices();
        const conflicts = Array.isArray(data.identity_conflicts) ? data.identity_conflicts : [];
        const banner = document.getElementById('identityConflictBanner');
        banner.hidden = !conflicts.length;
        banner.textContent = conflicts.map(item => `${item.ip}: ${item.description}`).join(' • ');
        updateOrganizationFilters();
        if (state.currentDevice && el.deviceModalOverlay.classList.contains('active')) {
          openModal(deviceKey(state.currentDevice), true);
        }
        const summary = data.summary || buildSummary(devices);
        updateSummary(summary);
        renderAll();
        if (state.firstLoad) {
          addEventLog('success', 'Painel carregado', `Inventário inicial com ${devices.length} dispositivos.`, new Date());
          state.firstLoad = false;
        }
      } catch (err) {
        console.error(err);
        updateSyncStatus(false);
        addEventLog('error', 'Falha ao carregar dispositivos', 'Não foi possível consultar /api/devices.', new Date());
        renderAll();
      }
    }

    async function loadHistory() {
      try {
        const response = await checkedFetch('/api/history');
        const data = await response.json();
        const snapshots = Array.isArray(data.snapshots) ? data.snapshots : [];
        renderHistoryChart(snapshots);
        mergeSnapshotLogs(snapshots);
      } catch (err) {
        console.error(err);
        addEventLog('warning', 'Histórico indisponível', 'Não foi possível consultar /api/history.', new Date());
      }
    }


/* ==========================================
   STI - HISTÓRICO PERSISTENTE
   ========================================== */

async function loadEvents() {

    try {

        const response = await checkedFetch(
            '/api/events?limit=300',
            {
                credentials: 'same-origin'
            }
        );

        if (!response.ok) {

            throw new Error(
                `Erro HTTP ${response.status}`
            );

        }

        const data = await response.json();

        if (!Array.isArray(data.events)) {

            throw new Error(
                'Formato de eventos inválido'
            );

        }

        state.serverEvents = data.events.map(event => {

            const status = String(
                event.status || ''
            ).toLowerCase();

            let type = 'info';

            if ([
                'offline',
                'erro',
                'error',
                'falha'
            ].includes(status)) {

                type = 'error';

            } else if ([
                'online',
                'entregue',
                'login',
                'sucesso'
            ].includes(status)) {

                type = 'success';

            } else if ([
                'pendente',
                'solicitado',
                'warning'
            ].includes(status)) {

                type = 'warning';

            }

            return {

                type: type,

                title:
                    `${event.category || 'Sistema'} · ${event.status || 'Evento'}`,

                text:
                    `${event.name || event.ip || 'STI'} — ${event.description || ''}`,

                date: new Date(event.timestamp),

                signature:
                    `server-${event.timestamp}-${event.category}-${event.ip}-${event.status}-${event.description}`,

                persisted: true

            };

        });

        renderLogs();

    } catch (error) {

        console.error(
            'Erro ao carregar histórico:',
            error
        );

        if (!state.serverEvents.length) {

            el.historyLogList.innerHTML = `
                <div class="empty-state">
                    Não foi possível carregar os
                    registros do servidor.
                    Verifique a API /api/events.
                </div>
            `;

        }

    }

}


/* ==========================================
   RENDERIZAR HISTÓRICO DE LOGS
   ========================================== */

function renderLogs() {

    const combined = [
        ...state.serverEvents,
        ...state.eventLogs
    ];

    const filtered = combined.filter(log => {

        if (state.logType && state.logType !== 'all' && log.type !== state.logType) {
            return false;
        }

        if (!state.logFilter) {
            return true;
        }

        const search = `
            ${log.title}
            ${log.text}
        `.toLowerCase();

        return search.includes(
            state.logFilter
        );

    });

    filtered.sort((a, b) => {

        return (
            new Date(b.date) -
            new Date(a.date)
        );

    });

    const logs = filtered.slice(0, 300);

    if (!logs.length) {

        el.historyLogList.innerHTML = `
            <div class="empty-state">
                Nenhum evento encontrado.
            </div>
        `;

        renderLatest();

        return;

    }

    el.historyLogList.innerHTML = logs.map(log => {

        const date = new Date(log.date);

        const dateText = Number.isNaN(
            date.getTime()
        )
            ? 'Data indisponível'
            : date.toLocaleString('pt-BR');

        let icon = uiIcon('report');

        if (log.type === 'error') {
            icon = uiIcon('alert');
        }

        if (log.type === 'success') {
            icon = uiIcon('check');
        }

        if (log.type === 'warning') {
            icon = uiIcon('alert');
        }

        const origem = log.persisted
            ? 'Salvo no servidor'
            : 'Evento desta sessão';

        return `
            <article class="log-item">

                <div class="log-icon">
                    ${icon}
                </div>

                <div>

                    <div class="log-title">
                        ${escapeHtml(log.title)}
                    </div>

                    <div class="log-meta">
                        ${escapeHtml(dateText)}
                        • ${origem}
                    </div>

                    <div class="log-text">
                        ${escapeHtml(log.text)}
                    </div>

                </div>

            </article>
        `;

    }).join('');

    renderLatest();

}


    function buildSummary(devices) {
      const online = devices.filter(d => d.online).length;
      const offline = devices.length - online;
      return { total: devices.length, online, offline };
    }

    function updateSummary(summary) {
      const highLatency = state.devices.filter(d => d.online && Number(d.latency || 0) > 100).length;
      const avgLatency = calcAvgLatency(state.devices);
      const agentsOnline = state.devices.filter(d => d.agent_online).length;
      const recentAlerts = (state.notifications || []).filter(item => !item.recovered).length;

      animateMetric('metricTotal', summary.total || 0);
      animateMetric('metricOnline', summary.online || 0);
      animateMetric('metricOffline', summary.offline || 0);
      animateMetric('metricLatency', avgLatency, ' ms');
      setText('sideOnline', summary.online || 0);
      setText('sideOffline', summary.offline || 0);
      setText('sideHighLatency', highLatency);
      setText('monitorUpdatedAt', new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit', second: '2-digit'}));
      setText('overviewSubtitle', `${summary.total || 0} dispositivos · ${agentsOnline} com agente · ${recentAlerts} alertas recentes`);
      setText('tvOnlineCount', summary.online || 0);
      setText('tvOfflineCount', summary.offline || 0);
      setText('tvLatencyCount', highLatency);
      setText('statTotal', summary.total || state.devices.length || 0);
      setText('statOnline', summary.online || 0);
      setText('statWarning', highLatency);
      setText('statOffline', summary.offline || 0);
      const totalDevices = Math.max(summary.total || state.devices.length || 0, 1);
      setText('tvPct', `${Math.round(((summary.online || 0) / totalDevices) * 100)}%`);
      updateHealth(summary, highLatency);
    }

    function updateHealth(summary, highLatency) {
      const total = Math.max(summary.total || state.devices.length || 0, 1);
      const onlinePct = Math.round(((summary.online || 0) / total) * 100);
      const offlinePct = Math.round(((summary.offline || 0) / total) * 100);
      const latencyPct = Math.round((highLatency / total) * 100);

      setText('healthPercent', `${onlinePct}%`);
      setText('hState', onlinePct >= 90 ? 'Rede saudável' : onlinePct >= 70 ? 'Atenção moderada' : 'Rede crítica');
      setText('healthOnlineText', `${summary.online || 0} · ${onlinePct}%`);
      setText('healthOfflineText', `${summary.offline || 0} · ${offlinePct}%`);
      setText('healthLatencyText', `${highLatency} · ${latencyPct}%`);
      setText('hCount', `${summary.total || state.devices.length || 0} dispositivos`);
      setText('hOn', summary.online || 0);
      setText('hOff', summary.offline || 0);
      setText('hAtt', highLatency);
      const onlineBar = document.getElementById('healthOnlineBar');
      const offlineBar = document.getElementById('healthOfflineBar');
      const latencyBar = document.getElementById('healthLatencyBar');
      if (onlineBar) onlineBar.style.width = `${onlinePct}%`;
      if (offlineBar) offlineBar.style.width = `${offlinePct}%`;
      if (latencyBar) latencyBar.style.width = `${latencyPct}%`;
      const healthArc = document.getElementById('ringFg');
      if (healthArc) {
        const circumference = 490;
        healthArc.style.strokeDasharray = String(circumference);
        healthArc.style.strokeDashoffset = String(circumference * (1 - onlinePct / 100));
      }
      const tvLatency = calcAvgLatency(state.devices);
      const tvScore = Math.max(0, Math.min(100, Math.round((onlinePct * 0.8) + (tvLatency == null ? 0 : tvLatency < 30 ? 20 : tvLatency < 60 ? 10 : 0))));
      setText('healthValue', `${tvScore}%`);
      const tvRing = document.getElementById('healthRingFg');
      if (tvRing) {
        const circumference = 2 * Math.PI * 15;
        tvRing.style.strokeDasharray = String(circumference);
        tvRing.style.strokeDashoffset = String(circumference * (1 - tvScore / 100));
        tvRing.style.stroke = tvScore >= 80 ? 'var(--ok)' : tvScore >= 50 ? 'var(--warn)' : 'var(--bad)';
      }
      const ring = el.healthCircle;
      if (ring) ring.classList.toggle('bad', onlinePct < 70);
      if (ring) ring.classList.toggle('warn', onlinePct >= 70 && onlinePct < 90);

      if (el.healthBadge) {
        let badgeClass = 'pill';
        let badgeText = 'Estável';
        if (offlinePct >= 30) { badgeClass = 'pill bad'; badgeText = 'Crítica'; }
        else if (latencyPct >= 20 || offlinePct >= 10) { badgeClass = 'pill warn'; badgeText = 'Atenção'; }
        el.healthBadge.className = badgeClass;
        el.healthBadge.innerHTML = `<span class="dot"></span>${badgeText}`;
      }
      drawHealthStrip();
    }

    function setText(id, value) {
      const node = document.getElementById(id);
      if (node) node.textContent = value;
    }

    function calcAvgLatency(devices) {
      const latencies = devices.filter(d => d.online && d.latency != null && d.latency !== '' && Number.isFinite(Number(d.latency)) && Number(d.latency) >= 0).map(d => Number(d.latency));
      if (!latencies.length) return null;
      return Math.round(latencies.reduce((sum, val) => sum + val, 0) / latencies.length);
    }

    function renderAll() {
      renderSegments();
      renderDevices();
      if (state.currentView === 'mapping') renderMapping();
      if (state.currentView === 'rooms') renderRoomMap();
      if (['116','117','118','119'].includes(state.currentView)) updateSegHeader(state.currentView);
      renderLogs();
    }

    function renderRoomMap() {
      const container = document.getElementById('roomMapGrid');
      const summary = document.getElementById('roomMapSummary');
      if (!container || !summary) return;
      const rooms = new Map();
      for (const device of state.devices) {
        const room = String(device.organization?.room || '').trim() || 'Sala não informada';
        if (!rooms.has(room)) rooms.set(room, []);
        rooms.get(room).push(device);
      }
      const ordered = [...rooms.entries()].sort((a,b) => a[0].localeCompare(b[0], 'pt-BR', {numeric:true}));
      const online = state.devices.filter(device => device.online).length;
      const salasLabel = `${ordered.length} ${ordered.length === 1 ? 'sala' : 'salas'}`;
      const devicesLabel = `${state.devices.length} ${state.devices.length === 1 ? 'dispositivo' : 'dispositivos'}`;
      summary.textContent = `${salasLabel} · ${devicesLabel} · ${online} online`;
      if (!ordered.length) {
        container.innerHTML = '<div class="room-map-empty"><strong>Nenhum dispositivo no inventário</strong><span>Os equipamentos aparecerão aqui quando forem mapeados.</span></div>';
        return;
      }
      container.innerHTML = ordered.map(([room, devices], index) => {
        const active = devices.filter(device => device.online).length;
        const attention = devices.filter(device => device.online && Number(device.latency || 0) > 100).length;
        const offline = devices.length - active;
        const department = [...new Set(devices.map(device => device.organization?.department).filter(Boolean))];
        const cards = devices.map(device => {
          const status = !device.online ? 'offline' : Number(device.latency || 0) > 100 ? 'attention' : '';
          const os = getDevicePlatform(device);
          const name = getDeviceIdentity(device).name;
          const key = escapeHtml(deviceKey(device));
          return `<button type="button" class="cell ${status}" data-room-device="${key}" title="${escapeHtml(`${name} · ${device.ip || 'sem IP'}${status === 'offline' ? ' · offline' : status === 'attention' ? ` · ${device.latency} ms` : ''}`)}" aria-label="${escapeHtml(name)}">${os.icon}</button>`;
        }).join('');
        const pct = devices.length ? Math.round((active / devices.length) * 100) : 0;
        return `<article class="room in ${offline ? 'has-off' : attention ? 'has-att' : ''}" style="--i:${index}">
          <button type="button" class="room-h" data-room-filter="${escapeHtml(room)}" title="Filtrar dispositivos de ${escapeHtml(room)}">
            <b>${escapeHtml(room)}</b><em>${active}/${devices.length} online</em>
            <span>${escapeHtml(department.join(' · ') || 'Setor não informado')}</span>
          </button>
          <div class="chipgrid">${cards}</div>
          <div class="rfoot"><div class="stk"><i style="flex:${active || 0};background:var(--ok)"></i><i style="flex:${attention || 0};background:var(--warn)"></i><i style="flex:${offline || 0};background:var(--bad)"></i></div><small>${pct}%</small></div>
        </article>`;
      }).join('');
      container.querySelectorAll('[data-room-device]').forEach(button => {
        button.addEventListener('click', () => openModal(button.dataset.roomDevice));
      });
      container.querySelectorAll('[data-room-filter]').forEach(button => {
        button.addEventListener('click', () => {
          state.organizationFilters.room = button.dataset.roomFilter === 'Sala não informada' ? 'unassigned' : `value:${button.dataset.roomFilter}`;
          updateOrganizationFilters();
          switchView('overview');
        });
      });
    }

    function getFilteredDevices() {
      if (state.kiosk) return [...state.devices].sort((a, b) => statusRank(a) - statusRank(b) || String(a.ip).localeCompare(String(b.ip), undefined, {numeric: true}));
      let devices = state.devices.filter(device => matchesStatus(device, state.statusFilter));
      if (['116','117','118','119'].includes(state.currentView)) {
        devices = devices.filter(d => String(d.ip || '').startsWith(`10.2.${state.currentView}.`));
      }
      devices = devices.filter(device => ORGANIZATION_FIELDS.every(field =>
        matchesOrganizationFilter(device.organization?.[field], state.organizationFilters[field])
      ));
      if (state.search) {
        devices = devices.filter(d => {
          const searchable = `${getDevicePlatform(d).name} ${d.organization?.display_name || ''} ${d.name || ''} ${d.ip || ''} ${d.user || ''} ${d.os || ''} ${d.device_id || ''} ${d.agent_id || ''} ${d.serial_number || ''} ${d.manufacturer || ''} ${d.model || ''} ${(d.mac_addresses || []).join(' ')} ${ORGANIZATION_FIELDS.map(field => d.organization?.[field] || '').join(' ')}`;
          return normalizeSearch(searchable).includes(normalizeSearch(state.search));
        });
      }
      devices.sort((a, b) => statusRank(a) - statusRank(b) || String(a.ip).localeCompare(String(b.ip), undefined, { numeric: true }));
      return devices;
    }

    function statusRank(d) {
      if (!d.online) return 2;
      if (Number(d.latency || 0) > 100) return 1;
      return 0;
    }

    function tvStatusRank(device) {
      const status = getStatus(device).cls;
      if (status === 'warning') return 0;
      if (status === 'offline') return 1;
      return 2;
    }

    function getTvDevices() {
      const allowed = ['all', 'online', 'warning', 'offline'];
      const filter = allowed.includes(state.tvFilter) ? state.tvFilter : 'all';
      const devices = filter === 'all'
        ? state.devices.slice()
        : state.devices.filter(device => getStatus(device).cls === filter);
      const metricValue = (device, key) => {
        const metric = getDeviceMetrics(device).find(item => item.key === key);
        return metric && metric.value != null ? Number(metric.value) : -1;
      };
      const nameOf = device => getDeviceIdentity(device).name;
      const deptOf = device => String(device.organization?.department || '');
      const byIp = (a, b) => String(a.ip || '').localeCompare(String(b.ip || ''), undefined, {numeric: true});
      const byName = (a, b) => nameOf(a).localeCompare(nameOf(b), 'pt-BR', {numeric: true});
      const sort = ['status', 'hostname', 'cpu', 'ram', 'disk', 'dept'].includes(state.tvSort) ? state.tvSort : 'status';
      devices.sort((a, b) => {
        if (sort === 'hostname') return byName(a, b) || byIp(a, b);
        if (sort === 'dept') return deptOf(a).localeCompare(deptOf(b), 'pt-BR', {numeric: true}) || byName(a, b);
        if (sort === 'cpu' || sort === 'ram' || sort === 'disk') {
          return metricValue(b, sort) - metricValue(a, sort) || tvStatusRank(a) - tvStatusRank(b) || byName(a, b);
        }
        return tvStatusRank(a) - tvStatusRank(b) || byName(a, b) || byIp(a, b);
      });
      return devices;
    }

    function syncTvFilterButtons() {
      const filter = ['all', 'online', 'warning', 'offline'].includes(state.tvFilter) ? state.tvFilter : 'all';
      document.querySelectorAll('[data-tv-filter]').forEach(button => {
        const active = button.dataset.tvFilter === filter;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      const select = document.getElementById('tvSortSelect');
      if (select) select.value = state.tvSort;
    }

    function setTvFilter(filter) {
      state.tvFilter = ['all', 'online', 'warning', 'offline'].includes(filter) ? filter : 'all';
      syncTvFilterButtons();
      renderDevices();
    }

    function getOSInfo(osString = '') {
      const os = String(osString);
      if (/windows/i.test(os)) return { cls: 'os-win', name: 'Windows', icon: icons.win };
      if (/android/i.test(os)) return { cls: 'os-android', name: 'Android', icon: icons.android };
      if (/\bios\b|\bipados\b|iphone|ipad/i.test(os)) return { cls: 'os-ios', name: 'iOS', icon: icons.apple };
      if (/\blinux\b|\bubuntu\b|\bdebian\b|\bfedora\b/i.test(os)) return { cls: 'os-linux', name: 'Linux', icon: icons.linux };
      if (/\bapple\b|\bmacos\b|mac os|macbook|\bimac\b|\bdarwin\b/i.test(os)) return { cls: 'os-apple', name: 'macOS', icon: icons.apple };
      if (/^(c[âa]mera|ip ?cam|camera)\b/i.test(os.trim())) return { cls: 'os-camera', name: 'Câmera', icon: uiIcon('camera') };
      if (/^(roteador|router|gateway)\b/i.test(os.trim())) return { cls: 'os-router', name: 'Roteador', icon: uiIcon('router') };
      if (/^(telefone|phone|voip|smartphone)\b/i.test(os.trim())) return { cls: 'os-phone', name: 'Telefone', icon: uiIcon('phone') };
      if (os === 'Impressora') return { cls: 'os-printer', name: os, icon: uiIcon('printer') };
      if (os === 'Equipamento de rede') return { cls: 'os-network', name: os, icon: uiIcon('network') };
      if (os === 'Outro') return { cls: 'os-other', name: os, icon: uiIcon('monitor') };
      return { cls: 'os-unk', name: 'Não identificado', icon: uiIcon('network') };
    }

    function getDevicePlatform(device) {
      const reported = getOSInfo(device.os);
      if (reported.cls !== 'os-unk') {
        const agent = device.identification_source === 'agent' || device.agent_version || device.agent_online;
        return {...reported, detail: device.os, source: agent ? 'agent' : 'inventory', label: agent ? 'Informado pelo agente' : 'Informado no inventário'};
      }
      const manual = getOSInfo(device.organization?.platform);
      if (manual.cls !== 'os-unk') return {...manual, detail: manual.name, source: 'manual', label: 'Cadastrado por você'};
      // Somente palavras explícitas do nome de rede; fabricante, IP e ping não comprovam o sistema.
      const name = String(device.name || '').split('.')[0];
      const hints = [
        [/\b(?:iphone|ipad)(?:\b|[-_])/i, 'iOS'], [/\bandroid(?:\b|[-_])/i, 'Android'],
        [/\b(?:cam|camera|câmera|ipcam)(?:\b|[-_])/i, 'Câmera'],
        [/\b(?:router|roteador|gateway)(?:\b|[-_])/i, 'Roteador'],
        [/\b(?:phone|telefone|voip)(?:\b|[-_])/i, 'Telefone'],
        [/\b(?:macbook|imac|mac-mini)(?:\b|[-_])/i, 'macOS'],
        [/\b(?:ubuntu|debian|fedora|linux)(?:\b|[-_])/i, 'Linux'],
        [/\b(?:windows|win10|win11)(?:\b|[-_])/i, 'Windows']
      ];
      const hint = hints.find(([pattern]) => pattern.test(name));
      if (hint) return {...getOSInfo(hint[1]), detail: hint[1] + ' · provável', source: 'dns', label: 'Provável pelo nome · confirme'};
      return {...reported, detail: 'Sistema não identificado', source: 'unknown', label: 'Cadastre o sistema nos detalhes'};
    }

    function renderDevices() {
      const devices = state.kiosk ? getTvDevices() : getFilteredDevices();
      const count = document.getElementById('organizationResultCount');
      if (count) count.textContent = `${devices.length} de ${state.devices.length} dispositivos • indicadores gerais consideram toda a rede`;
      const tvEmpty = document.getElementById('tvEmpty');
      if (!devices.length) {
        el.devicesGrid.innerHTML = state.kiosk ? '' : `<div class="empty-state">Nenhum dispositivo encontrado para esse filtro.</div>`;
        if (tvEmpty) tvEmpty.hidden = !state.kiosk;
        return;
      }
      if (tvEmpty) tvEmpty.hidden = true;
      const groupBy = state.kiosk ? '' : state.groupBy;
      el.devicesGrid.innerHTML = groupDevices(devices, groupBy).map(group =>
        `${groupBy ? `<h3 class="device-group-heading">${escapeHtml(group.label)}<span>${group.devices.length} máquinas</span></h3>` : ''}${group.devices.map(createDeviceCard).join('')}`
      ).join('');
      el.devicesGrid.querySelectorAll('.pc-card').forEach(card => {
        card.addEventListener('click', () => openModal(card.dataset.reference));
        card.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openModal(card.dataset.reference); }
        });
      });
    }

    function getInternetInfo(device) {
      const report = device.internet || {};
      const date = new Date(report.checked_at || '');
      const checked = Number.isFinite(date.getTime()) ? date.toLocaleString('pt-BR') : 'Nenhum teste recebido';
      const fresh = device.agent_online && typeof report.age_seconds === 'number' && report.age_seconds >= 0 && report.age_seconds <= 180;
      const status = fresh && ['available', 'limited', 'unavailable'].includes(report.status) ? report.status : 'unknown';
      const labels = {available: 'Com internet', limited: 'Acesso limitado', unavailable: 'Sem acesso confirmado', unknown: 'Não verificado'};
      const checks = `Ping externo: ${report.ping === true ? 'respondeu' : report.ping === false ? 'sem resposta' : 'não verificado'} · Navegação: ${report.http === true ? 'confirmada' : report.http === false ? 'não confirmada' : 'não verificada'}`;
      const detail = status === 'unknown'
        ? (report.checked_at ? 'Sem teste recente; o resultado anterior não confirma o acesso atual.' : 'Aguardando agente 3.5.1 ou superior e o primeiro teste.')
        : status === 'limited' ? 'O ping externo respondeu, mas a navegação não foi confirmada.'
        : status === 'unavailable' ? 'Os testes externos falharam. Pode haver bloqueio ou indisponibilidade.'
        : 'A máquina recebeu a resposta de navegação esperada.';
      return {status, label: labels[status], checked, checks, detail,
        time: Number.isFinite(date.getTime()) ? date.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}) : '—'};
    }

    function getDeviceMetrics(device) {
      const hw = device.agent_online ? (device.hw || {}) : {};
      const finite = value => value != null && value !== '' && Number.isFinite(Number(value));
      const cpu = device.agent_online ? clampNumber(hw.cpu) : null;
      const ramTotal = finite(hw.ram_total) ? Number(hw.ram_total) : null;
      const ramFree = finite(hw.ram_free) ? Number(hw.ram_free) : null;
      const ram = ramTotal && ramFree != null ? Math.round(Math.max(ramTotal - ramFree, 0) / ramTotal * 100) : null;
      const diskTotal = finite(hw.disk_total) ? Number(hw.disk_total) : null;
      const diskFree = finite(hw.disk_free) ? Number(hw.disk_free) : null;
      const disk = diskTotal && diskFree != null ? Math.round(Math.max(diskTotal - diskFree, 0) / diskTotal * 100) : null;
      const level = value => value == null ? 'missing' : value >= 90 ? 'crit' : value >= 75 ? 'warn' : 'ok';
      return [
        {key:'cpu', label:'CPU', icon:'cpu', value:cpu, level:level(cpu), detail:cpu == null ? 'Aguardando agente' : `Processador em ${cpu}%`},
        {key:'ram', label:'RAM', icon:'memory', value:ram, level:level(ram), detail:ram == null ? 'Aguardando agente' : `${(ramTotal - ramFree).toFixed(1)} / ${ramTotal} GB em uso`},
        {key:'disk', label:'Disco', icon:'disk', value:disk, level:level(disk), detail:disk == null ? 'Aguardando agente' : `${diskFree} GB livres de ${diskTotal} GB`}
      ];
    }

    function getDeviceAlerts(device) {
      const labels = getDeviceMetrics(device)
        .filter(metric => metric.level === 'crit')
        .map(metric => `${metric.label} ${metric.value}%`);
      if (!labels.length) return null;
      return {label: labels.length === 1 ? `Crítico · ${labels[0]}` : `Crítico · ${labels[0]} +${labels.length - 1}`, title: `Recurso acima de 90%: ${labels.join(' · ')}`};
    }

    function hashHue(value) {
      let hue = 0;
      for (const char of String(value || '')) hue = (hue * 31 + char.charCodeAt(0)) % 360;
      return hue;
    }

    function renderDeviceMetrics(device) {
      const metrics = getDeviceMetrics(device).map(metric => {
        const title = `${metric.label}: ${metric.detail}`;
        const value = metric.value == null ? '—' : `${metric.value}%`;
        const width = metric.value == null ? 0 : Math.max(0, Math.min(100, Number(metric.value) || 0));
        return `<div class="metric metric-${metric.level}" data-metric="${metric.key}" title="${escapeHtml(title)}">
          <span class="metric-label">${escapeHtml(metric.label)}</span>
          <strong>${value}</strong>
          <span class="metric-bar" aria-hidden="true"><i style="width:${width}%"></i></span>
        </div>`;
      }).join('');
      return `<div class="pc-metrics" aria-label="Recursos informados pelo agente">${metrics}</div>`;
    }

    function createDeviceCard(device) {
      const os = getDevicePlatform(device);
      const status = getStatus(device);
      const identity = getDeviceIdentity(device);
      const alerts = getDeviceAlerts(device);
      const dept = device.organization?.department || 'Não informado';
      const room = device.organization?.room || 'Não informado';
      const responsible = device.organization?.responsible || 'Não informado';
      const latencyCls = identity.latencyClass === 'good' ? 'good' : identity.latencyClass === 'warn' ? 'warn' : identity.latencyClass === 'offline' ? 'offline' : 'missing';
      const version = device.agent_version ? `v${device.agent_version}` : '';
      const ipLabel = `${device.ip || 'IP não informado'}${device.address_active === false ? ' · último IP' : ''}`;
      const platformTitle = `${os.name} · ${os.label} · ${identity.sourceLabel}`;
      const locationTitle = `Setor: ${dept} · Sala: ${room} · Responsável: ${responsible}`;
      return `
        <article class="pc-card ${status.cls}${alerts ? ' has-crit' : ''}" data-status="${status.cls}" data-ip="${escapeHtml(device.ip)}" data-reference="${escapeHtml(deviceKey(device))}" tabindex="0" role="button" aria-haspopup="dialog" aria-label="Gerenciar ${escapeHtml(identity.name)}" style="--dept-hue:${hashHue(dept)}">
          <div class="pc-top">
            <span class="status-dot ${status.cls}" aria-hidden="true"></span>
            <span class="device-icon ${os.cls}" title="${escapeHtml(platformTitle)}" aria-hidden="true">${os.icon}</span>
            <span class="pc-host" title="${escapeHtml(identity.name)}">${escapeHtml(identity.name)}</span>
            ${alerts ? `<span class="crit-badge" title="${escapeHtml(alerts.label)}" aria-label="Recurso crítico">!</span>` : ''}
            ${version ? `<span class="pc-ver" title="Versão do agente">${escapeHtml(version)}</span>` : ''}
          </div>
          <div class="pc-meta">
            <div class="row"><span class="label">IP</span><span class="value mono">${escapeHtml(ipLabel)}</span></div>
            <div class="row"><span class="label">Usuário</span><span class="value" title="${escapeHtml(identity.user)}">${escapeHtml(identity.user)}</span></div>
            <div class="row"><span class="label">Setor</span><span class="dept-tag" title="${escapeHtml(locationTitle)}">${escapeHtml(dept)}</span></div>
            <div class="row"><span class="label">Internet</span><span class="value pc-net">${renderInternetIndicator(device)}</span></div>
          </div>
          ${renderDeviceMetrics(device)}
          <footer class="pc-foot">
            <span class="pc-seen"><b class="status-text ${status.cls}">${escapeHtml(status.text)}</b> · ${escapeHtml(timeAgo(device.seconds_ago))}</span>
            <span class="lat ${latencyCls}" title="Latência: ${escapeHtml(identity.latency)}">${escapeHtml(identity.latency)}</span>
            <span class="pc-more">Detalhes <svg class="ic" aria-hidden="true"><use href="/static/icons/sti.svg#arrow"></use></svg></span>
          </footer>
        </article>
      `;
    }

    function renderInternetIndicator(device) {
      const internet = getInternetInfo(device);
      return `<span class="device-internet ${internet.status}" title="${escapeHtml(`${internet.detail} ${internet.checks}. Último teste: ${internet.checked}`)}">
        ${uiIcon('globe')}<span>${escapeHtml(internet.label)}</span><small>${escapeHtml(internet.time)}</small></span>`;
    }

    function timeAgo(seconds) {
      if (seconds == null || !Number.isFinite(Number(seconds))) return 'Sem registro recente';
      const value = Math.max(0, Number(seconds));
      if (value < 60) return 'Visto agora';
      if (value < 3600) return `Visto há ${Math.floor(value / 60)} min`;
      if (value < 86400) return `Visto há ${Math.floor(value / 3600)} h`;
      return `Visto há ${Math.floor(value / 86400)} dias`;
    }

    function getDeviceIdentity(device) {
      const provisional = !device.name || device.name === device.ip || /^host-\d+$/i.test(device.name);
      const source = device.identification_source || (device.agent_version || device.agent_online ? 'agent' : provisional ? 'network' : 'dns');
      const placeholder = !device.name || device.name === device.ip || (source !== 'agent' && provisional);
      const known = value => Boolean(value && !/^(desconhecido|não informado|unknown|none|n\/a)$/i.test(String(value).trim()));
      const platform = getDevicePlatform(device);
      const osKnown = platform.source !== 'unknown';
      const userKnown = known(device.user);
      const latencyKnown = device.latency != null && device.latency !== '' && Number.isFinite(Number(device.latency)) && Number(device.latency) >= 0;
      return {
        source, osKnown, userKnown,
        name: device.organization?.display_name || (placeholder ? 'Dispositivo sem nome' : device.name),
        sourceLabel: device.organization?.display_name ? 'Nome cadastrado por você' : source === 'agent' ? 'Identificado pelo agente' : source === 'dns' ? 'Nome da rede · DNS' : source === 'saved' ? 'Nome salvo no inventário' : 'Identificação pendente',
        os: platform.detail,
        user: userKnown ? device.user : device.agent_online ? 'Nenhuma sessão informada' : 'Aguardando agente',
        agent: device.agent_online ? 'Conectado' : source === 'agent' ? 'Sem comunicação' : 'Não identificado',
        latency: !device.online ? 'Sem resposta' : latencyKnown ? `${Number(device.latency).toLocaleString('pt-BR', {maximumFractionDigits: 1})} ms` : 'Não medida',
        latencyClass: !device.online ? 'offline' : !latencyKnown ? 'data-missing' : Number(device.latency) > 100 ? 'warn' : 'good',
        notice: device.agent_online ? 'Agente conectado. Sistema, usuário e recursos foram informados pela máquina.' : source === 'agent'
          ? 'O agente não enviou dados recentes. Sistema e usuário abaixo são do último envio; os recursos atuais estão indisponíveis.'
          : 'Equipamento detectado na rede. O IP e o ping não revelam o sistema operacional. Cadastre nome e sistema abaixo; sugestões pelo DNS são prováveis. Usuário e recursos precisam de um agente compatível.'
      };
    }

    function getStatus(device) {
      if (!device.online) return { cls: 'offline', label: 'OFF', text: 'Offline' };
      if (Number(device.latency || 0) > 100) return { cls: 'warning', label: 'LAT', text: 'Alta latência' };
      return { cls: 'online', label: 'ON', text: 'Online' };
    }

    function getLatencyQuality(device, identity) {
      if (!device.online) return { levels: 0, cls: '', label: 'Offline' };
      if (identity.latencyClass === 'data-missing' || identity.latencyClass === 'offline') return { levels: 0, cls: '', label: 'Não medida' };
      const latency = Number(device.latency);
      const levels = latency < 15 ? 5 : latency < 30 ? 4 : latency < 60 ? 3 : latency < 100 ? 2 : 1;
      const cls = levels >= 4 ? 'on' : levels >= 2 ? 'warn' : 'crit';
      const label = latency < 15 ? 'Excelente' : latency < 30 ? 'Boa' : latency < 60 ? 'Regular' : latency < 100 ? 'Instável' : 'Ruim';
      return { levels, cls, label };
    }

    function renderSegments() {
      const segments = ['116','117','118','119'];
      const html = segments.map(segment => {
        const devices = state.devices.filter(d => String(d.ip || '').startsWith(`10.2.${segment}.`));
        const online = devices.filter(d => d.online).length;
        const total = devices.length;
        const label = segment === '119' ? 'Rede Servidor 119' : `Faixa ${segment}`;
        const pct = total ? Math.round((online/total)*100) : 0;
        return `
          <button type="button" class="seg" data-seg="${segment}" aria-label="Abrir ${label}">
            <div><b>${label}</b><small>${online} online · ${pct}% disponível</small></div>
            <div class="cnt">${total}<small> disp.</small></div>
            <div class="stk"><i style="flex:${online || 0};background:var(--ok)"></i><i style="flex:${Math.max(total - online, 0) || 0};background:var(--bad)"></i></div>
          </button>
        `;
      }).join('');
      if (el.segmentsGrid) {
        el.segmentsGrid.innerHTML = html || `<div class="empty-state">Sem segmentos disponíveis.</div>`;
        el.segmentsGrid.querySelectorAll('[data-seg]').forEach(button => button.addEventListener('click', () => switchView(button.dataset.seg)));
      }
      if (el.mappingSegmentsGrid) el.mappingSegmentsGrid.innerHTML = html;
    }

    function renderMapping() {
      const segments = ['116','117','118','119'];
      const ports = document.getElementById('mapPorts');
      if (ports) {
        ports.innerHTML = segments.map(segment => {
          const devices = state.devices.filter(d => String(d.ip || '').startsWith(`10.2.${segment}.`));
          const online = devices.filter(d => d.online).length;
          return `<div class="port"><b>${devices.length}</b><span>${segment === '119' ? 'Servidores 119' : `Faixa ${segment}`} · ${online} online</span></div>`;
        }).join('');
      }
      const groupHtml = segments.map(segment => {
        const prefix = `10.2.${segment}.`;
        const byLast = new Map();
        for (const device of state.devices) {
          const ip = String(device.ip || '');
          if (!ip.startsWith(prefix)) continue;
          const last = ip.slice(prefix.length);
          if (!/^\d+$/.test(last)) continue;
          byLast.set(Number(last), device);
        }
        const cells = [];
        for (let i = 0; i < 256; i++) {
          const device = byLast.get(i);
          if (!device) {
            cells.push('<span class="ipc" aria-hidden="true"></span>');
            continue;
          }
          const status = getStatus(device);
          const stateClass = status.cls === 'offline' ? 'of' : status.cls === 'warning' ? 'at' : 'on';
          const name = getDeviceIdentity(device).name;
          cells.push(`<button type="button" class="ipc k ${stateClass}" data-reference="${escapeHtml(deviceKey(device))}" title="${escapeHtml(`${name} · ${device.ip}`)}" aria-label="${escapeHtml(`${name} ${device.ip}`)}"></button>`);
        }
        return `<article class="port">
          <div class="chead"><div><h3>${segment === '119' ? 'Servidores' : 'Faixa'} ${segment}</h3><p class="sub">${byLast.size} equipamentos conhecidos</p></div></div>
          <div class="ipgrid" role="group" aria-label="Endereços 10.2.${segment}.0 a 10.2.${segment}.255">${cells.join('')}</div>
          <div class="ipread">Cada quadrado é um endereço da faixa. Os coloridos têm um equipamento conhecido.</div>
        </article>`;
      }).join('');
      if (el.mapGroups) {
        el.mapGroups.innerHTML = groupHtml;
        el.mapGroups.querySelectorAll('.ipc.k').forEach(cell => cell.addEventListener('click', () => openModal(cell.dataset.reference)));
      }
    }

    function deviceKey(device) { return String(device.device_id || device.ip || ''); }

    function setModalTab(tab) {
      const selected = ['overview', 'network', 'agent', 'location'].includes(tab) ? tab : 'overview';
      document.querySelectorAll('[data-modal-tab]').forEach(button => {
        const active = button.dataset.modalTab === selected;
        button.classList.toggle('active', active);
        button.setAttribute('aria-selected', active ? 'true' : 'false');
        button.tabIndex = active ? 0 : -1;
      });
      document.querySelectorAll('[data-modal-panel]').forEach(panel => {
        panel.hidden = panel.dataset.modalPanel !== selected;
      });
    }

    function setModalText(id, value) {
      const node = document.getElementById(id);
      if (node) node.textContent = value;
    }

    function openModal(reference, refresh = false) {
      const device = state.devices.find(d => deviceKey(d) === String(reference));
      if (!device) {
        if (refresh) {
          for (const id of ['btnChat','btnRestart','btnShutdown']) document.getElementById(id).disabled = true;
          document.getElementById('modalIdentificationNotice').textContent = 'O cadastro mudou. Feche esta janela e abra o equipamento novamente.';
        }
        return;
      }
      state.currentDevice = device;
      const editor = state.organizationEditor;
      if (!refresh || (!editor.dirty && !editor.saving)) {
        editor.ip = deviceKey(device);
        editor.dirty = false;
        editor.revision = device.organization?.updated_at || '';
        for (const field of DEVICE_PROFILE_FIELDS) {
          document.getElementById(ORGANIZATION_INPUTS[field]).value = device.organization?.[field] || '';
        }
        document.getElementById('organizationSaveStatus').textContent = '';
      }
      const os = getDevicePlatform(device);
      const status = getStatus(device);
      const hw = device.agent_online ? (device.hw || {}) : {};
      const identity = getDeviceIdentity(device);
      const alerts = getDeviceAlerts(device);
      const internet = getInternetInfo(device);
      const dept = device.organization?.department || 'Setor não informado';
      const room = device.organization?.room || 'Não informado';
      const responsible = device.organization?.responsible || 'Não informado';
      const latencyCls = identity.latencyClass === 'good' ? 'good' : identity.latencyClass === 'warn' ? 'warn' : identity.latencyClass === 'offline' ? 'offline' : 'missing';
      const internetTone = {available: 'ok', limited: 'warn', unavailable: 'crit', unknown: 'mut'}[internet.status] || 'mut';
      const agentMode = device.agent_mode === 'service' ? 'Serviço do Windows' : device.agent_mode === 'user' ? 'Sessão do usuário' : 'Não informado';

      document.getElementById('modalOs').innerHTML = os.icon;
      document.getElementById('modalOs').className = `modal-head-icon ${os.cls}`;
      document.getElementById('modalOs').title = `${os.name} · ${os.label} · ${identity.sourceLabel}`;
      const statusDot = document.getElementById('modalStatusDot');
      if (statusDot) statusDot.className = `status-dot ${status.cls}`;
      document.getElementById('modalName').textContent = identity.name;
      document.getElementById('modalSub').innerHTML = `${escapeHtml(identity.user)} <span class="sep">·</span> ${escapeHtml(dept)}${alerts ? ` <span class="chip crit" title="${escapeHtml(alerts.title)}">Recurso crítico</span>` : ''}`;
      const statusPill = document.getElementById('modalStatusPill');
      statusPill.textContent = status.text;
      statusPill.className = `badge ${status.cls}`;
      const versionChip = document.getElementById('modalVersionChip');
      versionChip.textContent = device.agent_version ? `v${device.agent_version}` : '';
      versionChip.hidden = !device.agent_version;
      document.getElementById('modalDeviceField').textContent = identity.name;
      document.getElementById('modalIpField').textContent = `${device.ip || '--'}${device.address_active === false ? ' (último IP; sem vínculo atual)' : ''}`;
      document.getElementById('modalSystemField').textContent = identity.os;
      document.getElementById('modalSystemField').title = os.label;
      document.getElementById('modalUserField').textContent = identity.user;
      setModalText('modalDepartmentField', dept);
      const departmentField = document.getElementById('modalDepartmentField');
      if (departmentField) departmentField.title = `Sala: ${room} · Responsável: ${responsible}`;
      document.getElementById('modalStatusField').textContent = status.text;
      document.getElementById('modalLatencyField').textContent = identity.latency;
      document.getElementById('modalLatencyField').className = `net-value ${latencyCls}`;
      const networkValue = document.getElementById('modalNetworkValue');
      networkValue.textContent = status.text;
      networkValue.className = `net-value ${status.cls}`;
      const agentValue = document.getElementById('modalAgentValue');
      agentValue.textContent = identity.agent;
      agentValue.className = identity.agent === 'Conectado' ? 'value-ok' : device.agent_online ? 'value-warn' : 'value-bad';
      document.getElementById('modalInternetValue').textContent = internet.label;
      document.getElementById('modalInternetValue').className = `chip ${internetTone}`;
      document.getElementById('modalInternetChecked').textContent = internet.checked;
      document.getElementById('modalInternetDetail').textContent = `${internet.detail} ${internet.checks}.`;
      setModalText('modalPingValue', identity.latency);
      document.getElementById('modalSeenValue').textContent = timeAgo(device.seconds_ago);
      const notice = document.getElementById('modalIdentificationNotice');
      notice.textContent = identity.notice;
      notice.className = `alert identification-notice ${device.agent_online ? 'connected' : 'pending'}`;
      const quality = getLatencyQuality(device, identity);
      const qualityBar = document.getElementById('modalLatencyQuality');
      if (qualityBar) qualityBar.innerHTML = Array.from({length: 5}, (_, index) => `<span class="${index < quality.levels ? quality.cls : ''}"></span>`).join('');
      setModalText('modalLatencyQualityLabel', quality.label);
      const agentDate = new Date(device.last_agent_seen);
      document.getElementById('modalLastAgentField').textContent = device.last_agent_seen && !Number.isNaN(agentDate.getTime()) ? agentDate.toLocaleString('pt-BR') : 'Nenhum envio registrado';
      document.getElementById('modalDeviceIdField').textContent = device.device_id || 'Identificação por IP; atualize o agente';
      document.getElementById('modalAgentIdField').textContent = device.agent_id || 'Não informado';
      document.getElementById('modalSerialField').textContent = device.serial_number || 'Não disponível';
      document.getElementById('modalMacField').textContent = (device.mac_addresses || []).join(' • ') || 'Não informado';
      document.getElementById('modalModelField').textContent = [device.manufacturer, device.model].filter(Boolean).join(' · ') || 'Não disponível';
      setModalText('modalAgentSystemField', identity.os);
      setModalText('modalAgentVersionField', device.agent_version ? `v${device.agent_version}` : 'Versão não informada');
      setModalText('modalAgentModeField', agentMode);
      document.getElementById('btnDeviceHistory').disabled = !device.device_id;
      if (!refresh) document.getElementById('deviceIdentityHistory').innerHTML = '';
      const recovery = device.agent_online ? device.recovery_candidates || [] : [];
      document.getElementById('identityRecovery').hidden = !recovery.length;
      const recoverySelect = document.getElementById('identityRecoveryTarget');
      const selectedRecovery = recoverySelect.value;
      recoverySelect.innerHTML = '<option value="">Selecione o cadastro anterior</option>' + recovery.map(item => `<option value="${escapeHtml(item.device_id)}">${escapeHtml(item.name)} · ${escapeHtml(item.ip)} · ${escapeHtml(item.device_id.slice(0,8))}</option>`).join('');
      if (recovery.some(item => item.device_id === selectedRecovery)) recoverySelect.value = selectedRecovery;
      document.getElementById('modalUserLabel').textContent = device.agent_online ? 'Usuário conectado' : 'Último usuário informado';

      const cpu = clampNumber(hw.cpu);
      setUsage('modalCpuValue', 'modalCpuBar', cpu, cpu !== null ? `${cpu}%` : 'Aguardando');

      if (hw.ram_total != null && hw.ram_free != null && Number.isFinite(Number(hw.ram_total)) && Number.isFinite(Number(hw.ram_free))) {
        const total = Number(hw.ram_total);
        const free = Number(hw.ram_free);
        const used = Math.max(total - free, 0);
        const pct = total ? Math.round((used / total) * 100) : 0;
        setUsage('modalRamValue', 'modalRamBar', pct, `${used.toFixed(1)} / ${total} GB`);
      } else {
        setUsage('modalRamValue', 'modalRamBar', 0, 'Aguardando');
      }

      if (hw.disk_total != null && hw.disk_free != null && Number.isFinite(Number(hw.disk_total)) && Number.isFinite(Number(hw.disk_free))) {
        const total = Number(hw.disk_total);
        const free = Number(hw.disk_free);
        const usedPct = total ? Math.round(((total - free) / total) * 100) : 0;
        setUsage('modalDiskValue', 'modalDiskBar', usedPct, `${free} GB livres`);
      } else {
        setUsage('modalDiskValue', 'modalDiskBar', 0, 'Aguardando');
      }

      document.getElementById('modalUptimeValue').textContent = formatUptime(hw.uptime);
      document.getElementById('modalPrintersField').textContent = !device.agent_online ? 'Aguardando agente' : Array.isArray(hw.printers) && hw.printers.length ? hw.printers.join(', ') : 'Nenhuma informada';
      document.getElementById('modalAgentField').textContent = `${device.agent_online ? 'Conectado' : 'Sem comunicação recente'} • ${device.agent_version || 'Versão não informada'}${device.agent_mode === 'service' ? ' • Serviço do Windows' : device.agent_mode === 'user' ? ' • Sessão do usuário' : ''}`;
      for (const [id, command] of [['btnChat', 'msg'], ['btnRestart', 'restart'], ['btnShutdown', 'shutdown']]) {
        const button = document.getElementById(id);
        button.disabled = !device.agent_online || !(device.capabilities || []).includes(command);
        button.title = !device.agent_online ? 'Agente sem comunicação recente' : button.disabled ? 'Ação não habilitada neste agente' : '';
      }
      if (!refresh) state.lastFocus = document.activeElement;
      el.deviceModalOverlay.classList.add('active');
      document.body.classList.add('modal-open');
      document.getElementById('adminContent').inert = true;
      document.getElementById('adminSidebar').inert = true;
      if (!refresh) {
        setModalTab('overview');
        const dialog = document.getElementById('machineDialog');
        dialog.focus();
        dialog.scrollTop = 0;
      }
    }

    function setUsage(valueId, barId, pct, text) {
      const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
      document.getElementById(valueId).textContent = text;
      const bar = document.getElementById(barId);
      bar.style.width = `${clamped}%`;
      bar.className = clamped >= 90 ? 'crit' : clamped >= 75 ? 'warn' : 'ok';
    }

    async function loadDeviceHistory() {
      const deviceId = state.currentDevice?.device_id;
      if (!deviceId) return;
      const button = document.getElementById('btnDeviceHistory');
      button.disabled = true;
      const container = document.getElementById('deviceIdentityHistory');
      container.textContent = 'Consultando histórico…';
      try {
        const response = await checkedFetch(`/api/events?device_id=${encodeURIComponent(deviceId)}&limit=20`);
        const data = await response.json();
        if (state.currentDevice?.device_id !== deviceId) return;
        container.innerHTML = (data.events || []).map(event => `<article><time>${escapeHtml(new Date(event.timestamp).toLocaleString('pt-BR'))}</time><strong>${escapeHtml(event.ip || '')} · ${escapeHtml(event.status)}</strong><p>${escapeHtml(event.description)}</p></article>`).join('') || '<p>Nenhum evento registrado.</p>';
      } catch (error) {
        if (state.currentDevice?.device_id === deviceId) container.textContent = error.message;
      } finally {
        button.disabled = !state.currentDevice?.device_id;
      }
    }

    async function reconcileIdentity() {
      const device = state.currentDevice;
      const targetId = document.getElementById('identityRecoveryTarget').value;
      const target = device?.recovery_candidates?.find(item => item.device_id === targetId);
      if (!device?.device_id || !target) return showToast('Selecione o cadastro anterior.');
      if (state.organizationEditor.dirty || state.organizationEditor.saving) return showToast('Salve ou descarte a edição do cadastro antes de recuperar a identidade.');
      const location = target.organization || {};
      if (!confirm(`Vincular ${device.name} (${device.ip}) ao cadastro ${target.name} (${target.ip}, ID ${targetId})?\nSetor: ${location.department || 'Não informado'}\nSala: ${location.room || 'Não informada'}\nResponsável: ${location.responsible || 'Não informado'}\nO cadastro anterior e seu histórico serão preservados. Comandos pendentes serão encerrados.`)) return;
      const button = document.getElementById('btnReconcileIdentity');
      button.disabled = true;
      try {
        const response = await checkedFetch(`/api/inventory/${encodeURIComponent(device.device_id)}/reconcile`, {
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({target_device_id:targetId,expected_agent_id:device.agent_id})
        });
        const data = await response.json();
        closeModal();
        await loadDevices();
        openModal(data.device_id);
        showToast('Instalação vinculada ao cadastro anterior.');
        loadEvents();
      } catch (error) { showToast(error.message); }
      finally { button.disabled = false; }
    }

    function buildDeviceSummary(device) {
      const identity = getDeviceIdentity(device);
      const status = getStatus(device);
      const internet = getInternetInfo(device);
      const hw = device.agent_online ? (device.hw || {}) : {};
      const org = device.organization || {};
      const metrics = getDeviceMetrics(device)
        .map(metric => `${metric.label}: ${metric.value == null ? 'não informado' : `${metric.value}%`}`)
        .join(' | ');
      const agentDate = new Date(device.last_agent_seen);
      const lastAgent = device.last_agent_seen && !Number.isNaN(agentDate.getTime()) ? agentDate.toLocaleString('pt-BR') : 'Nenhum envio registrado';
      return [
        '=== FICHA DA MÁQUINA ===',
        `Dispositivo: ${identity.name}`,
        `IP: ${device.ip || 'não informado'}${device.address_active === false ? ' (último IP; sem vínculo atual)' : ''}`,
        `Sistema: ${identity.os}`,
        `Usuário: ${identity.user}`,
        `Setor: ${org.department || 'Não informado'}`,
        `Sala: ${org.room || 'Não informado'}`,
        `Responsável: ${org.responsible || 'Não informado'}`,
        `Status: ${status.text}`,
        `Latência: ${identity.latency}`,
        `Agente: ${identity.agent}${device.agent_version ? ` · v${device.agent_version}` : ''}`,
        `Último envio do agente: ${lastAgent}`,
        `ID permanente: ${device.device_id || 'não disponível'}`,
        `UUID da instalação: ${device.agent_id || 'não informado'}`,
        `Fabricante e modelo: ${[device.manufacturer, device.model].filter(Boolean).join(' · ') || 'não disponível'}`,
        `Número de série: ${device.serial_number || 'não disponível'}`,
        `Endereços MAC: ${(device.mac_addresses || []).join(', ') || 'não informado'}`,
        `Impressoras: ${device.agent_online ? (Array.isArray(hw.printers) && hw.printers.length ? hw.printers.join(', ') : 'Nenhuma informada') : 'Aguardando agente'}`,
        `Recursos: ${metrics}`,
        `Uptime: ${formatUptime(hw.uptime)}`,
        `Internet: ${internet.label} — ${internet.detail}`,
        `Último teste de internet: ${internet.checked}`
      ].join('\n');
    }

    async function copyDeviceSummary() {
      const device = state.currentDevice;
      if (!device) return;
      const summary = buildDeviceSummary(device);
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(summary);
        } else {
          const temp = document.createElement('textarea');
          temp.value = summary;
          temp.style.position = 'fixed';
          temp.style.opacity = '0';
          document.body.appendChild(temp);
          temp.select();
          const success = document.execCommand('copy');
          temp.remove();
          if (!success) throw new Error('Cópia indisponível');
        }
        showToast('Ficha do equipamento copiada!');
      } catch (error) {
        console.error('Erro ao copiar ficha:', error);
        showToast('Não foi possível copiar a ficha.');
      }
    }

    async function copyModalIp() {
      const ip = String(state.currentDevice?.ip || '').trim();
      if (!ip) { showToast('IP não disponível.'); return; }
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(ip);
        } else {
          const temp = document.createElement('textarea');
          temp.value = ip;
          temp.style.position = 'fixed';
          temp.style.opacity = '0';
          document.body.appendChild(temp);
          temp.select();
          const success = document.execCommand('copy');
          temp.remove();
          if (!success) throw new Error('Cópia indisponível');
        }
        showToast(`IP ${ip} copiado!`);
      } catch (error) {
        console.error('Erro ao copiar IP:', error);
        showToast('Não foi possível copiar o IP.');
      }
    }

    function closeModal() {
      if (state.organizationEditor.saving) {
        showToast('Aguarde o cadastro terminar de salvar.');
        return;
      }
      if (state.organizationEditor.dirty && !confirm('Descartar as alterações não salvas do cadastro?')) return;
      state.organizationEditor.dirty = false;
      el.deviceModalOverlay.classList.remove('active');
      document.body.classList.remove('modal-open');
      document.getElementById('adminContent').inert = false;
      document.getElementById('adminSidebar').inert = false;
      if (state.lastFocus?.isConnected) state.lastFocus.focus();
      else document.getElementById('adminContent').focus();
    }

    async function sendCommand(command) {
      if (!state.currentDevice) return;
      if (command === 'msg') {
        const message = prompt('Digite a mensagem para o usuário:');
        if (!message) return;
        await postCommand(command, message);
        return;
      }
      const confirmed = confirm(`Deseja enviar o comando "${command.toUpperCase()}" para ${state.currentDevice.name || state.currentDevice.ip}?`);
      if (!confirmed) return;
      await postCommand(command);
    }

    async function checkedFetch(url, options = {}) {
      const response = await fetch(url, options);
      if (response.status === 401) {
        window.location.assign('/login');
        throw new Error('Sessão encerrada. Faça login novamente.');
      }
      if (!response.ok) {
        let message = `Erro HTTP ${response.status}`;
        try { message = (await response.json()).error || message; } catch (_) { /* resposta sem JSON */ }
        throw new Error(message);
      }
      return response;
    }

    function formatUptime(value) {
      if (value == null || !Number.isFinite(Number(value))) return 'Aguardando';
      const minutes = Math.floor(Number(value) / 60);
      return `${Math.floor(minutes / 1440)}d ${Math.floor(minutes / 60) % 24}h ${minutes % 60}min`;
    }

    const pendingCommands = new Map();
    try {
      const saved = JSON.parse(sessionStorage.getItem('sti-pending-commands') || '[]');
      if (Array.isArray(saved)) saved.slice(-50).forEach(([id, job]) => pendingCommands.set(id, job));
    } catch (_) { /* armazenamento indisponível ou inválido */ }

    function savePendingCommands() {
      try { sessionStorage.setItem('sti-pending-commands', JSON.stringify([...pendingCommands])); }
      catch (_) { /* o acompanhamento continua em memória */ }
    }

    async function postCommand(command, message) {
      const ip = state.currentDevice.ip;
      try {
        const response = await checkedFetch(`/api/command/${encodeURIComponent(ip)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command, message: message || '', device_id: state.currentDevice.device_id || null })
        });
        const data = await response.json();
        pendingCommands.set(data.command_id, { ip, command, status: 'queued' });
        savePendingCommands();
        showToast('Solicitação na fila. Aguardando o agente.');
        addEventLog('info', 'Comando na fila', `${command.toUpperCase()} solicitado para ${ip}.`, new Date());
        closeModal();
      } catch (error) {
        showToast(error.message);
      }
    }

    let pollingCommands = false;
    async function pollCommands() {
      if (pollingCommands || !pendingCommands.size) return;
      pollingCommands = true;
      const labels = { queued: 'Na fila', delivered: 'Entregue', accepted: 'Aceito pelo agente',
        completed: 'Concluído', initiated: 'Ação iniciada', rejected: 'Recusado', failed: 'Falhou', expired: 'Prazo excedido; resultado incerto' };
      try {
        for (const [id, previous] of pendingCommands) {
          try {
            const response = await checkedFetch(`/api/commands/${encodeURIComponent(id)}`);
            const { job } = await response.json();
            if (previous.status !== job.status) {
              const text = `${previous.ip}: ${labels[job.status] || job.status}. ${job.result || ''}`;
              addEventLog(['failed', 'rejected', 'expired'].includes(job.status) ? 'warning' : 'info', 'Resultado do comando', text);
              previous.status = job.status;
              showToast(text);
            }
            if (!['queued', 'delivered', 'accepted'].includes(job.status)) pendingCommands.delete(id);
          } catch (error) {
            console.error('Falha ao consultar comando:', error);
            // Uma resposta 404 indica job removido; não criar consultas infinitas.
            if (error.message.includes('Comando não encontrado')) pendingCommands.delete(id);
          }
        }
        savePendingCommands();
      } finally { pollingCommands = false; }
    }

    async function scanNetwork() {
      const button = document.getElementById('btnScan');
      button.disabled = true;
      try {
        await checkedFetch('/api/scan', {method:'POST'});
        showToast('Varredura solicitada. Acompanhe o botão de escaneamento.');
        await loadDevices();
      } catch (error) {
        button.disabled = false;
        showToast(error.message);
      }
    }

    async function remapNetwork() {
      if (state.remapSubmitting || state.scanRunning) return;
      state.remapSubmitting = true;
      const button = document.getElementById('btnRemap');
      button.disabled = true;
      try {
        const previewResponse = await checkedFetch('/api/remap');
        const preview = await previewResponse.json();
        const message = `Remapear a rede ${preview.network}?\n\nSerão removidos ${preview.removed} registros de descoberta sem agente, incluindo ${preview.offline_removed} offline.\n${preview.kept} equipamentos que já enviaram dados pelo agente serão mantidos.\n\nOs cadastros de setor, sala e responsável e o histórico serão mantidos. Uma nova varredura será iniciada.`;
        if (!confirm(message)) return;
        const response = await checkedFetch('/api/remap', {
          method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({confirm: true})
        });
        const data = await response.json();
        updateScanState(data.scan || {});
        showToast('Remapeamento solicitado. Acompanhe o resultado na seção Dispositivos.');
        await loadDevices();
      } catch (error) {
        showToast(error.message);
      } finally {
        state.remapSubmitting = false;
        button.disabled = Boolean(state.scanRunning);
      }
    }

    function safeCsv(value) {
      const text = String(value ?? '');
      return /^[\s]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text) ? "'" + text : text;
    }

    function exportCSV() {
      const devices = getFilteredDevices();
      if (!devices.length) {
        showToast('Nenhum dado para exportar.');
        return;
      }
      const header = ['IP','Dispositivo','Sistema','Status','Usuário','Latência(ms)','Setor','Sala','Responsável','ID equipamento','UUID instalação','Número de série','MACs','Fabricante','Modelo','Vínculo IP'];
      const rows = devices.map(d => [
        d.ip || '',
        getDeviceIdentity(d).name,
        getDevicePlatform(d).detail + ' (' + getDevicePlatform(d).label + ')',
        d.online ? 'Online' : 'Offline',
        d.user || '',
        d.online && d.latency != null ? d.latency : '',
        ...ORGANIZATION_FIELDS.map(field => d.organization?.[field] || ''),
        d.device_id || '',d.agent_id || '',d.serial_number || '',(d.mac_addresses || []).join(' | '),d.manufacturer || '',d.model || '',d.address_active === false ? 'Último IP conhecido' : 'Atual'
      ]);
      const csv = [header, ...rows].map(row => row.map(value => `"${safeCsv(value).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'inventario_sti_premium.csv';
      link.click();
      URL.revokeObjectURL(url);
      showToast('CSV exportado com sucesso.');
      addEventLog('success', 'Exportação CSV', `Exportação realizada com ${devices.length} registros.`, new Date());
    }

    function setKioskMode(enabled) {
      if (state.kiosk === enabled) return;
      if (enabled) state.kioskPreviousView = state.currentView;
      state.kiosk = enabled;
      state.kioskFullscreen = false;
      document.body.classList.toggle('kiosk', enabled);
      document.getElementById('btnTv').setAttribute('aria-pressed', String(enabled));
      const health = document.getElementById('networkHealthPanel');
      if (enabled) {
        state.tvFilter = 'all';
        state.tvSort = 'status';
        syncTvFilterButtons();
        const tvSlot = document.getElementById('tvHealthSlot');
        if (tvSlot) tvSlot.appendChild(health);
      } else {
        clearTvAlerts();
        const home = document.getElementById('overviewSideStack');
        if (home) home.insertBefore(health, home.firstChild);
      }
      switchView(enabled ? 'overview' : state.kioskPreviousView);
      updateClock();
      if (enabled) document.getElementById('exitTv').focus({preventScroll: true});
      else document.getElementById('btnTv').focus({preventScroll: true});
    }

    function syncFullscreenButton() {
      const active = Boolean(document.fullscreenElement);
      const button = document.getElementById('fsBtn');
      if (!button) return;
      button.classList.toggle('on', active);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', active ? 'Sair da tela cheia' : 'Tela cheia');
      button.title = active ? 'Sair da tela cheia' : 'Tela cheia';
    }

    async function toggleTvFullscreen() {
      try {
        if (!document.fullscreenElement) {
          const target = document.documentElement;
          const request = target.requestFullscreen || target.webkitRequestFullscreen;
          if (request) await request.call(target);
        } else {
          // Sair da tela cheia pelo botão mantém o Modo TV; sair pelo navegador (Esc) encerra o modo.
          state.kioskFullscreen = false;
          const exit = document.exitFullscreen || document.webkitExitFullscreen;
          if (exit) await exit.call(document);
        }
      } catch (_) {
        showToast('O navegador não permitiu a tela cheia.');
      }
      state.kioskFullscreen = state.kiosk && Boolean(document.fullscreenElement);
      syncFullscreenButton();
    }

    async function toggleKiosk() {
      const enabled = !state.kiosk;
      setKioskMode(enabled);
      try {
        if (enabled && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
          state.kioskFullscreen = state.kiosk && Boolean(document.fullscreenElement);
        } else if (!enabled && document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
      } catch (_) { /* O layout TV também funciona quando o navegador não permite tela cheia. */ }
      syncFullscreenButton();
      showToast(enabled ? 'Modo TV ativado.' : 'Modo TV desativado.');
      addEventLog('info', 'Modo TV', enabled ? 'Modo TV ativado.' : 'Modo TV desativado.', new Date());
    }


/* ==========================================
   STI — MONITORAMENTO DE QUEDAS
   ========================================== */

let tvAlertSequence = 0;

function renderTvAlerts() {
    document.getElementById('tvNotificationStack').innerHTML = state.tvAlerts.map(alert => `
        <article class="tv-alert">
            <span class="tv-alert-icon" aria-hidden="true">${uiIcon('alert')}</span>
            <div class="tv-alert-content">
                <span class="tv-alert-label">Queda detectada</span>
                <strong>${escapeHtml(alert.name)}</strong>
                <span class="tv-alert-detail">${escapeHtml(alert.ip)} · ${escapeHtml(alert.time)}</span>
            </div>
            <button type="button" class="tv-alert-close" data-tv-alert-close="${alert.id}" aria-label="Fechar aviso de queda">×</button>
        </article>`).join('');
}

function removeTvAlert(id) {
    const alert = state.tvAlerts.find(item => item.id === id);
    if (!alert) return;
    clearTimeout(alert.timer);
    state.tvAlerts = state.tvAlerts.filter(item => item.id !== id);
    renderTvAlerts();
}

function clearTvAlerts() {
    state.tvAlerts.forEach(alert => clearTimeout(alert.timer));
    state.tvAlerts = [];
    renderTvAlerts();
}

function showTvDropAlert(device) {
    if (!state.kiosk) return;
    // Limita a pilha para não cobrir o painel durante uma queda de vários equipamentos.
    if (state.tvAlerts.length >= 3) removeTvAlert(state.tvAlerts[0].id);
    const id = ++tvAlertSequence;
    state.tvAlerts.push({
        id,
        name: getDeviceIdentity(device).name,
        ip: String(device.ip || ''),
        time: new Date().toLocaleTimeString('pt-BR'),
        timer: setTimeout(() => removeTvAlert(id), 20000)
    });
    renderTvAlerts();
}

function processStatusChanges(devices) {

    // Controle de estado
    if (!state.notifications) {
        state.notifications = [];
    }

    let houveQueda = false;

    // Detectar mudanças de estado
    devices.forEach(device => {

        const ip = String(device.ip || '');

        if (!ip) return;

        const current = device.online === true;

        const key = deviceKey(device);
        const previous = state.previousStatus[key];

        // Na primeira leitura não dispara alerta
        if (previous === undefined) {

            state.previousStatus[key] = current;
            return;

        }

        // Estado não mudou
        if (previous === current) {
            return;
        }

        state.previousStatus[key] = current;

        const nome = device.name || ip;

        const titulo = current
            ? 'Dispositivo voltou'
            : 'Dispositivo caiu';

        const descricao = current
            ? `${nome} (${ip}) voltou a ficar online.`
            : `${nome} (${ip}) ficou offline.`;

        // Adicionar ao histórico existente
        addEventLog(
            current ? 'success' : 'error',
            titulo,
            descricao,
            new Date()
        );

        // Adicionar à central de notificações
        state.notifications.unshift({

            ip: ip,
            name: nome,
            title: titulo,
            text: descricao,
            recovered: current,
            read: !document.getElementById('notificationPanel').hidden,
            date: new Date()

        });

        // Manter as últimas 30 notificações
        state.notifications =
            state.notifications.slice(0, 30);

        if (!current) {
            houveQueda = true;
            showTvDropAlert(device);
        }

    });

    // Um único som por atualização,
    // mesmo que vários dispositivos caiam juntos.
    if (houveQueda && state.soundEnabled) {

        playAlert();

        showToast(
            'Atenção: dispositivo(s) ficaram offline!'
        );

    }

    renderNotifications();
}


/* ==========================================
   RENDERIZAR NOTIFICAÇÕES
   ========================================== */

function renderNotifications() {

    syncNotificationSummary();

    const container = document.getElementById(
        'notificationList'
    );

    if (!state.notifications ||
        !state.notifications.length) {

        container.innerHTML = `
            <p class="sti-notification-empty">
                Nenhuma ocorrência recente.
            </p>
        `;

        return;
    }

    // Limpar elementos anteriores
    container.replaceChildren();

    state.notifications.forEach(notification => {

        const item = document.createElement('div');

        item.className =
            'sti-notification-item' +
            (notification.recovered ? ' recovered' : '');

        const dot = document.createElement('span');
        dot.className = 'sti-notification-dot';

        const info = document.createElement('div');
        info.className = 'sti-notification-info';

        const title = document.createElement('strong');
        title.textContent = notification.title;

        const description = document.createElement('p');
        description.textContent = notification.text;

        const date = document.createElement('small');

        date.textContent =
            new Date(notification.date)
                .toLocaleString('pt-BR');

        info.append(
            title,
            description,
            date
        );

        item.append(dot, info);

        container.appendChild(item);

    });

}


function syncNotificationSummary() {
    const notifications = state.notifications || [];
    const unread = notifications.filter(notification => notification.read !== true).length;
    const badge = document.getElementById('notificationBadge');
    badge.textContent = unread > 99 ? '99+' : String(unread);
    badge.hidden = unread === 0;
    document.getElementById('btnNotifications').setAttribute('aria-label',
        unread ? `Abrir notificações (${unread} não ${unread === 1 ? 'lida' : 'lidas'})` : 'Abrir notificações');
    document.getElementById('notificationSummary').textContent = notifications.length
        ? `${notifications.length} ${notifications.length === 1 ? 'notificação' : 'notificações'} • ${unread} não ${unread === 1 ? 'lida' : 'lidas'}`
        : 'Nenhuma notificação';
}


function toggleNotifications() {
    const panel = document.getElementById('notificationPanel');
    panel.hidden = !panel.hidden;
    panel.classList.toggle('open', !panel.hidden);
    document.getElementById('btnNotifications').setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) {
        (state.notifications || []).forEach(notification => { notification.read = true; });
    }
    renderNotifications();
}


function clearNotifications() {
    state.notifications = [];
    renderNotifications();
    showToast('Notificações recentes limpas.');
}


/* ==========================================
   ABRIR / FECHAR CENTRAL
   ========================================== */

function initNotifications() {

    state.notifications = [];

    const button = document.getElementById(
        'btnNotifications'
    );

    const panel = document.getElementById(
        'notificationPanel'
    );

    const clear = document.getElementById(
        'btnClearNotifications'
    );

    button.addEventListener('click', event => {

        event.stopPropagation();

        toggleNotifications();

    });

    clear.addEventListener('click', clearNotifications);

    document.addEventListener('click', event => {

        if (!event.target.closest('#notificationPanel, #btnNotifications')) {

            panel.hidden = true;
            panel.classList.remove('open');

            button.setAttribute(
                'aria-expanded',
                'false'
            );

        }

    });

    renderNotifications();

}


    function mergeSnapshotLogs(snapshots) {
      if (!snapshots.length) return;
      const latest = snapshots[snapshots.length - 1];
      if (!latest) return;
      const date = new Date(latest[0]);
      const signature = `snapshot-${date.toISOString()}-${latest[1]}-${latest[2]}`;
      if (!state.eventLogs.some(log => log.signature === signature)) {
        state.eventLogs.unshift({
          type: 'info',
          title: 'Snapshot de disponibilidade',
          text: `${latest[1]} dispositivos online de um total de ${latest[2]}.`,
          date,
          signature
        });
        state.eventLogs = state.eventLogs.slice(0, 40);
        renderLogs();
      }
    }

    function addEventLog(type, title, text, date = new Date()) {
      const signature = `${type}-${title}-${text}-${new Date(date).toISOString()}`;
      if (state.eventLogs.some(log => log.signature === signature)) return;
      state.eventLogs.unshift({ type, title, text, date, signature });
      state.eventLogs = state.eventLogs.slice(0, 40);
      renderLogs();
    }

    function renderHistoryChart(snapshots) {
      state.snapshots = Array.isArray(snapshots) ? snapshots : [];
      const cutoff = Date.now() - state.historyRange * 3600 * 1000;
      const filtered = state.historyRange >= 168
        ? state.snapshots
        : state.snapshots.filter(item => new Date(item[0]).getTime() >= cutoff);
      const data = filtered.length ? filtered : state.snapshots.slice(-2);
      setText('histSub', `Últimas ${state.historyRange >= 168 ? '168 h' : `${state.historyRange} h`} · ${data.length} leituras`);
      setText('histCount', `${data.length} pontos`);
      const labels = data.map(s => new Date(s[0]).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
      const online = data.map(s => s[1]);
      const total = data.map(s => s[2]);
      const style = getComputedStyle(document.documentElement);
      const textColor = style.getPropertyValue('--text').trim() || '#FFEEC3';
      const mutedColor = style.getPropertyValue('--muted').trim() || '#D0C7A6';
      const gridColor = style.getPropertyValue('--line').trim() || 'rgba(255,238,195,0.08)';
      const accent = style.getPropertyValue('--accent').trim() || '#FFDF00';
      const canvas = el.historyChart;
      if (canvas && typeof Chart !== 'undefined') {
        if (state.chart) state.chart.destroy();
        state.chart = new Chart(canvas.getContext('2d'), {
          type: 'line',
          data: {
            labels,
            datasets: [
              {
                label: 'Online',
                data: online,
                borderColor: accent,
                backgroundColor: 'color-mix(in srgb, ' + accent + ' 18%, transparent)',
                fill: true,
                tension: 0.36,
                pointRadius: 0,
                borderWidth: 2.5
              },
              {
                label: 'Total',
                data: total,
                borderColor: mutedColor,
                borderDash: [6, 6],
                tension: 0.36,
                fill: false,
                pointRadius: 0,
                borderWidth: 1.8
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: { legend: { labels: { color: textColor, font: { family: 'IBM Plex Sans', weight: '700' } } } },
            scales: {
              x: { ticks: { color: mutedColor, maxTicksLimit: 8 }, grid: { color: gridColor } },
              y: { ticks: { color: mutedColor }, grid: { color: gridColor }, beginAtZero: true }
            }
          }
        });
      }
      drawOverviewChart(data);
      const onlineValues = data.map(item => Number(item[1]) || 0);
      const totalValues = data.map(item => Number(item[2]) || 0);
      drawSparkline('spTotal', totalValues, 'var(--muted)');
      drawSparkline('spOn', onlineValues, 'var(--ok)');
      drawSparkline('spOff', totalValues.map((value, index) => Math.max(0, value - (onlineValues[index] || 0))), 'var(--bad)');
    }

    function drawSparkline(id, values, color) {
      const svg = document.getElementById(id);
      if (!svg) return;
      if (!values.length) { svg.innerHTML = ''; return; }
      const width = 120, height = 50, pad = 4;
      const max = Math.max(1, ...values);
      const min = Math.min(...values);
      const range = Math.max(1, max - min);
      const points = values.map((value, index) => {
        const x = pad + (index / Math.max(1, values.length - 1)) * (width - pad * 2);
        const y = height - pad - ((value - min) / range) * (height - pad * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.innerHTML = `<polyline fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${points}"></polyline>`;
    }

    function drawOverviewChart(snapshots) {
      const box = document.getElementById('hchart');
      if (!box) return;
      if (!snapshots.length) {
        box.innerHTML = '<div class="empty" style="padding:24px 0 0">Aguardando histórico…</div>';
        return;
      }
      const width = 320, height = 150, pad = 8;
      const max = Math.max(1, ...snapshots.map(item => Number(item[2]) || 0));
      const points = snapshots.map((item, index) => {
        const x = pad + (index / Math.max(1, snapshots.length - 1)) * (width - pad * 2);
        const y = height - pad - ((Number(item[1]) || 0) / max) * (height - pad * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      box.innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true" style="width:100%;height:100%"><polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${points}"></polyline></svg>`;
    }

    function drawHealthStrip() {
      const strip = document.getElementById('strip');
      if (!strip) return;
      const devices = [...state.devices].sort((a, b) => String(a.ip || '').localeCompare(String(b.ip || ''), undefined, { numeric: true }));
      strip.innerHTML = devices.slice(0, 64).map(device => {
        const stateClass = !device.online ? 'offline' : Number(device.latency || 0) > 100 ? 'attention' : '';
        return `<span class="sb ${stateClass}" title="${escapeHtml(`${getDeviceIdentity(device).name} · ${device.ip || ''}`)}"></span>`;
      }).join('') || '<span class="sb" style="background:var(--surface-3);opacity:.4"></span>';
      setText('stripHint', `${devices.filter(device => device.online).length}/${devices.length} online`);
    }

    function showToast(message) {
      el.toast.textContent = message;
      el.toast.classList.add('show');
      clearTimeout(showToast.timeout);
      showToast.timeout = setTimeout(() => el.toast.classList.remove('show'), 2600);
    }

    function clampNumber(value) {
      if (value == null || value === '') return null;
      const n = Number(value);
      return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null;
    }

    function escapeHtml(value) {
      return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[character]));
    }

    const ORGANIZATION_FIELDS = ['department', 'room', 'responsible'];
    const DEVICE_PROFILE_FIELDS = [...ORGANIZATION_FIELDS, 'display_name', 'platform'];
    const ORGANIZATION_LABELS = { department: 'Setor', room: 'Sala', responsible: 'Responsável' };
    const ORGANIZATION_INPUTS = { department: 'organizationDepartment', room: 'organizationRoom', responsible: 'organizationResponsible', display_name: 'organizationDisplayName', platform: 'organizationPlatform' };
    const ORGANIZATION_FILTERS = { department: 'filterDepartment', room: 'filterRoom', responsible: 'filterResponsible' };

    function normalizeSearch(value) {
      return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
    }

    function matchesOrganizationFilter(value, selection) {
      if (!selection) return true;
      if (selection === 'unassigned') return !value;
      return normalizeSearch(value) === normalizeSearch(selection.slice(6));
    }

    function updateOrganizationFilters() {
      for (const field of ORGANIZATION_FIELDS) {
        const selected = state.organizationFilters[field];
        const values = new Set(state.devices.map(device => device.organization?.[field] || '').filter(Boolean));
        if (selected.startsWith('value:')) values.add(selected.slice(6));
        const options = [...values].sort((a, b) => a.localeCompare(b, 'pt-BR'));
        const select = document.getElementById(ORGANIZATION_FILTERS[field]);
        select.innerHTML = `<option value="">Todos — ${ORGANIZATION_LABELS[field]}</option><option value="unassigned">Não informado</option>` +
          options.map(value => `<option value="value:${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('');
        select.value = selected;
      }
    }

    function groupDevices(devices, field) {
      if (field === 'os') {
        const groups = new Map();
        for (const device of devices) {
          const label = getDevicePlatform(device).name || 'Não identificado';
          if (!groups.has(label)) groups.set(label, {label, devices: []});
          groups.get(label).devices.push(device);
        }
        return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
      }
      if (!ORGANIZATION_FIELDS.includes(field)) return [{ label: '', devices }];
      const groups = new Map();
      for (const device of devices) {
        const value = device.organization?.[field] || '';
        const key = normalizeSearch(value);
        if (!groups.has(key)) groups.set(key, { label: value || `${ORGANIZATION_LABELS[field]} não informado`, devices: [] });
        groups.get(key).devices.push(device);
      }
      return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
    }

    async function saveOrganization(event) {
      event.preventDefault();
      const editor = state.organizationEditor;
      if (!editor.ip || editor.saving) return;
      const ip = editor.ip;
      const payload = { expected_updated_at: editor.revision };
      for (const field of DEVICE_PROFILE_FIELDS) payload[field] = document.getElementById(ORGANIZATION_INPUTS[field]).value;
      const status = document.getElementById('organizationSaveStatus');
      editor.saving = true;
      document.getElementById('organizationFieldset').disabled = true;
      status.textContent = 'Salvando…';
      try {
        const response = await checkedFetch(`/api/devices/${encodeURIComponent(ip)}/organization`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
        });
        const data = await response.json();
        const device = state.devices.find(item => deviceKey(item) === ip);
        if (device) device.organization = data.organization;
        editor.revision = data.organization.updated_at;
        editor.dirty = false;
        for (const field of DEVICE_PROFILE_FIELDS) document.getElementById(ORGANIZATION_INPUTS[field]).value = data.organization[field] || '';
        updateOrganizationFilters();
        renderAll();
        status.textContent = 'Cadastro salvo';
        showToast('Identificação e cadastro salvos.');
        loadEvents();
      } catch (error) {
        status.textContent = error.message;
        showToast(error.message);
      } finally {
        editor.saving = false;
        document.getElementById('organizationFieldset').disabled = false;
      }
    }

    const PREMIUM_ICONS = new Set(["grid", "monitor", "network", "history", "report", "search", "scan", "download", "bell", "menu", "close", "arrow", "logout", "sun", "list", "sound", "check", "clock", "pulse", "shield", "copy", "message", "power", "refresh", "pin", "cpu", "memory", "disk", "printer", "user", "filter", "globe", "alert", "camera", "router", "phone"]);
    function uiIcon(name) {
      const safe = PREMIUM_ICONS.has(name) ? name : 'monitor';
      return `<svg class="sti-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="/static/icons/sti.svg#${safe}"></use></svg>`;
    }
    const metricAnimations = new Map();
    function animateMetric(id, target, suffix = '') {
      const element = document.getElementById(id);
      const start = Number.parseFloat(element.textContent) || 0;
      const previous = metricAnimations.get(id);
      if (previous && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(previous);
      if (target == null) {
        element.textContent = '—';
        metricAnimations.delete(id);
        return;
      }
      const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced || typeof requestAnimationFrame !== 'function' || start === target) {
        element.textContent = `${target}${suffix}`;
        metricAnimations.delete(id);
        return;
      }
      const started = performance.now();
      const frame = now => {
        const progress = Math.min((now - started) / 650, 1);
        element.textContent = `${Math.round(start + (target - start) * (1 - (1 - progress) ** 3))}${suffix}`;
        if (progress < 1) metricAnimations.set(id, requestAnimationFrame(frame));
        else metricAnimations.delete(id);
      };
      metricAnimations.set(id, requestAnimationFrame(frame));
    }
    function matchesStatus(device, status) {
      if (status === 'online') return device.online === true;
      if (status === 'offline') return device.online === false;
      if (status === 'attention') return device.online === true && Number(device.latency || 0) > 100;
      return true;
    }
    function syncStatusFilters() {
      document.querySelectorAll('[data-status]').forEach(button => {
        const active = button.dataset.status === state.statusFilter;
        button.setAttribute('aria-pressed', String(active));
        button.classList.toggle('selected', active);
        if (button.classList.contains('legend-pill')) button.classList.toggle('active', active);
      });
    }
    function setStatusFilter(status) {
      if (state.kiosk) return;
      state.statusFilter = ['all','online','offline','attention'].includes(status) ? status : 'all';
      syncStatusFilters();
      renderDevices();
    }
    function toggleMobileNav(open) {
      document.getElementById('adminSidebar').classList.toggle('is-open', open);
      document.body.classList.toggle('nav-open', Boolean(open));
      document.getElementById('navBackdrop').hidden = !open;
      document.getElementById('btnMobileNav').setAttribute('aria-expanded', String(open));
    }
    function updateSyncStatus(connected) {
      state.connected = connected;
      const badge = document.getElementById('syncStatus');
      badge.classList.toggle('disconnected', !connected);
      badge.textContent = connected ? 'Atualizado às ' + new Date().toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'}) : 'Sem atualização';
    }
    function handlePremiumKeys(event) {
      if (el.deviceModalOverlay.classList.contains('active')) {
        if (event.key === 'Escape') { event.preventDefault(); closeModal(); }
        if (event.key === 'Tab') {
          const elements = [...document.getElementById('machineDialog').querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],textarea:not(:disabled)')].filter(item => item.offsetParent !== null);
          const first = elements[0], last = elements[elements.length-1];
          if (event.shiftKey && (document.activeElement === first || document.activeElement.id === 'machineDialog')) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
        return;
      }
      if (state.kiosk) {
        if (event.key === 'Escape' && !document.fullscreenElement) {
          event.preventDefault();
          setKioskMode(false);
        }
        return;
      }
      if (event.key === 'Escape') toggleMobileNav(false);
      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName) && !event.target.isContentEditable) {
        event.preventDefault();
        el.searchInput.focus();
      }
    }

    function updateScanState(scan) {
      const button = document.getElementById('btnScan');
      const remapButton = document.getElementById('btnRemap');
      if (!state.scanMarkup) state.scanMarkup = button.innerHTML;
      if (!state.remapMarkup) state.remapMarkup = remapButton.innerHTML;
      const scanning = scan.scanning === true;
      state.scanRunning = scanning;
      button.disabled = scanning;
      remapButton.disabled = scanning || Boolean(state.remapSubmitting);
      const scanPill = document.getElementById('scanPill');
      const scanTxt = document.getElementById('scanTxt');
      const scanBar = document.getElementById('scanBar');
      if (scanPill) scanPill.classList.toggle('on', scanning);
      if (scanTxt) {
        const progress = Number(scan.progress) || 0;
        const total = Number(scan.total) || 0;
        scanTxt.textContent = scan.remapping
          ? `Remapeando a rede… ${progress}/${total}`
          : `Escaneando a rede… ${progress}/${total}`;
      }
      if (scanBar) {
        const progress = Number(scan.progress) || 0;
        const total = Math.max(1, Number(scan.total) || 1);
        scanBar.style.width = scanning ? `${Math.round((progress / total) * 100)}%` : '0%';
      }
      remapButton.innerHTML = scan.remapping ? `${uiIcon('refresh')} Remapeando…` : state.remapMarkup;
      button.classList.toggle('is-scanning', scanning);
      button.innerHTML = scanning ? `${uiIcon('scan')}<span>Escaneando…</span>` : state.scanMarkup;
      button.title = scanning ? `Verificando ${Number(scan.progress) || 0} de ${Number(scan.total) || 0} endereços` : 'Escanear rede';
      if (scan.discovery_generation !== undefined) {
        if (state.discoveryGeneration !== undefined && state.discoveryGeneration !== scan.discovery_generation) {
          for (const device of state.devices) {
            if (!device.device_id && device.identification_source !== 'agent' && !Object.keys(device.hw || {}).length) {
              delete state.previousStatus[deviceKey(device)];
            }
          }
        }
        state.discoveryGeneration = scan.discovery_generation;
      }
      const feedback = document.getElementById('remapStatus');
      const remap = scan.last_remap;
      feedback.hidden = !remap;
      if (remap) {
        if (remap.status === 'completed') feedback.textContent = `Remapeamento concluído. ${remap.removed} registros sem agente removidos e nova varredura finalizada.`;
        else if (remap.status === 'error') feedback.textContent = scan.error || 'Não foi possível concluir o remapeamento. Tente escanear novamente.';
        else if (remap.status === 'queued') feedback.textContent = 'Preparando o remapeamento da rede…';
        else feedback.textContent = `Remapeamento em andamento. ${remap.removed} registros sem agente removidos. Verificando ${scan.progress || 0} de ${scan.total || 0} endereços.`;
      }
    }

    function renderLatest() {
      const container = document.getElementById('latest');
      if (!container) return;
      const combined = [...state.serverEvents, ...state.eventLogs]
        .filter(log => log && log.date)
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);
      if (!combined.length) {
        container.innerHTML = '<div class="empty-state">Nenhum evento recente.</div>';
        return;
      }
      container.innerHTML = combined.map(log => {
        const date = new Date(log.date);
        const time = Number.isNaN(date.getTime()) ? '--:--' : date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const dot = log.type === 'error' ? 'bad' : log.type === 'warning' ? 'warn' : '';
        return `<div class="lg" role="button" tabindex="0"><span class="dot ${dot}"></span><p>${escapeHtml(log.title)}<br><small style="color:var(--faint)">${escapeHtml(log.text)}</small></p><time>${escapeHtml(time)}</time></div>`;
      }).join('');
    }

    function initAppearance() {
      const look = document.getElementById('lookP');
      const button = document.getElementById('btnTheme');
      let theme = 'dark';
      let accent = 'amarelo';
      try {
        theme = localStorage.getItem('sti-theme') || 'dark';
        accent = localStorage.getItem('sti-accent') || 'amarelo';
      } catch (_) { /* preferência apenas em memória */ }
      applyTheme(theme, false);
      applyAccent(accent, false);
      if (button && look) {
        button.addEventListener('click', () => {
          const open = look.hidden;
          look.hidden = !open;
          look.classList.toggle('open', open);
          button.setAttribute('aria-expanded', String(open));
        });
      }
      document.getElementById('lookClose')?.addEventListener('click', () => {
        if (!look) return;
        look.hidden = true;
        look.classList.remove('open');
        button?.setAttribute('aria-expanded', 'false');
      });
      document.querySelectorAll('[data-theme-choice]').forEach(choice => choice.addEventListener('click', () => applyTheme(choice.dataset.themeChoice)));
      document.querySelectorAll('[data-accent-choice]').forEach(choice => choice.addEventListener('click', () => applyAccent(choice.dataset.accentChoice)));
    }

    function applyTheme(theme, persist = true) {
      const value = theme === 'light' ? 'light' : 'dark';
      document.documentElement.dataset.theme = value;
      if (persist) { try { localStorage.setItem('sti-theme', value); } catch (_) { /* ignore */ } }
      document.querySelectorAll('[data-theme-choice]').forEach(choice => choice.setAttribute('aria-pressed', String(choice.dataset.themeChoice === value)));
      if (state.snapshots && state.snapshots.length) renderHistoryChart(state.snapshots);
    }

    function applyAccent(accent, persist = true) {
      const value = ['amarelo', 'verde', 'azul'].includes(accent) ? accent : 'amarelo';
      document.documentElement.dataset.accent = value;
      if (persist) { try { localStorage.setItem('sti-accent', value); } catch (_) { /* ignore */ } }
      document.querySelectorAll('[data-accent-choice]').forEach(choice => choice.setAttribute('aria-pressed', String(choice.dataset.accentChoice === value)));
      if (state.snapshots && state.snapshots.length) renderHistoryChart(state.snapshots);
    }

    function initPalette() {
      const overlay = document.getElementById('palOv');
      const input = document.getElementById('palInput');
      const list = document.getElementById('palList');
      const button = document.getElementById('btnPal');
      if (!overlay || !input || !list) return;
      const open = () => {
        buildPaletteItems();
        state.paletteIndex = 0;
        input.value = '';
        renderPalette('');
        overlay.classList.add('open');
        overlay.setAttribute('aria-hidden', 'false');
        requestAnimationFrame(() => input.focus());
      };
      const close = () => {
        overlay.classList.remove('open');
        overlay.setAttribute('aria-hidden', 'true');
      };
      state.openPalette = open;
      state.closePalette = close;
      button?.addEventListener('click', open);
      overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
      input.addEventListener('input', () => { state.paletteIndex = 0; renderPalette(input.value); });
      input.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.preventDefault(); close(); return; }
        const visible = state.paletteVisible || [];
        if (!visible.length) return;
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          state.paletteIndex = (state.paletteIndex + 1) % visible.length;
          highlightPalette();
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          state.paletteIndex = (state.paletteIndex - 1 + visible.length) % visible.length;
          highlightPalette();
        } else if (event.key === 'Enter') {
          event.preventDefault();
          const item = visible[state.paletteIndex];
          if (item) { close(); item.run(); }
        }
      });
      document.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === 'k') {
          event.preventDefault();
          if (overlay.classList.contains('open')) close();
          else open();
        }
      });
    }

    function buildPaletteItems() {
      const items = [];
      const nav = (label, view, icon) => items.push({ group: 'Navegação', label, hint: view, icon, run: () => switchView(view) });
      nav('Visão geral', 'overview', 'grid');
      nav('Faixa 10.2.116', '116', 'globe');
      nav('Faixa 10.2.117', '117', 'globe');
      nav('Faixa 10.2.118', '118', 'globe');
      nav('Servidores 10.2.119', '119', 'monitor');
      nav('Mapa por sala', 'rooms', 'pin');
      nav('Mapeamento de IPs', 'mapping', 'network');
      nav('Atualizações', 'updates', 'refresh');
      nav('Histórico', 'history', 'history');
      items.push({ group: 'Ações', label: 'Escanear rede', hint: 'Agora', icon: 'scan', run: scanNetwork });
      items.push({ group: 'Ações', label: 'Remapear rede', hint: 'Remover sem agente', icon: 'refresh', run: remapNetwork });
      items.push({ group: 'Ações', label: 'Exportar inventário CSV', hint: 'Baixar', icon: 'download', run: exportCSV });
      items.push({ group: 'Ações', label: 'Modo TV', hint: 'Tela cheia', icon: 'monitor', run: toggleKiosk });
      items.push({ group: 'Ações', label: 'Aparência', hint: 'Tema e cor', icon: 'sun', run: () => document.getElementById('btnTheme')?.click() });
      items.push({ group: 'Ações', label: 'Sair do painel', hint: 'Encerrar sessão', icon: 'logout', run: () => document.getElementById('btnLogout')?.click() });
      const departments = [...new Set(state.devices.map(device => device.organization?.department).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'pt-BR'));
      departments.forEach(department => items.push({
        group: 'Setores', label: department, hint: 'Filtrar dispositivos', icon: 'filter',
        run: () => {
          state.organizationFilters.department = `value:${department}`;
          updateOrganizationFilters();
          switchView('overview');
        }
      }));
      state.devices
        .slice()
        .sort((a, b) => String(a.ip || '').localeCompare(String(b.ip || ''), undefined, { numeric: true }))
        .forEach(device => items.push({
          group: 'Dispositivos', label: getDeviceIdentity(device).name, hint: device.ip || '', icon: 'monitor',
          run: () => openModal(deviceKey(device))
        }));
      state.paletteItems = items;
    }

    function renderPalette(query) {
      const list = document.getElementById('palList');
      if (!list) return;
      const normalized = normalizeSearch(query);
      const visible = state.paletteItems
        .filter(item => !normalized || normalizeSearch(`${item.label} ${item.hint}`).includes(normalized))
        .slice(0, 60);
      state.paletteVisible = visible;
      if (state.paletteIndex >= visible.length) state.paletteIndex = 0;
      let currentGroup = '';
      list.innerHTML = visible.map((item, index) => {
        const group = item.group !== currentGroup ? `<li class="grp" role="presentation">${escapeHtml(item.group)}</li>` : '';
        currentGroup = item.group;
        return `${group}<li role="option" data-index="${index}" aria-selected="${index === state.paletteIndex}">${uiIcon(item.icon)}<b>${escapeHtml(item.label)}</b><small>${escapeHtml(item.hint || '')}</small></li>`;
      }).join('') || '<li class="grp" role="presentation">Nenhum resultado</li>';
      list.querySelectorAll('[data-index]').forEach(row => row.addEventListener('click', () => {
        const item = (state.paletteVisible || [])[Number(row.dataset.index)];
        if (item) { state.closePalette?.(); item.run(); }
      }));
    }

    function highlightPalette() {
      const list = document.getElementById('palList');
      if (!list) return;
      list.querySelectorAll('[data-index]').forEach(row => row.setAttribute('aria-selected', String(Number(row.dataset.index) === state.paletteIndex)));
    }

    function initHistoryRange() {
      document.querySelectorAll('#range [data-r]').forEach(button => button.addEventListener('click', () => {
        state.historyRange = Number(button.dataset.r) || 24;
        document.querySelectorAll('#range [data-r]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
        renderHistoryChart(state.snapshots);
      }));
    }

    function initLogFilters() {
      document.querySelectorAll('#logChips [data-log-type]').forEach(button => button.addEventListener('click', () => {
        state.logType = button.dataset.logType || 'all';
        document.querySelectorAll('#logChips [data-log-type]').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
        renderLogs();
      }));
    }

    function initQuickLinks() {
      document.querySelectorAll('[data-view-link]').forEach(button => button.addEventListener('click', () => switchView(button.dataset.viewLink)));
    }

    function initLogout() {
      const button = document.getElementById('btnLogout');
      if (!button) return;
      button.addEventListener('click', async () => {
        if (!confirm('Encerrar a sessão do painel?')) return;
        try { await fetch('/logout', { method: 'POST', credentials: 'same-origin' }); } catch (_) { /* segue para o login */ }
        window.location.assign('/login');
      });
    }

    async function initUsuarioLogado() {
      try {
        const resposta = await fetch('/api/usuario', { credentials: 'same-origin' });
        if (!resposta.ok) return;
        const dados = await resposta.json();
        const elemento = document.getElementById('usuarioLogado');
        if (elemento && dados.user) {
          elemento.textContent = `Logado como: ${dados.user} (${dados.role || 'admin'})`;
        }
        // O servidor já é a barreira real; aqui apenas desativa atalhos visuais.
        if (dados.role !== 'admin') {
          for (const id of ['btnRestart', 'btnShutdown']) {
            const botao = document.getElementById(id);
            if (botao) {
              botao.disabled = true;
              botao.title = 'Ação restrita a administradores';
            }
          }
        }
      } catch (_) {
        // Sem usuário logado; sem impacto na funcionalidade.
      }
    }

    init();
