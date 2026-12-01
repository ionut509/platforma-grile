(function () {
  'use strict';

  const SUBJECTS = Array.isArray(window.PLATFORM_SUBJECTS) ? window.PLATFORM_SUBJECTS : [];
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const TOKEN_KEY = 'grile_session_token';
  const THEME_KEY = 'grile_theme';
  const OFFLINE_DB_KEY = 'grile_offline_db_v1';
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
    study: {
      list: [],
      catLabel: '',
      idx: 0,
      hideAnswers: false,
      saveTimer: null
    },
    authTab: 'login',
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
    return new Set([...p.masteredIds, ...p.studiedIds]);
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

  // ---------------- THEME ----------------
  function applyTheme(isDark) {
    document.documentElement.classList.toggle('dark', isDark);
    $('ic-sun').classList.toggle('hidden', !isDark);
    $('ic-moon').classList.toggle('hidden', isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#000000' : '#f2f2f7');
    try { localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch (_) {}
  }

  function toggleTheme() {
    applyTheme(!document.documentElement.classList.contains('dark'));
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
      if (!uKey || !db.users[uKey]) return { user: null };
      const u = db.users[uKey];
      return { user: { id: u.id, username: u.display }, progress: u.progress || {}, runs: u.runs || [] };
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
      const key = name.toLowerCase();
      if (db.users[key]) {
        const e = new Error('Acest nume de utilizator este deja folosit.');
        e.status = 409; throw e;
      }
      const id = Object.keys(db.users).length + 1;
      db.users[key] = { id, display: name, pass, progress: {}, runs: [] };
      db.currentUser = key;
      writeOfflineDb(db);
      return { user: { id, username: name }, token: 'offline_' + key, progress: {}, runs: [] };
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
      if (!u || u.pass !== pass) {
        const e = new Error('Nume de utilizator sau parolă incorectă.');
        e.status = 401; throw e;
      }
      db.currentUser = key;
      writeOfflineDb(db);
      return { user: { id: u.id, username: u.display }, token: 'offline_' + key, progress: u.progress || {}, runs: u.runs || [] };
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

  async function initSession() {
    updateAccountButton();
    try {
      const data = await apiRequest('/api/auth/me');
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
  }

  function updateAccountButton() {
    const loggedIn = Boolean(appState.user);
    $('ic-user').classList.toggle('hidden', loggedIn);
    $('account-avatar').classList.toggle('hidden', !loggedIn);
    $('account-sync-dot').classList.toggle('hidden', !loggedIn);
    if (loggedIn) {
      const name = appState.user.username || 'U';
      $('account-avatar').textContent = name.charAt(0).toUpperCase();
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

  function switchView(viewName) {
    if (appState.view === 'study' && viewName !== 'study') flushStudyProgress();
    if (appState.view === 'quiz' && viewName !== 'quiz') stopQuizTimer();

    appState.view = viewName;
    ['hub', 'subject', 'quiz', 'summary', 'study'].forEach((v) => {
      $('view-' + v).classList.toggle('hidden', v !== viewName);
    });

    const isHub = viewName === 'hub';
    $('btn-nav-back').classList.toggle('hidden', isHub);
    $('nav-brand').classList.toggle('hidden', !isHub);

    if (viewName === 'subject') $('nav-back-label').textContent = 'Materii';
    else if (viewName === 'quiz' || viewName === 'summary') $('nav-back-label').textContent = getSubject().shortName;
    else if (viewName === 'study') $('nav-back-label').textContent = getSubject().shortName;

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function handleBack() {
    if (appState.view === 'study' && !$('study-deck-panel').classList.contains('hidden')) {
      flushStudyProgress();
      showStudyChapters();
      return;
    }
    if (appState.view === 'quiz' || appState.view === 'summary' || appState.view === 'study') {
      openSubject(appState.subjectKey);
      return;
    }
    if (appState.view === 'subject') {
      switchView('hub');
      renderHub();
    }
  }

  function renderCurrentView() {
    if (appState.view === 'hub') renderHub();
    else if (appState.view === 'subject') renderSubjectMenu();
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

    for (const s of SUBJECTS) {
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
      btn.className = 'glass-card subject-rect-card';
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

      btn.addEventListener('click', () => openSubject(s.key));
      stack.appendChild(btn);
    }

    const bottom = $('hub-bottom');
    if (!loggedIn) {
      bottom.innerHTML =
        '<div class="glass-card guest-cta-card">' +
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
          '<div class="glass-card">' +
            '<div class="card-title">Istoric sesiuni</div>' +
            '<p class="muted-text-sm" style="margin-top:4px;">Nu ai încă niciun test finalizat pe acest cont. Alege o materie și pornește primul test!</p>' +
          '</div>';
      } else {
        bottom.innerHTML =
          '<div class="glass-card">' +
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
  }

  // ---------------- SUBJECT MENU ----------------
  function openSubject(key) {
    appState.subjectKey = key;
    const s = getSubject(key);
    appState.randomCount = s.counts[0];
    switchView('subject');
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
          '<div class="kpi-tile"><div class="kpi-val">' + completedCount + ' / ' + total + '</div><div class="kpi-lbl">Parcurse</div></div>' +
          '<div class="kpi-tile"><div class="kpi-val">' + sp.masteredIds.length + '</div><div class="kpi-lbl">Stăpânite</div></div>' +
          '<div class="kpi-tile"><div class="kpi-val">' + sp.wrongIds.length + '</div><div class="kpi-lbl">Greșeli active</div></div>' +
          '<div class="kpi-tile"><div class="kpi-val">' + (sp.bestPct !== null ? sp.bestPct + '%' : '—') + '</div><div class="kpi-lbl">Cel mai bun scor</div></div>' +
        '</div>' +
        '<div class="prog-actions-row">' +
          '<span class="muted-text-xs">' + sp.sessionsCount + ' teste finalizate</span>' +
          '<button type="button" class="ios-btn ios-btn-ghost ios-btn-sm" id="btn-reset-subj">Resetează progres</button>' +
        '</div>';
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
    s.counts.forEach((cnt, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (cnt === appState.randomCount ? ' active' : '');
      b.textContent = idx === 0 ? (cnt + ' (Examen)') : (cnt === total ? ('Toate (' + cnt + ')') : (cnt + ' grile'));
      b.addEventListener('click', () => {
        appState.randomCount = cnt;
        chipsEl.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
        b.classList.add('active');
        syncModeUI();
      });
      chipsEl.appendChild(b);
    });

    syncModeUI();

    // Study CTA subtitle
    if (loggedIn) {
      const studiedSet = new Set(getSubjProgress(s.key).studiedIds);
      $('study-cta-sub').textContent = 'Parcurse în studiu: ' + studiedSet.size + ' / ' + total + ' · Cu explicații & swipe';
    } else {
      $('study-cta-sub').textContent = 'Pe capitole, răspuns corect și explicație completă';
    }

    // Ordered Chapters List
    renderOrderedChapters(s, loggedIn);
  }

  function syncModeUI() {
    const isExam = appState.evalMode === 'exam';
    $('seg-practice').classList.toggle('active', !isExam);
    $('seg-exam').classList.toggle('active', isExam);

    const n = appState.randomCount;
    const timerRow = $('row-timer-toggle');
    const timerChk = $('chk-use-timer');

    if (isExam) {
      $('mode-helper-txt').textContent = 'Fără feedback instant · Nota finală la sfârșit · Auto-predare la 00:00.';
      timerChk.checked = true;
      timerChk.disabled = true;
      timerRow.classList.add('locked');
      $('timer-sub-note').textContent = 'Scade de la ' + n + ':00 (1 min / grilă) — auto-predare la expirare';
      $('btn-start-random').textContent = 'Începe Examenul (' + n + ' min)';
    } else {
      $('mode-helper-txt').textContent = 'Verificare instant și explicație după fiecare răspuns.';
      timerChk.disabled = false;
      timerRow.classList.remove('locked');
      $('timer-sub-note').textContent = 'Începe de la 00:00 și măsoară cât a durat';
      $('btn-start-random').textContent = 'Pornește Practica (' + n + ' grile)';
    }
  }

  function renderOrderedChapters(s, loggedIn) {
    const listEl = $('subj-chapters-list');
    listEl.innerHTML = '';
    const completedSet = loggedIn ? getCompletedSet(s.key) : null;

    const counts = {};
    const doneByCat = {};
    for (const q of s.questions) {
      counts[q.category] = (counts[q.category] || 0) + 1;
      if (completedSet && completedSet.has(q.id)) {
        doneByCat[q.category] = (doneByCat[q.category] || 0) + 1;
      }
    }

    const cats = s.categoryOrder.filter((c) => counts[c]).concat(Object.keys(counts).filter((c) => !s.categoryOrder.includes(c)));
    const allTotal = s.questions.length;
    const allDone = completedSet ? completedSet.size : 0;

    listEl.appendChild(buildChapterBtn('Toate capitolele (ordine fixă)', allTotal, allDone, loggedIn, s.accent, () => startCategory('ALL')));
    for (const cat of cats) {
      listEl.appendChild(buildChapterBtn(cat, counts[cat], doneByCat[cat] || 0, loggedIn, s.accent, () => startCategory(cat)));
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
    const shufOpts = $('chk-shuffle-opts').checked;
    const withTimer = appState.evalMode === 'exam' ? true : $('chk-use-timer').checked;
    const list = shuffleArr(s.questions).slice(0, appState.randomCount);
    startSession(list, 'Mod Random (' + list.length + ')', shufOpts, appState.evalMode, withTimer);
  }

  function startCategory(cat) {
    const s = getSubject();
    const list = cat === 'ALL' ? [...s.questions] : s.questions.filter((q) => q.category === cat);
    startSession(list, cat === 'ALL' ? 'Toate capitolele' : cat, false, 'practice', true, 'ordered');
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

  function renderQuiz() {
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
    $('q-progress').textContent = (ses.idx + 1) + ' / ' + total;
    $('nav-ans-desktop').textContent = ans + '/' + total;
    $('nav-ans-mobile').textContent = ans + '/' + total;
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
    }

    $('q-text').textContent = q.enunt;
    const codeEl = $('q-code');
    if (q.code) {
      codeEl.textContent = q.code;
      codeEl.classList.remove('hidden');
      codeEl.scrollLeft = 0;
    } else {
      codeEl.classList.add('hidden');
    }

    const optsEl = $('q-opts');
    optsEl.innerHTML = '';
    const locked = ses.mode === 'practice' && item.selectedIdx !== null;

    item.mapped.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.disabled = locked;
      if (ses.mode === 'practice' && item.selectedIdx !== null) {
        if (i === item.correctIdx) btn.classList.add('correct');
        else if (i === item.selectedIdx) btn.classList.add('wrong');
      } else if (ses.mode === 'exam' && i === item.selectedIdx) {
        btn.classList.add('selected');
      }
      btn.innerHTML = '<span class="opt-letter">' + (LETTERS[i] || (i + 1)) + '</span><span>' + escapeHtml(opt.text) + '</span>';
      btn.addEventListener('click', () => pickOption(i));
      optsEl.appendChild(btn);
    });

    const expEl = $('q-exp');
    if (ses.mode === 'practice' && item.selectedIdx !== null) {
      expEl.innerHTML = q.explanation
        ? '<strong>Explicație:</strong> ' + escapeHtml(q.explanation)
        : '<strong>Răspuns corect:</strong> ' + LETTERS[item.correctIdx];
      expEl.classList.remove('hidden');
    } else {
      expEl.classList.add('hidden');
    }

    $('btn-q-prev').disabled = ses.idx === 0;
    const flagBtn = $('btn-q-flag');
    flagBtn.classList.toggle('flagged', item.flagged);
    $('flag-txt').textContent = item.flagged ? 'Marcată' : 'Revizuire';
    $('btn-q-next').textContent = (ses.idx + 1 < total) ? 'Următoarea →' : 'Finalizează →';

    renderNavGrids(ses);
  }

  function renderNavGrids(ses) {
    ['nav-grid-desktop', 'nav-grid-mobile'].forEach((gridId) => {
      const nav = $(gridId);
      nav.innerHTML = '';
      ses.items.forEach((it, i) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'nav-cell';
        cell.textContent = String(i + 1);
        if (i === ses.idx) cell.classList.add('cur');
        if (it.flagged) cell.classList.add('flagged');
        if (it.selectedIdx !== null) {
          if (ses.mode === 'exam') cell.classList.add('ans');
          else cell.classList.add(it.selectedIdx === it.correctIdx ? 'ok' : 'bad');
        }
        cell.addEventListener('click', () => {
          ses.idx = i;
          closeMapSheet();
          renderQuiz();
        });
        nav.appendChild(cell);
      });
    });
  }

  function pickOption(sel) {
    const ses = appState.activeSession;
    if (!ses || ses.finished) return;
    const item = ses.items[ses.idx];
    if (ses.mode === 'practice' && item.selectedIdx !== null) return;
    item.selectedIdx = sel;
    renderQuiz();
  }

  function toggleFlag() {
    const ses = appState.activeSession;
    if (!ses) return;
    ses.items[ses.idx].flagged = !ses.items[ses.idx].flagged;
    renderQuiz();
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
      if (ses.idx + 1 < ses.items.length) {
        appState.quizSwipe.animateStep(1, () => {
          ses.idx++;
          renderQuiz();
        });
      } else {
        finishQuiz({ timedOut: false });
      }
    }
  }

  async function finishQuiz(opts) {
    const ses = appState.activeSession;
    if (!ses || ses.finished) return;
    ses.finished = true;
    stopQuizTimer();
    closeMapSheet();

    const timedOut = Boolean(opts && opts.timedOut);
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
    $('study-chapters-panel').classList.add('hidden');
    $('study-deck-panel').classList.remove('hidden');
    renderStudyCard();
  }

  function renderStudyCard() {
    const st = appState.study;
    const q = st.list[st.idx];
    if (!q) return;

    $('study-deck-cat').textContent = st.catLabel;
    $('study-deck-pos').textContent = (st.idx + 1) + ' / ' + st.list.length;
    $('btn-study-toggle-ans').textContent = st.hideAnswers ? 'Arată răspuns' : 'Ascunde răspuns';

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

    $('st-q-opts').innerHTML = q.options.map((opt, i) => {
      const isCor = !st.hideAnswers && i === q.correct;
      return '<div class="study-opt-row' + (isCor ? ' is-correct' : '') + '">' +
        '<span class="opt-letter">' + (LETTERS[i] || (i + 1)) + '</span>' +
        '<span>' + escapeHtml(opt) + (isCor ? ' ✓' : '') + '</span>' +
      '</div>';
    }).join('');

    const expEl = $('st-q-exp');
    if (!st.hideAnswers && q.explanation) {
      expEl.innerHTML = '<strong>Explicație:</strong> ' + escapeHtml(q.explanation);
      expEl.classList.remove('hidden');
    } else {
      expEl.classList.add('hidden');
    }

    $('btn-st-prev').disabled = st.idx === 0;
    $('btn-st-next').disabled = st.idx + 1 >= st.list.length;

    markStudiedQuestion(q.id);
  }

  function goStudyDelta(delta) {
    const st = appState.study;
    const nextIdx = st.idx + delta;
    if (nextIdx < 0 || nextIdx >= st.list.length) return;
    appState.studySwipe.animateStep(delta > 0 ? 1 : -1, () => {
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
    try {
      const res = await apiRequest('/api/progress?subject=' + encodeURIComponent(key), { method: 'DELETE' });
      appState.progress = res.progress || {};
      appState.runs = res.runs || [];
      renderSubjectMenu();
    } catch (_) {}
  }

  // ---------------- FLUID SWIPE GESTURE ENGINE ----------------
  function attachSwipeDeck(stageEl, cardEl, canMoveFn, onMoveFn) {
    let startX = 0, startY = 0, dx = 0, tracking = false, axis = null, animating = false;

    function resetCardStyle() {
      cardEl.style.transition = '';
      cardEl.style.transform = '';
      cardEl.style.opacity = '';
    }

    function animateStep(dir, swapCallback) {
      if (animating) { swapCallback(); return; }
      animating = true;
      cardEl.style.transition = 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease';
      cardEl.style.transform = 'translate3d(' + (-dir * 42) + 'px, 0, 0)';
      cardEl.style.opacity = '0';

      setTimeout(() => {
        swapCallback();
        cardEl.style.transition = 'none';
        cardEl.style.transform = 'translate3d(' + (dir * 42) + 'px, 0, 0)';
        cardEl.style.opacity = '0';
        void cardEl.offsetWidth;
        cardEl.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease';
        cardEl.style.transform = 'translate3d(0, 0, 0)';
        cardEl.style.opacity = '1';
        setTimeout(() => {
          resetCardStyle();
          animating = false;
        }, 250);
      }, 155);
    }

    stageEl.addEventListener('touchstart', (e) => {
      if (animating || e.touches.length !== 1) return;
      const codeTarget = e.target.closest('.code-box');
      if (codeTarget && codeTarget.scrollWidth > codeTarget.clientWidth) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      dx = 0;
      axis = null;
      tracking = true;
      cardEl.style.transition = 'none';
    }, { passive: true });

    stageEl.addEventListener('touchmove', (e) => {
      if (!tracking || e.touches.length !== 1) return;
      const curX = e.touches[0].clientX - startX;
      const curY = e.touches[0].clientY - startY;

      if (!axis) {
        if (Math.abs(curX) < 10 && Math.abs(curY) < 10) return;
        axis = Math.abs(curX) > Math.abs(curY) * 1.15 ? 'x' : 'y';
      }
      if (axis !== 'x') { tracking = false; resetCardStyle(); return; }

      e.preventDefault();
      const dir = curX < 0 ? 1 : -1;
      const allowed = canMoveFn(dir);
      dx = allowed ? curX : curX * 0.25;
      const opacity = Math.max(0.55, 1 - Math.abs(dx) / 360);
      cardEl.style.transform = 'translate3d(' + dx + 'px, 0, 0)';
      cardEl.style.opacity = String(opacity);
    }, { passive: false });

    function finishTouch() {
      if (!tracking) return;
      tracking = false;
      const dir = dx < 0 ? 1 : -1;
      if (axis === 'x' && Math.abs(dx) > 58 && canMoveFn(dir)) {
        animateStep(dir, () => onMoveFn(dir));
      } else {
        cardEl.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease';
        cardEl.style.transform = 'translate3d(0, 0, 0)';
        cardEl.style.opacity = '1';
        setTimeout(resetCardStyle, 230);
      }
      dx = 0;
      axis = null;
    }

    stageEl.addEventListener('touchend', finishTouch, { passive: true });
    stageEl.addEventListener('touchcancel', finishTouch, { passive: true });

    return { animateStep };
  }

  // ---------------- SHEETS & MODALS ----------------
  function openMapSheet() { $('sheet-backdrop').classList.remove('hidden'); }
  function closeMapSheet() { $('sheet-backdrop').classList.add('hidden'); }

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
        $('study-jump-backdrop').classList.add('hidden');
        renderStudyCard();
      });
    });
    $('study-jump-backdrop').classList.remove('hidden');
  }

  function openAccountModal(defaultTab) {
    if (defaultTab) setAuthTab(defaultTab);
    $('auth-error').classList.add('hidden');
    const loggedIn = Boolean(appState.user);
    $('acc-guest-panel').classList.toggle('hidden', loggedIn);
    $('acc-user-panel').classList.toggle('hidden', !loggedIn);
    $('acc-modal-title').textContent = loggedIn ? 'Profilul tău' : 'Cont (opțional)';

    if (loggedIn) {
      const name = appState.user.username || 'U';
      $('prof-avatar').textContent = name.charAt(0).toUpperCase();
      $('prof-username').textContent = name;
      $('prof-sync-status').textContent = IS_FILE ? 'Salvat local pe dispozitiv' : 'Sincronizat în cloud';
      $('prof-stats').innerHTML = SUBJECTS.map((s) => {
        const done = getCompletedSet(s.key).size;
        const pct = Math.round((done / s.questions.length) * 100);
        return '<div class="kpi-tile">' +
          '<div class="prog-label-row"><strong>' + escapeHtml(s.name) + '</strong><span>' + done + ' / ' + s.questions.length + ' (' + pct + '%)</span></div>' +
          '<div class="ios-progress-track"><div class="ios-progress-fill" style="width:' + pct + '%; background:' + s.accent + '"></div></div>' +
        '</div>';
      }).join('');
    }
    $('account-backdrop').classList.remove('hidden');
  }

  function closeAccountModal() {
    $('account-backdrop').classList.add('hidden');
  }

  function setAuthTab(tab) {
    appState.authTab = tab;
    $('auth-tab-login').classList.toggle('active', tab === 'login');
    $('auth-tab-register').classList.toggle('active', tab === 'register');
    $('btn-auth-submit').textContent = tab === 'login' ? 'Intră în cont' : 'Creează cont';
    $('auth-password').setAttribute('autocomplete', tab === 'login' ? 'current-password' : 'new-password');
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

    $('auth-tab-login').addEventListener('click', () => setAuthTab('login'));
    $('auth-tab-register').addEventListener('click', () => setAuthTab('register'));
    $('auth-form').addEventListener('submit', handleAuthSubmit);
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
    $('btn-close-study-jump').addEventListener('click', () => $('study-jump-backdrop').classList.add('hidden'));
    $('study-jump-backdrop').addEventListener('click', (e) => {
      if (e.target === $('study-jump-backdrop')) $('study-jump-backdrop').classList.add('hidden');
    });
    $('btn-st-prev').addEventListener('click', () => goStudyDelta(-1));
    $('btn-st-next').addEventListener('click', () => goStudyDelta(1));

    appState.quizSwipe = attachSwipeDeck(
      $('quiz-swipe-stage'),
      $('quiz-card'),
      (dir) => {
        const ses = appState.activeSession;
        if (!ses) return false;
        return dir < 0 ? ses.idx > 0 : ses.idx + 1 < ses.items.length;
      },
      (dir) => {
        const ses = appState.activeSession;
        ses.idx += dir;
        renderQuiz();
      }
    );

    appState.studySwipe = attachSwipeDeck(
      $('study-swipe-stage'),
      $('study-card'),
      (dir) => {
        const st = appState.study;
        return dir < 0 ? st.idx > 0 : st.idx + 1 < st.list.length;
      },
      (dir) => {
        appState.study.idx += dir;
        renderStudyCard();
      }
    );

    document.addEventListener('keydown', (e) => {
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

    window.addEventListener('beforeunload', flushStudyProgress);
  }

  applyTheme(document.documentElement.classList.contains('dark'));
  bindEvents();
  renderHub();
  initSession();
})();
