(function () {
  'use strict';

  const SUBJECTS = Array.isArray(window.PLATFORM_SUBJECTS) ? window.PLATFORM_SUBJECTS : [];
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const TOKEN_KEY = 'grile_session_token';
  const THEME_KEY = 'grile_theme';
  const OFFLINE_DB_KEY = 'grile_offline_db_v1';
  const CHAPTER_PROG_KEY = 'grile_chapter_quiz_v1';
  const IS_FILE = window.location.protocol === 'file:';

  const appState = {
    view: 'hub',
    user: null,
    token: readToken(),
    progress: {},
    runs: [],
    subjectKey: SUBJECTS[0] ? SUBJECTS[0].key : 'java',
    evalMode: 'practice',
    randomCount: 20,
    activeSession: null,
    chapterSaveTimer: null,
    study: {
      list: [],
      catLabel: '',
      idx: 0,
      hideAnswers: false,
      saveTimer: null
    },
    authTab: 'login',
    googleEnabled: false,
    isLocalStatic: IS_FILE,
    quizSwipe: null,
    studySwipe: null
  };

  function $(id) { return document.getElementById(id); }

  function escapeHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function readToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (_) { return ''; }
  }

  function writeToken(t) {
    appState.token = t || '';
    try {
      if (t) localStorage.setItem(TOKEN_KEY, t);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (_) {}
  }

  function getSubject(key) {
    return SUBJECTS.find((s) => s.key === (key || appState.subjectKey)) || SUBJECTS[0];
  }

  function getSubjProgress(key) {
    const p = appState.progress[key];
    return {
      masteredIds: Array.isArray(p?.masteredIds) ? p.masteredIds : [],
      wrongIds: Array.isArray(p?.wrongIds) ? p.wrongIds : [],
      studiedIds: Array.isArray(p?.studiedIds) ? p.studiedIds : [],
      bestPct: p?.bestPct ?? null,
      sessionsCount: Number(p?.sessionsCount || 0)
    };
  }

  function getCompletedSet(key) {
    const p = getSubjProgress(key);
    return new Set([...p.masteredIds, ...p.wrongIds, ...p.studiedIds]);
  }

  function getChapterScopeKey() {
    if (!appState.user) return 'guest';
    if (appState.user.provider === 'google' && appState.user.email) {
      return 'g:' + String(appState.user.email).toLowerCase();
    }
    return appState.user.username
      ? ('u:' + String(appState.user.username).toLowerCase())
      : 'guest';
  }

  function readChapterStore() {
    try {
      const raw = localStorage.getItem(CHAPTER_PROG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return {};
  }

  function writeChapterStore(store) {
    try { localStorage.setItem(CHAPTER_PROG_KEY, JSON.stringify(store)); } catch (_) {}
  }

  function getChapterAnsweredSet(subjectKey) {
    const store = readChapterStore();
    const scope = store[getChapterScopeKey()];
    const ids = scope && Array.isArray(scope[subjectKey]) ? scope[subjectKey] : [];
    return new Set(ids);
  }

  function flushChapterProgress() {
    if (appState.chapterSaveTimer) {
      clearTimeout(appState.chapterSaveTimer);
      appState.chapterSaveTimer = null;
      syncProgressToServer(appState.subjectKey);
    }
  }

  function markChapterQuestionAnswered(subjectKey, qId, isCorrect) {
    const store = readChapterStore();
    const scopeKey = getChapterScopeKey();
    if (!store[scopeKey] || typeof store[scopeKey] !== 'object') store[scopeKey] = {};
    const curIds = Array.isArray(store[scopeKey][subjectKey]) ? store[scopeKey][subjectKey] : [];
    if (!curIds.includes(qId)) {
      curIds.push(qId);
      store[scopeKey][subjectKey] = curIds;
      writeChapterStore(store);
    }

    if (appState.user) {
      if (!appState.progress[subjectKey]) {
        appState.progress[subjectKey] = { masteredIds: [], wrongIds: [], studiedIds: [], bestPct: null, sessionsCount: 0 };
      }
      const sp = appState.progress[subjectKey];
      const masteredSet = new Set(Array.isArray(sp.masteredIds) ? sp.masteredIds : []);
      const wrongSet = new Set(Array.isArray(sp.wrongIds) ? sp.wrongIds : []);
      if (isCorrect) {
        masteredSet.add(qId);
        wrongSet.delete(qId);
      } else {
        wrongSet.add(qId);
        masteredSet.delete(qId);
      }
      sp.masteredIds = [...masteredSet];
      sp.wrongIds = [...wrongSet];

      if (appState.chapterSaveTimer) clearTimeout(appState.chapterSaveTimer);
      appState.chapterSaveTimer = setTimeout(() => {
        appState.chapterSaveTimer = null;
        syncProgressToServer(subjectKey);
      }, 250);
    }
  }

  function resetChapterQuestions(subjectKey, questionIdsOrNull) {
    const store = readChapterStore();
    const scopeKey = getChapterScopeKey();
    const scope = store[scopeKey];
    if (!scope || !Array.isArray(scope[subjectKey])) return;

    if (questionIdsOrNull === null || questionIdsOrNull === undefined) {
      delete scope[subjectKey];
    } else {
      const toRemove = questionIdsOrNull instanceof Set ? questionIdsOrNull : new Set(questionIdsOrNull);
      scope[subjectKey] = scope[subjectKey].filter((id) => !toRemove.has(id));
      if (scope[subjectKey].length === 0) delete scope[subjectKey];
    }
    writeChapterStore(store);
  }

  function formatSec(s) {
    const safe = Math.max(0, Math.floor(s || 0));
    const m = String(Math.floor(safe / 60)).padStart(2, '0');
    const sec = String(safe % 60).padStart(2, '0');
    return m + ':' + sec;
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('ro-RO', { day: '2-digit', month: 'short' }) + ' · ' +
        d.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' });
    } catch (_) {
      return '';
    }
  }

  function subjectIconSvg(iconName) {
    if (iconName === 'code') {
      return '<svg class="ic-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
    }
    return '<svg class="ic-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>';
  }

  // ---------------- THEME & LIQUID MOTION HELPERS ----------------
  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function triggerPop(el, cls) {
    if (!el || prefersReducedMotion()) return;
    const className = cls || 'anim-pop';
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
    el.addEventListener('animationend', () => el.classList.remove(className), { once: true });
  }

  function syncSegmentedControl(container, immediate) {
    if (!container) return;
    const thumb = container.querySelector('.seg-thumb');
    const activeBtn = container.querySelector('.seg-btn.active');
    if (!thumb || !activeBtn || activeBtn.offsetWidth <= 0) return;

    if (immediate || prefersReducedMotion()) {
      thumb.classList.add('no-anim');
    }
    thumb.style.width = activeBtn.offsetWidth + 'px';
    thumb.style.transform = 'translate3d(' + activeBtn.offsetLeft + 'px, 0, 0)';
    if (immediate || prefersReducedMotion()) {
      void thumb.offsetWidth;
      thumb.classList.remove('no-anim');
    }
  }

  function syncAllSegmentedThumbs(immediate) {
    document.querySelectorAll('.segmented-control').forEach((ctrl) => syncSegmentedControl(ctrl, immediate));
  }

  let isSwipeActive = false;

  function initLiquidLight() {
    if (prefersReducedMotion()) return;
    const selector = '.glass-card, .ios-btn, .glass-pill-btn, .icon-glass-btn, .account-pill-btn, .opt-btn, .kpi-tile-interactive, .chapter-row-btn, .chip, .run-card';
    let pendingTarget = null;
    let lastEvent = null;
    let rafId = 0;

    function applyPos(el, e) {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      el.style.setProperty('--mx', (e.clientX - rect.left).toFixed(1) + 'px');
      el.style.setProperty('--my', (e.clientY - rect.top).toFixed(1) + 'px');
    }

    document.addEventListener('pointermove', (e) => {
      if (isSwipeActive || e.pointerType === 'touch') return;
      const target = e.target && e.target.closest ? e.target.closest(selector) : null;
      if (!target) return;
      pendingTarget = target;
      lastEvent = e;
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          if (!isSwipeActive && pendingTarget && lastEvent) applyPos(pendingTarget, lastEvent);
        });
      }
    }, { passive: true });

    let activePressed = null;
    document.addEventListener('pointerdown', (e) => {
      const target = e.target && e.target.closest ? e.target.closest(selector) : null;
      if (!target) return;
      applyPos(target, e);
      activePressed = target;
      target.classList.add('is-pressing');
    }, { passive: true });

    function clearPressed() {
      if (activePressed) {
        activePressed.classList.remove('is-pressing');
        activePressed = null;
      }
    }
    document.addEventListener('pointerup', clearPressed, { passive: true });
    document.addEventListener('pointercancel', clearPressed, { passive: true });
  }

  function applyTheme(isDark) {
    document.documentElement.classList.toggle('dark', isDark);
    $('ic-sun').classList.toggle('hidden', !isDark);
    $('ic-moon').classList.toggle('hidden', isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#000000' : '#eef2f8');
    try { localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch (_) {}
  }

  function toggleTheme() {
    applyTheme(!document.documentElement.classList.contains('dark'));
    triggerPop($('btn-theme'), 'anim-spin');
  }

  // ---------------- OFFLINE / API LAYER ----------------
  function readOfflineDb() {
    try {
      const raw = localStorage.getItem(OFFLINE_DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { users: {}, currentUser: null };
  }

  function writeOfflineDb(db) {
    try { localStorage.setItem(OFFLINE_DB_KEY, JSON.stringify(db)); } catch (_) {}
  }

  async function apiRequest(path, options) {
    if (IS_FILE) {
      return offlineApi(path, options || {});
    }
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options?.headers || {});
    if (appState.token) {
      headers['Authorization'] = 'Bearer ' + appState.token;
    }
    const res = await fetch(path, {
      method: options?.method || 'GET',
      headers,
      credentials: 'include',
      body: options?.body ? JSON.stringify(options.body) : undefined
    });
    const isLocalHost = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
    if (isLocalHost && res.status === 404 && path.startsWith('/api/')) {
      appState.isLocalStatic = true;
      return offlineApi(path, options || {});
    }
    let data = {};
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) {
      const err = new Error(data.error || 'Eroare de rețea.');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function offlineApi(path, options) {
    const db = readOfflineDb();
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body || {};

    if (path === '/api/auth/me' && method === 'GET') {
      const uKey = db.currentUser;
      if (!uKey || !db.users[uKey]) return { user: null, googleEnabled: false };
      const u = db.users[uKey];
      return {
        user: {
          id: u.id,
          username: u.display,
          provider: u.provider || 'local',
          email: u.email || null,
          avatarUrl: u.avatarUrl || null
        },
        googleEnabled: false,
        progress: u.progress || {},
        runs: u.runs || []
      };
    }
    if (path === '/api/auth/logout' && method === 'POST') {
      db.currentUser = null;
      writeOfflineDb(db);
      return { ok: true };
    }
    if (path === '/api/auth/register' && method === 'POST') {
      const name = String(body.username || '').trim();
      const pass = String(body.password || '');
      if (!name || pass.length === 0) {
        const e = new Error('Completează numele de utilizator și parola.');
        e.status = 400; throw e;
      }
      if (pass.length < 4) {
        const e = new Error('Parola trebuie să aibă cel puțin 4 caractere.');
        e.status = 400; throw e;
      }
      const key = name.toLowerCase();
      if (db.users[key]) {
        const e = new Error('Acest nume de utilizator este deja folosit.');
        e.status = 409; throw e;
      }
      const id = Object.keys(db.users).length + 1;
      db.users[key] = { id, display: name, pass, provider: 'local', email: null, avatarUrl: null, progress: {}, runs: [] };
      db.currentUser = key;
      writeOfflineDb(db);
      return {
        user: { id, username: name, provider: 'local', email: null, avatarUrl: null },
        token: 'offline_' + key,
        progress: {},
        runs: []
      };
    }
    if (path === '/api/auth/login' && method === 'POST') {
      const name = String(body.username || '').trim();
      const pass = String(body.password || '');
      if (!name || pass.length === 0) {
        const e = new Error('Completează numele de utilizator și parola.');
        e.status = 400; throw e;
      }
      const key = name.toLowerCase();
      const u = db.users[key];
      if (!u) {
        const e = new Error('Nume de utilizator sau parolă incorectă.');
        e.status = 401; throw e;
      }
      if (u.provider === 'google') {
        const e = new Error('Acest cont folosește autentificarea cu Google. Apasă «Continuă cu Google».');
        e.status = 401; throw e;
      }
      if (u.pass !== pass) {
        const e = new Error('Nume de utilizator sau parolă incorectă.');
        e.status = 401; throw e;
      }
      db.currentUser = key;
      writeOfflineDb(db);
      return {
        user: { id: u.id, username: u.display, provider: 'local', email: null, avatarUrl: null },
        token: 'offline_' + key,
        progress: u.progress || {},
        runs: u.runs || []
      };
    }
    if (path === '/api/auth/google-local' && method === 'POST') {
      const email = String(body.email || '').trim().toLowerCase();
      const rawName = String(body.name || '').trim();
      if (!email || !email.includes('@')) {
        const e = new Error('Introdu o adresă de email Google validă.');
        e.status = 400; throw e;
      }
      const key = 'google:' + email;
      let u = db.users[key];
      if (!u) {
        const displayName = rawName || email.split('@')[0] || 'Utilizator Google';
        const id = Object.keys(db.users).length + 1;
        u = { id, display: displayName, pass: '', provider: 'google', email, avatarUrl: null, progress: {}, runs: [] };
        db.users[key] = u;
      } else if (rawName && rawName !== u.display) {
        u.display = rawName;
      }
      db.currentUser = key;
      writeOfflineDb(db);
      return {
        user: { id: u.id, username: u.display, provider: 'google', email: u.email, avatarUrl: null },
        token: 'offline_' + key,
        progress: u.progress || {},
        runs: u.runs || []
      };
    }

    const u = db.currentUser ? db.users[db.currentUser] : null;
    if (!u) {
      const e = new Error('Autentificare necesară.');
      e.status = 401; throw e;
    }

    if (path.startsWith('/api/progress')) {
      if (method === 'PUT') {
        u.progress[body.subjectKey] = {
          masteredIds: body.masteredIds || [],
          wrongIds: body.wrongIds || [],
          studiedIds: body.studiedIds || [],
          bestPct: body.bestPct ?? null,
          sessionsCount: body.sessionsCount || 0,
          updatedAt: new Date().toISOString()
        };
        writeOfflineDb(db);
        return { ok: true };
      }
      if (method === 'DELETE') {
        const url = new URL('http://local' + path);
        const subj = url.searchParams.get('subject');
        delete u.progress[subj];
        u.runs = (u.runs || []).filter((r) => r.subjectKey !== subj);
        writeOfflineDb(db);
        return { ok: true, progress: u.progress, runs: u.runs };
      }
    }

    if (path.startsWith('/api/runs') && method === 'POST') {
      const run = {
        id: Date.now(),
        subjectKey: body.subjectKey,
        mode: body.mode,
        label: body.label,
        scoreCorrect: body.scoreCorrect,
        scoreTotal: body.scoreTotal,
        grade: body.grade,
        durationSec: body.durationSec,
        timeLimitSec: body.timeLimitSec,
        timedOut: Boolean(body.timedOut),
        categoryBreakdown: body.categoryBreakdown || {},
        createdAt: new Date().toISOString()
      };
      u.runs = [run, ...(u.runs || [])].slice(0, 50);
      if (body.progress) {
        u.progress[body.subjectKey] = {
          masteredIds: body.progress.masteredIds || [],
          wrongIds: body.progress.wrongIds || [],
          studiedIds: body.progress.studiedIds || [],
          bestPct: body.progress.bestPct ?? null,
          sessionsCount: body.progress.sessionsCount || 1,
          updatedAt: new Date().toISOString()
        };
      }
      writeOfflineDb(db);
      return { runId: run.id, progress: u.progress, runs: u.runs };
    }
    return {};
  }

  function renderAvatarEl(el, user) {
    const name = (user && user.username) ? user.username : 'U';
    const initial = name.charAt(0).toUpperCase();
    el.textContent = '';
    if (user && user.avatarUrl) {
      const img = document.createElement('img');
      img.src = user.avatarUrl;
      img.alt = name;
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => { el.textContent = initial; });
      el.appendChild(img);
    } else {
      el.textContent = initial;
    }
  }

  async function initSession() {
    updateAccountButton();
    try {
      const data = await apiRequest('/api/auth/me');
      appState.googleEnabled = Boolean(data && data.googleEnabled);
      if (data && data.user) {
        appState.user = data.user;
        appState.progress = data.progress || {};
        appState.runs = data.runs || [];
      } else {
        appState.user = null;
        appState.progress = {};
        appState.runs = [];
        writeToken('');
      }
    } catch (_) {
      appState.user = null;
    }
    updateAccountButton();
    renderCurrentView();

    const params = new URLSearchParams(window.location.search);
    const authErr = params.get('auth_error');
    if (authErr) {
      params.delete('auth_error');
      const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
      try { window.history.replaceState(null, '', cleanUrl); } catch (_) {}
      const msgMap = {
        google_not_configured: 'Autentificarea cu Google necesită configurarea variabilelor GOOGLE_CLIENT_ID și GOOGLE_CLIENT_SECRET în Netlify.',
        google_cancelled: 'Autentificarea cu Google a fost anulată.',
        google_failed: 'Autentificarea cu Google a eșuat. Încearcă din nou.'
      };
      openAccountModal('login');
      const errEl = $('auth-error');
      errEl.textContent = msgMap[authErr] || 'Autentificarea cu Google a eșuat.';
      errEl.classList.remove('hidden');
    }
  }

  function updateAccountButton() {
    const loggedIn = Boolean(appState.user);
    $('ic-user').classList.toggle('hidden', loggedIn);
    $('account-avatar').classList.toggle('hidden', !loggedIn);
    $('account-sync-dot').classList.toggle('hidden', !loggedIn);
    if (loggedIn) {
      const name = appState.user.username || 'U';
      renderAvatarEl($('account-avatar'), appState.user);
      $('account-btn-label').textContent = name;
    } else {
      $('account-btn-label').textContent = 'Cont';
    }
  }

  // ---------------- NAVIGATION ----------------
  function stopQuizTimer() {
    if (appState.activeSession && appState.activeSession.timerId) {
      clearInterval(appState.activeSession.timerId);
      appState.activeSession.timerId = null;
    }
  }

  function flushStudyProgress() {
    if (appState.study.saveTimer) {
      clearTimeout(appState.study.saveTimer);
      appState.study.saveTimer = null;
      syncProgressToServer(appState.subjectKey);
    }
  }

  const VIEW_DEPTH = { hub: 0, subject: 1, chapters: 2, quiz: 2, study: 2, summary: 3 };

  function switchView(viewName, dir) {
    const prevView = appState.view;
    if (prevView === 'study' && viewName !== 'study') flushStudyProgress();
    if (prevView === 'quiz' && viewName !== 'quiz') {
      stopQuizTimer();
      flushChapterProgress();
    }

    const moveDir = dir || ((VIEW_DEPTH[viewName] ?? 0) >= (VIEW_DEPTH[prevView] ?? 0) ? 'fwd' : 'back');
    appState.view = viewName;
    document.body.classList.toggle('hub-fixed-mode', viewName === 'hub');
    ['hub', 'subject', 'chapters', 'quiz', 'summary', 'study'].forEach((v) => {
      const el = $('view-' + v);
      el.classList.remove('view-enter-fwd', 'view-enter-back');
      el.classList.toggle('hidden', v !== viewName);
    });

    const activeEl = $('view-' + viewName);
    if (activeEl && !prefersReducedMotion()) {
      const animCls = moveDir === 'back' ? 'view-enter-back' : 'view-enter-fwd';
      activeEl.classList.add(animCls);
      activeEl.addEventListener('animationend', () => activeEl.classList.remove(animCls), { once: true });
    }

    const isHub = viewName === 'hub';
    $('btn-nav-back').classList.toggle('hidden', isHub);
    $('nav-brand').classList.toggle('hidden', !isHub);

    if (viewName === 'subject') $('nav-back-label').textContent = 'Materii';
    else if (viewName === 'chapters' || viewName === 'quiz' || viewName === 'summary' || viewName === 'study') {
      $('nav-back-label').textContent = getSubject().shortName;
    }

    if (isHub && $('hub-scroll-area')) {
      $('hub-scroll-area').scrollTop = 0;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    requestAnimationFrame(() => syncAllSegmentedThumbs(true));
  }

  function handleBack() {
    if (appState.view === 'study' && !$('study-deck-panel').classList.contains('hidden')) {
      flushStudyProgress();
      showStudyChapters();
      return;
    }
    if (appState.view === 'quiz' && appState.activeSession && appState.activeSession.runMode === 'ordered') {
      openChaptersMenu('back');
      return;
    }
    if (appState.view === 'chapters' || appState.view === 'quiz' || appState.view === 'summary' || appState.view === 'study') {
      openSubject(appState.subjectKey, 'back');
      return;
    }
    if (appState.view === 'subject') {
      switchView('hub', 'back');
      renderHub();
    }
  }

  function renderCurrentView() {
    if (appState.view === 'hub') renderHub();
    else if (appState.view === 'subject') renderSubjectMenu();
    else if (appState.view === 'chapters') renderChaptersMenu();
    else if (appState.view === 'study') {
      if ($('study-deck-panel').classList.contains('hidden')) renderStudyChapters();
      else renderStudyCard();
    }
  }

  // ---------------- HUB ----------------
  function renderHub() {
    const loggedIn = Boolean(appState.user);
    $('hub-kicker').textContent = loggedIn ? ('CONT ACTIV · ' + appState.user.username.toUpperCase()) : 'SESIUNE EXAMENE';
    $('hub-title').textContent = loggedIn ? ('Bun venit, ' + appState.user.username) : 'Alege materia';

    const stack = $('hub-subjects');
    stack.innerHTML = '';

    SUBJECTS.forEach((s, idx) => {
      const total = s.questions.length;
      const cats = new Set(s.questions.map((q) => q.category)).size;
      let progressHtml = '';

      if (loggedIn) {
        const done = getCompletedSet(s.key).size;
        const pct = Math.round((done / total) * 100);
        const sp = getSubjProgress(s.key);
        progressHtml =
          '<div class="hub-prog-wrap">' +
            '<div class="prog-label-row"><span>Progres curs: <strong>' + done + ' / ' + total + '</strong></span><span>' + pct + '%' +
            (sp.bestPct !== null ? ' · Best ' + sp.bestPct + '%' : '') + '</span></div>' +
            '<div class="ios-progress-track"><div class="ios-progress-fill" style="width:' + pct + '%; background:' + s.accent + '"></div></div>' +
          '</div>';
      } else {
        progressHtml =
          '<div class="muted-text-xs" style="display:flex; align-items:center; gap:6px;">' +
            '<svg class="ic-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
            '<span>Conectează-te pentru a salva progresul</span>' +
          '</div>';
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'glass-card subject-rect-card stagger-in';
      btn.style.setProperty('--stagger-i', String(idx));
      btn.innerHTML =
        '<div class="subj-card-top">' +
          '<div class="subj-card-left">' +
            '<div class="subj-icon-box" style="background:' + s.accent + '">' + subjectIconSvg(s.icon) + '</div>' +
            '<div>' +
              '<div class="subj-card-title">' + escapeHtml(s.name) + '</div>' +
              '<div class="subj-card-summary">' + escapeHtml(s.summary) + '</div>' +
            '</div>' +
          '</div>' +
          '<svg class="ic chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>' +
        '</div>' +
        '<div class="subj-card-meta">' +
          '<div class="meta-pills">' +
            '<span class="pill-tag">' + total + ' grile</span>' +
            '<span class="pill-tag">' + cats + ' capitole</span>' +
          '</div>' +
        '</div>' +
        progressHtml;

      btn.addEventListener('animationend', () => {
        btn.classList.remove('stagger-in');
        btn.setAttribute('data-scroll-fx', '1');
      }, { once: true });
      btn.addEventListener('click', () => openSubject(s.key));
      stack.appendChild(btn);
    });

    const bottom = $('hub-bottom');
    if (!loggedIn) {
      bottom.innerHTML =
        '<div class="glass-card guest-cta-card hub-bottom-card stagger-in" style="--stagger-i:' + SUBJECTS.length + '">' +
          '<div>' +
            '<div class="card-title">Progres &amp; Istoric Run-uri (Opțional)</div>' +
            '<div class="muted-text-sm">Poți rezolva orice test și fără cont. Creează un cont simplu cu nume și parolă pentru a-ți salva progresul între telefon și PC.</div>' +
          '</div>' +
          '<button type="button" class="ios-btn ios-btn-primary ios-btn-sm" id="hub-login-btn">Logare / Creare cont</button>' +
        '</div>';
      $('hub-login-btn').addEventListener('click', () => openAccountModal('login'));
    } else {
      const recent = appState.runs.slice(0, 3);
      if (recent.length === 0) {
        bottom.innerHTML =
          '<div class="glass-card hub-bottom-card stagger-in" style="--stagger-i:' + SUBJECTS.length + '">' +
            '<div class="card-title">Istoric sesiuni</div>' +
            '<p class="muted-text-sm" style="margin-top:4px;">Nu ai încă niciun test finalizat pe acest cont. Alege o materie și pornește primul test!</p>' +
          '</div>';
      } else {
        bottom.innerHTML =
          '<div class="glass-card hub-bottom-card stagger-in" style="--stagger-i:' + SUBJECTS.length + '">' +
            '<div class="card-head-row" style="margin-bottom:10px;"><h3 class="card-title">Ultimele sesiuni</h3><span class="pill-tag">' + appState.runs.length + ' total</span></div>' +
            '<div class="runs-list">' +
              recent.map((r) => {
                const s = getSubject(r.subjectKey);
                return '<div class="run-card" data-open-subj="' + escapeHtml(r.subjectKey) + '">' +
                  '<div class="run-card-top">' +
                    '<div><strong>' + escapeHtml(s.shortName) + '</strong> · ' + escapeHtml(r.label) + '<div class="muted-text-xs">' + escapeHtml(formatDate(r.createdAt)) + '</div></div>' +
                    '<div style="text-align:right;"><span class="run-grade">Nota ' + Number(r.grade).toFixed(2) + '</span><div class="muted-text-xs">' + r.scoreCorrect + '/' + r.scoreTotal + ' · ' + formatSec(r.durationSec) + '</div></div>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';
        bottom.querySelectorAll('[data-open-subj]').forEach((el) => {
          el.addEventListener('click', () => openSubject(el.getAttribute('data-open-subj')));
        });
      }
    }
    const bottomCard = bottom.querySelector('.hub-bottom-card');
    if (bottomCard) {
      bottomCard.addEventListener('animationend', () => {
        bottomCard.classList.remove('stagger-in');
        bottomCard.setAttribute('data-scroll-fx', '1');
      }, { once: true });
    }
    updateHubScrollMotion();
  }

  let hubScrollRaf = 0;
  function updateHubScrollMotion() {
    const scroller = $('hub-scroll-area');
    if (!scroller || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const viewRect = scroller.getBoundingClientRect();
    if (viewRect.height <= 0) return;

    scroller.querySelectorAll('.subject-rect-card, .hub-bottom-card').forEach((card) => {
      const r = card.getBoundingClientRect();
      const topDist = r.bottom - viewRect.top;
      const botDist = viewRect.bottom - r.top;
      let vis = 1;
      if (topDist < 56) vis = Math.max(0, Math.min(1, topDist / 56));
      else if (botDist < 56) vis = Math.max(0, Math.min(1, botDist / 56));
      const scale = (0.965 + 0.035 * vis).toFixed(4);
      const opacity = (0.70 + 0.30 * vis).toFixed(3);
      card.style.setProperty('--scroll-scale', scale);
      card.style.setProperty('--scroll-opacity', opacity);
    });
  }

  function bindHubScrollMotion() {
    const scroller = $('hub-scroll-area');
    if (!scroller) return;
    scroller.addEventListener('scroll', () => {
      if (hubScrollRaf) return;
      hubScrollRaf = requestAnimationFrame(() => {
        hubScrollRaf = 0;
        updateHubScrollMotion();
      });
    }, { passive: true });
  }

  // ---------------- SUBJECT MENU ----------------
  function openSubject(key, dir) {
    appState.subjectKey = key;
    const s = getSubject(key);
    appState.randomCount = s.counts[0];
    switchView('subject', dir);
    renderSubjectMenu();
  }

  function renderSubjectMenu() {
    const s = getSubject();
    const total = s.questions.length;
    const loggedIn = Boolean(appState.user);

    $('subj-badge-icon').style.background = s.accent;
    $('subj-badge-icon').innerHTML = subjectIconSvg(s.icon);
    $('subj-title').textContent = s.name;
    $('subj-desc').textContent = s.summary + ' · ' + total + ' grile';

    const progArea = $('subj-progress-area');
    const wrongBanner = $('subj-wrong-banner');
    const runsCard = $('subj-runs-card');

    if (loggedIn) {
      const sp = getSubjProgress(s.key);
      const completedCount = getCompletedSet(s.key).size;
      progArea.innerHTML =
        '<div class="kpi-grid">' +
          '<button type="button" class="kpi-tile kpi-tile-interactive" data-kpi="completed"><div class="kpi-val">' + completedCount + ' / ' + total + '</div><div class="kpi-lbl">Parcurse</div></button>' +
          '<button type="button" class="kpi-tile kpi-tile-interactive" data-kpi="mastered"><div class="kpi-val">' + sp.masteredIds.length + '</div><div class="kpi-lbl">Stăpânite</div></button>' +
          '<button type="button" class="kpi-tile kpi-tile-interactive" data-kpi="wrong"><div class="kpi-val">' + sp.wrongIds.length + '</div><div class="kpi-lbl">Greșeli active</div></button>' +
          '<button type="button" class="kpi-tile kpi-tile-interactive" data-kpi="best"><div class="kpi-val">' + (sp.bestPct !== null ? sp.bestPct + '%' : '—') + '</div><div class="kpi-lbl">Cel mai bun scor</div></button>' +
        '</div>' +
        '<div class="prog-actions-row">' +
          '<span class="muted-text-xs">' + sp.sessionsCount + ' teste finalizate</span>' +
          '<button type="button" class="ios-btn ios-btn-ghost ios-btn-sm" id="btn-reset-subj">Resetează progres</button>' +
        '</div>';
      progArea.querySelectorAll('[data-kpi]').forEach((tile) => {
        tile.addEventListener('click', () => openKpiModal(tile.getAttribute('data-kpi')));
      });
      $('btn-reset-subj').addEventListener('click', resetSubjectProgress);

      if (sp.wrongIds.length > 0) {
        $('subj-wrong-txt').textContent = 'Ai ' + sp.wrongIds.length + ' întrebări greșite active';
        wrongBanner.classList.remove('hidden');
      } else {
        wrongBanner.classList.add('hidden');
      }

      const subjRuns = appState.runs.filter((r) => r.subjectKey === s.key);
      runsCard.classList.remove('hidden');
      $('subj-runs-count').textContent = String(subjRuns.length);
      if (subjRuns.length === 0) {
        $('subj-runs-list').innerHTML = '<div class="muted-text-sm">Încă nu ai run-uri salvate la această materie.</div>';
      } else {
        $('subj-runs-list').innerHTML = subjRuns.map((r) => {
          const bkEntries = Object.entries(r.categoryBreakdown || {});
          const bkHtml = bkEntries.length
            ? '<div class="run-breakdown hidden">' + bkEntries.map(([cat, st]) => {
                const pct = st.total ? Math.round((st.ok / st.total) * 100) : 0;
                return '<div class="bk-row"><span>' + escapeHtml(cat) + '</span><strong>' + st.ok + '/' + st.total + ' (' + pct + '%)</strong></div>';
              }).join('') + '</div>'
            : '';
          return '<div class="run-card">' +
            '<div class="run-card-top">' +
              '<div>' +
                '<div style="font-weight:700; font-size:14px;">' + escapeHtml(r.label) +
                (r.timedOut ? ' <span class="pill-tag" style="color:var(--bad);">Timp expirat</span>' : '') + '</div>' +
                '<div class="muted-text-xs">' + escapeHtml(formatDate(r.createdAt)) + ' · ' + formatSec(r.durationSec) +
                (r.timeLimitSec ? ' / ' + formatSec(r.timeLimitSec) : '') + '</div>' +
              '</div>' +
              '<div style="text-align:right;"><div class="run-grade">Nota ' + Number(r.grade).toFixed(2) + '</div><div class="muted-text-xs">' + r.scoreCorrect + '/' + r.scoreTotal + ' corecte</div></div>' +
            '</div>' +
            bkHtml +
          '</div>';
        }).join('');
        $('subj-runs-list').querySelectorAll('.run-card').forEach((card) => {
          card.addEventListener('click', () => {
            const bk = card.querySelector('.run-breakdown');
            if (bk) bk.classList.toggle('hidden');
          });
        });
      }
    } else {
      progArea.innerHTML =
        '<div class="lock-banner">' +
          '<div class="muted-text-sm">Ai acces complet la toate grilele. Conectează-te pentru a salva progresul pe capitole și run-urile anterioare.</div>' +
          '<button type="button" class="ios-btn ios-btn-primary ios-btn-sm" id="btn-subj-login">Conectare</button>' +
        '</div>';
      $('btn-subj-login').addEventListener('click', () => openAccountModal('login'));
      wrongBanner.classList.add('hidden');
      runsCard.classList.add('hidden');
    }

    // Count chips
    if (!s.counts.includes(appState.randomCount)) {
      appState.randomCount = s.counts[0];
    }
    const chipsEl = $('random-count-chips');
    chipsEl.innerHTML = '';
    s.counts.forEach((cnt) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (cnt === appState.randomCount ? ' active' : '');
      b.textContent = cnt === total ? ('Toate (' + cnt + ')') : (cnt + ' grile');
      b.addEventListener('click', () => {
        appState.randomCount = cnt;
        chipsEl.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
        b.classList.add('active');
        triggerPop(b, 'anim-pop');
        syncModeUI();
      });
      chipsEl.appendChild(b);
    });

    syncModeUI();

    // Study & Swipe CTA subtitle
    if (loggedIn) {
      const studiedSet = new Set(getSubjProgress(s.key).studiedIds);
      $('study-cta-sub').textContent = 'Parcurse în studiu: ' + studiedSet.size + ' / ' + total + ' · Cu explicații & swipe';
    } else {
      $('study-cta-sub').textContent = 'Pe capitole, răspuns corect și explicație completă';
    }

    // Quiz pe capitole CTA subtitle
    const chapAnswered = getChapterAnsweredSet(s.key).size;
    const catCount = new Set(s.questions.map((q) => q.category)).size;
    $('chapters-cta-sub').textContent = chapAnswered > 0
      ? ('Parcurse: ' + chapAnswered + ' / ' + total + ' grile · ' + catCount + ' capitole')
      : (catCount + ' capitole · ' + total + ' grile · Salvare automată');
  }

  function syncModeUI() {
    const isExam = appState.evalMode === 'exam';
    $('seg-practice').classList.toggle('active', !isExam);
    $('seg-exam').classList.toggle('active', isExam);
    syncSegmentedControl($('seg-practice').closest('.segmented-control'), false);

    const collapseEl = $('sim-settings-collapse');
    if (collapseEl) {
      collapseEl.classList.toggle('is-collapsed', isExam);
      collapseEl.setAttribute('aria-hidden', isExam ? 'true' : 'false');
    }

    const s = getSubject();
    const examCount = Math.min(20, s ? s.questions.length : 20);
    const n = appState.randomCount;
    const timerRow = $('row-timer-toggle');
    const timerChk = $('chk-use-timer');
    const startBtn = $('btn-start-random');

    startBtn.classList.toggle('ios-btn-exam-red', isExam);
    startBtn.classList.toggle('ios-btn-primary', !isExam);

    if (isExam) {
      $('mode-helper-txt').textContent = examCount + ' grile random · variante amestecate · ' + examCount + ' min cu auto-predare la 00:00.';
      startBtn.textContent = 'Începe Examenul (' + examCount + ' min)';
    } else {
      $('mode-helper-txt').textContent = 'Verificare instant și explicație după fiecare răspuns.';
      timerChk.disabled = false;
      timerRow.classList.remove('locked');
      $('timer-sub-note').textContent = 'Începe de la 00:00 și măsoară cât a durat';
      startBtn.textContent = 'Pornește Practica (' + n + ' grile)';
    }
  }

  function openChaptersMenu(dir) {
    switchView('chapters', dir);
    renderChaptersMenu();
  }

  function renderChaptersMenu() {
    const s = getSubject();
    const answeredSet = getChapterAnsweredSet(s.key);
    $('chapters-subj-title').textContent = 'Quiz pe capitole — ' + s.shortName;
    $('btn-reset-all-chapters').classList.toggle('hidden', answeredSet.size === 0);

    const listEl = $('chapters-menu-list');
    listEl.innerHTML = '';

    const byCat = {};
    for (const q of s.questions) {
      if (!byCat[q.category]) byCat[q.category] = [];
      byCat[q.category].push(q);
    }

    const cats = s.categoryOrder.filter((c) => byCat[c]).concat(Object.keys(byCat).filter((c) => !s.categoryOrder.includes(c)));
    for (const cat of cats) {
      const catQuestions = byCat[cat];
      const total = catQuestions.length;
      const done = catQuestions.filter((q) => answeredSet.has(q.id)).length;
      const remaining = total - done;
      const pct = total ? Math.round((done / total) * 100) : 0;

      const row = document.createElement('div');
      row.className = 'chapter-row-btn';
      row.setAttribute('role', 'button');
      row.setAttribute('tabindex', '0');

      const badgeCls = done >= total ? 'pill-tag done-pill' : 'pill-tag';
      const badgeTxt = done >= total
        ? ('Completat ✓ (' + total + '/' + total + ')')
        : (done > 0 ? (done + ' / ' + total + ' · ' + remaining + ' rămase') : (total + ' grile'));

      row.innerHTML =
        '<div class="chapter-row-top">' +
          '<span>' + escapeHtml(cat) + '</span>' +
          '<div class="chapter-row-actions">' +
            '<span class="' + badgeCls + '">' + escapeHtml(badgeTxt) + '</span>' +
            (done > 0 ? '<button type="button" class="chapter-reset-btn" aria-label="Resetează capitolul">Resetează</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="ios-progress-track"><div class="ios-progress-fill" style="width:' + pct + '%; background:' + s.accent + '"></div></div>';

      const resetBtn = row.querySelector('.chapter-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          resetChapterQuestions(s.key, catQuestions.map((q) => q.id));
          renderChaptersMenu();
        });
      }

      row.addEventListener('click', () => startCategory(cat));
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startCategory(cat);
        }
      });

      listEl.appendChild(row);
    }
  }

  function buildChapterBtn(title, total, done, showProgress, accent, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chapter-row-btn';
    const pct = total ? Math.round((done / total) * 100) : 0;
    const badgeText = showProgress ? (done + ' / ' + total + ' parcurse') : (total + ' grile');
    b.innerHTML =
      '<div class="chapter-row-top"><span>' + escapeHtml(title) + '</span><span class="pill-tag">' + badgeText + '</span></div>' +
      (showProgress ? '<div class="ios-progress-track"><div class="ios-progress-fill" style="width:' + pct + '%; background:' + accent + '"></div></div>' : '');
    b.addEventListener('click', onClick);
    return b;
  }

  // ---------------- QUIZ SESSION & DUAL TIMERS ----------------
  function shuffleArr(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startRandom() {
    const s = getSubject();
    if (appState.evalMode === 'exam') {
      const count = Math.min(20, s.questions.length);
      const list = shuffleArr(s.questions).slice(0, count);
      startSession(list, 'Examen Real (' + list.length + ')', true, 'exam', true, 'exam');
      return;
    }
    const shufOpts = $('chk-shuffle-opts').checked;
    const withTimer = $('chk-use-timer').checked;
    const list = shuffleArr(s.questions).slice(0, appState.randomCount);
    startSession(list, 'Mod Practică (' + list.length + ')', shufOpts, 'practice', withTimer, 'practice');
  }

  function startCategory(cat) {
    const s = getSubject();
    const catQuestions = s.questions.filter((q) => q.category === cat);
    if (catQuestions.length === 0) return;

    const answeredSet = getChapterAnsweredSet(s.key);
    let remaining = catQuestions.filter((q) => !answeredSet.has(q.id));
    if (remaining.length === 0) {
      resetChapterQuestions(s.key, catQuestions.map((q) => q.id));
      remaining = [...catQuestions];
    }
    startSession(remaining, cat, false, 'practice', true, 'ordered');
  }

  function startSavedWrong() {
    const s = getSubject();
    const wrongSet = new Set(getSubjProgress(s.key).wrongIds);
    const list = s.questions.filter((q) => wrongSet.has(q.id));
    if (list.length === 0) return;
    startSession(list, 'Greșeli salvate (' + list.length + ')', false, 'practice', true, 'wrong');
  }

  function startSession(questionsList, label, shufOpts, mode, withTimer, runModeOverride) {
    stopQuizTimer();
    const items = questionsList.map((q) => {
      let mapped = q.options.map((text, i) => ({ text, isCorrect: i === q.correct }));
      if (shufOpts) mapped = shuffleArr(mapped);
      return {
        q,
        mapped,
        correctIdx: mapped.findIndex((o) => o.isCorrect),
        selectedIdx: null,
        flagged: false
      };
    });

    const isExam = mode === 'exam';
    const timeLimitSec = isExam ? items.length * 60 : null;

    appState.activeSession = {
      subjectKey: appState.subjectKey,
      label,
      mode,
      runMode: runModeOverride || mode,
      items,
      idx: 0,
      withTimer: isExam ? true : withTimer,
      elapsedSec: 0,
      timeLimitSec,
      remainingSec: timeLimitSec,
      timerId: null,
      finished: false
    };

    const timerEl = $('q-timer');
    timerEl.classList.remove('timer-warn', 'timer-crit');

    if (appState.activeSession.withTimer) {
      timerEl.classList.remove('hidden');
      if (isExam) {
        timerEl.textContent = formatSec(timeLimitSec);
        appState.activeSession.timerId = setInterval(() => {
          const ses = appState.activeSession;
          if (!ses || ses.finished) return;
          ses.elapsedSec++;
          ses.remainingSec--;
          const rem = Math.max(0, ses.remainingSec);
          timerEl.textContent = formatSec(rem);
          const warnAt = Math.min(300, Math.floor(ses.timeLimitSec * 0.25));
          timerEl.classList.toggle('timer-crit', rem <= 60);
          timerEl.classList.toggle('timer-warn', rem > 60 && rem <= warnAt);
          if (rem <= 0) {
            finishQuiz({ timedOut: true });
          }
        }, 1000);
      } else {
        timerEl.textContent = '00:00';
        appState.activeSession.timerId = setInterval(() => {
          const ses = appState.activeSession;
          if (!ses || ses.finished) return;
          ses.elapsedSec++;
          timerEl.textContent = formatSec(ses.elapsedSec);
        }, 1000);
      }
    } else {
      timerEl.classList.add('hidden');
    }

    switchView('quiz');
    renderQuiz();
  }

  function renderQuiz(meta) {
    const ses = appState.activeSession;
    if (!ses) return;
    const item = ses.items[ses.idx];
    const q = item.q;
    const total = ses.items.length;

    let ok = 0, bad = 0, ans = 0;
    for (const it of ses.items) {
      if (it.selectedIdx !== null) {
        ans++;
        if (it.selectedIdx === it.correctIdx) ok++; else bad++;
      }
    }

    $('q-cat').textContent = q.category;
    $('q-src').textContent = '#' + q.id + ' · ' + q.source;
    $('q-progress').textContent = ans + ' / ' + total;
    $('nav-ans-desktop').textContent = (ses.idx + 1) + '/' + total;
    $('nav-ans-mobile').textContent = (ses.idx + 1) + '/' + total;
    $('quiz-prog-fill').style.width = ((ans / total) * 100) + '%';

    const okEl = $('q-ok');
    const badEl = $('q-bad');
    if (ses.mode === 'exam') {
      okEl.classList.add('hidden');
      badEl.classList.add('hidden');
    } else {
      okEl.classList.remove('hidden');
      badEl.classList.remove('hidden');
      okEl.textContent = '✓ ' + ok;
      badEl.textContent = '✗ ' + bad;
      if (meta && typeof meta.justPicked === 'number') {
        triggerPop(meta.justPicked === item.correctIdx ? okEl : badEl, 'anim-pop');
      }
    }

    const optsEl = $('q-opts');
    const sameQuestion = optsEl._sessionRef === ses && optsEl._renderedIdx === ses.idx && optsEl.children.length === item.mapped.length;
    const locked = ses.mode === 'practice' && item.selectedIdx !== null;

    if (!sameQuestion) {
      $('q-text').textContent = q.enunt;
      const codeEl = $('q-code');
      if (q.code) {
        codeEl.textContent = q.code;
        codeEl.classList.remove('hidden');
        codeEl.scrollLeft = 0;
      } else {
        codeEl.classList.add('hidden');
      }

      optsEl.innerHTML = '';
      item.mapped.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'opt-btn';
        btn.innerHTML = '<span class="opt-letter">' + (LETTERS[i] || (i + 1)) + '</span><span>' + escapeHtml(opt.text) + '</span>';
        btn.addEventListener('click', () => pickOption(i));
        optsEl.appendChild(btn);
      });
      optsEl._sessionRef = ses;
      optsEl._renderedIdx = ses.idx;
    }

    Array.from(optsEl.children).forEach((btn, i) => {
      btn.disabled = locked;
      btn.classList.remove('selected', 'correct', 'wrong', 'anim-just-selected', 'anim-just-ok', 'anim-just-wrong');
      if (ses.mode === 'practice' && item.selectedIdx !== null) {
        if (i === item.correctIdx) btn.classList.add('correct');
        else if (i === item.selectedIdx) btn.classList.add('wrong');
      } else if (ses.mode === 'exam' && i === item.selectedIdx) {
        btn.classList.add('selected');
      }
      if (meta && meta.justPicked === i && !prefersReducedMotion()) {
        if (ses.mode === 'exam') btn.classList.add('anim-just-selected');
        else if (i === item.correctIdx) btn.classList.add('anim-just-ok');
        else btn.classList.add('anim-just-wrong');
      }
    });

    const expEl = $('q-exp');
    if (ses.mode === 'practice' && item.selectedIdx !== null) {
      const wasHidden = expEl.classList.contains('hidden');
      expEl.innerHTML = q.explanation
        ? '<strong>Explicație:</strong> ' + escapeHtml(q.explanation)
        : '<strong>Răspuns corect:</strong> ' + LETTERS[item.correctIdx];
      expEl.classList.remove('hidden');
      if (wasHidden && meta && typeof meta.justPicked === 'number' && !prefersReducedMotion()) {
        expEl.classList.remove('anim-exp-enter');
        void expEl.offsetWidth;
        expEl.classList.add('anim-exp-enter');
      }
    } else {
      expEl.classList.remove('anim-exp-enter');
      expEl.classList.add('hidden');
    }

    $('btn-q-prev').disabled = ses.idx === 0;
    const flagBtn = $('btn-q-flag');
    flagBtn.classList.toggle('flagged', item.flagged);
    if (meta && meta.justFlagged) triggerPop(flagBtn, 'anim-pop');
    $('flag-txt').textContent = item.flagged ? 'Marcată' : 'Revizuire';

    const allAnswered = ans === total;
    const nextBtn = $('btn-q-next');
    nextBtn.textContent = allAnswered ? 'Finalizează →' : 'Următoarea →';
    nextBtn.disabled = !allAnswered && findSmartNextQuizIdx(ses) === null;

    ['btn-finish-desktop', 'btn-finish-mobile'].forEach((id) => {
      const fBtn = $(id);
      if (!fBtn) return;
      fBtn.disabled = !allAnswered;
      fBtn.title = allAnswered ? '' : 'Răspunde la toate întrebările pentru a finaliza';
    });

    renderNavGrids(ses);
  }

  function renderNavGrids(ses) {
    ['nav-grid-desktop', 'nav-grid-mobile'].forEach((gridId) => {
      const nav = $(gridId);
      if (nav._sesRef !== ses || nav.children.length !== ses.items.length) {
        nav.innerHTML = '';
        ses.items.forEach((_, i) => {
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'nav-cell';
          cell.textContent = String(i + 1);
          cell.addEventListener('click', () => {
            ses.idx = i;
            closeMapSheet();
            renderQuiz();
          });
          nav.appendChild(cell);
        });
        nav._sesRef = ses;
      }

      ses.items.forEach((it, i) => {
        const cell = nav.children[i];
        if (!cell) return;
        let cls = 'nav-cell';
        if (i === ses.idx) cls += ' cur';
        if (it.flagged) cls += ' flagged';
        if (it.selectedIdx !== null) {
          if (ses.mode === 'exam') cls += ' ans';
          else cls += (it.selectedIdx === it.correctIdx ? ' ok' : ' bad');
        }
        if (cell.className !== cls) cell.className = cls;
      });
    });
  }

  function pickOption(sel) {
    const ses = appState.activeSession;
    if (!ses || ses.finished) return;
    const item = ses.items[ses.idx];
    if (ses.mode === 'practice' && item.selectedIdx !== null) return;
    item.selectedIdx = sel;
    if (ses.runMode === 'ordered') {
      markChapterQuestionAnswered(ses.subjectKey, item.q.id, sel === item.correctIdx);
    }
    renderQuiz({ justPicked: sel });
  }

  function toggleFlag() {
    const ses = appState.activeSession;
    if (!ses) return;
    ses.items[ses.idx].flagged = !ses.items[ses.idx].flagged;
    renderQuiz({ justFlagged: true });
  }

  function findSmartNextQuizIdx(ses) {
    if (!ses || !ses.items || ses.items.length === 0) return null;
    const hasUnansweredAfter = ses.items.some((it, i) => i > ses.idx && it.selectedIdx === null);
    if (ses.idx + 1 < ses.items.length && hasUnansweredAfter) {
      return ses.idx + 1;
    }
    const firstUnans = ses.items.findIndex((it) => it.selectedIdx === null);
    if (firstUnans !== -1 && firstUnans !== ses.idx) {
      return firstUnans;
    }
    if (ses.idx + 1 < ses.items.length) {
      return ses.idx + 1;
    }
    return null;
  }

  function goQuizDelta(delta) {
    const ses = appState.activeSession;
    if (!ses || ses.finished) return;
    if (delta < 0 && ses.idx > 0) {
      appState.quizSwipe.animateStep(-1, () => {
        ses.idx--;
        renderQuiz();
      });
    } else if (delta > 0) {
      const allAnswered = ses.items.every((it) => it.selectedIdx !== null);
      if (allAnswered) {
        finishQuiz({ timedOut: false });
        return;
      }
      const nextIdx = findSmartNextQuizIdx(ses);
      if (nextIdx !== null) {
        appState.quizSwipe.animateStep(1, () => {
          ses.idx = nextIdx;
          renderQuiz();
        });
      }
    }
  }

  async function finishQuiz(opts) {
    const ses = appState.activeSession;
    if (!ses || ses.finished) return;
    const timedOut = Boolean(opts && opts.timedOut);
    if (!timedOut) {
      const firstUnans = ses.items.findIndex((it) => it.selectedIdx === null);
      if (firstUnans !== -1) {
        if (firstUnans !== ses.idx) {
          ses.idx = firstUnans;
          renderQuiz();
        }
        return;
      }
    }
    ses.finished = true;
    stopQuizTimer();
    closeMapSheet();
    let ok = 0, bad = 0, unans = 0;
    const catStats = {};
    const wrongItems = [];
    const newMastered = [];
    const newWrong = [];

    for (const it of ses.items) {
      const c = it.q.category;
      if (!catStats[c]) catStats[c] = { ok: 0, total: 0 };
      catStats[c].total++;
      if (it.selectedIdx === null) {
        unans++;
        wrongItems.push(it.q);
      } else if (it.selectedIdx === it.correctIdx) {
        ok++;
        catStats[c].ok++;
        newMastered.push(it.q.id);
      } else {
        bad++;
        wrongItems.push(it.q);
        newWrong.push(it.q.id);
      }
    }

    const total = ses.items.length;
    const pct = Math.round((ok / total) * 100);
    const grade = Number(((ok / total) * 10).toFixed(2));
    ses.wrongItems = wrongItems;

    switchView('summary');
    $('sum-timeout-banner').classList.toggle('hidden', !timedOut);
    $('sum-mode').textContent = getSubject(ses.subjectKey).name + ' · ' + ses.label +
      (ses.mode === 'exam' ? ' · Examen Real' : ' · Mod Practică');
    $('sum-grade').textContent = 'Nota ' + grade.toFixed(2) + ' / 10';

    const statusPill = $('sum-status-pill');
    if (ses.mode === 'exam') {
      const passed = grade >= 5;
      statusPill.textContent = passed ? 'Admis' : 'Respins';
      statusPill.style.color = passed ? 'var(--ok)' : 'var(--bad)';
      statusPill.style.background = passed ? 'var(--ok-bg)' : 'var(--bad-bg)';
      statusPill.classList.remove('hidden');
    } else {
      statusPill.classList.add('hidden');
    }

    $('sum-breakdown').innerHTML =
      ok + ' / ' + total + ' corecte (' + pct + '%) · Greșite: ' + bad +
      (unans ? ' · Nerăspunse: ' + unans : '');

    const timeEl = $('sum-time');
    if (ses.withTimer) {
      timeEl.textContent = ses.timeLimitSec
        ? ('Timp: ' + formatSec(ses.elapsedSec) + ' / ' + formatSec(ses.timeLimitSec))
        : ('Durată: ' + formatSec(ses.elapsedSec));
      timeEl.classList.remove('hidden');
    } else {
      timeEl.classList.add('hidden');
    }

    $('sum-cats').innerHTML = Object.entries(catStats).map(([cat, st]) => {
      const p = Math.round((st.ok / st.total) * 100);
      return '<div style="margin-bottom: 10px;">' +
        '<div class="bk-row"><span>' + escapeHtml(cat) + '</span><strong>' + st.ok + '/' + st.total + ' (' + p + '%)</strong></div>' +
        '<div class="ios-progress-track"><div class="ios-progress-fill" style="width:' + p + '%"></div></div>' +
      '</div>';
    }).join('');

    const retryBtn = $('btn-retry-wrong');
    if (wrongItems.length > 0) {
      retryBtn.textContent = 'Reia doar greșelile (' + wrongItems.length + ')';
      retryBtn.classList.remove('hidden');
    } else {
      retryBtn.classList.add('hidden');
    }

    renderReview(wrongItems.length > 0 ? 'wrong' : 'all');

    // Persist if logged in
    if (appState.user) {
      $('sum-sync-note').textContent = 'Se salvează în cont...';
      const cur = getSubjProgress(ses.subjectKey);
      const masteredSet = new Set(cur.masteredIds);
      const wrongSet = new Set(cur.wrongIds);
      newMastered.forEach((id) => { masteredSet.add(id); wrongSet.delete(id); });
      newWrong.forEach((id) => wrongSet.add(id));
      const updatedProg = {
        masteredIds: [...masteredSet],
        wrongIds: [...wrongSet],
        studiedIds: cur.studiedIds,
        bestPct: cur.bestPct === null ? pct : Math.max(cur.bestPct, pct),
        sessionsCount: cur.sessionsCount + 1
      };
      try {
        const res = await apiRequest('/api/runs', {
          method: 'POST',
          body: {
            subjectKey: ses.subjectKey,
            mode: ses.runMode,
            label: ses.label,
            scoreCorrect: ok,
            scoreTotal: total,
            grade,
            durationSec: ses.elapsedSec,
            timeLimitSec: ses.timeLimitSec,
            timedOut,
            categoryBreakdown: catStats,
            progress: updatedProg
          }
        });
        if (res.progress) appState.progress = res.progress;
        if (res.runs) appState.runs = res.runs;
        $('sum-sync-note').textContent = 'Salvat în contul tău';
      } catch (_) {
        $('sum-sync-note').textContent = 'Nu s-a putut sincroniza';
      }
    } else {
      $('sum-sync-note').textContent = 'Mod vizitator (nesalvat)';
    }
  }

  function renderReview(filter) {
    $('rev-filter-wrong').classList.toggle('active', filter === 'wrong');
    $('rev-filter-all').classList.toggle('active', filter === 'all');
    syncSegmentedControl($('rev-filter-wrong').closest('.segmented-control'), false);

    const ses = appState.activeSession;
    const items = ses.items.filter((it) => filter === 'all' || it.selectedIdx !== it.correctIdx);
    const revEl = $('sum-review');
    if (items.length === 0) {
      revEl.innerHTML = '<p class="muted-text-sm">Felicitări! Nu ai nicio întrebare greșită în această sesiune.</p>';
      return;
    }
    revEl.innerHTML = items.map((it) => {
      const q = it.q;
      const isOk = it.selectedIdx === it.correctIdx;
      const userTxt = it.selectedIdx === null ? 'Nerăspuns' : (LETTERS[it.selectedIdx] + '. ' + it.mapped[it.selectedIdx].text);
      const corTxt = LETTERS[it.correctIdx] + '. ' + it.mapped[it.correctIdx].text;
      return '<div class="rev-item">' +
        '<div class="muted-text-xs" style="margin-bottom:4px;"><strong>#' + q.id + '</strong> · ' + escapeHtml(q.category) + '</div>' +
        '<div style="font-weight:600; margin-bottom:8px;">' + escapeHtml(q.enunt) + '</div>' +
        (q.code ? '<pre class="code-box">' + escapeHtml(q.code) + '</pre>' : '') +
        '<div style="font-size:13.5px; margin-bottom:4px; color:' + (isOk ? 'var(--ok)' : 'var(--bad)') + ';">Răspunsul tău: ' + escapeHtml(userTxt) + '</div>' +
        (!isOk ? '<div style="font-size:13.5px; margin-bottom:4px; color:var(--ok);">Răspuns corect: ' + escapeHtml(corTxt) + '</div>' : '') +
        (q.explanation ? '<div class="exp-box" style="margin-top:8px;">' + escapeHtml(q.explanation) + '</div>' : '') +
      '</div>';
    }).join('');
  }

  // ---------------- STUDY MODE (CHAPTERS + SWIPE DECK) ----------------
  function openStudy() {
    switchView('study');
    $('study-search').value = '';
    $('study-only-code').checked = false;
    showStudyChapters();
  }

  function showStudyChapters() {
    $('study-chapters-panel').classList.remove('hidden');
    $('study-deck-panel').classList.add('hidden');
    renderStudyChapters();
  }

  function renderStudyChapters() {
    const s = getSubject();
    const loggedIn = Boolean(appState.user);
    const studiedSet = loggedIn ? new Set(getSubjProgress(s.key).studiedIds) : null;
    const onlyCode = $('study-only-code').checked;
    const query = ($('study-search').value || '').trim().toLowerCase();

    $('study-subj-title').textContent = 'Mod Studiu — ' + s.shortName;

    const searchRes = $('study-search-results');
    const basePool = onlyCode ? s.questions.filter((q) => Boolean(q.code)) : s.questions;

    if (query || onlyCode) {
      const matches = basePool.filter((q) => !query || (
        q.enunt.toLowerCase().includes(query) ||
        (q.code && q.code.toLowerCase().includes(query)) ||
        q.options.some((o) => o.toLowerCase().includes(query))
      ));
      searchRes.classList.remove('hidden');
      searchRes.innerHTML =
        '<div class="glass-card">' +
          '<div class="card-head-row" style="margin-bottom:8px;">' +
            '<strong>Rezultate filtrate (' + matches.length + ')</strong>' +
            (matches.length > 0 ? '<button type="button" class="ios-btn ios-btn-primary ios-btn-sm" id="btn-study-open-filtered">Deschide Deck</button>' : '') +
          '</div>' +
          (matches.length === 0 ? '<div class="muted-text-sm">Nicio întrebare găsită.</div>' :
            '<div class="muted-text-xs">Apasă „Deschide Deck” sau selectează un capitol de mai jos.</div>') +
        '</div>';
      const openFilteredBtn = $('btn-study-open-filtered');
      if (openFilteredBtn) {
        openFilteredBtn.addEventListener('click', () => openStudyDeck(matches, 'Rezultate căutare', 0));
      }
    } else {
      searchRes.classList.add('hidden');
    }

    const counts = {};
    const doneByCat = {};
    for (const q of s.questions) {
      counts[q.category] = (counts[q.category] || 0) + 1;
      if (studiedSet && studiedSet.has(q.id)) {
        doneByCat[q.category] = (doneByCat[q.category] || 0) + 1;
      }
    }

    const cats = s.categoryOrder.filter((c) => counts[c]).concat(Object.keys(counts).filter((c) => !s.categoryOrder.includes(c)));
    const listEl = $('study-chapters-list');
    listEl.innerHTML = '';

    listEl.appendChild(buildChapterBtn('Toate capitolele', s.questions.length, studiedSet ? studiedSet.size : 0, loggedIn, s.accent, () => {
      openStudyDeck([...s.questions], 'Toate capitolele', 0);
    }));

    for (const cat of cats) {
      listEl.appendChild(buildChapterBtn(cat, counts[cat], doneByCat[cat] || 0, loggedIn, s.accent, () => {
        openStudyDeck(s.questions.filter((q) => q.category === cat), cat, 0);
      }));
    }
  }

  function openStudyDeck(list, catLabel, startIdx) {
    if (!list || list.length === 0) return;
    appState.study.list = list;
    appState.study.catLabel = catLabel;
    appState.study.idx = Math.max(0, Math.min(startIdx || 0, list.length - 1));
    appState.study.seenIndices = new Set([appState.study.idx]);
    $('study-chapters-panel').classList.add('hidden');
    $('study-deck-panel').classList.remove('hidden');
    renderStudyCard();
  }

  function findSmartNextStudyIdx(st) {
    if (!st || !st.list || st.list.length === 0) return null;
    const seen = st.seenIndices || new Set();
    const hasUnseenAfter = st.list.some((_, i) => i > st.idx && !seen.has(i));
    if (st.idx + 1 < st.list.length && hasUnseenAfter) {
      return st.idx + 1;
    }
    const firstUnseen = st.list.findIndex((_, i) => !seen.has(i));
    if (firstUnseen !== -1 && firstUnseen !== st.idx) {
      return firstUnseen;
    }
    if (st.idx + 1 < st.list.length) {
      return st.idx + 1;
    }
    return null;
  }

  function renderStudyCard() {
    const st = appState.study;
    const q = st.list[st.idx];
    if (!q) return;

    $('study-deck-cat').textContent = st.catLabel;
    $('study-deck-pos').textContent = (st.idx + 1) + ' / ' + st.list.length;
    $('btn-study-toggle-ans').textContent = st.hideAnswers ? 'Arată răspuns' : 'Ascunde răspuns';

    const optsEl = $('st-q-opts');
    const sameCard = optsEl._qRef === q && optsEl.children.length === q.options.length;

    if (!sameCard) {
      $('st-q-num').textContent = '#' + q.id + ' · ' + q.category;
      $('st-q-src').textContent = q.source;
      $('st-q-text').textContent = q.enunt;

      const codeEl = $('st-q-code');
      if (q.code) {
        codeEl.textContent = q.code;
        codeEl.classList.remove('hidden');
        codeEl.scrollLeft = 0;
      } else {
        codeEl.classList.add('hidden');
      }

      optsEl.innerHTML = q.options.map((opt, i) =>
        '<div class="study-opt-row">' +
          '<span class="opt-letter">' + (LETTERS[i] || (i + 1)) + '</span>' +
          '<span>' + escapeHtml(opt) + '</span>' +
        '</div>'
      ).join('');
      optsEl._qRef = q;
    }

    Array.from(optsEl.children).forEach((row, i) => {
      const isCor = !st.hideAnswers && i === q.correct;
      row.classList.toggle('is-correct', isCor);
    });

    const expEl = $('st-q-exp');
    if (!st.hideAnswers && q.explanation) {
      expEl.innerHTML = '<strong>Explicație:</strong> ' + escapeHtml(q.explanation);
      expEl.classList.remove('hidden');
    } else {
      expEl.classList.add('hidden');
    }

    if (!st.seenIndices) st.seenIndices = new Set();
    st.seenIndices.add(st.idx);
    const allStudySeen = st.seenIndices.size >= st.list.length;

    $('btn-st-prev').disabled = st.idx === 0;
    const stNextBtn = $('btn-st-next');
    stNextBtn.textContent = allStudySeen ? 'Finalizează →' : 'Următoarea →';
    stNextBtn.disabled = !allStudySeen && findSmartNextStudyIdx(st) === null;

    markStudiedQuestion(q.id);
  }

  function goStudyDelta(delta) {
    const st = appState.study;
    if (delta < 0) {
      if (st.idx <= 0) return;
      appState.studySwipe.animateStep(-1, () => {
        st.idx--;
        renderStudyCard();
      });
      return;
    }
    const allStudySeen = st.seenIndices && st.seenIndices.size >= st.list.length;
    if (allStudySeen) {
      flushStudyProgress();
      showStudyChapters();
      return;
    }
    const nextIdx = findSmartNextStudyIdx(st);
    if (nextIdx === null) return;
    appState.studySwipe.animateStep(1, () => {
      st.idx = nextIdx;
      renderStudyCard();
    });
  }

  function markStudiedQuestion(qId) {
    if (!appState.user) return;
    const key = appState.subjectKey;
    if (!appState.progress[key]) {
      appState.progress[key] = { masteredIds: [], wrongIds: [], studiedIds: [], bestPct: null, sessionsCount: 0 };
    }
    const studied = appState.progress[key].studiedIds;
    if (!studied.includes(qId)) {
      studied.push(qId);
      if (appState.study.saveTimer) clearTimeout(appState.study.saveTimer);
      appState.study.saveTimer = setTimeout(() => {
        appState.study.saveTimer = null;
        syncProgressToServer(key);
      }, 1000);
    }
  }

  async function syncProgressToServer(key) {
    if (!appState.user) return;
    const p = getSubjProgress(key);
    try {
      await apiRequest('/api/progress', {
        method: 'PUT',
        body: {
          subjectKey: key,
          masteredIds: p.masteredIds,
          wrongIds: p.wrongIds,
          studiedIds: p.studiedIds,
          bestPct: p.bestPct,
          sessionsCount: p.sessionsCount
        }
      });
    } catch (_) {}
  }

  async function resetSubjectProgress() {
    if (!appState.user) return;
    const key = appState.subjectKey;
    resetChapterQuestions(key, null);
    try {
      const res = await apiRequest('/api/progress?subject=' + encodeURIComponent(key), { method: 'DELETE' });
      appState.progress = res.progress || {};
      appState.runs = res.runs || [];
      renderSubjectMenu();
    } catch (_) {}
  }

  // ---------------- FLUID SWIPE GESTURE ENGINE ----------------
  function attachSwipeDeck(stageEl, cardEl, canMoveFn, onMoveFn) {
    const glowEl = stageEl.querySelector('.swipe-edge-glow');
    let startX = 0, startY = 0, lastX = 0, lastT = 0, vx = 0, dx = 0;
    let pendingCurX = 0, moveRaf = 0;
    let tracking = false, axis = null, animating = false, activePointerId = null, suppressClick = false;
    let exitTimer = null, enterTimer = null;

    function setGlow(leftAmt, rightAmt) {
      if (!glowEl) return;
      glowEl.style.setProperty('--swipe-glow-l', String(Math.max(0, Math.min(1, leftAmt))));
      glowEl.style.setProperty('--swipe-glow-r', String(Math.max(0, Math.min(1, rightAmt))));
    }

    function resetCardStyle() {
      cardEl.classList.remove('is-swiping');
      cardEl.style.transition = '';
      cardEl.style.transform = '';
      cardEl.style.opacity = '';
      setGlow(0, 0);
    }

    function animateStep(dir, swapCallback, startDx) {
      if (prefersReducedMotion()) { swapCallback(); resetCardStyle(); return; }
      if (animating) {
        if (exitTimer) { clearTimeout(exitTimer); exitTimer = null; }
        if (enterTimer) { clearTimeout(enterTimer); enterTimer = null; }
        animating = false;
        swapCallback();
        resetCardStyle();
        return;
      }

      animating = true;
      isSwipeActive = false;
      cardEl.classList.remove('is-swiping');
      setGlow(0, 0);

      const curDx = typeof startDx === 'number' ? startDx : 0;
      const exitX = Math.abs(curDx) > 20 ? (curDx - dir * 110) : (-dir * 64);
      const exitDur = Math.abs(curDx) > 20 ? 115 : 110;

      cardEl.style.transition = 'transform ' + exitDur + 'ms cubic-bezier(0.32, 0.72, 0, 1), opacity ' + exitDur + 'ms ease';
      cardEl.style.transform = 'translate3d(' + exitX.toFixed(1) + 'px, 0, 0) scale(0.972)';
      cardEl.style.opacity = '0';

      exitTimer = setTimeout(() => {
        exitTimer = null;
        swapCallback();
        cardEl.style.transition = 'none';
        cardEl.style.transform = 'translate3d(' + (dir * 54) + 'px, 0, 0) scale(0.978)';
        cardEl.style.opacity = '0.18';
        void cardEl.offsetWidth;
        cardEl.style.transition = 'transform 250ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease';
        cardEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
        cardEl.style.opacity = '1';
        enterTimer = setTimeout(() => {
          enterTimer = null;
          resetCardStyle();
          animating = false;
        }, 260);
      }, exitDur - 8);
    }

    function paintDrag() {
      moveRaf = 0;
      if (!tracking || axis !== 'x') return;
      const curX = pendingCurX;
      const dir = curX < 0 ? 1 : -1;
      const allowed = canMoveFn(dir);
      dx = allowed
        ? curX
        : Math.sign(curX) * (1 - 1 / (1 + Math.abs(curX) / 95)) * 52;

      const scale = 1 - Math.min(0.024, Math.abs(dx) / 1800);
      const opacity = Math.max(0.72, 1 - Math.abs(dx) / 540);
      cardEl.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, 0, 0) scale(' + scale.toFixed(4) + ')';
      cardEl.style.opacity = opacity.toFixed(3);

      const intensity = allowed ? Math.min(1, Math.abs(dx) / 140) : Math.min(0.45, Math.abs(dx) / 80);
      setGlow(dx > 0 ? intensity : 0, dx < 0 ? intensity : 0);
    }

    stageEl.addEventListener('click', (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
      }
    }, true);

    stageEl.addEventListener('pointerdown', (e) => {
      if (animating || tracking) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const codeTarget = e.target && e.target.closest ? e.target.closest('.code-box') : null;
      if (codeTarget && codeTarget.scrollWidth > codeTarget.clientWidth) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = startX;
      lastT = performance.now();
      vx = 0;
      dx = 0;
      pendingCurX = 0;
      axis = null;
      suppressClick = false;
      tracking = true;
    }, { passive: true });

    stageEl.addEventListener('pointermove', (e) => {
      if (!tracking || e.pointerId !== activePointerId) return;
      const curX = e.clientX - startX;
      const curY = e.clientY - startY;

      if (!axis) {
        if (Math.abs(curX) < 8 && Math.abs(curY) < 8) return;
        axis = Math.abs(curX) > Math.abs(curY) * 1.15 ? 'x' : 'y';
        if (axis !== 'x') {
          tracking = false;
          activePointerId = null;
          isSwipeActive = false;
          resetCardStyle();
          return;
        }
        suppressClick = true;
        isSwipeActive = true;
        cardEl.classList.add('is-swiping');
        try { stageEl.setPointerCapture(e.pointerId); } catch (_) {}
      }

      if (e.cancelable) e.preventDefault();

      const now = performance.now();
      const dt = Math.max(1, now - lastT);
      const instVx = (e.clientX - lastX) / dt;
      vx = vx * 0.45 + instVx * 0.55;
      lastX = e.clientX;
      lastT = now;
      pendingCurX = curX;

      if (!moveRaf) {
        moveRaf = requestAnimationFrame(paintDrag);
      }
    }, { passive: false });

    function finishPointer(e) {
      if (!tracking || (e && e.pointerId !== activePointerId)) return;
      tracking = false;
      isSwipeActive = false;
      if (moveRaf) {
        cancelAnimationFrame(moveRaf);
        moveRaf = 0;
      }
      try {
        if (activePointerId !== null && stageEl.hasPointerCapture && stageEl.hasPointerCapture(activePointerId)) {
          stageEl.releasePointerCapture(activePointerId);
        }
      } catch (_) {}
      activePointerId = null;

      if (axis === 'x') {
        const finalCurX = pendingCurX;
        const dir = finalCurX < 0 ? 1 : -1;
        const allowed = canMoveFn(dir);
        dx = allowed ? finalCurX : Math.sign(finalCurX) * (1 - 1 / (1 + Math.abs(finalCurX) / 95)) * 52;
        const stageW = stageEl.clientWidth || 360;
        const threshold = Math.min(68, stageW * 0.17);
        const flick = Math.abs(vx) > 0.36 && Math.abs(dx) > 18 && ((dir > 0 && vx < 0) || (dir < 0 && vx > 0));

        if ((Math.abs(dx) > threshold || flick) && allowed) {
          animateStep(dir, () => onMoveFn(dir), dx);
        } else {
          setGlow(0, 0);
          cardEl.classList.remove('is-swiping');
          cardEl.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease';
          cardEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
          cardEl.style.opacity = '1';
          setTimeout(resetCardStyle, 270);
        }
      }

      if (suppressClick) {
        setTimeout(() => { suppressClick = false; }, 60);
      }
      dx = 0;
      vx = 0;
      pendingCurX = 0;
      axis = null;
    }

    stageEl.addEventListener('pointerup', finishPointer, { passive: true });
    stageEl.addEventListener('pointercancel', finishPointer, { passive: true });

    return { animateStep };
  }

  // ---------------- SHEETS & MODALS ----------------
  const backdropTimers = new WeakMap();

  function openBackdrop(el) {
    if (!el) return;
    const prevTimer = backdropTimers.get(el);
    if (prevTimer) { clearTimeout(prevTimer); backdropTimers.delete(el); }
    el.classList.remove('hidden', 'is-closing');
    void el.offsetWidth;
    el.classList.add('is-open');
  }

  function closeBackdrop(el, instant) {
    if (!el || el.classList.contains('hidden')) return;
    const prevTimer = backdropTimers.get(el);
    if (prevTimer) { clearTimeout(prevTimer); backdropTimers.delete(el); }
    if (instant || prefersReducedMotion()) {
      el.classList.add('hidden');
      el.classList.remove('is-open', 'is-closing');
      return;
    }
    el.classList.remove('is-open');
    el.classList.add('is-closing');
    const t = setTimeout(() => {
      el.classList.add('hidden');
      el.classList.remove('is-closing');
      backdropTimers.delete(el);
    }, 190);
    backdropTimers.set(el, t);
  }

  function openMapSheet() { openBackdrop($('sheet-backdrop')); }
  function closeMapSheet(instant) { closeBackdrop($('sheet-backdrop'), instant); }

  function openStudyJumpSheet() {
    const st = appState.study;
    const listEl = $('study-jump-list');
    listEl.innerHTML = st.list.map((q, i) => {
      const snippet = q.enunt.length > 76 ? (q.enunt.slice(0, 76) + '…') : q.enunt;
      return '<button type="button" class="study-jump-item' + (i === st.idx ? ' active' : '') + '" data-jidx="' + i + '">' +
        '<strong>' + (i + 1) + '. #' + q.id + '</strong> · ' + escapeHtml(snippet) +
      '</button>';
    }).join('');
    listEl.querySelectorAll('[data-jidx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.idx = Number(btn.getAttribute('data-jidx'));
        closeBackdrop($('study-jump-backdrop'));
        renderStudyCard();
      });
    });
    openBackdrop($('study-jump-backdrop'));
  }

  function renderKpiQuestionCards(questions, statusFn) {
    return questions.map((q) => {
      const status = statusFn(q);
      const corLetter = LETTERS[q.correct] || String(q.correct + 1);
      const corText = q.options[q.correct] || '';
      return '<div class="kpi-item-card">' +
        '<div class="kpi-item-top">' +
          '<div class="kpi-item-badges">' +
            '<span class="pill-tag">#' + q.id + '</span>' +
            '<span class="pill-tag">' + escapeHtml(q.category) + '</span>' +
          '</div>' +
          '<span class="pill-tag ' + status.cls + '">' + escapeHtml(status.label) + '</span>' +
        '</div>' +
        '<div class="kpi-item-q">' + escapeHtml(q.enunt) + '</div>' +
        (q.code ? '<pre class="code-box">' + escapeHtml(q.code) + '</pre>' : '') +
        '<div class="kpi-item-ans">Răspuns corect: ' + corLetter + '. ' + escapeHtml(corText) + '</div>' +
        (q.explanation ? '<div class="exp-box" style="margin-top:8px;"><strong>Explicație:</strong> ' + escapeHtml(q.explanation) + '</div>' : '') +
      '</div>';
    }).join('');
  }

  function renderKpiEmpty(title, desc) {
    return '<div class="kpi-empty-state">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 12h6"/></svg>' +
      '<div style="font-weight:700; color:var(--text); margin-bottom:4px;">' + escapeHtml(title) + '</div>' +
      '<div class="muted-text-sm">' + escapeHtml(desc) + '</div>' +
    '</div>';
  }

  function openKpiModal(type) {
    const s = getSubject();
    const sp = getSubjProgress(s.key);
    const masteredSet = new Set(sp.masteredIds);
    const wrongSet = new Set(sp.wrongIds);
    const studiedSet = new Set(sp.studiedIds);
    const bodyEl = $('kpi-modal-body');
    const footerEl = $('kpi-modal-footer');
    footerEl.innerHTML = '';
    footerEl.classList.add('hidden');
    bodyEl.scrollTop = 0;

    if (type === 'completed') {
      const doneSet = getCompletedSet(s.key);
      const list = s.questions.filter((q) => doneSet.has(q.id));
      $('kpi-modal-title').textContent = 'Grile parcurse (' + list.length + ' / ' + s.questions.length + ')';
      $('kpi-modal-sub').textContent = s.name + ' · Întrebări stăpânite sau parcurse în Mod Studiu';
      bodyEl.innerHTML = list.length > 0
        ? renderKpiQuestionCards(list, (q) => {
            if (wrongSet.has(q.id)) return { label: 'Greșeală activă', cls: 'kpi-status-bad' };
            if (masteredSet.has(q.id)) return { label: 'Stăpânită ✓', cls: 'kpi-status-ok' };
            if (studiedSet.has(q.id)) return { label: 'Studiată', cls: 'kpi-status-info' };
            return { label: 'Parcursă', cls: 'kpi-status-info' };
          })
        : renderKpiEmpty('Nicio grilă parcursă încă', 'Rezolvă un test sau răsfoiește capitolele în Mod Studiu pentru a înregistra grilele parcurse.');
    } else if (type === 'mastered') {
      const list = s.questions.filter((q) => masteredSet.has(q.id));
      $('kpi-modal-title').textContent = 'Grile stăpânite (' + list.length + ')';
      $('kpi-modal-sub').textContent = s.name + ' · Întrebări la care ai răspuns corect';
      bodyEl.innerHTML = list.length > 0
        ? renderKpiQuestionCards(list, () => ({ label: 'Stăpânită ✓', cls: 'kpi-status-ok' }))
        : renderKpiEmpty('Nicio grilă stăpânită încă', 'Întrebările la care răspunzi corect în testele finalizate vor apărea automat aici.');
    } else if (type === 'wrong') {
      const list = s.questions.filter((q) => wrongSet.has(q.id));
      $('kpi-modal-title').textContent = 'Greșeli active (' + list.length + ')';
      $('kpi-modal-sub').textContent = s.name + ' · Întrebări greșite la ultimul răspuns';
      bodyEl.innerHTML = list.length > 0
        ? renderKpiQuestionCards(list, () => ({ label: 'Greșeală activă', cls: 'kpi-status-bad' }))
        : renderKpiEmpty('Nicio greșeală activă!', 'Nu ai nicio întrebare greșită în evidență la această materie.');

      if (list.length > 0) {
        footerEl.classList.remove('hidden');
        footerEl.innerHTML = '<button type="button" id="btn-kpi-start-wrong" class="ios-btn ios-btn-primary ios-btn-full">Începe test cu greșelile active (' + list.length + ')</button>';
        $('btn-kpi-start-wrong').addEventListener('click', () => {
          closeKpiModal(true);
          startSavedWrong();
        });
      }
    } else if (type === 'best') {
      const subjRuns = appState.runs.filter((r) => r.subjectKey === s.key);
      $('kpi-modal-title').textContent = 'Cel mai bun scor';
      $('kpi-modal-sub').textContent = s.name + ' · Detalii performanță maximă';

      if (subjRuns.length > 0) {
        const bestRun = [...subjRuns].sort((a, b) => {
          const pctA = a.scoreTotal ? a.scoreCorrect / a.scoreTotal : 0;
          const pctB = b.scoreTotal ? b.scoreCorrect / b.scoreTotal : 0;
          if (pctB !== pctA) return pctB - pctA;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        })[0];
        const bestPct = Math.round((bestRun.scoreCorrect / (bestRun.scoreTotal || 1)) * 100);
        const modeMap = { exam: 'Examen Real', practice: 'Mod Practică', ordered: 'Mod Ordonat', wrong: 'Greșeli salvate' };
        const bkEntries = Object.entries(bestRun.categoryBreakdown || {});
        const bkHtml = bkEntries.length
          ? '<div class="kpi-item-card"><div class="card-title" style="margin-bottom:10px; font-size:15px;">Defalcare pe capitole</div>' +
            bkEntries.map(([cat, st]) => {
              const p = st.total ? Math.round((st.ok / st.total) * 100) : 0;
              return '<div style="margin-bottom:8px;">' +
                '<div class="bk-row"><span>' + escapeHtml(cat) + '</span><strong>' + st.ok + '/' + st.total + ' (' + p + '%)</strong></div>' +
                '<div class="ios-progress-track"><div class="ios-progress-fill" style="width:' + p + '%"></div></div>' +
              '</div>';
            }).join('') + '</div>'
          : '';

        bodyEl.innerHTML =
          '<div class="kpi-item-card">' +
            '<div class="kpi-item-top">' +
              '<span class="pill-tag kpi-status-info">' + escapeHtml(modeMap[bestRun.mode] || bestRun.mode) + '</span>' +
              '<span class="muted-text-xs">' + escapeHtml(formatDate(bestRun.createdAt)) + '</span>' +
            '</div>' +
            '<div class="sum-grade-row" style="margin:6px 0;">' +
              '<span class="sum-grade" style="font-size:28px;">Nota ' + Number(bestRun.grade).toFixed(2) + ' / 10</span>' +
              '<span class="pill-tag kpi-status-ok">' + bestPct + '% acuratețe</span>' +
            '</div>' +
            '<div class="muted-text-sm">' + escapeHtml(bestRun.label) + ' · ' + bestRun.scoreCorrect + ' / ' + bestRun.scoreTotal + ' corecte</div>' +
            '<div class="muted-text-xs" style="margin-top:6px;">Timp: ' + formatSec(bestRun.durationSec) +
              (bestRun.timeLimitSec ? ' / ' + formatSec(bestRun.timeLimitSec) : '') +
              (bestRun.timedOut ? ' · Încheiat la expirarea timpului' : '') + '</div>' +
          '</div>' +
          bkHtml;
      } else if (sp.bestPct !== null) {
        bodyEl.innerHTML =
          '<div class="kpi-item-card">' +
            '<div class="sum-grade" style="font-size:28px;">' + sp.bestPct + '%</div>' +
            '<div class="muted-text-sm">Cel mai bun scor înregistrat în cont (' + sp.sessionsCount + ' sesiuni finalizate).</div>' +
          '</div>';
      } else {
        bodyEl.innerHTML = renderKpiEmpty('Niciun scor înregistrat încă', 'Finalizează un test în modul Practică sau Examen Real pentru a salva cel mai bun scor.');
      }
    }

    openBackdrop($('kpi-backdrop'));
  }

  function closeKpiModal(instant) {
    closeBackdrop($('kpi-backdrop'), instant);
  }

  function openAccountModal(defaultTab) {
    if (defaultTab) setAuthTab(defaultTab);
    $('auth-error').classList.add('hidden');
    $('google-local-error').classList.add('hidden');
    $('acc-google-local').classList.add('hidden');
    const loggedIn = Boolean(appState.user);
    $('acc-guest-panel').classList.toggle('hidden', loggedIn);
    $('acc-user-panel').classList.toggle('hidden', !loggedIn);
    $('acc-modal-title').textContent = loggedIn ? 'Profilul tău' : 'Cont (opțional)';

    if (loggedIn) {
      const name = appState.user.username || 'U';
      renderAvatarEl($('prof-avatar'), appState.user);
      $('prof-username').textContent = name;
      const syncBase = appState.isLocalStatic ? 'Salvat local pe dispozitiv' : 'Sincronizat în cloud';
      const prefix = appState.user.provider === 'google'
        ? ((appState.user.email ? appState.user.email + ' · ' : '') + 'Cont Google · ')
        : '';
      $('prof-sync-status').textContent = prefix + syncBase;
      $('prof-stats').innerHTML = SUBJECTS.map((s) => {
        const done = getCompletedSet(s.key).size;
        const pct = Math.round((done / s.questions.length) * 100);
        return '<div class="kpi-tile">' +
          '<div class="prog-label-row"><strong>' + escapeHtml(s.name) + '</strong><span>' + done + ' / ' + s.questions.length + ' (' + pct + '%)</span></div>' +
          '<div class="ios-progress-track"><div class="ios-progress-fill" style="width:' + pct + '%; background:' + s.accent + '"></div></div>' +
        '</div>';
      }).join('');
    }
    openBackdrop($('account-backdrop'));
    requestAnimationFrame(() => syncAllSegmentedThumbs(true));
  }

  function closeAccountModal(instant) {
    closeBackdrop($('account-backdrop'), instant);
  }

  function setAuthTab(tab) {
    appState.authTab = tab;
    $('auth-tab-login').classList.toggle('active', tab === 'login');
    $('auth-tab-register').classList.toggle('active', tab === 'register');
    syncSegmentedControl($('auth-tab-login').closest('.segmented-control'), false);
    $('btn-auth-submit').textContent = tab === 'login' ? 'Intră în cont' : 'Creează cont';
    $('auth-password').setAttribute('autocomplete', tab === 'login' ? 'current-password' : 'new-password');
    if (tab === 'register') {
      $('auth-password').setAttribute('minlength', '4');
    } else {
      $('auth-password').removeAttribute('minlength');
    }
    $('auth-pass-hint').classList.toggle('hidden', tab !== 'register');
    $('auth-error').classList.add('hidden');
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const username = $('auth-username').value.trim();
    const password = $('auth-password').value;
    const errEl = $('auth-error');
    errEl.classList.add('hidden');

    if (!username || password.length === 0) {
      errEl.textContent = 'Completează numele de utilizator și parola.';
      errEl.classList.remove('hidden');
      return;
    }

    if (appState.authTab === 'register' && password.length < 4) {
      errEl.textContent = 'Parola trebuie să aibă cel puțin 4 caractere (de orice fel).';
      errEl.classList.remove('hidden');
      return;
    }

    const btn = $('btn-auth-submit');
    const prevTxt = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Se procesează...';

    try {
      const endpoint = appState.authTab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const data = await apiRequest(endpoint, { method: 'POST', body: { username, password } });
      appState.user = data.user;
      writeToken(data.token || '');
      appState.progress = data.progress || {};
      appState.runs = data.runs || [];
      $('auth-password').value = '';
      updateAccountButton();
      closeAccountModal();
      renderCurrentView();
    } catch (err) {
      errEl.textContent = err.message || 'Autentificare eșuată.';
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = prevTxt;
    }
  }

  function handleGoogleLoginClick() {
    $('auth-error').classList.add('hidden');
    if (appState.googleEnabled) {
      window.location.href = '/api/auth/google';
      return;
    }
    if (appState.isLocalStatic || IS_FILE) {
      $('acc-guest-panel').classList.add('hidden');
      $('acc-google-local').classList.remove('hidden');
      $('google-local-error').classList.add('hidden');
      $('google-local-email').focus();
      return;
    }
    const errEl = $('auth-error');
    errEl.textContent = 'Autentificarea cu Google necesită configurarea variabilelor GOOGLE_CLIENT_ID și GOOGLE_CLIENT_SECRET în Netlify.';
    errEl.classList.remove('hidden');
  }

  async function handleGoogleLocalSubmit(e) {
    e.preventDefault();
    const email = $('google-local-email').value.trim();
    const name = $('google-local-name').value.trim();
    const errEl = $('google-local-error');
    errEl.classList.add('hidden');

    if (!email || !email.includes('@')) {
      errEl.textContent = 'Introdu o adresă de email Google validă.';
      errEl.classList.remove('hidden');
      return;
    }

    const btn = $('btn-google-local-submit');
    btn.disabled = true;
    try {
      const data = await apiRequest('/api/auth/google-local', {
        method: 'POST',
        body: { email, name }
      });
      appState.user = data.user;
      writeToken(data.token || '');
      appState.progress = data.progress || {};
      appState.runs = data.runs || [];
      $('google-local-email').value = '';
      $('google-local-name').value = '';
      updateAccountButton();
      closeAccountModal();
      renderCurrentView();
    } catch (err) {
      errEl.textContent = err.message || 'Autentificare Google eșuată.';
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
    }
  }

  async function handleLogout() {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); } catch (_) {}
    appState.user = null;
    appState.progress = {};
    appState.runs = [];
    writeToken('');
    updateAccountButton();
    closeAccountModal();
    renderCurrentView();
  }

  // ---------------- BOOT ----------------
  function bindEvents() {
    $('btn-theme').addEventListener('click', toggleTheme);
    $('btn-nav-back').addEventListener('click', handleBack);
    $('btn-account').addEventListener('click', () => openAccountModal('login'));
    $('btn-close-account').addEventListener('click', closeAccountModal);
    $('account-backdrop').addEventListener('click', (e) => { if (e.target === $('account-backdrop')) closeAccountModal(); });
    $('btn-close-kpi').addEventListener('click', closeKpiModal);
    $('kpi-backdrop').addEventListener('click', (e) => { if (e.target === $('kpi-backdrop')) closeKpiModal(); });
    bindHubScrollMotion();

    $('auth-tab-login').addEventListener('click', () => setAuthTab('login'));
    $('auth-tab-register').addEventListener('click', () => setAuthTab('register'));
    $('auth-form').addEventListener('submit', handleAuthSubmit);
    $('btn-google-login').addEventListener('click', handleGoogleLoginClick);
    $('btn-google-local-back').addEventListener('click', () => {
      $('acc-google-local').classList.add('hidden');
      $('acc-guest-panel').classList.remove('hidden');
      requestAnimationFrame(() => syncAllSegmentedThumbs(true));
    });
    $('google-local-form').addEventListener('submit', handleGoogleLocalSubmit);
    $('btn-logout').addEventListener('click', handleLogout);
    $('btn-toggle-pass').addEventListener('click', () => {
      const inp = $('auth-password');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });

    $('seg-practice').addEventListener('click', () => { appState.evalMode = 'practice'; syncModeUI(); });
    $('seg-exam').addEventListener('click', () => { appState.evalMode = 'exam'; syncModeUI(); });
    $('btn-start-random').addEventListener('click', startRandom);
    $('btn-start-wrong').addEventListener('click', startSavedWrong);
    $('btn-open-study').addEventListener('click', openStudy);
    $('btn-open-chapters').addEventListener('click', () => openChaptersMenu('fwd'));
    $('btn-reset-all-chapters').addEventListener('click', () => {
      resetChapterQuestions(appState.subjectKey, null);
      renderChaptersMenu();
    });

    $('btn-q-prev').addEventListener('click', () => goQuizDelta(-1));
    $('btn-q-next').addEventListener('click', () => goQuizDelta(1));
    $('btn-q-flag').addEventListener('click', toggleFlag);
    $('btn-q-map-mobile').addEventListener('click', openMapSheet);
    $('btn-close-sheet').addEventListener('click', closeMapSheet);
    $('sheet-backdrop').addEventListener('click', (e) => { if (e.target === $('sheet-backdrop')) closeMapSheet(); });
    $('btn-finish-desktop').addEventListener('click', () => finishQuiz({ timedOut: false }));
    $('btn-finish-mobile').addEventListener('click', () => finishQuiz({ timedOut: false }));

    $('btn-retry-wrong').addEventListener('click', () => {
      const list = appState.activeSession?.wrongItems || [];
      if (list.length > 0) startSession(list, 'Reluare greșeli (' + list.length + ')', false, 'practice', true, 'wrong');
    });
    $('btn-sum-home').addEventListener('click', () => openSubject(appState.subjectKey));
    $('rev-filter-wrong').addEventListener('click', () => renderReview('wrong'));
    $('rev-filter-all').addEventListener('click', () => renderReview('all'));

    $('study-search').addEventListener('input', renderStudyChapters);
    $('study-only-code').addEventListener('change', renderStudyChapters);
    $('btn-study-back-cats').addEventListener('click', () => { flushStudyProgress(); showStudyChapters(); });
    $('btn-study-toggle-ans').addEventListener('click', () => {
      appState.study.hideAnswers = !appState.study.hideAnswers;
      renderStudyCard();
    });
    $('btn-study-list').addEventListener('click', openStudyJumpSheet);
    $('btn-close-study-jump').addEventListener('click', () => closeBackdrop($('study-jump-backdrop')));
    $('study-jump-backdrop').addEventListener('click', (e) => {
      if (e.target === $('study-jump-backdrop')) closeBackdrop($('study-jump-backdrop'));
    });
    $('btn-st-prev').addEventListener('click', () => goStudyDelta(-1));
    $('btn-st-next').addEventListener('click', () => goStudyDelta(1));

    appState.quizSwipe = attachSwipeDeck(
      $('quiz-swipe-stage'),
      $('quiz-card'),
      (dir) => {
        const ses = appState.activeSession;
        if (!ses || ses.finished) return false;
        if (dir < 0) return ses.idx > 0;
        return findSmartNextQuizIdx(ses) !== null;
      },
      (dir) => {
        const ses = appState.activeSession;
        if (dir < 0) {
          ses.idx--;
          renderQuiz();
        } else {
          const nextIdx = findSmartNextQuizIdx(ses);
          if (nextIdx !== null) {
            ses.idx = nextIdx;
            renderQuiz();
          }
        }
      }
    );

    appState.studySwipe = attachSwipeDeck(
      $('study-swipe-stage'),
      $('study-card'),
      (dir) => {
        const st = appState.study;
        if (dir < 0) return st.idx > 0;
        return findSmartNextStudyIdx(st) !== null;
      },
      (dir) => {
        const st = appState.study;
        if (dir < 0) {
          st.idx--;
          renderStudyCard();
        } else {
          const nextIdx = findSmartNextStudyIdx(st);
          if (nextIdx !== null) {
            st.idx = nextIdx;
            renderStudyCard();
          }
        }
      }
    );

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('kpi-backdrop').classList.contains('hidden')) { closeKpiModal(); return; }
        if (!$('account-backdrop').classList.contains('hidden')) { closeAccountModal(); return; }
        if (!$('sheet-backdrop').classList.contains('hidden')) { closeMapSheet(); return; }
        if (!$('study-jump-backdrop').classList.contains('hidden')) { closeBackdrop($('study-jump-backdrop')); return; }
      }
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (appState.view === 'quiz') {
        const k = e.key.toUpperCase();
        const numIdx = ['1', '2', '3', '4', '5', '6'].indexOf(k);
        const letIdx = LETTERS.indexOf(k);
        const pick = numIdx !== -1 ? numIdx : letIdx;
        if (pick !== -1) {
          const btns = document.querySelectorAll('#q-opts .opt-btn');
          if (pick < btns.length) pickOption(pick);
          return;
        }
        if (k === 'F') { toggleFlag(); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); goQuizDelta(-1); return; }
        if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); goQuizDelta(1); }
      } else if (appState.view === 'study' && !$('study-deck-panel').classList.contains('hidden')) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); goStudyDelta(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); goStudyDelta(1); }
      }
    });

    let resizeRaf = 0;
    window.addEventListener('resize', () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        syncAllSegmentedThumbs(true);
      });
    }, { passive: true });
    window.addEventListener('beforeunload', () => {
      flushStudyProgress();
      flushChapterProgress();
    });
  }

  applyTheme(document.documentElement.classList.contains('dark'));
  document.body.classList.toggle('hub-fixed-mode', appState.view === 'hub');
  initLiquidLight();
  bindEvents();
  renderHub();
  initSession();
})();
