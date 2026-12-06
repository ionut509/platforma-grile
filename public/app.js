(function () {
  'use strict';

  const SUBJECTS = Array.isArray(window.PLATFORM_SUBJECTS) ? window.PLATFORM_SUBJECTS : [];
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const TOKEN_KEY = 'grile_session_token';
  const THEME_KEY = 'grile_theme';
  const LIQUID_FX_KEY = 'grile_liquid_fx';
  const SOUND_KEY = 'grile_sound_fx';
  const HAPTIC_KEY = 'grile_haptic_fx';
  const MUSIC_KEY = 'grile_music_fx';
  const MUSIC_STYLE_KEY = 'grile_music_style';
  const MUSIC_VOL_KEY = 'grile_music_vol';
  const MUSIC_AMBIENCE_KEY = 'grile_music_ambience';
  const AUTO_NEXT_KEY = 'grile_auto_next_fx';
  const MUSIC_GENRES = {
    cafe: {
      name: 'Cafenea Cozy',
      desc: 'Rhodes cald · Murmur espresso · 74 BPM',
      glow: 'rgba(255, 159, 10, 0.28)',
      orb: 'linear-gradient(145deg, #fbbf24, #d97706)',
      shadow: 'rgba(245, 158, 11, 0.36)',
      badge: 'linear-gradient(145deg, #fbbf24, #d97706)'
    },
    jazz: {
      name: 'Jazz Nocturn',
      desc: 'Acorduri 9th · Contrabas & brush · 72 BPM',
      glow: 'rgba(10, 132, 255, 0.28)',
      orb: 'linear-gradient(145deg, #38bdf8, #1d4ed8)',
      shadow: 'rgba(10, 132, 255, 0.38)',
      badge: 'linear-gradient(145deg, #38bdf8, #1d4ed8)'
    },
    piano: {
      name: 'Pian Clasic',
      desc: 'Felt piano & arpegii expresive · 68 BPM',
      glow: 'rgba(191, 90, 242, 0.28)',
      orb: 'linear-gradient(145deg, #e879f9, #9333ea)',
      shadow: 'rgba(168, 85, 247, 0.36)',
      badge: 'linear-gradient(145deg, #e879f9, #9333ea)'
    },
    lofi: {
      name: 'Lo-Fi Beats',
      desc: 'Beat-uri chill · Pad cald & vinil · 76 BPM',
      glow: 'rgba(48, 209, 88, 0.26)',
      orb: 'linear-gradient(145deg, #34d399, #059669)',
      shadow: 'rgba(16, 185, 129, 0.36)',
      badge: 'linear-gradient(145deg, #34d399, #059669)'
    },
    focus: {
      name: 'Deep Focus',
      desc: 'Pad spațial Alpha fără percuție · 56 BPM',
      glow: 'rgba(99, 102, 241, 0.28)',
      orb: 'linear-gradient(145deg, #818cf8, #4f46e5)',
      shadow: 'rgba(99, 102, 241, 0.38)',
      badge: 'linear-gradient(145deg, #818cf8, #4f46e5)'
    },
    rain: {
      name: 'Ploaie & Tunet',
      desc: 'Ploaie caldă & armonii lente · 60 BPM',
      glow: 'rgba(50, 173, 230, 0.28)',
      orb: 'linear-gradient(145deg, #67e8f9, #0284c7)',
      shadow: 'rgba(14, 165, 233, 0.36)',
      badge: 'linear-gradient(145deg, #67e8f9, #0284c7)'
    }
  };
  let soundEnabled = (() => { try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch (_) { return true; } })();
  let hapticEnabled = (() => { try { return localStorage.getItem(HAPTIC_KEY) !== '0'; } catch (_) { return true; } })();
  let musicEnabled = (() => { try { return localStorage.getItem(MUSIC_KEY) === '1'; } catch (_) { return false; } })();
  let musicStyle = (() => {
    try {
      const v = localStorage.getItem(MUSIC_STYLE_KEY);
      return v && MUSIC_GENRES[v] ? v : 'cafe';
    } catch (_) { return 'cafe'; }
  })();
  let musicAmbienceEnabled = (() => { try { return localStorage.getItem(MUSIC_AMBIENCE_KEY) !== '0'; } catch (_) { return true; } })();
  let musicVolume = (() => {
    try {
      const n = Number(localStorage.getItem(MUSIC_VOL_KEY));
      return Number.isFinite(n) && n >= 0.05 && n <= 1 ? n : 0.35;
    } catch (_) { return 0.35; }
  })();
  let autoNextEnabled = (() => { try { return localStorage.getItem(AUTO_NEXT_KEY) === '1'; } catch (_) { return false; } })();
  let audioCtx = null;
  let audioNoiseBuffer = null;
  let alarmMasterGain = null;
  let alarmTimers = [];
  let musicSchedulerId = 0;
  let musicBeatTimers = [];
  let musicAmbienceNodes = [];
  let musicMasterGain = null;
  let musicBusInput = null;
  let musicStepIdx = 0;
  let autoNextTimerId = 0;
  const OFFLINE_DB_KEY = 'grile_offline_db_v1';
  const CHAPTER_PROG_KEY = 'grile_chapter_quiz_v1';
  const STUDY_PROG_KEY = 'grile_study_prog_v1';
  const CHAPTER_RESUME_KEY = 'grile_chapter_resume_v1';
  const IS_FILE = window.location.protocol === 'file:';
  const IS_TOUCH_MOBILE = Boolean(
    (window.matchMedia && window.matchMedia('(hover: none)').matches) ||
    /Android/i.test(navigator.userAgent || '')
  );
  let chapterStoreCache = null;
  let chapterStoreWriteTimer = null;
  let studyStoreCache = null;
  let resumeStoreCache = null;
  let examExitDrag = null;
  let examExitProgress = 0;
  let examExitMaxTravel = 0;
  let examExitColors = null;
  let examExitRaf = 0;
  let pendingExamExitProgress = 0;
  let subjectHeroAnimations = [];
  let subjectHeroLayer = null;
  let heroNavAnimations = [];
  let heroNavToken = 0;
  let morphHiddenElements = [];
  let activeHeroTarget = null;
  let activeKpiOriginType = null;
  let backdropSeq = 0;
  const viewScrollPositions = Object.create(null);
  const backdropCloseStates = new WeakMap();
  const bubbleAnimations = new WeakMap();
  const activeBubbleAnimations = new Set();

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

  function getChapterScopeKey() {
    if (!appState.user) return 'guest';
    if (appState.user.provider === 'google' && appState.user.email) {
      return 'g:' + String(appState.user.email).toLowerCase();
    }
    return appState.user.username
      ? ('u:' + String(appState.user.username).toLowerCase())
      : 'guest';
  }

  function readJsonStore(storageKey, cachedObj) {
    if (cachedObj) return cachedObj;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return {};
  }

  function readChapterStore() {
    if (chapterStoreCache) return chapterStoreCache;
    chapterStoreCache = readJsonStore(CHAPTER_PROG_KEY, null);
    return chapterStoreCache;
  }

  function writeChapterStore(store) {
    chapterStoreCache = store || {};
    if (chapterStoreWriteTimer) {
      clearTimeout(chapterStoreWriteTimer);
      chapterStoreWriteTimer = null;
    }
    try { localStorage.setItem(CHAPTER_PROG_KEY, JSON.stringify(chapterStoreCache)); } catch (_) {}
  }

  function flushChapterStore() {
    if (chapterStoreWriteTimer) {
      clearTimeout(chapterStoreWriteTimer);
      chapterStoreWriteTimer = null;
    }
    try { localStorage.setItem(CHAPTER_PROG_KEY, JSON.stringify(chapterStoreCache || readChapterStore())); } catch (_) {}
  }

  function readStudyStore() {
    if (studyStoreCache) return studyStoreCache;
    studyStoreCache = readJsonStore(STUDY_PROG_KEY, null);
    return studyStoreCache;
  }

  function writeStudyStore(store) {
    studyStoreCache = store || {};
    try { localStorage.setItem(STUDY_PROG_KEY, JSON.stringify(studyStoreCache)); } catch (_) {}
  }

  function readResumeStore() {
    if (resumeStoreCache) return resumeStoreCache;
    resumeStoreCache = readJsonStore(CHAPTER_RESUME_KEY, null);
    return resumeStoreCache;
  }

  function writeResumeStore(store) {
    resumeStoreCache = store || {};
    try { localStorage.setItem(CHAPTER_RESUME_KEY, JSON.stringify(resumeStoreCache)); } catch (_) {}
  }

  function getResumeQuestionId(modeKey, subjectKey, category) {
    if (!category) return null;
    const scopeKey = getChapterScopeKey();
    const store = readResumeStore();
    const val = store?.[scopeKey]?.[modeKey]?.[subjectKey]?.[category];
    return typeof val === 'number' ? val : null;
  }

  function setResumeQuestionId(modeKey, subjectKey, category, qId) {
    if (!category) return;
    const scopeKey = getChapterScopeKey();
    const store = readResumeStore();
    if (!store[scopeKey] || typeof store[scopeKey] !== 'object') store[scopeKey] = {};
    if (!store[scopeKey][modeKey] || typeof store[scopeKey][modeKey] !== 'object') store[scopeKey][modeKey] = {};
    if (!store[scopeKey][modeKey][subjectKey] || typeof store[scopeKey][modeKey][subjectKey] !== 'object') {
      store[scopeKey][modeKey][subjectKey] = {};
    }
    if (qId === null || qId === undefined) {
      delete store[scopeKey][modeKey][subjectKey][category];
    } else {
      store[scopeKey][modeKey][subjectKey][category] = qId;
    }
    writeResumeStore(store);
  }

  function getStudyAnsweredSet(subjectKey) {
    const scopeKey = getChapterScopeKey();
    const store = readStudyStore();
    const localIds = store?.[scopeKey]?.[subjectKey];
    const set = new Set(Array.isArray(localIds) ? localIds : []);
    if (appState.user) {
      getSubjProgress(subjectKey).studiedIds.forEach((id) => set.add(id));
    }
    return set;
  }

  function getCompletedSet(key) {
    const p = getSubjProgress(key);
    return new Set([...p.masteredIds, ...p.wrongIds, ...p.studiedIds, ...getStudyAnsweredSet(key)]);
  }

  function getChapterAnsweredSet(subjectKey) {
    const scopeKey = getChapterScopeKey();
    const store = readChapterStore();
    const ids = store?.[scopeKey]?.[subjectKey];
    return new Set(Array.isArray(ids) ? ids : []);
  }

  function flushChapterProgress() {
    if (appState.chapterSaveTimer) {
      clearTimeout(appState.chapterSaveTimer);
      appState.chapterSaveTimer = null;
      syncProgressToServer(appState.subjectKey);
    }
  }

  function markChapterQuestionAnswered(subjectKey, qId, isCorrect) {
    const scopeKey = getChapterScopeKey();
    const store = readChapterStore();
    if (!store[scopeKey] || typeof store[scopeKey] !== 'object') store[scopeKey] = {};
    const curIds = Array.isArray(store[scopeKey][subjectKey]) ? store[scopeKey][subjectKey] : [];
    if (!curIds.includes(qId)) {
      curIds.push(qId);
      store[scopeKey][subjectKey] = curIds;
      writeChapterStore(store);
    }

    if (!appState.user) return;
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

  function resetChapterQuestions(subjectKey, questionIdsOrNull, categoryOrNull) {
    const scopeKey = getChapterScopeKey();
    const store = readChapterStore();
    const scope = store[scopeKey];
    if (scope && Array.isArray(scope[subjectKey])) {
      if (questionIdsOrNull === null || questionIdsOrNull === undefined) {
        delete scope[subjectKey];
      } else {
        const toRemove = questionIdsOrNull instanceof Set ? questionIdsOrNull : new Set(questionIdsOrNull);
        scope[subjectKey] = scope[subjectKey].filter((id) => !toRemove.has(id));
        if (scope[subjectKey].length === 0) delete scope[subjectKey];
      }
      writeChapterStore(store);
    }
    if (categoryOrNull) {
      setResumeQuestionId('quiz', subjectKey, categoryOrNull, null);
    } else if (questionIdsOrNull === null || questionIdsOrNull === undefined) {
      const rStore = readResumeStore();
      if (rStore?.[scopeKey]?.quiz?.[subjectKey]) {
        delete rStore[scopeKey].quiz[subjectKey];
        writeResumeStore(rStore);
      }
    }
  }

  function resetStudyQuestions(subjectKey, questionIdsOrNull, categoryOrNull) {
    const scopeKey = getChapterScopeKey();
    const store = readStudyStore();
    const scope = store[scopeKey];
    const toRemove = questionIdsOrNull === null || questionIdsOrNull === undefined
      ? null
      : (questionIdsOrNull instanceof Set ? questionIdsOrNull : new Set(questionIdsOrNull));

    if (scope && Array.isArray(scope[subjectKey])) {
      if (!toRemove) {
        delete scope[subjectKey];
      } else {
        scope[subjectKey] = scope[subjectKey].filter((id) => !toRemove.has(id));
        if (scope[subjectKey].length === 0) delete scope[subjectKey];
      }
      writeStudyStore(store);
    }

    if (categoryOrNull) {
      setResumeQuestionId('study', subjectKey, categoryOrNull, null);
    } else if (!toRemove) {
      const rStore = readResumeStore();
      if (rStore?.[scopeKey]?.study?.[subjectKey]) {
        delete rStore[scopeKey].study[subjectKey];
        writeResumeStore(rStore);
      }
    }

    if (appState.user && appState.progress[subjectKey]) {
      if (!toRemove) {
        appState.progress[subjectKey].studiedIds = [];
      } else {
        appState.progress[subjectKey].studiedIds = (appState.progress[subjectKey].studiedIds || []).filter((id) => !toRemove.has(id));
      }
      syncProgressToServer(subjectKey);
    }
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

  function revealHeroElement(el) {
    if (!el) return;
    el.style.transition = 'none';
    el.style.setProperty('--scroll-opacity', '1');
    el.style.setProperty('--scroll-scale', '1');
    el.classList.remove('hero-morph-hidden');
    el.style.opacity = '1';
    void el.offsetWidth;
  }

  function finishHeroElementReveal(el) {
    if (!el) return;
    void el.offsetWidth;
    el.style.removeProperty('transition');
    el.style.removeProperty('opacity');
    el.style.removeProperty('transform');
  }

  function cancelSubjectHeroTransition(includeNav) {
    subjectHeroAnimations.forEach((animation) => animation.cancel());
    subjectHeroAnimations = [];
    subjectHeroLayer?.remove();
    subjectHeroLayer = null;
    if (morphHiddenElements.length) {
      morphHiddenElements.forEach((el) => {
        revealHeroElement(el);
        finishHeroElementReveal(el);
      });
      morphHiddenElements = [];
    }
    activeHeroTarget = null;
    if (includeNav === false) return;
    heroNavToken++;
    heroNavAnimations.forEach((animation) => animation.cancel());
    heroNavAnimations = [];
    const navLeft = document.querySelector('.nav-left');
    navLeft?.classList.remove('hero-nav-crossfade');
    navLeft?.style.removeProperty('--hero-nav-width');
    navLeft?.style.removeProperty('--hero-nav-height');
    if (navLeft) {
      $('btn-nav-back')?.style.removeProperty('width');
      $('btn-nav-back')?.classList.toggle('hidden', appState.view === 'hub');
      navLeft.classList.toggle('has-back-btn', appState.view !== 'hub');
    }
  }

  function cancelAllTransitions(includeNav) {
    cancelSubjectHeroTransition(includeNav);
    activeBubbleAnimations.forEach((animation) => animation.cancel());
    activeBubbleAnimations.clear();
  }

  function readTypographyStyle(el) {
    if (!el) return null;
    const cs = getComputedStyle(el);
    return {
      fontFamily: cs.fontFamily,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      lineHeight: el.tagName === 'BUTTON' ? 'normal' : '',
      letterSpacing: cs.letterSpacing,
      textAlign: cs.textAlign
    };
  }

  function applyTypographyStyle(el, typo) {
    if (!el || !typo) return;
    el.style.fontFamily = typo.fontFamily;
    el.style.fontSize = typo.fontSize;
    el.style.fontWeight = typo.fontWeight;
    if (typo.lineHeight) el.style.lineHeight = typo.lineHeight;
    else el.style.removeProperty('line-height');
    el.style.letterSpacing = typo.letterSpacing;
    el.style.textAlign = typo.textAlign;
  }

  function copyTypographyStyle(fromEl, toEl) {
    if (!fromEl || !toEl) return;
    applyTypographyStyle(toEl, readTypographyStyle(fromEl));
  }

  function withRestingMetrics(el, fn) {
    if (!el || !el.isConnected) return fn();
    const hadScrollScale = el.style.getPropertyValue('--scroll-scale');
    const hadScrollOp = el.style.getPropertyValue('--scroll-opacity');
    const hadPressing = el.classList.contains('is-pressing');
    el.classList.remove('is-pressing');
    el.classList.add('morph-measure-rest');
    el.style.setProperty('--scroll-scale', '1');
    el.style.setProperty('--scroll-opacity', '1');
    void el.offsetWidth;
    try {
      return fn();
    } finally {
      el.classList.remove('morph-measure-rest');
      if (hadPressing) el.classList.add('is-pressing');
      if (hadScrollScale) el.style.setProperty('--scroll-scale', hadScrollScale);
      else el.style.removeProperty('--scroll-scale');
      if (hadScrollOp) el.style.setProperty('--scroll-opacity', hadScrollOp);
      else el.style.removeProperty('--scroll-opacity');
    }
  }

  function completeHeroMorph(layer, targetCard, animations) {
    if (subjectHeroLayer !== layer) return;
    morphHiddenElements.forEach((el) => {
      revealHeroElement(el);
      if (el !== targetCard) finishHeroElementReveal(el);
    });
    morphHiddenElements = [];
    animations.forEach((a) => a.cancel());
    subjectHeroAnimations = [];
    layer.remove();
    subjectHeroLayer = null;
    activeHeroTarget = null;
    finishHeroElementReveal(targetCard);
  }

  function addDropletLens(shell, duration, animate, forward) {
    const lens = document.createElement('div');
    lens.className = 'hero-morph-lens';
    shell.appendChild(lens);
    const peakOp = document.body.classList.contains('liquid-fx-on') ? 0.24 : 0.42;
    animate(lens, [
      { opacity: 0, transform: forward ? 'scale(0.96)' : 'scale(1.02)' },
      { opacity: peakOp, transform: 'scale(1.015)', offset: 0.44 },
      { opacity: 0, transform: 'scale(1)' }
    ], { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' });
  }

  function snapshotHeroElement(element) {
    if (!element || !element.isConnected) return null;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const style = getComputedStyle(element);
    return {
      rect,
      radius: parseFloat(style.borderTopLeftRadius) || 24,
      fontSize: parseFloat(style.fontSize) || 16
    };
  }

  function captureHeroLower(cardEl, cardRect, isSubjectHero) {
    if (!cardEl || !cardRect || !cardRect.width) return null;
    if (isSubjectHero) {
      const prog = cardEl.querySelector('#subj-progress-area');
      const snap = snapshotHeroElement(prog);
      if (!snap) return null;
      const clone = prog.cloneNode(true);
      clone.removeAttribute('id');
      clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      return {
        clone,
        relLeft: snap.rect.left - cardRect.left,
        relTop: snap.rect.top - cardRect.top,
        width: snap.rect.width
      };
    }
    const metaEl = cardEl.querySelector('.subj-card-meta');
    const progEl = metaEl ? metaEl.nextElementSibling : null;
    const metaSnap = snapshotHeroElement(metaEl);
    if (!metaSnap) return null;
    const wrap = document.createElement('div');
    const cardStyle = getComputedStyle(cardEl);
    const gap = parseFloat(cardStyle.rowGap || cardStyle.gap) || 14;
    wrap.style.display = 'flex';
    wrap.style.flexDirection = 'column';
    wrap.style.gap = gap + 'px';
    wrap.appendChild(metaEl.cloneNode(true));
    if (progEl) wrap.appendChild(progEl.cloneNode(true));
    wrap.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    return {
      clone: wrap,
      relLeft: metaSnap.rect.left - cardRect.left,
      relTop: metaSnap.rect.top - cardRect.top,
      width: metaSnap.rect.width
    };
  }

  function captureHomeSubjectMorph(sourceCard, direction) {
    const opening = direction === 'open';
    return withRestingMetrics(sourceCard, () => {
      const source = snapshotHeroElement(sourceCard);
      if (!source) return null;
      const sourceTypo = readTypographyStyle(sourceCard);
      const srcIconEl = sourceCard.querySelector(opening ? '.subj-icon-box' : '.subj-icon-lg');
      if (srcIconEl) {
        srcIconEl.style.transition = 'none';
        srcIconEl.style.transform = 'none';
        void srcIconEl.offsetWidth;
      }
      const iconPart = captureHeroPart(
        srcIconEl,
        opening ? '.subj-icon-lg' : '.subj-icon-box',
        'icon'
      );
      if (srcIconEl) {
        srcIconEl.style.removeProperty('transform');
        srcIconEl.style.removeProperty('transition');
      }
      const textWrap = opening
        ? sourceCard.querySelector('.subj-card-left > div:last-child')
        : sourceCard.querySelector('.subj-head-info');
      const textPart = captureHeroPart(
        textWrap,
        opening ? '.subj-head-info' : '.subj-card-left > div:last-child',
        'text'
      );
      const chevronPart = opening
        ? captureHeroPart(sourceCard.querySelector('.chevron'), '.chevron', 'chevron')
        : null;
      const outgoing = [];
      if (opening) {
        const homeHeroEl = $('view-hub').querySelector('.hub-hero');
        const homeHero = snapshotHeroElement(homeHeroEl);
        if (homeHero) outgoing.push({ clone: homeHeroEl.cloneNode(true), snapshot: homeHero });
        document.querySelectorAll('#hub-subjects .subject-rect-card').forEach((card) => {
          if (card === sourceCard) return;
          const cardSnapshot = snapshotHeroElement(card);
          if (cardSnapshot) outgoing.push({ clone: card.cloneNode(true), snapshot: cardSnapshot });
        });
        const bottomCardEl = $('hub-bottom')?.querySelector('.hub-bottom-card');
        const bottomSnap = snapshotHeroElement(bottomCardEl);
        if (bottomSnap) outgoing.push({ clone: bottomCardEl.cloneNode(true), snapshot: bottomSnap });
      }
      outgoing.forEach((part) => {
        part.clone.removeAttribute('id');
        part.clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      });
      return {
        card: source,
        lower: captureHeroLower(sourceCard, source.rect, !opening),
        iconPart,
        textPart,
        chevronPart,
        sourceTypo,
        outgoing
      };
    });
  }

  function captureHeroPart(element, targetSelector, kind) {
    const snapshot = snapshotHeroElement(element);
    if (!snapshot) return null;
    const clone = element.cloneNode(true);
    clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    clone.removeAttribute('id');
    return { clone, snapshot, targetSelector, kind };
  }

  function addHeroGhost(layer, part) {
    const rect = part.snapshot.rect;
    const ghost = part.clone;
    ghost.classList.add('hero-morph-ghost');
    ghost.removeAttribute('id');
    ghost.style.left = rect.left + 'px';
    ghost.style.top = rect.top + 'px';
    ghost.style.width = rect.width + 'px';
    ghost.style.height = rect.height + 'px';
    layer.appendChild(ghost);
    return ghost;
  }

  function playHomeSubjectMorph(snapshot, targetCard, direction, returnElements) {
    cancelSubjectHeroTransition(false);
    if (!snapshot || !targetCard || prefersReducedMotion()) return;
    const opening = direction === 'open';
    const from = snapshot.card.rect;
    const measured = withRestingMetrics(targetCard, () => {
      const to = targetCard.getBoundingClientRect();
      if (!to.width || !to.height) return null;
      const targetStyle = getComputedStyle(targetCard);
      const targetLower = captureHeroLower(targetCard, to, opening);
      const targetChev = !opening ? targetCard.querySelector('.chevron') : null;
      const chevSnap = targetChev ? snapshotHeroElement(targetChev) : null;
      const targetIcon = snapshot.iconPart ? targetCard.querySelector(snapshot.iconPart.targetSelector) : null;
      const targetIconSnap = targetIcon ? snapshotHeroElement(targetIcon) : null;
      const targetTextEl = snapshot.textPart ? targetCard.querySelector(snapshot.textPart.targetSelector) : null;
      const targetTextSnap = targetTextEl ? snapshotHeroElement(targetTextEl) : null;
      return {
        to,
        toRadius: parseFloat(targetStyle.borderTopLeftRadius) || 24,
        targetLower,
        targetChev,
        chevSnap,
        targetIconSnap,
        targetTextEl,
        targetTextSnap
      };
    });
    if (!measured) return;
    const { to, toRadius, targetLower, targetChev, chevSnap, targetIconSnap, targetTextEl, targetTextSnap } = measured;
    targetCard.style.setProperty('--scroll-opacity', '1');
    targetCard.style.setProperty('--scroll-scale', '1');

    const layer = document.createElement('div');
    const shell = document.createElement('div');
    layer.className = 'hero-morph-layer';
    shell.className = 'hero-morph-shell';

    const fromRadius = snapshot.card.radius || 24;

    shell.style.width = from.width + 'px';
    shell.style.height = from.height + 'px';
    shell.style.borderRadius = fromRadius + 'px';

    const duration = opening ? 245 : 220;
    const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const animations = [];
    const animate = (element, frames, options) => {
      if (!element?.animate) return;
      const animation = element.animate(frames, options);
      animations.push(animation);
      return animation;
    };

    addDropletLens(shell, duration, animate, opening);

    // Fade out outgoing elements rapidly before incoming views begin cascading
    snapshot.outgoing.forEach((part) => {
      const ghost = addHeroGhost(layer, part);
      animate(ghost, [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: opening ? 'translate3d(0, -4px, 0) scale(0.975)' : 'translate3d(0, 4px, 0) scale(0.975)', opacity: 0 }
      ], { duration: opening ? 85 : 70, easing: 'ease-out', fill: 'both' });
    });

    const lowerOutMs = Math.round(duration * 0.44);
    const lowerInDelay = Math.round(duration * 0.24);
    const lowerInMs = Math.max(95, duration - lowerInDelay);

    // Lower body smooth crossfade without mid-flight blanking
    if (snapshot.lower) {
      const lowerFrom = document.createElement('div');
      lowerFrom.className = 'hero-morph-slot';
      lowerFrom.style.left = snapshot.lower.relLeft + 'px';
      lowerFrom.style.top = snapshot.lower.relTop + 'px';
      lowerFrom.style.width = snapshot.lower.width + 'px';
      applyTypographyStyle(lowerFrom, snapshot.sourceTypo);
      lowerFrom.appendChild(snapshot.lower.clone);
      shell.appendChild(lowerFrom);
      animate(lowerFrom, [
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: 'translate3d(0, ' + (opening ? '-6px' : '6px') + ', 0)', opacity: 0 }
      ], { duration: lowerOutMs, easing: 'ease-out', fill: 'both' });
    }

    if (targetLower) {
      const lowerTo = document.createElement('div');
      lowerTo.className = 'hero-morph-slot';
      lowerTo.style.left = targetLower.relLeft + 'px';
      lowerTo.style.top = targetLower.relTop + 'px';
      lowerTo.style.width = targetLower.width + 'px';
      copyTypographyStyle(targetCard, lowerTo);
      lowerTo.appendChild(targetLower.clone);
      shell.appendChild(lowerTo);
      animate(lowerTo, [
        { transform: 'translate3d(0, ' + (opening ? '6px' : '-5px') + ', 0) scale(' + (opening ? '0.985' : '1.012') + ')', opacity: 0 },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 }
      ], { duration: lowerInMs, delay: lowerInDelay, easing, fill: 'both' });
    }

    // Chevron (>) transitions smoothly pinned to the right edge of shell
    if (opening && snapshot.chevronPart) {
      const cSnap = snapshot.chevronPart.snapshot.rect;
      const chevOut = document.createElement('div');
      chevOut.className = 'hero-morph-slot';
      chevOut.style.left = 'auto';
      chevOut.style.right = (from.right - cSnap.right) + 'px';
      chevOut.style.top = (cSnap.top - from.top) + 'px';
      chevOut.style.width = cSnap.width + 'px';
      chevOut.style.height = cSnap.height + 'px';
      snapshot.chevronPart.clone.style.margin = '0';
      chevOut.appendChild(snapshot.chevronPart.clone);
      shell.appendChild(chevOut);
      animate(chevOut, [{ opacity: 1 }, { opacity: 0 }], {
        duration: lowerOutMs,
        easing: 'ease-out',
        fill: 'both'
      });
    } else if (!opening && targetChev && chevSnap) {
      const chevClone = targetChev.cloneNode(true);
      chevClone.removeAttribute('id');
      chevClone.style.margin = '0';
      const chevIn = document.createElement('div');
      chevIn.className = 'hero-morph-slot';
      chevIn.style.left = 'auto';
      chevIn.style.right = (to.right - chevSnap.rect.right) + 'px';
      chevIn.style.top = (chevSnap.rect.top - to.top) + 'px';
      chevIn.style.width = chevSnap.rect.width + 'px';
      chevIn.style.height = chevSnap.rect.height + 'px';
      chevIn.appendChild(chevClone);
      shell.appendChild(chevIn);
      animate(chevIn, [{ opacity: 0 }, { opacity: 1 }], {
        duration: lowerInMs,
        delay: lowerInDelay,
        easing: 'ease-out',
        fill: 'both'
      });
    }

    // Shared icon vector scales cleanly; header text block cross-fades along identical trajectory at crisp 1:1 font metrics
    if (snapshot.iconPart && targetIconSnap) {
      const fromRelX = snapshot.iconPart.snapshot.rect.left - from.left;
      const fromRelY = snapshot.iconPart.snapshot.rect.top - from.top;
      const toRelX = targetIconSnap.rect.left - to.left;
      const toRelY = targetIconSnap.rect.top - to.top;
      const slot = document.createElement('div');
      slot.className = 'hero-morph-slot';
      slot.style.left = fromRelX + 'px';
      slot.style.top = fromRelY + 'px';
      slot.style.width = snapshot.iconPart.snapshot.rect.width + 'px';
      slot.style.height = snapshot.iconPart.snapshot.rect.height + 'px';
      slot.style.transformOrigin = 'top left';
      snapshot.iconPart.clone.style.margin = '0';
      slot.appendChild(snapshot.iconPart.clone);
      shell.appendChild(slot);
      const iconScale = targetIconSnap.rect.width / Math.max(snapshot.iconPart.snapshot.rect.width, 1);
      animate(slot, [
        { transform: 'translate3d(0, 0, 0) scale(1)' },
        { transform: 'translate3d(' + (toRelX - fromRelX).toFixed(1) + 'px, ' + (toRelY - fromRelY).toFixed(1) + 'px, 0) scale(' + iconScale.toFixed(4) + ')' }
      ], { duration, easing, fill: 'both' });
    }

    if (snapshot.textPart && targetTextEl && targetTextSnap) {
      const fromRelX = snapshot.textPart.snapshot.rect.left - from.left;
      const fromRelY = snapshot.textPart.snapshot.rect.top - from.top;
      const toRelX = targetTextSnap.rect.left - to.left;
      const toRelY = targetTextSnap.rect.top - to.top;
      const dx = (toRelX - fromRelX).toFixed(1);
      const dy = (toRelY - fromRelY).toFixed(1);

      const outTextSlot = document.createElement('div');
      outTextSlot.className = 'hero-morph-slot';
      outTextSlot.style.left = fromRelX + 'px';
      outTextSlot.style.top = fromRelY + 'px';
      outTextSlot.style.width = Math.ceil(snapshot.textPart.snapshot.rect.width) + 'px';
      applyTypographyStyle(outTextSlot, snapshot.sourceTypo);
      snapshot.textPart.clone.style.margin = '0';
      outTextSlot.appendChild(snapshot.textPart.clone);
      shell.appendChild(outTextSlot);
      animate(outTextSlot, [
        { transform: 'translate3d(0, 0, 0)' },
        { transform: 'translate3d(' + dx + 'px, ' + dy + 'px, 0)' }
      ], { duration, easing, fill: 'both' });
      animate(outTextSlot, [{ opacity: 1 }, { opacity: 0 }], {
        duration: Math.round(duration * 0.44),
        easing: 'ease-out',
        fill: 'both'
      });

      const toClone = targetTextEl.cloneNode(true);
      toClone.removeAttribute('id');
      toClone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      toClone.style.margin = '0';
      const inTextSlot = document.createElement('div');
      inTextSlot.className = 'hero-morph-slot';
      inTextSlot.style.left = fromRelX + 'px';
      inTextSlot.style.top = fromRelY + 'px';
      inTextSlot.style.width = Math.ceil(targetTextSnap.rect.width) + 'px';
      copyTypographyStyle(targetCard, inTextSlot);
      inTextSlot.appendChild(toClone);
      shell.appendChild(inTextSlot);
      const textInDelay = Math.round(duration * 0.22);
      animate(inTextSlot, [
        { transform: 'translate3d(0, 0, 0)' },
        { transform: 'translate3d(' + dx + 'px, ' + dy + 'px, 0)' }
      ], { duration, easing, fill: 'both' });
      animate(inTextSlot, [{ opacity: 0 }, { opacity: 1 }], {
        duration: Math.max(85, duration - textInDelay),
        delay: textInDelay,
        easing: 'ease-out',
        fill: 'both'
      });
    }

    activeHeroTarget = targetCard;
    targetCard.classList.add('hero-morph-hidden');
    morphHiddenElements.push(targetCard);
    layer.appendChild(shell);
    document.body.appendChild(layer);
    subjectHeroLayer = layer;

    const shellAnim = animate(shell, [
      {
        transform: 'translate3d(' + from.left.toFixed(1) + 'px, ' + from.top.toFixed(1) + 'px, 0)',
        width: from.width.toFixed(1) + 'px',
        height: from.height.toFixed(1) + 'px',
        borderRadius: fromRadius + 'px'
      },
      {
        transform: 'translate3d(' + to.left.toFixed(1) + 'px, ' + to.top.toFixed(1) + 'px, 0)',
        width: to.width.toFixed(1) + 'px',
        height: to.height.toFixed(1) + 'px',
        borderRadius: toRadius + 'px'
      }
    ], { duration, easing, fill: 'both' });

    if (!opening) {
      const retItems = (returnElements || []).filter((el) => el && el !== targetCard);
      const retDur = Math.min(165, Math.max(120, Math.round(duration * 0.65)));
      const retSpan = Math.max(0, duration - retDur - 14);
      const retStep = retItems.length > 1 ? Math.min(12, Math.floor(retSpan / Math.min(retItems.length - 1, 4))) : 0;
      retItems.forEach((element, index) => {
        morphHiddenElements.push(element);
        animate(element, [
          { opacity: 0, transform: 'translate3d(0, 5px, 0) scale(0.985)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
        ], { duration: retDur, delay: 10 + Math.min(index, 4) * retStep, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' });
      });
    }

    subjectHeroAnimations = animations;
    (shellAnim ? shellAnim.finished.catch(() => null) : Promise.resolve()).then(() => {
      completeHeroMorph(layer, targetCard, animations);
    });
  }

  function captureCardShellMorph(sourceEl) {
    if (!sourceEl || !sourceEl.isConnected || prefersReducedMotion()) return null;
    return withRestingMetrics(sourceEl, () => {
      const snap = snapshotHeroElement(sourceEl);
      if (!snap) return null;
      const sourceTypo = readTypographyStyle(sourceEl);
      const clone = sourceEl.cloneNode(true);
      clone.removeAttribute('id');
      clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      clone.classList.remove('hidden', 'hero-morph-hidden', 'is-pressing', 'morph-measure-rest');
      clone.style.removeProperty('transform');
      clone.style.removeProperty('transition');
      return { rect: snap.rect, radius: snap.radius, sourceTypo, clone };
    });
  }

  function playCardShellMorph(snapshot, targetCard, options) {
    if (!snapshot || !targetCard || prefersReducedMotion()) return false;
    cancelSubjectHeroTransition(false);
    const reverse = Boolean(options?.reverse);
    if (reverse && targetCard.scrollIntoView) {
      try { targetCard.scrollIntoView({ block: 'nearest', behavior: 'instant' }); } catch (_) {}
    }
    const measured = withRestingMetrics(targetCard, () => {
      const to = targetCard.getBoundingClientRect();
      if (!to.width || !to.height) return null;
      const toStyle = getComputedStyle(targetCard);
      return { to, toRadius: parseFloat(toStyle.borderTopLeftRadius) || 24 };
    });
    if (!measured) return false;
    const { to, toRadius } = measured;
    targetCard.style.setProperty('--scroll-opacity', '1');
    targetCard.style.setProperty('--scroll-scale', '1');

    const from = snapshot.rect;
    const fromRadius = snapshot.radius || 20;
    const duration = options?.duration ?? (reverse ? 215 : 235);
    const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const animations = [];
    const animate = (el, frames, opts) => {
      if (!el?.animate) return null;
      const a = el.animate(frames, opts);
      animations.push(a);
      return a;
    };

    const layer = document.createElement('div');
    const shell = document.createElement('div');
    layer.className = 'hero-morph-layer';
    if (options?.zIndex) layer.style.zIndex = String(options.zIndex);
    const panelReveal = Boolean(options?.panelReveal);
    shell.className = 'hero-morph-shell' +
      (options?.modalSurface ? ' hero-morph-shell-modal' : '') +
      (panelReveal ? ' hero-morph-shell-bare' : '');
    shell.style.width = from.width + 'px';
    shell.style.height = from.height + 'px';
    shell.style.borderRadius = fromRadius + 'px';

    addDropletLens(shell, duration, animate, !reverse);

    if (panelReveal) {
      const plate = document.createElement('div');
      plate.className = 'hero-morph-plate';
      shell.appendChild(plate);
      if (reverse) {
        animate(plate, [{ opacity: 0.2 }, { opacity: 1 }], {
          duration: Math.round(duration * 0.44),
          easing: 'ease-out',
          fill: 'both'
        });
      } else {
        const plateDelay = Math.round(duration * 0.38);
        animate(plate, [{ opacity: 1 }, { opacity: 0 }], {
          duration: Math.max(60, duration - plateDelay),
          delay: plateDelay,
          easing: 'ease-out',
          fill: 'both'
        });
      }
    }

    // Outgoing snapshot at 1:1 unscaled width clipped cleanly inside shell (zero .code-box squishing)
    const outSlot = document.createElement('div');
    outSlot.className = 'hero-morph-slot';
    outSlot.style.width = from.width + 'px';
    outSlot.style.height = from.height + 'px';
    applyTypographyStyle(outSlot, snapshot.sourceTypo);
    snapshot.clone.style.margin = '0';
    snapshot.clone.style.width = from.width + 'px';
    if (reverse && !panelReveal) {
      snapshot.clone.style.minHeight = from.height + 'px';
    } else {
      snapshot.clone.style.height = '100%';
    }
    if (!reverse || !panelReveal) {
      snapshot.clone.style.borderColor = 'transparent';
      snapshot.clone.style.background = 'transparent';
      snapshot.clone.style.boxShadow = 'none';
    }
    const outMs = Math.round(duration * (reverse ? 0.42 : 0.36));
    outSlot.appendChild(snapshot.clone);
    shell.appendChild(outSlot);
    animate(outSlot, [{ opacity: 1 }, { opacity: 0 }], {
      duration: outMs,
      easing: 'ease-out',
      fill: 'both'
    });

    // Incoming target preview at 1:1 unscaled width
    const inClone = targetCard.cloneNode(true);
    inClone.removeAttribute('id');
    inClone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    inClone.classList.remove('hidden', 'hero-morph-hidden', 'is-pressing', 'morph-measure-rest');
    inClone.style.margin = '0';
    inClone.style.width = to.width + 'px';
    inClone.style.minHeight = to.height + 'px';
    if (!panelReveal || reverse) {
      inClone.style.borderColor = 'transparent';
      inClone.style.background = 'transparent';
      inClone.style.boxShadow = 'none';
    }
    inClone.style.transform = 'none';
    inClone.style.opacity = '1';

    const inSlot = document.createElement('div');
    inSlot.className = 'hero-morph-slot';
    inSlot.style.width = to.width + 'px';
    inSlot.style.height = to.height + 'px';
    inSlot.style.transformOrigin = 'top left';
    copyTypographyStyle(targetCard, inSlot);
    inSlot.appendChild(inClone);
    shell.appendChild(inSlot);
    const inDelay = Math.round(duration * (reverse ? 0.24 : 0.20));
    animate(inSlot, [
      { opacity: 0, transform: reverse ? 'scale(1.015)' : 'scale(0.96)' },
      { opacity: 1, transform: 'scale(1)' }
    ], {
      duration: Math.max(65, duration - inDelay),
      delay: inDelay,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'both'
    });

    activeHeroTarget = targetCard;
    targetCard.classList.add('hero-morph-hidden');
    morphHiddenElements.push(targetCard);
    layer.appendChild(shell);
    document.body.appendChild(layer);
    subjectHeroLayer = layer;

    const shellAnim = animate(shell, [
      {
        transform: 'translate3d(' + from.left.toFixed(1) + 'px, ' + from.top.toFixed(1) + 'px, 0)',
        width: from.width.toFixed(1) + 'px',
        height: from.height.toFixed(1) + 'px',
        borderRadius: fromRadius + 'px'
      },
      {
        transform: 'translate3d(' + to.left.toFixed(1) + 'px, ' + to.top.toFixed(1) + 'px, 0)',
        width: to.width.toFixed(1) + 'px',
        height: to.height.toFixed(1) + 'px',
        borderRadius: toRadius + 'px'
      }
    ], { duration, easing, fill: 'both' });

    const retItems = (options?.returnElements || []).filter((el) => el && el !== targetCard && !el.contains(targetCard));
    const retDur = Math.min(165, Math.max(120, Math.round(duration * 0.65)));
    const retSpan = Math.max(0, duration - retDur - 14);
    const retStep = retItems.length > 1 ? Math.min(12, Math.floor(retSpan / Math.min(retItems.length - 1, 4))) : 0;
    retItems.forEach((el, index) => {
      morphHiddenElements.push(el);
      animate(el, [
        { opacity: 0, transform: 'translate3d(0, 5px, 0) scale(0.985)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
      ], { duration: retDur, delay: 10 + Math.min(index, 4) * retStep, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' });
    });

    subjectHeroAnimations = animations;
    (shellAnim ? shellAnim.finished.catch(() => null) : Promise.resolve()).then(() => {
      completeHeroMorph(layer, targetCard, animations);
    });
    return true;
  }

  function crossfadeHeroNavbar(toSubject) {
    const navLeft = document.querySelector('.nav-left');
    const back = $('btn-nav-back');
    const acc = $('btn-account');
    heroNavAnimations.forEach((a) => a.cancel());
    heroNavAnimations = [];
    if (!navLeft || !back) return;

    const prevAccRect = acc ? acc.getBoundingClientRect() : null;
    navLeft.classList.toggle('has-back-btn', Boolean(toSubject));
    back.classList.toggle('hidden', !toSubject);

    if (prefersReducedMotion()) return;
    const token = ++heroNavToken;

    if (toSubject) {
      heroNavAnimations.push(
        back.animate([
          { opacity: 0, transform: 'translate3d(-8px, 0, 0) scale(0.95)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
        ], { duration: 190, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' })
      );
    }

    if (acc && prevAccRect && prevAccRect.width > 0) {
      const nextAccRect = acc.getBoundingClientRect();
      const dx = prevAccRect.left - nextAccRect.left;
      if (Math.abs(dx) > 0.5) {
        heroNavAnimations.push(
          acc.animate([
            { transform: 'translate3d(' + dx.toFixed(1) + 'px, 0, 0)' },
            { transform: 'translate3d(0, 0, 0)' }
          ], { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
        );
      }
    }

    Promise.all(heroNavAnimations.map((animation) => animation.finished.catch(() => null))).then(() => {
      if (heroNavToken !== token) return;
      heroNavAnimations.forEach((animation) => animation.cancel());
      heroNavAnimations = [];
      back.classList.toggle('hidden', appState.view === 'hub');
      navLeft.classList.toggle('has-back-btn', appState.view !== 'hub');
    });
  }

  function updateNavBackLabel(nextLabel, animateChange) {
    const backBtn = $('btn-nav-back');
    const labelEl = $('nav-back-label');
    if (!backBtn || !labelEl || labelEl.textContent === nextLabel) return;
    if (!animateChange || prefersReducedMotion() || backBtn.classList.contains('hidden')) {
      labelEl.textContent = nextLabel;
      return;
    }
    const prevWidth = backBtn.getBoundingClientRect().width;
    labelEl.textContent = nextLabel;
    const nextWidth = backBtn.getBoundingClientRect().width;
    const token = ++heroNavToken;
    heroNavAnimations.forEach((a) => a.cancel());
    heroNavAnimations = [];
    if (prevWidth > 0 && nextWidth > 0 && Math.abs(prevWidth - nextWidth) > 0.5) {
      heroNavAnimations.push(
        backBtn.animate(
          [{ width: prevWidth + 'px' }, { width: nextWidth + 'px' }],
          { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        )
      );
    }
    heroNavAnimations.push(
      labelEl.animate(
        [
          { opacity: 0.35, transform: 'translate3d(5px, 0, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        { duration: 190, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      )
    );
    Promise.all(heroNavAnimations.map((a) => a.finished.catch(() => null))).then(() => {
      if (heroNavToken !== token) return;
      heroNavAnimations = [];
      backBtn.style.removeProperty('width');
    });
  }

  function clearBubbleAnimation(item) {
    const prev = bubbleAnimations.get(item);
    if (!prev) return;
    prev.cancel();
    bubbleAnimations.delete(item);
    activeBubbleAnimations.delete(prev);
  }

  function trackBubbleAnimation(item, keyframes, timing) {
    clearBubbleAnimation(item);
    item.classList.remove('bubble-in');
    if (prefersReducedMotion() || !item.animate) return null;
    const anim = item.animate(keyframes, timing);
    bubbleAnimations.set(item, anim);
    activeBubbleAnimations.add(anim);
    anim.finished.then(() => {
      if (bubbleAnimations.get(item) === anim) {
        anim.cancel();
        bubbleAnimations.delete(item);
        activeBubbleAnimations.delete(anim);
      }
    }).catch(() => {
      activeBubbleAnimations.delete(anim);
    });
    return anim;
  }

  function cascadeBubbles(container, selectorOrItems, initialDelay = 0, options) {
    const items = Array.isArray(selectorOrItems)
      ? selectorOrItems.filter(Boolean)
      : (container ? Array.from(container.querySelectorAll(selectorOrItems)) : []);
    if (items.length === 0) return;
    const baseDelay = Number(initialDelay) || 0;
    const stepMs = options?.stepMs ?? 18;
    const duration = options?.duration ?? 195;
    const startScale = options?.startScale ?? 0.985;
    const maxCap = options && Object.prototype.hasOwnProperty.call(options, 'maxStaggerIndex')
      ? options.maxStaggerIndex
      : 7;

    items.forEach((item, index) => {
      const stepIdx = maxCap === null ? index : Math.min(index, maxCap);
      trackBubbleAnimation(
        item,
        [
          { opacity: 0, transform: 'translate3d(0, 8px, 0) scale(' + startScale + ')' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
        ],
        {
          duration,
          delay: baseDelay + stepIdx * stepMs,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'both'
        }
      );
    });
  }

  function triggerPop(el, cls) {
    if (!el || prefersReducedMotion()) return;
    const className = cls || 'anim-pop';
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
    el.addEventListener('animationend', () => el.classList.remove(className), { once: true });
  }

  function ensureSegmentedLoupe(container) {
    if (!container) return null;
    const thumb = container.querySelector('.seg-thumb');
    if (!thumb) return null;
    const btns = Array.from(container.querySelectorAll('.seg-btn'));
    let track = thumb.querySelector('.seg-loupe-track');
    if (!track) {
      track = document.createElement('span');
      track.className = 'seg-loupe-track';
      track.setAttribute('aria-hidden', 'true');
      thumb.appendChild(track);
    }
    if (track.children.length !== btns.length) {
      track.innerHTML = '';
      btns.forEach((b) => {
        const item = document.createElement('span');
        item.className = 'seg-loupe-item';
        item.textContent = b.textContent.trim();
        track.appendChild(item);
      });
    }
    const items = Array.from(track.children);
    btns.forEach((b, idx) => {
      const item = items[idx];
      if (!item) return;
      item.style.left = b.offsetLeft + 'px';
      item.style.width = b.offsetWidth + 'px';
    });
    return track;
  }

  function applySegmentedLoupePos(container, x, thumbW, scaleY) {
    const thumb = container && container.querySelector('.seg-thumb');
    if (!thumb) return;
    const sy = typeof scaleY === 'number' ? scaleY : 1;
    thumb.style.width = thumbW + 'px';
    thumb.style.transform = 'translate3d(' + x.toFixed(1) + 'px, 0, 0)' + (sy !== 1 ? ' scale3d(1.03, ' + sy.toFixed(3) + ', 1)' : '');
    const track = ensureSegmentedLoupe(container);
    if (track) {
      track.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px, 0, 0)';
    }
    container.querySelectorAll('.seg-btn').forEach((b) => {
      const l = Math.max(0, x - b.offsetLeft);
      const r = Math.max(0, x + thumbW - b.offsetLeft);
      b.style.setProperty('--btn-loupe-l', l.toFixed(1) + 'px');
      b.style.setProperty('--btn-loupe-r', r.toFixed(1) + 'px');
    });
  }

  function syncSegmentedControl(container, immediate) {
    if (!container) return;
    const thumb = container.querySelector('.seg-thumb');
    const activeBtn = container.querySelector('.seg-btn.active');
    if (!thumb || !activeBtn || activeBtn.offsetWidth <= 0) return;

    const targetX = activeBtn.offsetLeft;
    const targetW = activeBtn.offsetWidth;
    const fxOn = document.body.classList.contains('liquid-fx-on');

    if (container._segRaf) {
      cancelAnimationFrame(container._segRaf);
      container._segRaf = 0;
    }

    if (immediate || prefersReducedMotion()) {
      thumb.classList.add('no-anim');
      thumb.classList.remove('is-droplet-glide');
      applySegmentedLoupePos(container, targetX, targetW, 1);
      container._loupeX = targetX;
      container._loupeW = targetW;
      void thumb.offsetWidth;
      thumb.classList.remove('no-anim');
      return;
    }

    const startX = typeof container._loupeX === 'number' ? container._loupeX : targetX;
    const startW = typeof container._loupeW === 'number' ? container._loupeW : targetW;
    if (Math.abs(targetX - startX) < 0.5 && Math.abs(targetW - startW) < 0.5) {
      applySegmentedLoupePos(container, targetX, targetW, 1);
      container._loupeX = targetX;
      container._loupeW = targetW;
      return;
    }

    thumb.classList.add('no-anim');
    thumb.classList.remove('is-droplet-glide');
    void thumb.offsetWidth;
    thumb.classList.add('is-droplet-glide');
    const dur = 350;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const spring = 1 - Math.exp(-7.4 * p) * Math.cos(9.6 * p);
      const vel = Math.exp(-5.2 * p) * Math.sin(Math.PI * p);
      const curX = startX + (targetX - startX) * (p < 1 ? spring : 1);
      const curW = startW + (targetW - startW) * (p < 1 ? spring : 1);
      const stretchY = 1 + vel * 0.075;
      container._loupeX = curX;
      container._loupeW = curW;
      applySegmentedLoupePos(container, curX, curW, p < 1 ? stretchY : 1);
      if (p < 1) {
        container._segRaf = requestAnimationFrame(step);
      } else {
        container._segRaf = 0;
        container._loupeX = targetX;
        container._loupeW = targetW;
        applySegmentedLoupePos(container, targetX, targetW, 1);
        thumb.classList.remove('is-droplet-glide');
        thumb.classList.remove('no-anim');
      }
    };
    container._segRaf = requestAnimationFrame(step);
  }

  function ensureChipLoupe(container) {
    if (!container) return null;
    let thumb = container.querySelector('.chip-thumb');
    if (!thumb) {
      thumb = document.createElement('span');
      thumb.className = 'chip-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      container.insertBefore(thumb, container.firstChild);
    }
    const chips = Array.from(container.querySelectorAll('.chip'));
    let track = thumb.querySelector('.chip-loupe-track');
    if (!track) {
      track = document.createElement('span');
      track.className = 'chip-loupe-track';
      track.setAttribute('aria-hidden', 'true');
      thumb.appendChild(track);
    }
    if (track.children.length !== chips.length) {
      track.innerHTML = '';
      chips.forEach((c) => {
        const item = document.createElement('span');
        item.className = 'chip-loupe-item';
        item.textContent = c.textContent.trim();
        track.appendChild(item);
      });
    }
    const items = Array.from(track.children);
    chips.forEach((c, idx) => {
      const item = items[idx];
      if (!item) return;
      item.style.left = c.offsetLeft + 'px';
      item.style.top = c.offsetTop + 'px';
      item.style.width = c.offsetWidth + 'px';
      item.style.height = c.offsetHeight + 'px';
    });
    return track;
  }

  function applyChipLoupePos(container, x, y, w, h, sy) {
    const thumb = container && container.querySelector('.chip-thumb');
    if (!thumb) return;
    const scaleY = typeof sy === 'number' ? sy : 1;
    thumb.style.width = w.toFixed(1) + 'px';
    thumb.style.height = h.toFixed(1) + 'px';
    thumb.style.transform = 'translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, 0)' +
      (scaleY !== 1 ? ' scale3d(1.03, ' + scaleY.toFixed(3) + ', 1)' : '');
    const track = ensureChipLoupe(container);
    if (track) {
      track.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px, ' + (-y).toFixed(1) + 'px, 0)';
    }
    container.querySelectorAll('.chip').forEach((c) => {
      const sameRow = Math.abs(c.offsetTop - y) < (h * 0.6);
      if (!sameRow) {
        c.style.setProperty('--chip-loupe-l', '0px');
        c.style.setProperty('--chip-loupe-r', '0px');
      } else {
        const l = Math.max(0, x - c.offsetLeft);
        const r = Math.max(0, x + w - c.offsetLeft);
        c.style.setProperty('--chip-loupe-l', l.toFixed(1) + 'px');
        c.style.setProperty('--chip-loupe-r', r.toFixed(1) + 'px');
      }
    });
  }

  function syncChipRowLoupe(container, immediate) {
    if (!container) return;
    const chips = Array.from(container.querySelectorAll('.chip'));
    const activeChip = container.querySelector('.chip.active') || chips[0];
    if (!activeChip || activeChip.offsetWidth <= 0) return;
    ensureChipLoupe(container);
    const thumb = container.querySelector('.chip-thumb');
    if (!thumb) return;

    const targetX = activeChip.offsetLeft;
    const targetY = activeChip.offsetTop;
    const targetW = activeChip.offsetWidth;
    const targetH = activeChip.offsetHeight;

    if (container._chipRaf) {
      cancelAnimationFrame(container._chipRaf);
      container._chipRaf = 0;
    }

    if (immediate || prefersReducedMotion()) {
      thumb.classList.add('no-anim');
      applyChipLoupePos(container, targetX, targetY, targetW, targetH, 1);
      container._chipX = targetX;
      container._chipY = targetY;
      container._chipW = targetW;
      container._chipH = targetH;
      void thumb.offsetWidth;
      thumb.classList.remove('no-anim');
      return;
    }

    const startX = typeof container._chipX === 'number' ? container._chipX : targetX;
    const startY = typeof container._chipY === 'number' ? container._chipY : targetY;
    const startW = typeof container._chipW === 'number' ? container._chipW : targetW;
    const startH = typeof container._chipH === 'number' ? container._chipH : targetH;
    if (Math.abs(targetX - startX) < 0.5 && Math.abs(targetY - startY) < 0.5 && Math.abs(targetW - startW) < 0.5) {
      applyChipLoupePos(container, targetX, targetY, targetW, targetH, 1);
      container._chipX = targetX;
      container._chipY = targetY;
      container._chipW = targetW;
      container._chipH = targetH;
      return;
    }

    thumb.classList.add('no-anim');
    const dur = 340;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const spring = 1 - Math.exp(-7.4 * p) * Math.cos(9.6 * p);
      const vel = Math.exp(-5.2 * p) * Math.sin(Math.PI * p);
      const curX = startX + (targetX - startX) * (p < 1 ? spring : 1);
      const curY = startY + (targetY - startY) * (p < 1 ? spring : 1);
      const curW = startW + (targetW - startW) * (p < 1 ? spring : 1);
      const curH = startH + (targetH - startH) * (p < 1 ? spring : 1);
      const sy = 1 + vel * 0.07;
      container._chipX = curX;
      container._chipY = curY;
      container._chipW = curW;
      container._chipH = curH;
      applyChipLoupePos(container, curX, curY, curW, curH, p < 1 ? sy : 1);
      if (p < 1) {
        container._chipRaf = requestAnimationFrame(step);
      } else {
        container._chipRaf = 0;
        container._chipX = targetX;
        container._chipY = targetY;
        container._chipW = targetW;
        container._chipH = targetH;
        applyChipLoupePos(container, targetX, targetY, targetW, targetH, 1);
        thumb.classList.remove('no-anim');
      }
    };
    container._chipRaf = requestAnimationFrame(step);
  }

  function initChipRowDrag(container) {
    if (!container || container._chipDragBound) return;
    container._chipDragBound = true;
    let drag = null;
    container.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      const chips = Array.from(container.querySelectorAll('.chip'));
      if (chips.length < 2) return;
      const active = container.querySelector('.chip.active') || chips[0];
      const rect = container.getBoundingClientRect();
      drag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        ctrlLeft: rect.left,
        curX: active.offsetLeft,
        curY: active.offsetTop,
        w: active.offsetWidth,
        h: active.offsetHeight,
        moved: false
      };
    }, { passive: true });

    window.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      if (!drag.moved && Math.abs(dx) < 6) return;
      const chips = Array.from(container.querySelectorAll('.chip'));
      if (!chips.length) return;
      if (!drag.moved) {
        drag.moved = true;
        container.classList.add('is-dragging-droplet');
      }
      const minX = chips[0].offsetLeft;
      const last = chips[chips.length - 1];
      const maxX = Math.max(minX, last.offsetLeft);
      const relX = e.clientX - drag.ctrlLeft - drag.w * 0.5;
      const clampedX = Math.max(minX, Math.min(maxX, relX));
      drag.curX = clampedX;
      container._chipX = clampedX;
      applyChipLoupePos(container, clampedX, drag.curY, drag.w, drag.h, 1.07);
    }, { passive: true });

    function endChipDrag(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const moved = drag.moved;
      const curX = drag.curX;
      drag = null;
      if (!moved) return;
      container.classList.remove('is-dragging-droplet');
      const chips = Array.from(container.querySelectorAll('.chip'));
      let nearest = chips[0];
      let best = Infinity;
      chips.forEach((c) => {
        const d = Math.abs(c.offsetLeft - curX);
        if (d < best) {
          best = d;
          nearest = c;
        }
      });
      if (nearest && !nearest.classList.contains('active')) {
        nearest.click();
      } else {
        syncChipRowLoupe(container, false);
      }
    }
    window.addEventListener('pointerup', endChipDrag, { passive: true });
    window.addEventListener('pointercancel', endChipDrag, { passive: true });
  }

  function buildLiquidLensMap(width, height, cornerRatio, rimStrength, domeStrength, rimFraction) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';
      const img = ctx.createImageData(width, height);
      const data = img.data;
      const ar = width / height;
      const hw = ar * 0.5;
      const hh = 0.5;
      const r = Math.min(hh, cornerRatio * 0.5);
      const rimDepth = Math.max(0.08, r * (rimFraction || 0.36));

      for (let y = 0; y < height; y++) {
        const py = (y / (height - 1)) - 0.5;
        const ay = Math.abs(py);
        const qy = Math.max(0, ay - (hh - r));
        for (let x = 0; x < width; x++) {
          const px = ((x / (width - 1)) - 0.5) * ar;
          const ax = Math.abs(px);
          const qx = Math.max(0, ax - (hw - r));
          const cornerDist = Math.hypot(qx, qy);
          const edgeDist = Math.max(0, r - cornerDist);

          let nx = 0;
          let ny = 0;
          if (cornerDist > 0.0001) {
            nx = (px >= 0 ? -1 : 1) * (qx / cornerDist);
            ny = (py >= 0 ? -1 : 1) * (qy / cornerDist);
          } else {
            nx = ax > ay ? (px >= 0 ? -1 : 1) : 0;
            ny = ay >= ax ? (py >= 0 ? -1 : 1) : 0;
          }

          const t = Math.min(1, edgeDist / rimDepth);
          const edgeSoft = Math.min(1, edgeDist / 0.045);
          const meniscus = Math.sin((1 - t) * Math.PI * 0.5) * rimStrength * edgeSoft;
          const domeProfile = Math.sin(t * Math.PI * 0.5) * domeStrength;

          let dispX = nx * meniscus - (px / hw) * domeProfile;
          let dispY = ny * meniscus - (py / hh) * domeProfile;
          dispX = Math.max(-1, Math.min(1, dispX));
          dispY = Math.max(-1, Math.min(1, dispY));

          const idx = (y * width + x) * 4;
          data[idx] = Math.round(128 + dispX * 126);
          data[idx + 1] = Math.round(128 + dispY * 126);
          data[idx + 2] = 128;
          data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return canvas.toDataURL('image/png');
    } catch (_) {
      return '';
    }
  }

  function initLiquidLensSvgMaps() {
    if (IS_TOUCH_MOBILE) return;
    const capMap = $('lg-capsule-map');
    const sliderMap = $('lg-slider-map');
    const dropMap = $('lg-droplet-map');
    const cardMap = $('lg-card-map');
    if (!capMap && !sliderMap && !dropMap && !cardMap) return;

    const setHref = (el, url) => {
      if (!el || !url) return;
      el.setAttribute('href', url);
      el.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', url);
    };
    setHref(capMap, buildLiquidLensMap(160, 64, 1.0, 0.96, 0.26, 0.28));
    setHref(sliderMap, buildLiquidLensMap(180, 64, 1.0, 0.86, 0.34, 0.20));
    setHref(dropMap, buildLiquidLensMap(96, 96, 1.0, 0.98, 0.36, 0.34));
    setHref(cardMap, buildLiquidLensMap(160, 120, 0.34, 0.78, 0.14, 0.28));
  }

  function initSegmentedDrag() {
    document.querySelectorAll('.segmented-control').forEach((ctrl) => {
      if (ctrl._dragBound) return;
      ctrl._dragBound = true;
      const thumb = ctrl.querySelector('.seg-thumb');
      const btns = Array.from(ctrl.querySelectorAll('.seg-btn'));
      if (!thumb || btns.length < 2) return;

      let dragState = null;
      ctrl.addEventListener('pointerdown', (e) => {
        if (e.button && e.button !== 0) return;
        const rect = ctrl.getBoundingClientRect();
        const thumbWidth = btns[0].offsetWidth;
        const minX = btns[0].offsetLeft;
        const maxX = btns[btns.length - 1].offsetLeft;
        const activeBtn = ctrl.querySelector('.seg-btn.active') || btns[0];
        dragState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          ctrlLeft: rect.left,
          thumbWidth,
          minX,
          maxX,
          curX: activeBtn.offsetLeft,
          moved: false
        };
      }, { passive: true });

      window.addEventListener('pointermove', (e) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        const dx = e.clientX - dragState.startX;
        if (!dragState.moved && Math.abs(dx) < 6) return;
        if (!dragState.moved) {
          dragState.moved = true;
          thumb.classList.add('no-anim');
          ctrl.classList.add('is-dragging-droplet');
        }
        const relX = e.clientX - dragState.ctrlLeft - dragState.thumbWidth * 0.5;
        const clampedX = Math.max(dragState.minX, Math.min(dragState.maxX, relX));
        dragState.curX = clampedX;
        ctrl._loupeX = clampedX;
        ctrl._loupeW = dragState.thumbWidth;
        applySegmentedLoupePos(ctrl, clampedX, dragState.thumbWidth, 1.07);
      }, { passive: true });

      function endDrag(e) {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        const wasMoved = dragState.moved;
        const curX = dragState.curX;
        dragState = null;
        if (!wasMoved) return;

        ctrl.classList.remove('is-dragging-droplet');
        thumb.classList.remove('no-anim');
        let nearest = btns[0];
        let bestDist = Infinity;
        btns.forEach((b) => {
          const d = Math.abs(b.offsetLeft - curX);
          if (d < bestDist) {
            bestDist = d;
            nearest = b;
          }
        });
        if (!nearest.classList.contains('active')) {
          nearest.click();
        } else {
          syncSegmentedControl(ctrl, false);
        }
      }
      window.addEventListener('pointerup', endDrag, { passive: true });
      window.addEventListener('pointercancel', endDrag, { passive: true });
    });
  }

  function syncAllSegmentedThumbs(immediate) {
    document.querySelectorAll('.segmented-control').forEach((ctrl) => syncSegmentedControl(ctrl, immediate));
    document.querySelectorAll('.chip-row-loupe').forEach((row) => syncChipRowLoupe(row, immediate));
  }

  let isSwipeActive = false;

  function spawnDropRipple(el, clientX, clientY) {
    if (!el || prefersReducedMotion()) return;
    if (el.classList.contains('glass-card')) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const old = el.querySelectorAll('.tap-drop-wave');
    if (old.length > 2) old[0].remove();
    const wave = document.createElement('span');
    wave.className = 'tap-drop-wave';
    const x = typeof clientX === 'number' ? (clientX - rect.left) : (rect.width * 0.5);
    const y = typeof clientY === 'number' ? (clientY - rect.top) : (rect.height * 0.5);
    const size = Math.max(rect.width, rect.height) * 1.15;
    wave.style.width = size.toFixed(0) + 'px';
    wave.style.height = size.toFixed(0) + 'px';
    wave.style.left = x.toFixed(1) + 'px';
    wave.style.top = y.toFixed(1) + 'px';
    el.appendChild(wave);
    const cleanup = () => { if (wave.parentNode) wave.remove(); };
    wave.addEventListener('animationend', cleanup, { once: true });
    setTimeout(cleanup, 520);
  }

  function initLiquidLight() {
    if (prefersReducedMotion()) return;
    const selector = '.glass-card, .ios-btn, .glass-pill-btn, .icon-glass-btn, .account-pill-btn, .opt-btn, .kpi-tile-interactive, .chapter-row-btn, .chip, .run-card, .nav-cell, .subject-rect-card, .study-cta-card';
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
      if (!target || target.closest('.modal-backdrop')) return;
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
      if (e.pointerType !== 'touch' && !IS_TOUCH_MOBILE) {
        const fxOn = document.body.classList.contains('liquid-fx-on');
        if (fxOn || !target.closest('.modal-backdrop')) {
          applyPos(target, e);
        }
        spawnDropRipple(target, e.clientX, e.clientY);
      }
      if (!target.closest('.ios-switch-row') && !target.classList.contains('seg-btn') && !target.classList.contains('chip')) {
        triggerFeedback('tap');
      }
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
    const darkToggle = $('pref-dark-toggle');
    if (darkToggle) darkToggle.checked = Boolean(isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#000000' : '#eef2f8');
    try { localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch (_) {}
  }

  function ensureAudioCtx() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function getAudioCtx() {
    if (!soundEnabled) return null;
    return ensureAudioCtx();
  }

  function getNoiseBuffer(ctx) {
    if (audioNoiseBuffer && audioNoiseBuffer.sampleRate === ctx.sampleRate) {
      return audioNoiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.296516;
      b2 = 0.57000 * b2 + white * 1.052691;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.14));
    }
    audioNoiseBuffer = buf;
    return buf;
  }

  function playTone(ctx, startOffset, freqStart, freqEnd, durSec, peakGain, wave, destNode, filterFreq) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave || 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + Math.min(0.005, durSec * 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
    if (filterFreq) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(filterFreq, now);
      osc.connect(lp);
      lp.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(destNode || ctx.destination);
    osc.start(now);
    osc.stop(now + durSec + 0.015);
  }

  function playNoiseClick(ctx, startOffset, durSec, centerFreq, qVal, peakGain, destNode) {
    const now = ctx.currentTime + startOffset;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq, now);
    filter.Q.setValueAtTime(qVal || 2.2, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + Math.min(0.0025, durSec * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(destNode || ctx.destination);
    src.start(now, Math.random() * 0.6, durSec + 0.01);
  }

  function playSoundFx(kind) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      if (kind === 'tap') {
        // Authentic iOS crisp acoustic micro-tock (short damped transient + wooden/glass snap)
        playNoiseClick(ctx, 0, 0.012, 2400, 1.8, 0.075);
        playTone(ctx, 0, 1040, 410, 0.020, 0.068, 'sine');
      } else if (kind === 'toggle') {
        // Apple Switch crisp dual-stage click
        playNoiseClick(ctx, 0, 0.014, 2800, 2.0, 0.075);
        playTone(ctx, 0, 620, 1280, 0.026, 0.055, 'sine');
      } else if (kind === 'swipe') {
        // Silky air swipe + delicate glass tick
        playNoiseClick(ctx, 0, 0.045, 920, 1.1, 0.048);
        playTone(ctx, 0.004, 1480, 880, 0.022, 0.028, 'sine');
      } else if (kind === 'ok') {
        // Apple Pay / iOS warm crystal confirmation chime
        playNoiseClick(ctx, 0, 0.010, 3200, 2.5, 0.035);
        playTone(ctx, 0, 587.33, 587.33, 0.09, 0.058, 'sine');
        playTone(ctx, 0.045, 880.00, 880.00, 0.14, 0.064, 'sine');
        playTone(ctx, 0.045, 1760.00, 1760.00, 0.11, 0.018, 'sine');
      } else if (kind === 'wrong') {
        // Gentle Apple low muted double-thud (warm, never harsh)
        playTone(ctx, 0, 198, 138, 0.075, 0.068, 'triangle', null, 520);
        playTone(ctx, 0.062, 162, 118, 0.095, 0.056, 'triangle', null, 460);
      } else if (kind === 'morph') {
        // Soft VisionOS airy glass bloom
        playTone(ctx, 0, 440, 587.33, 0.070, 0.032, 'sine');
        playTone(ctx, 0.028, 880, 1174.66, 0.110, 0.024, 'sine');
      } else if (kind === 'done') {
        // Tasteful celebratory Apple triad chime
        playTone(ctx, 0, 523.25, 523.25, 0.095, 0.048, 'sine');
        playTone(ctx, 0.055, 659.25, 659.25, 0.110, 0.052, 'sine');
        playTone(ctx, 0.110, 783.99, 783.99, 0.145, 0.058, 'sine');
        playTone(ctx, 0.165, 1046.50, 1046.50, 0.240, 0.062, 'sine');
      }
    } catch (_) {}
  }

  function stopTimerAlarm() {
    alarmTimers.forEach((id) => clearTimeout(id));
    alarmTimers = [];
    if (alarmMasterGain && audioCtx) {
      try {
        const now = audioCtx.currentTime;
        alarmMasterGain.gain.cancelScheduledValues(now);
        alarmMasterGain.gain.setValueAtTime(alarmMasterGain.gain.value || 0.001, now);
        alarmMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      } catch (_) {}
    }
    const stopBtn = $('btn-stop-alarm');
    if (stopBtn) stopBtn.classList.add('hidden');
  }

  function startTimerAlarm() {
    stopTimerAlarm();
    if (!soundEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      if (!alarmMasterGain) {
        alarmMasterGain = ctx.createGain();
        alarmMasterGain.connect(ctx.destination);
      }
      const now = ctx.currentTime;
      alarmMasterGain.gain.cancelScheduledValues(now);
      alarmMasterGain.gain.setValueAtTime(1, now);

      const stopBtn = $('btn-stop-alarm');
      if (stopBtn) stopBtn.classList.remove('hidden');

      const playPhrase = () => {
        if (!soundEnabled) { stopTimerAlarm(); return; }
        const c = ensureAudioCtx();
        if (!c || !alarmMasterGain) return;
        // Clean Apple Reflection-inspired rising 3-note chime repeated twice per cycle
        playTone(c, 0, 880, 880, 0.14, 0.085, 'sine', alarmMasterGain);
        playTone(c, 0.12, 1108.73, 1108.73, 0.14, 0.085, 'sine', alarmMasterGain);
        playTone(c, 0.24, 1318.51, 1318.51, 0.24, 0.095, 'sine', alarmMasterGain);
        playTone(c, 0.48, 880, 880, 0.13, 0.075, 'sine', alarmMasterGain);
        playTone(c, 0.60, 1318.51, 1318.51, 0.28, 0.090, 'sine', alarmMasterGain);
      };

      [0, 1450, 2900, 4350].forEach((delayMs) => {
        alarmTimers.push(setTimeout(playPhrase, delayMs));
      });
      alarmTimers.push(setTimeout(() => {
        const btn = $('btn-stop-alarm');
        if (btn) btn.classList.add('hidden');
      }, 5400));
    } catch (_) {}
  }

  function syncMusicVisualState() {
    const meta = MUSIC_GENRES[musicStyle] || MUSIC_GENRES.cafe;
    const settingsBtn = $('btn-settings');
    if (settingsBtn) settingsBtn.classList.toggle('is-music-playing', Boolean(musicEnabled));
    const badge = $('prefs-music-badge');
    if (badge) {
      badge.classList.toggle('is-playing', Boolean(musicEnabled));
      badge.style.background = meta.badge;
    }
    const summary = $('prefs-music-summary');
    if (summary) {
      summary.textContent = meta.name + (musicEnabled ? ' · Pornită · Deschide ›' : ' · Deschide Studio ›');
    }
    const heroCard = $('music-hero-card');
    if (heroCard) {
      heroCard.setAttribute('data-genre', musicStyle);
      heroCard.classList.toggle('is-playing', Boolean(musicEnabled));
      heroCard.style.setProperty('--music-hero-glow', meta.glow);
      heroCard.style.setProperty('--music-orb-bg', meta.orb);
      heroCard.style.setProperty('--music-orb-shadow', meta.shadow);
    }
    if ($('music-hero-kicker')) {
      $('music-hero-kicker').textContent = musicEnabled ? 'REDARE ACTIVĂ' : 'OPRIT · APASĂ PLAY';
    }
    if ($('music-hero-title')) $('music-hero-title').textContent = meta.name;
    if ($('music-hero-desc')) $('music-hero-desc').textContent = meta.desc;
    const playBtn = $('btn-music-studio-toggle');
    if (playBtn) playBtn.classList.toggle('is-playing', Boolean(musicEnabled));
    if ($('ic-music-play')) $('ic-music-play').classList.toggle('hidden', Boolean(musicEnabled));
    if ($('ic-music-pause')) $('ic-music-pause').classList.toggle('hidden', !musicEnabled);
  }

  function clearMusicNodes() {
    musicBeatTimers.forEach((id) => clearTimeout(id));
    musicBeatTimers = [];
    musicAmbienceNodes.forEach((n) => {
      try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
      try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (_) {}
    });
    musicAmbienceNodes = [];
  }

  function ensureMusicBus(ctx) {
    if (musicMasterGain && musicBusInput) return musicBusInput;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-16, ctx.currentTime);
    comp.knee.setValueAtTime(18, ctx.currentTime);
    comp.ratio.setValueAtTime(3.2, ctx.currentTime);
    comp.attack.setValueAtTime(0.015, ctx.currentTime);
    comp.release.setValueAtTime(0.22, ctx.currentTime);

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.setValueAtTime(4200, ctx.currentTime);

    const input = ctx.createGain();
    input.gain.setValueAtTime(1, ctx.currentTime);

    // Dry warm path + subtle acoustic room echo tail
    input.connect(warmth);
    warmth.connect(comp);

    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.26, ctx.currentTime);
    const delayLp = ctx.createBiquadFilter();
    delayLp.type = 'lowpass';
    delayLp.frequency.setValueAtTime(1080, ctx.currentTime);
    const delaySend = ctx.createGain();
    delaySend.gain.setValueAtTime(0.22, ctx.currentTime);
    const delayFb = ctx.createGain();
    delayFb.gain.setValueAtTime(0.18, ctx.currentTime);

    input.connect(delay);
    delay.connect(delayLp);
    delayLp.connect(delaySend);
    delaySend.connect(comp);
    delayLp.connect(delayFb);
    delayFb.connect(delay);

    comp.connect(master);
    musicMasterGain = master;
    musicBusInput = input;
    return musicBusInput;
  }

  function stopStudyMusic(immediate) {
    if (musicSchedulerId) {
      clearInterval(musicSchedulerId);
      musicSchedulerId = 0;
    }
    clearMusicNodes();
    if (musicMasterGain && audioCtx) {
      try {
        const now = audioCtx.currentTime;
        musicMasterGain.gain.cancelScheduledValues(now);
        musicMasterGain.gain.setValueAtTime(Math.max(0.0001, musicMasterGain.gain.value || 0.001), now);
        musicMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + (immediate ? 0.05 : 0.28));
      } catch (_) {}
    }
    syncMusicVisualState();
  }

  function playRhodesNote(ctx, dest, offset, freq, durSec, peakGain) {
    const now = ctx.currentTime + offset;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const tine = ctx.createOscillator();
    const g = ctx.createGain();
    const tineG = ctx.createGain();
    const lp = ctx.createBiquadFilter();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 1.0025, now);

    tine.type = 'sine';
    tine.frequency.setValueAtTime(freq * 4, now);
    tineG.gain.setValueAtTime(0.0001, now);
    tineG.gain.exponentialRampToValueAtTime(peakGain * 0.14, now + 0.006);
    tineG.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(2600, freq * 3.8), now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.6), now + durSec);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peakGain, now + 0.018);
    g.gain.exponentialRampToValueAtTime(peakGain * 0.45, now + Math.min(0.45, durSec * 0.35));
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    const osc2G = ctx.createGain();
    osc2G.gain.setValueAtTime(0.28, now);
    osc1.connect(lp);
    osc2.connect(osc2G);
    osc2G.connect(lp);
    lp.connect(g);
    tine.connect(tineG);
    tineG.connect(dest);
    g.connect(dest);

    osc1.start(now);
    osc2.start(now);
    tine.start(now);
    osc1.stop(now + durSec + 0.03);
    osc2.stop(now + durSec + 0.03);
    tine.stop(now + 0.11);
  }

  function playPianoNote(ctx, dest, offset, freq, durSec, peakGain) {
    const now = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    const hG = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);
    hG.gain.setValueAtTime(0.24, now);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(3400, freq * 4.5), now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.4), now + durSec * 0.85);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peakGain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(peakGain * 0.42, now + Math.min(0.38, durSec * 0.32));
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    osc.connect(lp);
    harmonic.connect(hG);
    hG.connect(lp);
    lp.connect(g);
    g.connect(dest);

    // Subtle soft felt hammer thud
    playNoiseClick(ctx, offset, 0.014, Math.min(1800, freq * 1.6), 1.4, peakGain * 0.12, dest);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + durSec + 0.03);
    harmonic.stop(now + durSec + 0.03);
  }

  function playBassNote(ctx, dest, offset, freq, durSec, peakGain) {
    const now = ctx.currentTime + offset;
    const sub = ctx.createOscillator();
    const body = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, now);
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq, now);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + durSec * 0.7);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peakGain, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    const bG = ctx.createGain();
    bG.gain.setValueAtTime(0.42, now);
    sub.connect(g);
    body.connect(bG);
    bG.connect(lp);
    lp.connect(g);
    g.connect(dest);
    sub.start(now);
    body.start(now);
    sub.stop(now + durSec + 0.02);
    body.stop(now + durSec + 0.02);
  }

  function playSoftDrum(ctx, dest, offset, kind, level) {
    if (kind === 'kick') {
      playTone(ctx, offset, 112, 46, 0.11, level, 'sine', dest, 280);
    } else if (kind === 'snare') {
      playNoiseClick(ctx, offset, 0.07, 1380, 1.3, level * 0.75, dest);
      playTone(ctx, offset, 185, 115, 0.045, level * 0.35, 'triangle', dest, 650);
    } else if (kind === 'brush') {
      playNoiseClick(ctx, offset, 0.065, 3400, 1.5, level, dest);
    } else if (kind === 'vinyl_pop') {
      playNoiseClick(ctx, offset, 0.006, 2600, 2.8, level, dest);
    }
  }

  function startMusicAmbienceLayers(ctx, dest) {
    clearMusicNodes();
    if (!musicAmbienceEnabled && musicStyle !== 'rain') return;
    const now = ctx.currentTime;

    if (musicStyle === 'rain') {
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = getNoiseBuffer(ctx);
      rainSrc.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(980, now);
      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.22, now);
      rainSrc.connect(lp);
      lp.connect(rainGain);
      rainGain.connect(dest);
      rainSrc.start(now);

      const mistSrc = ctx.createBufferSource();
      mistSrc.buffer = getNoiseBuffer(ctx);
      mistSrc.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.Q.setValueAtTime(0.7, now);
      const mistG = ctx.createGain();
      mistG.gain.setValueAtTime(0.055, now);
      mistSrc.connect(bp);
      bp.connect(mistG);
      mistG.connect(dest);
      mistSrc.start(now);

      musicAmbienceNodes.push(rainSrc, mistSrc);
    } else if (musicStyle === 'cafe') {
      const murmur = ctx.createBufferSource();
      murmur.buffer = getNoiseBuffer(ctx);
      murmur.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now);
      bp.Q.setValueAtTime(0.85, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      murmur.connect(bp);
      bp.connect(g);
      g.connect(dest);
      murmur.start(now);

      const roomAir = ctx.createBufferSource();
      roomAir.buffer = getNoiseBuffer(ctx);
      roomAir.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1500, now);
      const airG = ctx.createGain();
      airG.gain.setValueAtTime(0.032, now);
      roomAir.connect(lp);
      lp.connect(airG);
      airG.connect(dest);
      roomAir.start(now);

      musicAmbienceNodes.push(murmur, roomAir);
    } else if (musicStyle === 'lofi' || musicStyle === 'jazz') {
      const vinyl = ctx.createBufferSource();
      vinyl.buffer = getNoiseBuffer(ctx);
      vinyl.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1450, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.042, now);
      vinyl.connect(lp);
      lp.connect(g);
      g.connect(dest);
      vinyl.start(now);
      musicAmbienceNodes.push(vinyl);
    }
  }

  function getMusicBarMs() {
    if (musicStyle === 'cafe') return 3200;
    if (musicStyle === 'jazz') return 3300;
    if (musicStyle === 'piano') return 3600;
    if (musicStyle === 'lofi') return 3150;
    if (musicStyle === 'focus') return 5000;
    if (musicStyle === 'rain') return 4200;
    return 3200;
  }

  function scheduleMusicChord(ctx, dest) {
    if (!musicEnabled || !dest) return;
    const barSec = getMusicBarMs() / 1000;
    const step = musicStepIdx;

    if (musicStyle === 'cafe') {
      const progs = [
        { bass: 87.31, chord: [261.63, 329.63, 392.00, 440.00], lead: [523.25, 659.25, 587.33] }, // Fmaj9
        { bass: 82.41, chord: [246.94, 311.13, 392.00, 493.88], lead: [493.88, 587.33, 440.00] }, // Em7b5/E7alt feel
        { bass: 110.00, chord: [261.63, 329.63, 392.00, 493.88], lead: [659.25, 587.33, 523.25] }, // Am9
        { bass: 98.00, chord: [261.63, 293.66, 392.00, 440.00], lead: [587.33, 523.25, 440.00] }   // G13sus
      ];
      const bar = progs[step % progs.length];
      playBassNote(ctx, dest, 0.02, bar.bass, barSec * 0.48, 0.068);
      playBassNote(ctx, dest, barSec * 0.5, bar.bass * 1.498, barSec * 0.44, 0.052);
      bar.chord.forEach((f, idx) => {
        playRhodesNote(ctx, dest, 0.03 + idx * 0.045, f, barSec * 0.88, 0.034);
      });
      // Soft café acoustic brush groove & espresso cup clink nuance
      [0.25, 0.5, 0.75, 0.92].forEach((b, idx) => {
        playSoftDrum(ctx, dest, barSec * b, 'brush', idx % 2 === 0 ? 0.015 : 0.022);
      });
      if (musicAmbienceEnabled && step % 2 === 1) {
        playTone(ctx, barSec * 0.68, 2640, 2610, 0.08, 0.007, 'sine', dest, 3200);
      }
      const melNote = bar.lead[step % bar.lead.length];
      playRhodesNote(ctx, dest, barSec * 0.55, melNote, 1.15, 0.024);
    } else if (musicStyle === 'jazz') {
      const progs = [
        { walk: [73.42, 87.31, 110.00, 103.83], chord: [261.63, 329.63, 349.23, 440.00], mel: 523.25 }, // Dm9
        { walk: [98.00, 123.47, 146.83, 138.59], chord: [246.94, 329.63, 349.23, 440.00], mel: 493.88 }, // G13
        { walk: [65.41, 82.41, 98.00, 123.47], chord: [246.94, 293.66, 329.63, 392.00], mel: 659.25 },   // Cmaj9
        { walk: [110.00, 103.83, 98.00, 77.78], chord: [261.63, 349.23, 392.00, 493.88], mel: 587.33 }   // A7alt
      ];
      const bar = progs[step % progs.length];
      bar.walk.forEach((bFreq, idx) => {
        playBassNote(ctx, dest, idx * (barSec / 4), bFreq, (barSec / 4) * 0.9, 0.068);
      });
      // Comping chords on beat 1 & anticipated beat 3-and
      bar.chord.forEach((f, idx) => {
        playRhodesNote(ctx, dest, 0.02 + idx * 0.02, f, barSec * 0.45, 0.030);
        playRhodesNote(ctx, dest, barSec * 0.62 + idx * 0.018, f, barSec * 0.34, 0.024);
      });
      // Swing ride brush feel
      [0, 0.25, 0.415, 0.5, 0.75, 0.915].forEach((b, idx) => {
        playSoftDrum(ctx, dest, barSec * b, 'brush', idx % 3 === 1 ? 0.019 : 0.013);
      });
      playTone(ctx, barSec * 0.35, bar.mel, bar.mel * 0.997, 1.1, 0.020, 'sine', dest, 1200);
    } else if (musicStyle === 'piano') {
      const progs = [
        [110.00, 164.81, 220.00, 261.63, 329.63, 493.88], // Am9
        [87.31, 130.81, 174.61, 220.00, 261.63, 440.00],  // Fmaj7
        [130.81, 196.00, 246.94, 293.66, 329.63, 523.25], // Cmaj9
        [98.00, 146.83, 196.00, 246.94, 329.63, 440.00]   // G6
      ];
      const notes = progs[step % progs.length];
      notes.forEach((freq, idx) => {
        const delay = idx * 0.24;
        playPianoNote(ctx, dest, delay, freq, Math.max(1.5, barSec - delay + 0.45), idx === 0 ? 0.056 : 0.038);
      });
      const top = notes[step % 2 === 0 ? 5 : 4] * (step % 3 === 0 ? 2 : 1);
      playPianoNote(ctx, dest, barSec * 0.58, top, 1.85, 0.025);
    } else if (musicStyle === 'lofi') {
      const progs = [
        { bass: 73.42, chord: [220.00, 261.63, 329.63, 440.00], bell: 523.25 }, // Dm9
        { bass: 58.27, chord: [174.61, 220.00, 293.66, 349.23], bell: 440.00 }, // Bbmaj7
        { bass: 87.31, chord: [261.63, 329.63, 392.00, 523.25], bell: 587.33 }, // Fmaj9
        { bass: 65.41, chord: [196.00, 246.94, 329.63, 440.00], bell: 493.88 }  // Cmaj9
      ];
      const bar = progs[step % progs.length];
      playBassNote(ctx, dest, 0.02, bar.bass * 2, barSec * 0.9, 0.062);
      bar.chord.forEach((f, idx) => {
        playRhodesNote(ctx, dest, idx * 0.06, f, barSec * 0.92, 0.035);
      });
      playSoftDrum(ctx, dest, 0.01, 'kick', 0.072);
      playSoftDrum(ctx, dest, barSec * 0.25, 'snare', 0.030);
      playSoftDrum(ctx, dest, barSec * 0.44, 'kick', 0.052);
      playSoftDrum(ctx, dest, barSec * 0.50, 'kick', 0.064);
      playSoftDrum(ctx, dest, barSec * 0.75, 'snare', 0.032);
      if (musicAmbienceEnabled) {
        [0.18, 0.49, 0.83].forEach((p) => playSoftDrum(ctx, dest, barSec * p, 'vinyl_pop', 0.011));
      }
      playRhodesNote(ctx, dest, barSec * 0.62, bar.bell, 1.25, 0.020);
    } else if (musicStyle === 'focus') {
      const pads = [
        [130.81, 196.00, 246.94, 293.66, 392.00], // Cmaj9
        [123.47, 196.00, 293.66, 329.63, 440.00], // G/B add6
        [110.00, 164.81, 220.00, 261.63, 392.00], // Am9
        [87.31, 174.61, 261.63, 329.63, 440.00]   // Fmaj9
      ];
      const pad = pads[step % pads.length];
      pad.forEach((f, idx) => {
        const now = ctx.currentTime + idx * 0.14;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(920, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(idx === 0 ? 0.042 : 0.028, now + 1.1);
        g.gain.exponentialRampToValueAtTime(0.0001, now + barSec + 0.6);
        osc.connect(lp);
        lp.connect(g);
        g.connect(dest);
        osc.start(now);
        osc.stop(now + barSec + 0.7);
      });
      // Gentle Alpha focus crystal bell at midpoint
      playTone(ctx, barSec * 0.48, pad[3] * 2, pad[3] * 2, 2.2, 0.014, 'sine', dest, 1500);
    } else if (musicStyle === 'rain') {
      const pads = [
        [220.00, 261.63, 329.63, 440.00],
        [164.81, 246.94, 329.63, 392.00],
        [174.61, 261.63, 329.63, 440.00],
        [196.00, 246.94, 329.63, 493.88]
      ];
      const pad = pads[step % pads.length];
      pad.forEach((f, i) => {
        playTone(ctx, i * 0.12, f, f, barSec * 0.95, 0.022, 'sine', dest, 760);
      });
      if (musicAmbienceEnabled && step % 3 === 2) {
        // Gentle distant warm low thunder swell
        playTone(ctx, barSec * 0.3, 68, 42, 2.6, 0.036, 'triangle', dest, 120);
      }
    }

    musicStepIdx++;
  }

  function startStudyMusic() {
    stopStudyMusic(true);
    if (!musicEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const bus = ensureMusicBus(ctx);
      const now = ctx.currentTime;
      musicMasterGain.gain.cancelScheduledValues(now);
      musicMasterGain.gain.setValueAtTime(0.0001, now);
      musicMasterGain.gain.exponentialRampToValueAtTime(Math.max(0.04, musicVolume * 0.62), now + 0.45);

      startMusicAmbienceLayers(ctx, bus);

      const intervalMs = getMusicBarMs();
      scheduleMusicChord(ctx, bus);
      musicSchedulerId = setInterval(() => {
        if (!musicEnabled) { stopStudyMusic(); return; }
        const c = ensureAudioCtx();
        if (c && musicBusInput) scheduleMusicChord(c, musicBusInput);
      }, intervalMs);
      syncMusicVisualState();
    } catch (_) {}
  }

  function updateMusicVolume(vol) {
    musicVolume = Math.max(0.05, Math.min(1, vol));
    try { localStorage.setItem(MUSIC_VOL_KEY, String(musicVolume)); } catch (_) {}
    if (musicMasterGain && audioCtx && musicEnabled) {
      try {
        musicMasterGain.gain.setTargetAtTime(Math.max(0.03, musicVolume * 0.62), audioCtx.currentTime, 0.06);
      } catch (_) {}
    }
  }

  function triggerHaptic(kind) {
    if (!hapticEnabled || typeof navigator.vibrate !== 'function') return;
    try {
      if (kind === 'tap') navigator.vibrate(8);
      else if (kind === 'toggle') navigator.vibrate(12);
      else if (kind === 'swipe') navigator.vibrate(6);
      else if (kind === 'ok') navigator.vibrate([10, 26, 14]);
      else if (kind === 'wrong') navigator.vibrate(24);
      else if (kind === 'morph') navigator.vibrate([8, 22, 10]);
      else if (kind === 'done') navigator.vibrate([12, 28, 18]);
      else if (kind === 'alarm') navigator.vibrate([45, 70, 45, 70, 60]);
    } catch (_) {}
  }

  function triggerFeedback(kind) {
    playSoundFx(kind);
    triggerHaptic(kind);
  }

  function toggleTheme() {
    applyTheme(!document.documentElement.classList.contains('dark'));
    triggerPop($('btn-theme'), 'anim-spin');
    triggerFeedback('toggle');
  }

  let liquidMorphTimer = 0;
  let liquidLensRaf = 0;

  function animateLiquidLensing(enabled, onDone) {
    if (liquidLensRaf) {
      cancelAnimationFrame(liquidLensRaf);
      liquidLensRaf = 0;
    }
    if (IS_TOUCH_MOBILE) {
      if (onDone) onDone();
      return;
    }
    const specs = [
      { el: $('lg-capsule-disp'), target: 20 },
      { el: $('lg-slider-disp'), target: 14 },
      { el: $('lg-droplet-disp'), target: 24 }
    ].filter((s) => s.el);
    if (!specs.length || prefersReducedMotion()) {
      specs.forEach((s) => s.el.setAttribute('scale', enabled ? String(s.target) : '0'));
      if (onDone) onDone();
      return;
    }
    const dur = enabled ? 480 : 280;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = enabled ? (1 - Math.pow(1 - p, 3)) : Math.pow(1 - p, 2);
      specs.forEach((s) => s.el.setAttribute('scale', (s.target * ease).toFixed(1)));
      if (p < 1) {
        liquidLensRaf = requestAnimationFrame(tick);
      } else {
        liquidLensRaf = 0;
        if (onDone) onDone();
      }
    };
    specs.forEach((s) => s.el.setAttribute('scale', enabled ? '0' : String(s.target)));
    liquidLensRaf = requestAnimationFrame(tick);
  }

  function applyLiquidFx(enabled, animateTransform) {
    clearTimeout(liquidMorphTimer);
    document.body.classList.remove('liquid-fx-morphing', 'liquid-fx-unmorphing');
    if (animateTransform && !prefersReducedMotion()) {
      void document.body.offsetWidth;
      if (enabled) {
        document.body.classList.add('liquid-fx-on', 'liquid-fx-morphing');
        liquidMorphTimer = setTimeout(() => {
          document.body.classList.remove('liquid-fx-morphing');
        }, 680);
        animateLiquidLensing(true);
      } else {
        document.body.classList.add('liquid-fx-on', 'liquid-fx-unmorphing');
        animateLiquidLensing(false, () => {
          document.body.classList.remove('liquid-fx-unmorphing', 'liquid-fx-on');
          requestAnimationFrame(() => syncAllSegmentedThumbs(true));
        });
      }
    } else {
      document.body.classList.toggle('liquid-fx-on', enabled);
      animateLiquidLensing(enabled);
    }
    const btn = $('btn-liquid-fx');
    if (btn) {
      btn.classList.toggle('is-fx-active', enabled);
      btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    }
    const liqToggle = $('pref-liquid-toggle');
    if (liqToggle) liqToggle.checked = Boolean(enabled);
    try { localStorage.setItem(LIQUID_FX_KEY, enabled ? '1' : '0'); } catch (_) {}
    requestAnimationFrame(() => syncAllSegmentedThumbs(true));
  }

  function toggleLiquidFx() {
    const next = !document.body.classList.contains('liquid-fx-on');
    applyLiquidFx(next, true);
    triggerPop($('btn-liquid-fx'), 'anim-pop');
    triggerFeedback('morph');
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
    renderCurrentView(true);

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
    const btn = $('btn-account');
    $('ic-user').classList.toggle('hidden', loggedIn);
    $('account-avatar').classList.toggle('hidden', !loggedIn);
    $('account-btn-label').classList.remove('hidden');
    $('account-sync-dot').classList.add('hidden');
    if (btn) btn.classList.toggle('is-logged-in', loggedIn);
    if (loggedIn) {
      const name = appState.user.username || 'U';
      renderAvatarEl($('account-avatar'), appState.user);
      $('account-btn-label').textContent = name;
      if (btn) {
        btn.setAttribute('aria-label', 'Cont: ' + name);
        btn.setAttribute('title', name);
      }
    } else {
      $('account-btn-label').textContent = 'Cont';
      if (btn) {
        btn.setAttribute('aria-label', 'Cont utilizator');
        btn.removeAttribute('title');
      }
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

  function getScrollStateKey(viewName, subjectKey) {
    if (viewName === 'hub') return 'hub';
    if (viewName === 'subject' || viewName === 'chapters' || viewName === 'study') {
      return viewName + ':' + (subjectKey || appState.subjectKey);
    }
    return null;
  }

  function saveViewScroll(viewName) {
    if (viewName === 'hub') {
      const scroller = $('hub-scroll-area');
      if (scroller) viewScrollPositions.hub = scroller.scrollTop || 0;
      return;
    }
    if (viewName === 'study' && $('study-chapters-panel')?.classList.contains('hidden')) return;
    const key = getScrollStateKey(viewName, appState.subjectKey);
    if (key) viewScrollPositions[key] = window.scrollY || document.documentElement.scrollTop || 0;
  }

  function restoreViewScroll(viewName, dir) {
    if (viewName === 'hub') {
      const scroller = $('hub-scroll-area');
      if (scroller) {
        scroller.scrollTop = dir === 'back' ? (viewScrollPositions.hub || 0) : 0;
        updateHubScrollMotion();
      }
      return;
    }
    if (dir === 'back') {
      const key = getScrollStateKey(viewName, appState.subjectKey);
      const y = key ? (viewScrollPositions[key] || 0) : 0;
      window.scrollTo(0, y);
    } else {
      window.scrollTo(0, 0);
    }
  }

  function switchView(viewName, dir, options) {
    const isHeroMorph = options === true || options?.transitionType === 'hero';
    const prevView = appState.view;
    const isHub = viewName === 'hub';
    const prevNavVisible = !isHub && !$('btn-nav-back').classList.contains('hidden');
    const nextLabel = viewName === 'subject'
      ? 'Materii'
      : (!isHub ? getSubject().shortName : $('nav-back-label').textContent);

    if (prevView !== viewName) saveViewScroll(prevView);
    cancelAllTransitions(true);
    if (isHeroMorph) {
      if (viewName === 'subject') updateNavBackLabel('Materii', false);
      crossfadeHeroNavbar(viewName === 'subject');
    }
    if (prevView === 'study' && viewName !== 'study') flushStudyProgress();
    if (prevView === 'quiz' && viewName !== 'quiz') {
      if (autoNextTimerId) { clearTimeout(autoNextTimerId); autoNextTimerId = 0; }
      stopQuizTimer();
      flushChapterProgress();
    }
    if (prevView === 'summary' && viewName !== 'summary') {
      stopTimerAlarm();
    }

    appState.view = viewName;
    document.body.classList.toggle('hub-fixed-mode', isHub);
    ['hub', 'subject', 'chapters', 'quiz', 'summary', 'study'].forEach((v) => {
      const el = $('view-' + v);
      el.classList.toggle('hidden', v !== viewName);
    });

    if (!isHeroMorph) {
      $('btn-nav-back').classList.toggle('hidden', isHub);
      document.querySelector('.nav-left')?.classList.toggle('has-back-btn', !isHub);
      if (!isHub) {
        updateNavBackLabel(nextLabel, prevNavVisible);
      }
    }

    restoreViewScroll(viewName, dir);

    requestAnimationFrame(() => {
      const activeView = $('view-' + appState.view);
      if (activeView) activeView.querySelectorAll('.segmented-control').forEach((control) => syncSegmentedControl(control, true));
    });
  }

  function getSubjectReturnElements(targetEl) {
    const subjectEl = $('view-subject');
    if (!subjectEl) return [];
    const modeCard = subjectEl.querySelector('.mode-card');
    const runsCard = $('subj-runs-card');
    const wrongBanner = $('subj-wrong-banner');
    const list = [
      subjectEl.querySelector('.subject-header-card'),
      wrongBanner && !wrongBanner.classList.contains('hidden') ? wrongBanner : null,
      $('btn-open-study'),
      $('btn-open-chapters')
    ];
    if (modeCard) {
      if (targetEl && modeCard.contains(targetEl) && targetEl !== modeCard) {
        list.push(
          modeCard.querySelector('.card-head-row'),
          modeCard.querySelector('.segmented-control'),
          $('sim-settings-collapse')
        );
      } else {
        list.push(modeCard);
      }
    }
    if (runsCard && !runsCard.classList.contains('hidden')) list.push(runsCard);
    return list.filter((el) => el && el !== targetEl && !el.contains(targetEl));
  }

  function getActiveSubViewMorphSource() {
    if (appState.view === 'chapters') return $('view-chapters');
    if (appState.view === 'quiz') return $('view-quiz').querySelector('.quiz-layout');
    if (appState.view === 'summary') return $('view-summary');
    if (appState.view === 'study') {
      return $('study-deck-panel').classList.contains('hidden')
        ? $('study-chapters-panel')
        : $('study-deck-panel');
    }
    return null;
  }

  function getSubjectReturnTarget(fromView, ses) {
    if (fromView === 'study' || fromView === 'chapters') {
      return fromView === 'study' ? $('btn-open-study') : $('btn-open-chapters');
    }
    if (ses?.runMode === 'ordered') return $('btn-open-chapters');
    if (ses?.runMode === 'wrong') {
      const wrongBtn = $('btn-start-wrong');
      if (wrongBtn && !$('subj-wrong-banner')?.classList.contains('hidden')) return wrongBtn;
    }
    return $('btn-start-random');
  }

  function closeViewToSubject(sourceSnap, targetBtn) {
    openSubject(appState.subjectKey, 'back', undefined, { keepComposed: Boolean(sourceSnap) });
    if (sourceSnap && targetBtn) {
      playCardShellMorph(sourceSnap, targetBtn, {
        reverse: true,
        panelReveal: true,
        duration: 230,
        returnElements: getSubjectReturnElements(targetBtn)
      });
    }
  }

  function handleBack() {
    if (appState.view === 'quiz' && appState.activeSession && appState.activeSession.mode === 'exam' && appState.activeSession.runMode === 'exam' && !appState.activeSession.finished) {
      openExamExitModal($('btn-nav-back'));
      return;
    }
    if (appState.view === 'chapters' || appState.view === 'quiz' || appState.view === 'summary' || appState.view === 'study') {
      const fromView = appState.view;
      const ses = appState.activeSession;
      const sourceSnap = captureCardShellMorph(getActiveSubViewMorphSource());
      closeViewToSubject(sourceSnap, getSubjectReturnTarget(fromView, ses));
      return;
    }
    if (appState.view === 'subject') {
      if (subjectHeroLayer || subjectHeroAnimations.length) cancelAllTransitions(false);
      const hero = $('view-subject').querySelector('.subject-header-card');
      const snapshot = captureHomeSubjectMorph(hero, 'close');
      renderHub(Boolean(snapshot));
      const homeCard = document.querySelector('#hub-subjects [data-open-subj="' + CSS.escape(appState.subjectKey) + '"]');
      const fadeIn = snapshot
        ? [
            $('view-hub').querySelector('.hub-hero'),
            ...Array.from(document.querySelectorAll('#hub-subjects .subject-rect-card')).filter((card) => card !== homeCard),
            $('hub-bottom')?.querySelector('.hub-bottom-card')
          ].filter(Boolean)
        : [];
      switchView('hub', 'back', snapshot ? { transitionType: 'hero' } : undefined);
      if (snapshot && homeCard) playHomeSubjectMorph(snapshot, homeCard, 'close', fadeIn);
      return;
    }
  }

  function renderCurrentView(keepComposed) {
    const keep = Boolean(keepComposed);
    if (appState.view === 'hub') renderHub(keep);
    else if (appState.view === 'subject') renderSubjectMenu(false, keep);
    else if (appState.view === 'chapters') renderChaptersMenu(keep);
    else if (appState.view === 'study') {
      if ($('study-deck-panel').classList.contains('hidden')) renderStudyChapters(keep);
      else renderStudyCard();
    }
  }

  // ---------------- HUB ----------------
  function renderHub(skipBubbles) {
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
      btn.className = 'glass-card subject-rect-card';
      btn.setAttribute('data-open-subj', s.key);
      btn.setAttribute('data-morph-origin', 'home-subject-' + s.key);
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

      btn.setAttribute('data-scroll-fx', '1');
      btn.addEventListener('click', () => openSubject(s.key, undefined, btn));
      stack.appendChild(btn);
    });

    const bottom = $('hub-bottom');
    if (!loggedIn) {
      bottom.innerHTML =
        '<div class="glass-card guest-cta-card hub-bottom-card">' +
          '<div>' +
            '<div class="card-title">Progres &amp; Istoric Run-uri (Opțional)</div>' +
            '<div class="muted-text-sm">Poți rezolva orice test și fără cont. Creează un cont simplu cu nume și parolă pentru a-ți salva progresul între telefon și PC.</div>' +
          '</div>' +
          '<button type="button" class="ios-btn ios-btn-primary ios-btn-sm" id="hub-login-btn">Logare / Creare cont</button>' +
        '</div>';
      $('hub-login-btn').addEventListener('click', () => openAccountModal('login', $('hub-login-btn')));
    } else {
      const recent = appState.runs.slice(0, 3);
      if (recent.length === 0) {
        bottom.innerHTML =
          '<div class="glass-card hub-bottom-card">' +
            '<div class="card-title">Istoric sesiuni</div>' +
            '<p class="muted-text-sm" style="margin-top:4px;">Nu ai încă niciun test finalizat pe acest cont. Alege o materie și pornește primul test!</p>' +
          '</div>';
      } else {
        bottom.innerHTML =
          '<div class="glass-card hub-bottom-card">' +
            '<div class="card-head-row" style="margin-bottom:10px;"><h3 class="card-title">Ultimele sesiuni</h3><span class="pill-tag">' + appState.runs.length + ' total</span></div>' +
            '<div class="runs-list">' +
              recent.map((r) => {
                const s = getSubject(r.subjectKey);
                return '<div class="run-card" data-open-subj="' + escapeHtml(r.subjectKey) + '" data-morph-origin="home-run-' + escapeHtml(r.id) + '">' +
                  '<div class="run-card-top">' +
                    '<div><strong>' + escapeHtml(s.shortName) + '</strong> · ' + escapeHtml(r.label) + '<div class="muted-text-xs">' + escapeHtml(formatDate(r.createdAt)) + '</div></div>' +
                    '<div style="text-align:right;"><span class="run-grade">Nota ' + Number(r.grade).toFixed(2) + '</span><div class="muted-text-xs">' + r.scoreCorrect + '/' + r.scoreTotal + ' · ' + formatSec(r.durationSec) + '</div></div>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';
        bottom.querySelectorAll('[data-open-subj]').forEach((el) => {
          el.addEventListener('click', () => openSubject(el.getAttribute('data-open-subj'), undefined, el));
        });
      }
    }
    const bottomCard = bottom.querySelector('.hub-bottom-card');
    if (bottomCard) bottomCard.setAttribute('data-scroll-fx', '1');
    appendPwaInstallCard(bottom);
    if (!skipBubbles) {
      cascadeBubbles(stack, '.subject-rect-card');
      cascadeBubbles(bottom, '.hub-bottom-card, .hub-bottom-card .run-card');
    }
    updateHubScrollMotion();
  }

  let hubScrollRaf = 0;
  function updateHubScrollMotion() {
    if (IS_TOUCH_MOBILE) return;
    const scroller = $('hub-scroll-area');
    if (!scroller || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const viewRect = scroller.getBoundingClientRect();
    if (viewRect.height <= 0) return;

    scroller.querySelectorAll('.subject-rect-card, .hub-bottom-card').forEach((card) => {
      if (card === activeHeroTarget || card.classList.contains('hero-morph-hidden') || morphHiddenElements.includes(card)) {
        return;
      }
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
    if (IS_TOUCH_MOBILE) return;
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
  function openSubject(key, dir, launchElement, opts) {
    const useHeroMorph = appState.view === 'hub' && launchElement?.classList?.contains('subject-rect-card');
    if (useHeroMorph && (subjectHeroLayer || subjectHeroAnimations.length)) cancelAllTransitions(false);
    const heroSnapshot = useHeroMorph ? captureHomeSubjectMorph(launchElement, 'open') : null;
    appState.subjectKey = key;
    const s = getSubject(key);
    appState.randomCount = s.counts[0];
    switchView('subject', dir, heroSnapshot ? { transitionType: 'hero' } : undefined);
    renderSubjectMenu(Boolean(heroSnapshot), Boolean(opts?.keepComposed));
    if (heroSnapshot) {
      playHomeSubjectMorph(heroSnapshot, $('view-subject').querySelector('.subject-header-card'), 'open');
    }
  }

  function renderSubjectMenu(heroMorph, keepComposed) {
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
        tile.addEventListener('click', () => openKpiModal(tile.getAttribute('data-kpi'), tile));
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
      $('btn-subj-login').addEventListener('click', () => openAccountModal('login', $('btn-subj-login')));
      wrongBanner.classList.add('hidden');
      runsCard.classList.add('hidden');
    }

    // Count chips
    if (!s.counts.includes(appState.randomCount)) {
      appState.randomCount = s.counts[0];
    }
    const chipsEl = $('random-count-chips');
    chipsEl.className = 'chip-row chip-row-loupe';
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
        syncChipRowLoupe(chipsEl, false);
        triggerPop(b, 'anim-pop');
        triggerFeedback('toggle');
        syncModeUI();
      });
      chipsEl.appendChild(b);
    });
    initChipRowDrag(chipsEl);
    syncChipRowLoupe(chipsEl, true);
    requestAnimationFrame(() => syncChipRowLoupe(chipsEl, true));

    syncModeUI();

    // Study & Swipe CTA subtitle
    const studyCount = getStudyAnsweredSet(s.key).size;
    $('study-cta-sub').textContent = 'Parcurse în studiu: ' + studyCount + ' / ' + total + ' · Cu reluare & swipe';

    // Quiz pe capitole CTA subtitle
    const chapAnswered = getChapterAnsweredSet(s.key).size;
    const catCount = new Set(s.questions.map((q) => q.category)).size;
    $('chapters-cta-sub').textContent = chapAnswered > 0
      ? ('Parcurse: ' + chapAnswered + ' / ' + total + ' grile · ' + catCount + ' capitole')
      : (catCount + ' capitole · ' + total + ' grile · Salvare automată');

    if (heroMorph || !keepComposed) {
      const subjectEl = $('view-subject');
      const modeCard = subjectEl.querySelector('.mode-card');
      const modeHeader = modeCard ? modeCard.querySelector('.card-head-row') : null;
      const practiceVisible = appState.evalMode !== 'exam';
      const switchRows = practiceVisible && modeCard
        ? Array.from(modeCard.querySelectorAll('.ios-switch-row'))
        : [];
      const waveItems = [
        heroMorph ? null : subjectEl.querySelector('.subject-header-card'),
        wrongBanner.classList.contains('hidden') ? null : wrongBanner,
        $('btn-open-study'),
        $('btn-open-chapters'),
        modeHeader,
        modeCard ? modeCard.querySelector('.segmented-control') : null,
        practiceVisible ? subjectEl.querySelector('.sim-count-group') : null,
        ...switchRows,
        $('btn-start-random'),
        runsCard.classList.contains('hidden') ? null : runsCard
      ].filter(Boolean);
      const baseDelay = heroMorph ? 35 : 0;
      const stepMs = 16;

      cascadeBubbles(subjectEl, waveItems, baseDelay, {
        stepMs,
        duration: 195,
        startScale: 0.985,
        maxStaggerIndex: null
      });

      const modeHeaderIdx = modeHeader ? waveItems.indexOf(modeHeader) : -1;
      if (modeCard && modeHeaderIdx !== -1) {
        trackBubbleAnimation(
          modeCard,
          [{ opacity: 0 }, { opacity: 1 }],
          {
            duration: 140,
            delay: baseDelay + modeHeaderIdx * stepMs,
            easing: 'ease-out',
            fill: 'both'
          }
        );
      }
    }
  }

  function syncModeUI() {
    const modeCard = document.querySelector('#view-subject .mode-card');
    if (modeCard) {
      modeCard.querySelectorAll('.sim-count-group, .ios-switch-row, #btn-start-random').forEach(clearBubbleAnimation);
    }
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

  function openChaptersMenu(dir, launchElement, reverseOpts) {
    const reverseSnap = reverseOpts?.reverseSnap || null;
    const cardSnap = reverseSnap ? null : captureCardShellMorph(launchElement);
    switchView('chapters', dir);
    renderChaptersMenu(Boolean(cardSnap || reverseSnap));
    if (reverseSnap) {
      const targetRow = reverseOpts.category
        ? document.querySelector('#chapters-menu-list [data-chapter-category="' + CSS.escape(reverseOpts.category) + '"]')
        : null;
      if (targetRow) {
        const returns = [
          $('view-chapters').querySelector('.glass-card'),
          ...Array.from(document.querySelectorAll('#chapters-menu-list .chapter-row-btn')).filter((el) => el !== targetRow)
        ];
        playCardShellMorph(reverseSnap, targetRow, {
          reverse: true,
          panelReveal: true,
          duration: 225,
          returnElements: returns
        });
      }
    } else if (cardSnap) {
      playCardShellMorph(cardSnap, $('view-chapters'), { duration: 250, panelReveal: true });
    }
  }

  function renderChaptersMenu(keepComposed) {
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
      const pct = total ? Math.round((done / total) * 100) : 0;

      const row = document.createElement('div');
      row.className = 'chapter-row-btn';
      row.setAttribute('role', 'button');
      row.setAttribute('tabindex', '0');
      row.setAttribute('data-chapter-category', cat);

      const badgeCls = done >= total
        ? 'pill-tag done-pill'
        : (done > 0 ? 'pill-tag resume-pill' : 'pill-tag');
      const remCount = Math.max(0, total - done);
      const badgeTxt = done >= total
        ? ('Completat ✓ (' + total + ' / ' + total + ')')
        : (done > 0 ? ('Continuă · ' + remCount + ' rămase (' + done + '/' + total + ')') : ('0 / ' + total + ' rezolvate'));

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
          triggerFeedback('toggle');
          resetChapterQuestions(s.key, catQuestions.map((q) => q.id), cat);
          renderChaptersMenu();
        });
      }

      row.addEventListener('click', () => startCategory(cat, row));
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startCategory(cat, row);
        }
      });

      listEl.appendChild(row);
    }
    if (!keepComposed) {
      cascadeBubbles($('view-chapters'), '#view-chapters > .glass-card, #chapters-menu-list .chapter-row-btn', 0, { stepMs: 22, duration: 205 });
    }
  }

  function buildChapterBtn(title, total, done, showProgress, accent, onClick, onReset) {
    const row = document.createElement('div');
    row.className = 'chapter-row-btn';
    row.setAttribute('role', 'button');
    row.setAttribute('tabindex', '0');
    row.setAttribute('data-study-category', title);
    const pct = total ? Math.round((done / total) * 100) : 0;
    const rem = Math.max(0, total - done);
    const badgeCls = showProgress
      ? (done >= total ? 'pill-tag done-pill' : (done > 0 ? 'pill-tag resume-pill' : 'pill-tag'))
      : 'pill-tag';
    const badgeText = !showProgress
      ? (total + ' grile')
      : (done >= total
        ? ('Completat ✓ (' + total + ' / ' + total + ')')
        : (done > 0 ? ('Continuă · ' + rem + ' rămase (' + done + '/' + total + ')') : ('0 / ' + total + ' parcurse')));

    row.innerHTML =
      '<div class="chapter-row-top">' +
        '<span>' + escapeHtml(title) + '</span>' +
        '<div class="chapter-row-actions">' +
          '<span class="' + badgeCls + '">' + escapeHtml(badgeText) + '</span>' +
          (showProgress && done > 0 && onReset ? '<button type="button" class="chapter-reset-btn" aria-label="Resetează capitolul">Resetează</button>' : '') +
        '</div>' +
      '</div>' +
      (showProgress ? '<div class="ios-progress-track"><div class="ios-progress-fill" style="width:' + pct + '%; background:' + accent + '"></div></div>' : '');

    const resetBtn = row.querySelector('.chapter-reset-btn');
    if (resetBtn && onReset) {
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerFeedback('toggle');
        onReset();
      });
    }

    row.addEventListener('click', onClick);
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick();
      }
    });
    return row;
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
      startSession(list, 'Examen Real (' + list.length + ')', true, 'exam', true, 'exam', $('btn-start-random'));
      return;
    }
    const shufOpts = $('chk-shuffle-opts').checked;
    const withTimer = $('chk-use-timer').checked;
    const list = shuffleArr(s.questions).slice(0, appState.randomCount);
    startSession(list, 'Mod Practică (' + list.length + ')', shufOpts, 'practice', withTimer, 'practice', $('btn-start-random'));
  }

  function startCategory(cat, launchElement) {
    const s = getSubject();
    const catQuestions = s.questions.filter((q) => q.category === cat);
    if (catQuestions.length === 0) return;

    const answeredSet = getChapterAnsweredSet(s.key);
    let remaining = catQuestions.filter((q) => !answeredSet.has(q.id));
    if (remaining.length === 0) {
      resetChapterQuestions(s.key, catQuestions.map((q) => q.id), cat);
      remaining = [...catQuestions];
    }
    const resumeId = getResumeQuestionId('quiz', s.key, cat);
    const startAtIdx = resumeId !== null ? Math.max(0, remaining.findIndex((q) => q.id === resumeId)) : 0;
    startSession(remaining, cat, false, 'practice', false, 'ordered', launchElement, startAtIdx);
  }

  function startSavedWrong() {
    const s = getSubject();
    const wrongSet = new Set(getSubjProgress(s.key).wrongIds);
    const list = s.questions.filter((q) => wrongSet.has(q.id));
    if (list.length === 0) return;
    startSession(list, 'Greșeli salvate (' + list.length + ')', false, 'practice', true, 'wrong', $('btn-start-wrong'));
  }

  function startSession(questionsList, label, shufOpts, mode, withTimer, runModeOverride, launchElement, initialIdx) {
    if (autoNextTimerId) { clearTimeout(autoNextTimerId); autoNextTimerId = 0; }
    stopTimerAlarm();
    const cardSnap = captureCardShellMorph(launchElement);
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
    const clampedIdx = Math.max(0, Math.min(Number(initialIdx) || 0, Math.max(0, items.length - 1)));

    appState.activeSession = {
      subjectKey: appState.subjectKey,
      label,
      mode,
      runMode: runModeOverride || mode,
      originCategory: runModeOverride === 'ordered' ? label : null,
      items,
      idx: clampedIdx,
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

    switchView('quiz', 'fwd');
    renderQuiz({ skipCardCascade: Boolean(cardSnap) });
    const quizLayout = $('view-quiz').querySelector('.quiz-layout');
    if (cardSnap && playCardShellMorph(cardSnap, quizLayout, { duration: 250, panelReveal: true })) {
      return;
    }
    cascadeBubbles($('view-quiz'), '.quiz-hud, #quiz-card, #q-opts .opt-btn, .quiz-controls, .quiz-sidebar');
  }

  function renderQuiz(meta) {
    const ses = appState.activeSession;
    if (!ses) return;
    const item = ses.items[ses.idx];
    const q = item.q;
    const total = ses.items.length;
    if (ses.runMode === 'ordered' && ses.originCategory && item.selectedIdx === null) {
      setResumeQuestionId('quiz', ses.subjectKey, ses.originCategory, q.id);
    }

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
    $('btn-quiz-back-cats')?.classList.toggle('hidden', ses.runMode !== 'ordered');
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
        triggerFeedback(meta.justPicked === item.correctIdx ? 'ok' : 'wrong');
      }
    }

    const optsEl = $('q-opts');
    const sameQuestion = optsEl._sessionRef === ses && optsEl._renderedIdx === ses.idx && optsEl.children.length === item.mapped.length;
    const locked = ses.mode === 'practice' && item.selectedIdx !== null;

    if (!sameQuestion) {
      appState.quizSwipe?.reset();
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
        btn._onDirectTap = () => pickOption(i);
        btn.addEventListener('click', () => {
          if (performance.now() - (btn._lastDirectTapAt || 0) < 450) return;
          pickOption(i);
        });
        optsEl.appendChild(btn);
      });
      optsEl._sessionRef = ses;
      optsEl._renderedIdx = ses.idx;
      if (!meta?.skipCardCascade) cascadeBubbles($('quiz-swipe-stage'), '#quiz-card, #q-opts .opt-btn');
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
            if (autoNextTimerId) { clearTimeout(autoNextTimerId); autoNextTimerId = 0; }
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
    if (autoNextTimerId) {
      clearTimeout(autoNextTimerId);
      autoNextTimerId = 0;
    }
    item.selectedIdx = sel;
    if (ses.runMode === 'ordered') {
      markChapterQuestionAnswered(ses.subjectKey, item.q.id, sel === item.correctIdx);
      const nextUnansIdx = findSmartNextQuizIdx(ses);
      const nextUnansItem = nextUnansIdx !== null ? ses.items[nextUnansIdx] : null;
      setResumeQuestionId(
        'quiz',
        ses.subjectKey,
        ses.originCategory,
        nextUnansItem && nextUnansItem.selectedIdx === null ? nextUnansItem.q.id : null
      );
    }
    renderQuiz({ justPicked: sel });
    if (autoNextEnabled && ses.mode === 'practice' && sel === item.correctIdx) {
      const targetSes = ses;
      const targetIdx = ses.idx;
      autoNextTimerId = setTimeout(() => {
        autoNextTimerId = 0;
        if (appState.view !== 'quiz' || appState.activeSession !== targetSes || targetSes.finished || targetSes.idx !== targetIdx) return;
        goQuizDelta(1);
      }, 680);
    }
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
    if (autoNextTimerId) { clearTimeout(autoNextTimerId); autoNextTimerId = 0; }
    if (delta < 0 && ses.idx > 0) {
      appState.quizSwipe.animateStep(-1, () => {
        ses.idx--;
        renderQuiz({ skipCardCascade: true });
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
          renderQuiz({ skipCardCascade: true });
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
    if (autoNextTimerId) { clearTimeout(autoNextTimerId); autoNextTimerId = 0; }
    if (timedOut) {
      triggerHaptic('alarm');
      startTimerAlarm();
    } else {
      triggerFeedback('done');
    }
    if (!$('exam-exit-backdrop').classList.contains('hidden')) closeExamExitModal();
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

    switchView('summary', 'fwd');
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
    cascadeBubbles($('view-summary'), '.timeout-banner:not(.hidden), .summary-hero, :scope > .glass-card:not(.summary-hero), .rev-item');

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
  function openStudy(launchElement) {
    const cardSnap = captureCardShellMorph(launchElement);
    switchView('study', 'fwd');
    $('study-search').value = '';
    $('study-only-code').checked = false;
    showStudyChapters(Boolean(cardSnap));
    if (cardSnap) {
      playCardShellMorph(cardSnap, $('study-chapters-panel'), { duration: 250, panelReveal: true });
    }
  }

  function showStudyChapters(skipListCascade, reverseOpts) {
    const reverseSnap = reverseOpts?.reverseSnap || null;
    cancelAllTransitions(false);
    $('study-chapters-panel').classList.remove('hidden');
    $('study-deck-panel').classList.add('hidden');
    $('nav-back-label').textContent = getSubject().shortName;
    renderStudyChapters(Boolean(skipListCascade || reverseSnap));
    if (reverseSnap) {
      restoreViewScroll('study', 'back');
      const originKey = appState.study.originType;
      const targetRow = originKey === 'filtered'
        ? $('btn-study-open-filtered')
        : (originKey ? document.querySelector('#study-chapters-list [data-study-category="' + CSS.escape(originKey) + '"]') : null);
      if (targetRow) {
        const returns = [
          $('study-chapters-panel').querySelector('.glass-card'),
          !$('study-search-results').classList.contains('hidden') ? $('study-search-results') : null,
          ...Array.from(document.querySelectorAll('#study-chapters-list .chapter-row-btn')).filter((el) => el !== targetRow)
        ].filter(Boolean);
        playCardShellMorph(reverseSnap, targetRow, {
          reverse: true,
          panelReveal: true,
          duration: 245,
          returnElements: returns
        });
      }
    }
  }

  function renderStudyChapters(keepComposed) {
    const s = getSubject();
    const studiedSet = getStudyAnsweredSet(s.key);
    const onlyCode = $('study-only-code').checked;
    const query = ($('study-search').value || '').trim().toLowerCase();

    $('study-subj-title').textContent = 'Study & Swipe — ' + s.shortName;
    const resetAllBtn = $('btn-reset-all-study');
    if (resetAllBtn) resetAllBtn.classList.toggle('hidden', studiedSet.size === 0);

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
        openFilteredBtn.addEventListener('click', () => openStudyDeck(matches, 'Rezultate căutare', 0, openFilteredBtn));
      }
    } else {
      searchRes.classList.add('hidden');
    }

    const counts = {};
    const doneByCat = {};
    for (const q of s.questions) {
      counts[q.category] = (counts[q.category] || 0) + 1;
      if (studiedSet.has(q.id)) {
        doneByCat[q.category] = (doneByCat[q.category] || 0) + 1;
      }
    }

    const cats = s.categoryOrder.filter((c) => counts[c]).concat(Object.keys(counts).filter((c) => !s.categoryOrder.includes(c)));
    const listEl = $('study-chapters-list');
    listEl.innerHTML = '';

    const openStudyCategory = (pool, label, btnEl) => {
      const curDone = getStudyAnsweredSet(s.key);
      let remaining = pool.filter((q) => !curDone.has(q.id));
      if (remaining.length === 0) {
        resetStudyQuestions(s.key, pool.map((q) => q.id), label);
        remaining = [...pool];
      }
      const resumeId = getResumeQuestionId('study', s.key, label);
      const startAt = resumeId !== null ? Math.max(0, remaining.findIndex((q) => q.id === resumeId)) : 0;
      openStudyDeck(remaining, label, startAt, btnEl);
    };

    let allChaptersButton;
    allChaptersButton = buildChapterBtn(
      'Toate capitolele',
      s.questions.length,
      studiedSet.size,
      true,
      s.accent,
      () => openStudyCategory(s.questions, 'Toate capitolele', allChaptersButton),
      () => {
        resetStudyQuestions(s.key, null, null);
        renderStudyChapters();
      }
    );
    listEl.appendChild(allChaptersButton);

    for (const cat of cats) {
      const catQuestions = s.questions.filter((q) => q.category === cat);
      let categoryButton;
      categoryButton = buildChapterBtn(
        cat,
        counts[cat],
        doneByCat[cat] || 0,
        true,
        s.accent,
        () => openStudyCategory(catQuestions, cat, categoryButton),
        () => {
          resetStudyQuestions(s.key, catQuestions.map((q) => q.id), cat);
          renderStudyChapters();
        }
      );
      listEl.appendChild(categoryButton);
    }
    if (!keepComposed) {
      cascadeBubbles($('study-chapters-panel'), '#study-chapters-panel > .glass-card, #study-search-results:not(.hidden), #study-chapters-list .chapter-row-btn', 0, { stepMs: 20, duration: 195 });
    }
  }

  function openStudyDeck(list, catLabel, startIdx, launchElement) {
    if (!list || list.length === 0) return;
    saveViewScroll('study');
    const cardSnap = captureCardShellMorph(launchElement);
    cancelAllTransitions(false);
    appState.study.list = list;
    appState.study.catLabel = catLabel;
    appState.study.originType = launchElement?.id === 'btn-study-open-filtered' ? 'filtered' : catLabel;
    appState.study.idx = Math.max(0, Math.min(startIdx || 0, list.length - 1));
    appState.study.seenIndices = new Set([appState.study.idx]);
    $('study-chapters-panel').classList.add('hidden');
    $('study-deck-panel').classList.remove('hidden');
    window.scrollTo(0, 0);
    renderStudyCard(true);
    if (cardSnap && playCardShellMorph(cardSnap, $('study-deck-panel'), { duration: 265, panelReveal: true })) {
      return;
    }
    cascadeBubbles($('study-deck-panel'), '.study-deck-bar, #study-card, #st-q-opts .study-opt-row, .quiz-controls');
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

  function renderStudyCard(skipOptCascade) {
    const st = appState.study;
    const q = st.list[st.idx];
    if (!q) return;

    $('study-deck-cat').textContent = st.catLabel;
    $('study-deck-pos').textContent = (st.idx + 1) + ' / ' + st.list.length;
    $('btn-study-toggle-ans').textContent = st.hideAnswers ? 'Arată răspuns' : 'Ascunde răspuns';

    const optsEl = $('st-q-opts');
    const sameCard = optsEl._qRef === q && optsEl.children.length === q.options.length;

    if (!sameCard) {
      appState.studySwipe?.reset();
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
      if (!skipOptCascade) cascadeBubbles($('study-deck-panel'), '#study-card, #st-q-opts .study-opt-row');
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

    if (st.catLabel && st.catLabel !== 'Rezultate căutare') {
      setResumeQuestionId('study', appState.subjectKey, st.catLabel, q.id);
    }
  }

  function advanceStudyFromCurrent(nextIdx) {
    const st = appState.study;
    const curQ = st.list[st.idx];
    if (curQ) markStudiedQuestion(curQ.id);
    if (nextIdx === null || nextIdx === undefined) {
      if (st.catLabel && st.catLabel !== 'Rezultate căutare') {
        setResumeQuestionId('study', appState.subjectKey, st.catLabel, null);
      }
      flushStudyProgress();
      showStudyChapters();
      return;
    }
    st.idx = nextIdx;
    renderStudyCard(true);
  }

  function goStudyDelta(delta) {
    const st = appState.study;
    if (delta < 0) {
      if (st.idx <= 0) return;
      appState.studySwipe.animateStep(-1, () => {
        st.idx--;
        renderStudyCard(true);
      });
      return;
    }
    const allStudySeen = st.seenIndices && st.seenIndices.size >= st.list.length;
    if (allStudySeen) {
      advanceStudyFromCurrent(null);
      return;
    }
    const nextIdx = findSmartNextStudyIdx(st);
    if (nextIdx === null) return;
    appState.studySwipe.animateStep(1, () => {
      advanceStudyFromCurrent(nextIdx);
    });
  }

  function markStudiedQuestion(qId) {
    const key = appState.subjectKey;
    const scopeKey = getChapterScopeKey();
    const sStore = readStudyStore();
    if (!sStore[scopeKey] || typeof sStore[scopeKey] !== 'object') sStore[scopeKey] = {};
    const curList = Array.isArray(sStore[scopeKey][key]) ? sStore[scopeKey][key] : [];
    if (!curList.includes(qId)) {
      curList.push(qId);
      sStore[scopeKey][key] = curList;
      writeStudyStore(sStore);
    }

    if (!appState.user) return;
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
      }, 600);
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
    const key = appState.subjectKey;
    resetChapterQuestions(key, null, null);
    resetStudyQuestions(key, null, null);
    if (!appState.user) {
      renderSubjectMenu();
      return;
    }
    try {
      const res = await apiRequest('/api/progress?subject=' + encodeURIComponent(key), { method: 'DELETE' });
      appState.progress = res.progress || {};
      appState.runs = res.runs || [];
      renderSubjectMenu();
    } catch (_) {}
  }

  // ---------------- FLUID SWIPE GESTURE ENGINE ----------------
  const IS_TOUCH_DEBUG = Boolean(window.location && new URLSearchParams(window.location.search).get('debug') === 'touch');
  const touchDebugLogs = [];
  let touchDebugEl = null;
  function logTouchDebug(label) {
    if (!IS_TOUCH_DEBUG) return;
    if (!touchDebugEl) {
      touchDebugEl = document.createElement('div');
      touchDebugEl.id = 'touch-debug-overlay';
      touchDebugEl.style.cssText = 'position:fixed;top:6px;right:6px;z-index:99999;pointer-events:none;background:rgba(0,0,0,0.82);color:#7cf;font:10px/1.35 monospace;padding:6px 8px;border-radius:8px;max-width:240px;white-space:pre-wrap;border:1px solid rgba(255,255,255,0.2);';
      document.body.appendChild(touchDebugEl);
    }
    const ts = Math.round(performance.now() % 100000);
    touchDebugLogs.push(ts + 'ms ' + label + ' sy=' + Math.round(window.scrollY));
    if (touchDebugLogs.length > 6) touchDebugLogs.shift();
    touchDebugEl.textContent = touchDebugLogs.join('\n');
  }

  function attachSwipeDeck(stageEl, cardEl, canMoveFn, onMoveFn) {
    const glowEl = stageEl.querySelector('.swipe-edge-glow');
    let startX = 0, startY = 0, lastX = 0, lastT = 0, vx = 0, dx = 0;
    let pendingCurX = 0, moveRaf = 0, suppressClickRaf = 0;
    let tracking = false, axis = null, animating = false, activePointerId = null;
    let suppressMouseDragClick = false, startedOnInteractive = false, isTouchDrag = false;
    let tapOptBtn = null, tapDownTime = 0, tapOnly = false;
    let touchStartX = 0, touchStartY = 0, touchCodeScroll = false;
    let exitTimer = null, enterTimer = null, snapTimer = null;

    function isFinePointerDevice() {
      return Boolean(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    }

    function isInsideScrollableCode(target) {
      const codeEl = target && target.closest ? target.closest('pre, .code-box, .code-block') : null;
      return Boolean(codeEl && codeEl.scrollWidth > codeEl.clientWidth + 1);
    }

    function setGlow(leftAmt, rightAmt) {
      if (!glowEl) return;
      glowEl.style.setProperty('--swipe-glow-l', String(Math.max(0, Math.min(1, leftAmt))));
      glowEl.style.setProperty('--swipe-glow-r', String(Math.max(0, Math.min(1, rightAmt))));
    }

    function clearSuppressClick() {
      if (suppressClickRaf) {
        cancelAnimationFrame(suppressClickRaf);
        suppressClickRaf = 0;
      }
      suppressMouseDragClick = false;
    }

    function resetCardStyle() {
      cardEl.classList.remove('is-swiping', 'is-card-animating');
      cardEl.style.transition = '';
      cardEl.style.transform = '';
      cardEl.style.opacity = '';
      setGlow(0, 0);
    }

    function cleanupDragListeners() {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishPointer);
      window.removeEventListener('pointercancel', finishPointer);
    }

    function resetSwipeState() {
      cleanupDragListeners();
      if (moveRaf) {
        cancelAnimationFrame(moveRaf);
        moveRaf = 0;
      }
      if (snapTimer) {
        clearTimeout(snapTimer);
        snapTimer = null;
      }
      clearSuppressClick();
      tracking = false;
      isSwipeActive = false;
      activePointerId = null;
      startedOnInteractive = false;
      isTouchDrag = false;
      tapOptBtn = null;
      tapDownTime = 0;
      tapOnly = false;
      axis = null;
      dx = 0;
      vx = 0;
      pendingCurX = 0;
      cardEl.classList.remove('is-swiping');
      setGlow(0, 0);
    }

    function animateStep(dir, swapCallback, startDx) {
      resetSwipeState();
      triggerFeedback('swipe');
      if (prefersReducedMotion()) { swapCallback(); resetCardStyle(); return; }
      if (animating) {
        if (exitTimer) { clearTimeout(exitTimer); exitTimer = null; }
        if (enterTimer) { clearTimeout(enterTimer); enterTimer = null; }
        animating = false;
        swapCallback();
        resetCardStyle();
        void cardEl.offsetWidth;
        return;
      }

      animating = true;
      cardEl.classList.add('is-card-animating');
      const curDx = typeof startDx === 'number' ? startDx : 0;
      const exitX = Math.abs(curDx) > 20 ? (curDx - dir * 88) : (-dir * 46);
      const exitDur = Math.abs(curDx) > 20 ? 65 : 58;

      cardEl.style.transition = 'transform ' + exitDur + 'ms cubic-bezier(0.32, 0.72, 0, 1), opacity ' + exitDur + 'ms ease';
      cardEl.style.transform = 'translate3d(' + exitX.toFixed(1) + 'px, 0, 0) scale(0.982)';
      cardEl.style.opacity = '0';

      exitTimer = setTimeout(() => {
        exitTimer = null;
        swapCallback();
        resetSwipeState();
        if (document.activeElement && cardEl.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
        cardEl.classList.add('is-card-animating');
        cardEl.style.transition = 'none';
        cardEl.style.transform = 'translate3d(' + (dir * 22) + 'px, 0, 0) scale(0.986)';
        cardEl.style.opacity = '0';
        void cardEl.offsetWidth;
        cardEl.style.transition = 'transform 165ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 135ms ease-out';
        cardEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
        cardEl.style.opacity = '1';
        enterTimer = setTimeout(() => {
          enterTimer = null;
          resetCardStyle();
          animating = false;
          void cardEl.offsetWidth;
          logTouchDebug('animDone');
        }, 170);
      }, exitDur - 6);
    }

    function paintDrag() {
      moveRaf = 0;
      if (!tracking || tapOnly || axis !== 'x') return;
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
      logTouchDebug('click:' + (e.target && e.target.closest ? (e.target.closest('button')?.className || e.target.tagName) : ''));
      if (suppressMouseDragClick && isFinePointerDevice()) {
        e.preventDefault();
        e.stopPropagation();
        clearSuppressClick();
      }
    }, true);

    stageEl.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchCodeScroll = isInsideScrollableCode(e.target);
      logTouchDebug('ts');
    }, { passive: true });

    stageEl.addEventListener('touchmove', (e) => {
      if (touchCodeScroll || axis === 'y' || !e.touches || e.touches.length !== 1) return;
      const tdx = e.touches[0].clientX - touchStartX;
      const tdy = e.touches[0].clientY - touchStartY;
      if (axis === 'x' || (!axis && Math.abs(tdx) > 12 && Math.abs(tdx) > Math.abs(tdy) * 1.35)) {
        if (e.cancelable) {
          e.preventDefault();
          if (IS_TOUCH_DEBUG && axis !== 'x') logTouchDebug('tm:prev');
        }
      }
    }, { passive: false });

    function onPointerMove(e) {
      if (!tracking || tapOnly || e.pointerId !== activePointerId) return;
      const curX = e.clientX - startX;
      const curY = e.clientY - startY;

      if (!axis) {
        const xLock = startedOnInteractive ? 20 : 12;
        if (Math.abs(curX) < xLock && Math.abs(curY) < 10) return;
        if (Math.abs(curX) >= xLock && Math.abs(curX) > Math.abs(curY) * 1.35) {
          axis = 'x';
        } else if (Math.abs(curY) >= 10) {
          logTouchDebug('axisY');
          resetSwipeState();
          return;
        } else {
          return;
        }
        if (!isTouchDrag && isFinePointerDevice()) suppressMouseDragClick = true;
        isSwipeActive = true;
        cardEl.classList.add('is-swiping');
      }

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
    }

    function finishPointer(e) {
      if (!tracking || (e && e.pointerId !== activePointerId)) return;
      logTouchDebug((e?.type || 'end') + ':' + (axis || '-'));
      const dragAxis = axis;
      const finalCurX = pendingCurX;
      const finalVx = vx;
      const wasTouch = isTouchDrag;
      const downBtn = tapOptBtn;
      const downX = startX;
      const downY = startY;
      const downTime = tapDownTime;
      resetSwipeState();

      if (dragAxis === 'x') {
        const dir = finalCurX < 0 ? 1 : -1;
        const allowed = canMoveFn(dir);
        const clampedDx = allowed ? finalCurX : Math.sign(finalCurX) * (1 - 1 / (1 + Math.abs(finalCurX) / 95)) * 52;
        const stageW = stageEl.clientWidth || 360;
        const threshold = Math.min(68, stageW * 0.17);
        const flick = Math.abs(finalVx) > 0.36 && Math.abs(clampedDx) > 18 && ((dir > 0 && finalVx < 0) || (dir < 0 && finalVx > 0));

        if ((Math.abs(clampedDx) > threshold || flick) && allowed) {
          animateStep(dir, () => onMoveFn(dir), clampedDx);
        } else {
          if (!wasTouch && isFinePointerDevice()) {
            suppressMouseDragClick = true;
            suppressClickRaf = requestAnimationFrame(() => {
              suppressClickRaf = 0;
              suppressMouseDragClick = false;
            });
          }
          cardEl.style.transition = 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease';
          cardEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
          cardEl.style.opacity = '1';
          snapTimer = setTimeout(() => {
            snapTimer = null;
            resetCardStyle();
          }, 210);
        }
        return;
      }

      if (
        e &&
        e.type === 'pointerup' &&
        wasTouch &&
        downBtn &&
        downBtn.isConnected &&
        !downBtn.disabled &&
        typeof downBtn._onDirectTap === 'function' &&
        Math.hypot(e.clientX - downX, e.clientY - downY) < 12 &&
        performance.now() - downTime < 450
      ) {
        const upEl = document.elementFromPoint(e.clientX, e.clientY);
        const upBtn = upEl && upEl.closest ? upEl.closest('.opt-btn') : null;
        if (!upBtn || upBtn === downBtn) {
          downBtn._lastDirectTapAt = performance.now();
          logTouchDebug('directTap');
          downBtn._onDirectTap();
        }
      }
    }

    stageEl.addEventListener('pointerdown', (e) => {
      logTouchDebug('pd:' + e.pointerType + (animating ? ':A' : ''));
      if (tracking) resetSwipeState();
      else clearSuppressClick();
      if (snapTimer) { clearTimeout(snapTimer); snapTimer = null; }
      if (isInsideScrollableCode(e.target)) return;
      if (e.isPrimary === false) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      const optBtn = e.target && e.target.closest ? e.target.closest('.opt-btn') : null;
      if (animating && !optBtn) return;

      isTouchDrag = e.pointerType === 'touch';
      tapOptBtn = optBtn;
      tapDownTime = performance.now();
      tapOnly = Boolean(animating && optBtn);
      startedOnInteractive = Boolean(e.target && e.target.closest && e.target.closest('button, a, .opt-btn, input, textarea'));
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = startX;
      lastT = performance.now();
      vx = 0;
      dx = 0;
      pendingCurX = 0;
      axis = null;
      tracking = true;
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerup', finishPointer, { passive: true });
      window.addEventListener('pointercancel', finishPointer, { passive: true });
    }, { passive: true });

    return { animateStep, reset: resetSwipeState };
  }

  // ---------------- SHEETS & MODALS ----------------
  function cancelBackdropClose(el) {
    const state = backdropCloseStates.get(el);
    if (!state) return;
    if (state.timer) clearTimeout(state.timer);
    if (state.onEnd) el.removeEventListener('transitionend', state.onEnd);
    backdropCloseStates.delete(el);
  }

  function openBackdrop(el, launchElement) {
    if (!el) return;
    cancelBackdropClose(el);
    backdropSeq++;
    const card = el.querySelector('.glass-modal, .glass-sheet');
    if (card) {
      if (launchElement && typeof launchElement.getBoundingClientRect === 'function') {
        const rect = launchElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.5;
          const ox = Math.max(-220, Math.min(220, cx - window.innerWidth * 0.5));
          const oy = Math.max(-220, Math.min(220, cy - window.innerHeight * 0.5));
          card.style.setProperty('--modal-ox', ox.toFixed(1) + 'px');
          card.style.setProperty('--modal-oy', oy.toFixed(1) + 'px');
        } else {
          card.style.removeProperty('--modal-ox');
          card.style.removeProperty('--modal-oy');
        }
      } else {
        card.style.removeProperty('--modal-ox');
        card.style.removeProperty('--modal-oy');
      }
    }
    el.classList.remove('hidden', 'is-closing');
    void el.offsetWidth;
    el.classList.add('is-open');
  }

  function closeBackdrop(el, instant) {
    if (!el || el.classList.contains('hidden')) return;
    if (subjectHeroLayer && activeHeroTarget && el.contains(activeHeroTarget)) {
      cancelSubjectHeroTransition(false);
    }
    cancelBackdropClose(el);
    const token = ++backdropSeq;

    if (instant === true || prefersReducedMotion()) {
      el.classList.remove('is-open', 'is-closing');
      el.classList.add('hidden');
      return;
    }

    el.classList.remove('is-open', 'is-closing');

    const finishClose = () => {
      const cur = backdropCloseStates.get(el);
      if (cur && cur.token === token) {
        if (cur.timer) clearTimeout(cur.timer);
        if (cur.onEnd) el.removeEventListener('transitionend', cur.onEnd);
        backdropCloseStates.delete(el);
      }
      if (!el.classList.contains('is-open')) {
        el.classList.add('hidden');
      }
    };

    const onEnd = (e) => {
      if (e.target === el && e.propertyName === 'opacity') {
        finishClose();
      }
    };
    const timer = setTimeout(finishClose, 230);
    backdropCloseStates.set(el, { token, timer, onEnd });
    el.addEventListener('transitionend', onEnd);
  }

  function openMapSheet(launchElement) {
    cascadeBubbles($('nav-grid-mobile'), '.nav-cell');
    cascadeBubbles($('sheet-backdrop'), '#btn-close-sheet, #btn-finish-mobile');
    openBackdrop($('sheet-backdrop'), launchElement);
  }
  function closeMapSheet(instant) { closeBackdrop($('sheet-backdrop'), instant); }

  function examExitColorChannels(variableName) {
    return getComputedStyle(document.documentElement).getPropertyValue(variableName)
      .split(',').map((channel) => Number(channel.trim()));
  }

  function setExamExitProgress(value) {
    const slider = $('exam-exit-slider');
    const thumb = $('exam-exit-thumb');
    const fill = $('exam-exit-fill');
    const p = Math.max(0, Math.min(1, value));
    examExitProgress = p;

    if (!examExitColors) {
      examExitColors = {
        glass: examExitColorChannels('--exam-exit-glass-rgb'),
        red: examExitColorChannels('--exam-exit-red-rgb')
      };
    }
    const mixed = examExitColors.glass.map((channel, index) => Math.round(channel + (examExitColors.red[index] - channel) * p));
    const color = mixed.join(', ');
    const currentX = examExitMaxTravel * p;
    const rightClip = Math.max(0, examExitMaxTravel - currentX);
    const fxOn = document.body.classList.contains('liquid-fx-on');
    const isDragging = slider.classList.contains('is-dragging');
    const thumbScale = fxOn && isDragging ? ' scale3d(1.07, 0.95, 1)' : '';

    thumb.style.transform = 'translate3d(' + currentX.toFixed(2) + 'px, 0, 0)' + thumbScale;
    thumb.style.backgroundColor = fxOn
      ? ('rgba(' + color + ', ' + (0.05 + 0.56 * p).toFixed(3) + ')')
      : ('rgba(' + color + ', ' + (0.14 + 0.76 * p).toFixed(3) + ')');
    thumb.style.borderColor = p === 0
      ? 'var(--exam-exit-glass-border)'
      : 'rgba(' + examExitColors.red.join(', ') + ', ' + (0.58 * p).toFixed(3) + ')';
    let loupeWrap = thumb.querySelector('.exam-exit-loupe-wrap');
    const exitLabelEl = $('exam-exit-label');
    if (!loupeWrap && exitLabelEl) {
      loupeWrap = document.createElement('span');
      loupeWrap.className = 'exam-exit-loupe-wrap';
      loupeWrap.setAttribute('aria-hidden', 'true');
      const loupeText = document.createElement('span');
      loupeText.className = 'exam-exit-loupe-text';
      loupeText.textContent = exitLabelEl.textContent;
      loupeWrap.appendChild(loupeText);
      thumb.insertBefore(loupeWrap, thumb.firstChild);
    }
    if (loupeWrap && exitLabelEl) {
      const thumbLeft = thumb.offsetLeft + currentX;
      const thumbRight = thumbLeft + thumb.offsetWidth;
      const labelLeft = exitLabelEl.offsetLeft;
      const maskL = Math.max(0, thumbLeft - labelLeft);
      const maskR = Math.max(0, thumbRight - labelLeft);
      exitLabelEl.style.setProperty('--exit-loupe-l', maskL.toFixed(1) + 'px');
      exitLabelEl.style.setProperty('--exit-loupe-r', maskR.toFixed(1) + 'px');

      const labelLeftInThumbZero = labelLeft - thumb.offsetLeft;
      const loupeText = loupeWrap.firstElementChild;
      if (loupeText) {
        loupeText.style.width = exitLabelEl.offsetWidth + 'px';
        loupeText.style.transform = 'translate3d(' + (labelLeftInThumbZero - currentX).toFixed(1) + 'px, -50%, 0) scale3d(1.22, 1.22, 1)';
      }
      loupeWrap.style.opacity = String(Math.max(0, Math.min(0.95, 1 - p * 2.4)));
    }
    fill.style.clipPath = 'inset(0 ' + rightClip.toFixed(2) + 'px 0 0 round 9999px)';
    fill.style.opacity = p <= 0.001 ? '0' : String(Math.min(1, p * 5));
    slider.style.setProperty('--exam-exit-glow-alpha', (0.82 * p).toFixed(3));
    slider.style.setProperty('--exam-exit-glow-x', Math.round(8 + 84 * p) + '%');
    $('exam-exit-label').style.opacity = String(Math.max(0, 1 - p * 2.5));
    const targetProgress = Math.min(1, p / 0.82);
    $('exam-exit-target').style.opacity = String(Math.max(0, 0.92 - Math.max(0, p - 0.76) * 3.8));
    $('exam-exit-target').style.transform = 'translateY(-50%) scale(' + (1 + 0.12 * targetProgress) + ')';
    $('exam-exit-target').style.textShadow = '0 0 ' + (10 * targetProgress).toFixed(1) + 'px rgba(' + examExitColors.red.join(', ') + ', ' + (0.5 * targetProgress).toFixed(3) + ')';
    slider.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    slider.setAttribute('aria-valuetext', p > 0.9 ? 'Eliberează pentru a părăsi examenul' : 'Glisează spre Da');
  }

  function openExamExitModal(launchElement) {
    const ses = appState.activeSession;
    if (!ses || ses.finished || ses.mode !== 'exam' || ses.runMode !== 'exam') return;
    examExitColors = {
      glass: examExitColorChannels('--exam-exit-glass-rgb'),
      red: examExitColorChannels('--exam-exit-red-rgb')
    };
    const slider = $('exam-exit-slider');
    slider.classList.remove('is-dragging');
    openBackdrop($('exam-exit-backdrop'), launchElement);
    examExitMaxTravel = Math.max(0, slider.clientWidth - $('exam-exit-thumb').offsetWidth - 8);
    setExamExitProgress(0);
  }

  function closeExamExitModal(instant) {
    examExitDrag = null;
    $('exam-exit-slider').classList.remove('is-dragging');
    setExamExitProgress(0);
    closeBackdrop($('exam-exit-backdrop'), instant);
  }

  function confirmExamExit() {
    const ses = appState.activeSession;
    if (!ses || ses.finished || ses.mode !== 'exam' || ses.runMode !== 'exam') {
      closeExamExitModal();
      return;
    }
    const sourceSnap = captureCardShellMorph($('view-quiz').querySelector('.quiz-layout'));
    stopQuizTimer();
    appState.activeSession = null;
    $('q-timer').classList.add('hidden');
    closeExamExitModal();
    closeViewToSubject(sourceSnap, $('btn-start-random'));
  }

  function snapExamExitSliderBack() {
    examExitDrag = null;
    $('exam-exit-slider').classList.remove('is-dragging');
    setExamExitProgress(0);
  }

  function bindExamExitSlider() {
    const slider = $('exam-exit-slider');
    const thumb = $('exam-exit-thumb');
    slider.addEventListener('pointerdown', (event) => {
      if (examExitDrag || event.button !== 0 || !appState.activeSession || appState.activeSession.mode !== 'exam') return;
      const rect = slider.getBoundingClientRect();
      const thumbRect = thumb.getBoundingClientRect();
      const thumbWidth = thumb.offsetWidth;
      const clientLeft = rect.left + slider.clientLeft;
      const thumbRadius = thumbWidth / 2;
      const inThumb = event.clientX >= thumbRect.left && event.clientX <= thumbRect.right;
      const grabOffset = inThumb ? (event.clientX - (thumbRect.left + thumbRect.width / 2)) : 0;
      examExitMaxTravel = Math.max(0, slider.clientWidth - thumbWidth - 8);
      examExitDrag = { pointerId: event.pointerId, clientLeft, thumbCenterOffset: 4 + thumbRadius + grabOffset };
      slider.classList.add('is-dragging');
      slider.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    slider.addEventListener('pointermove', (event) => {
      if (!examExitDrag || event.pointerId !== examExitDrag.pointerId) return;
      pendingExamExitProgress = examExitMaxTravel > 0
        ? (event.clientX - examExitDrag.clientLeft - examExitDrag.thumbCenterOffset) / examExitMaxTravel
        : 0;
      if (!examExitRaf) examExitRaf = requestAnimationFrame(() => {
        examExitRaf = 0;
        if (examExitDrag) setExamExitProgress(pendingExamExitProgress);
      });
      event.preventDefault();
    });
    slider.addEventListener('pointerup', (event) => {
      if (!examExitDrag || event.pointerId !== examExitDrag.pointerId) return;
      pendingExamExitProgress = examExitMaxTravel > 0
        ? (event.clientX - examExitDrag.clientLeft - examExitDrag.thumbCenterOffset) / examExitMaxTravel
        : 0;
      if (examExitRaf) cancelAnimationFrame(examExitRaf);
      examExitRaf = 0;
      setExamExitProgress(pendingExamExitProgress);
      const shouldExit = examExitProgress > 0.9;
      examExitDrag = null;
      slider.classList.remove('is-dragging');
      if (shouldExit) {
        navigator.vibrate?.(15);
        confirmExamExit();
      } else {
        snapExamExitSliderBack();
      }
    });
    slider.addEventListener('pointercancel', snapExamExitSliderBack);
    slider.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        setExamExitProgress(examExitProgress + (event.key === 'ArrowRight' ? 0.1 : -0.1));
        if (examExitProgress > 0.9) confirmExamExit();
      } else if (event.key === 'Home') {
        setExamExitProgress(0);
      } else if (event.key === 'End') {
        setExamExitProgress(1);
        confirmExamExit();
      }
    });
  }

  function openStudyJumpSheet(launchElement) {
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
        const targetIdx = Number(btn.getAttribute('data-jidx'));
        closeBackdrop($('study-jump-backdrop'));
        advanceStudyFromCurrent(targetIdx);
      });
    });
    cascadeBubbles(listEl, '.study-jump-item');
    openBackdrop($('study-jump-backdrop'), launchElement);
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

  function openKpiModal(type, launchElement) {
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
      $('kpi-modal-sub').textContent = s.name + ' · Întrebări stăpânite sau parcurse în Study & Swipe';
      bodyEl.innerHTML = list.length > 0
        ? renderKpiQuestionCards(list, (q) => {
            if (wrongSet.has(q.id)) return { label: 'Greșeală activă', cls: 'kpi-status-bad' };
            if (masteredSet.has(q.id)) return { label: 'Stăpânită ✓', cls: 'kpi-status-ok' };
            if (studiedSet.has(q.id)) return { label: 'Studiată', cls: 'kpi-status-info' };
            return { label: 'Parcursă', cls: 'kpi-status-info' };
          })
        : renderKpiEmpty('Nicio grilă parcursă încă', 'Rezolvă un test sau răsfoiește capitolele în Study & Swipe pentru a înregistra grilele parcurse.');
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

    const backdrop = $('kpi-backdrop');
    const modalEl = backdrop.querySelector('.glass-modal');
    if (modalEl) {
      modalEl.style.removeProperty('transition');
      modalEl.style.removeProperty('transform');
      modalEl.style.removeProperty('opacity');
    }
    openBackdrop(backdrop, launchElement);
    cascadeBubbles($('kpi-modal-body'), '.kpi-item-card, .kpi-empty-state');
  }

  function closeKpiModal(instant) {
    const backdrop = $('kpi-backdrop');
    const modalEl = backdrop ? backdrop.querySelector('.glass-modal') : null;
    if (modalEl) {
      modalEl.style.removeProperty('transition');
      modalEl.style.removeProperty('transform');
      modalEl.style.removeProperty('opacity');
    }
    closeBackdrop(backdrop, instant);
  }

  function openAccountModal(defaultTab, launchElement) {
    if (defaultTab) setAuthTab(defaultTab);
    $('auth-error').classList.add('hidden');
    $('google-local-error').classList.add('hidden');
    $('acc-google-local').classList.add('hidden');
    const loggedIn = Boolean(appState.user);
    if (!loggedIn) $('auth-password').value = '';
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
    openBackdrop($('account-backdrop'), launchElement);
    syncAllSegmentedThumbs(true);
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
    $('auth-password').removeAttribute('minlength');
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
      $('auth-username').value = '';
      $('auth-password').value = '';
      updateAccountButton();
      closeAccountModal();
      renderCurrentView(true);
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
    const isLocalHost = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
    if (appState.isLocalStatic || IS_FILE || isLocalHost) {
      if (isLocalHost) appState.isLocalStatic = true;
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
      renderCurrentView(true);
    } catch (err) {
      errEl.textContent = err.message || 'Autentificare Google eșuată.';
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
    }
  }

  async function handleLogout() {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); } catch (_) {}
    stopQuizTimer();
    stopTimerAlarm();
    appState.activeSession = null;
    appState.user = null;
    appState.progress = {};
    appState.runs = [];
    writeToken('');
    $('auth-username').value = '';
    $('auth-password').value = '';
    $('google-local-email').value = '';
    $('google-local-name').value = '';
    updateAccountButton();
    closeAccountModal();
    renderCurrentView(true);
  }

  function syncMusicVolSliderUI() {
    const volInp = $('pref-music-vol');
    const volVal = $('pref-music-vol-val');
    const fill = $('music-vol-fill');
    const thumb = $('music-vol-thumb');
    const lensBar = $('music-vol-lens-bar');
    const pct = Math.max(5, Math.min(100, Math.round(musicVolume * 100)));
    const visLeftPct = 6 + ((pct - 5) / 95) * 88;
    if (volInp) {
      volInp.value = String(pct);
      volInp.style.setProperty('--range-pct', pct + '%');
    }
    if (volVal) volVal.textContent = pct + '%';
    if (fill) fill.style.width = visLeftPct.toFixed(1) + '%';
    if (thumb) thumb.style.left = visLeftPct.toFixed(1) + '%';
    if (lensBar) lensBar.style.width = (pct < 12 ? Math.max(24, pct * 3.5) : 50).toFixed(0) + '%';
  }

  function setPrefsPage(pageName) {
    const stack = $('prefs-stack');
    const pMain = $('prefs-page-main');
    const pMusic = $('prefs-page-music');
    if (!stack) return;
    const isMusic = pageName === 'music';
    stack.setAttribute('data-page', isMusic ? 'music' : 'main');
    if (pMain) pMain.setAttribute('aria-hidden', isMusic ? 'true' : 'false');
    if (pMusic) pMusic.setAttribute('aria-hidden', isMusic ? 'false' : 'true');
    const activePage = isMusic ? pMusic : pMain;
    if (activePage) activePage.scrollTop = 0;
  }

  function syncPrefsUI() {
    const sToggle = $('pref-sound-toggle');
    const hToggle = $('pref-haptic-toggle');
    const mToggle = $('pref-music-toggle');
    const aToggle = $('pref-autonext-toggle');
    const lToggle = $('pref-liquid-toggle');
    const dToggle = $('pref-dark-toggle');
    const ambToggle = $('pref-ambience-toggle');
    const genreGrid = $('music-genre-grid');
    if (sToggle) sToggle.checked = soundEnabled;
    if (hToggle) hToggle.checked = hapticEnabled;
    if (mToggle) mToggle.checked = musicEnabled;
    if (aToggle) aToggle.checked = autoNextEnabled;
    if (lToggle) lToggle.checked = document.body.classList.contains('liquid-fx-on');
    if (dToggle) dToggle.checked = document.documentElement.classList.contains('dark');
    if (ambToggle) ambToggle.checked = musicAmbienceEnabled;
    if (genreGrid) {
      genreGrid.querySelectorAll('.music-genre-card').forEach((card) => {
        const isActive = card.getAttribute('data-music-style') === musicStyle;
        card.classList.toggle('active', isActive);
        card.setAttribute('aria-checked', isActive ? 'true' : 'false');
      });
    }
    syncMusicVolSliderUI();
    syncMusicVisualState();
  }

  function openPrefsModal(launchElement, startPage) {
    syncPrefsUI();
    setPrefsPage(startPage || 'main');
    openBackdrop($('prefs-backdrop'), launchElement);
  }
  function closePrefsModal(instant) { closeBackdrop($('prefs-backdrop'), instant); }

  function openInstallHelpModal(launchElement) {
    const body = $('install-help-body');
    const netlifyBtn = $('btn-open-netlify-pwa');
    const isHttps = window.location.protocol === 'https:' || window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
    if (body) {
      if (!isHttps) {
        body.innerHTML =
          '<p style="margin:0 0 8px;">Instalarea ca aplicație completă (fără bara Chrome <code>https://...</code>) funcționează doar de pe adresa securizată <strong>HTTPS</strong> (Netlify), nu de pe IP-ul local din Wi‑Fi.</p>' +
          '<p style="margin:0;">Deschide <strong>java-grile.netlify.app</strong>, apoi apasă <em>Instalează aplicația</em> sau meniul Chrome (⋮) → <strong>Instalează aplicația</strong>.</p>';
      } else if (isIos) {
        body.innerHTML =
          '<p style="margin:0;">Pe iPhone / iPad, deschide site-ul în <strong>Safari</strong>, apasă butonul <strong>Share</strong> (pătratul cu săgeată în sus) și alege <strong>Add to Home Screen</strong>.</p>';
      } else {
        body.innerHTML =
          '<p style="margin:0 0 8px;">În <strong>Chrome</strong> sau <strong>Edge</strong>, deschide meniul browserului (<strong>⋮</strong> sau iconița de instalare din dreapta barei de adresă) și apasă <strong>Instalează aplicația</strong> / <strong>Adaugă pe ecranul principal</strong>.</p>' +
          '<p style="margin:0;">După instalare se va deschide în fereastră proprie, fără bara cu URL.</p>';
      }
    }
    if (netlifyBtn) netlifyBtn.classList.toggle('hidden', isHttps);
    openBackdrop($('install-help-backdrop'), launchElement);
  }
  function closeInstallHelpModal(instant) { closeBackdrop($('install-help-backdrop'), instant); }

  // ---------------- BOOT ----------------
  function bindEvents() {
    $('btn-theme').addEventListener('click', toggleTheme);
    if ($('btn-liquid-fx')) $('btn-liquid-fx').addEventListener('click', toggleLiquidFx);
    if ($('btn-settings')) {
      $('btn-settings').addEventListener('click', () => {
        triggerPop($('btn-settings'), 'anim-spin');
        openPrefsModal($('btn-settings'));
      });
    }
    if ($('btn-close-prefs')) $('btn-close-prefs').addEventListener('click', () => closePrefsModal());
    if ($('btn-close-prefs-music')) $('btn-close-prefs-music').addEventListener('click', () => closePrefsModal());
    if ($('btn-open-music-studio')) {
      $('btn-open-music-studio').addEventListener('click', () => {
        setPrefsPage('music');
        triggerFeedback('tap');
      });
    }
    if ($('btn-music-back')) {
      $('btn-music-back').addEventListener('click', () => {
        setPrefsPage('main');
        triggerFeedback('tap');
      });
    }
    if ($('btn-music-studio-toggle')) {
      $('btn-music-studio-toggle').addEventListener('click', () => {
        musicEnabled = !musicEnabled;
        try { localStorage.setItem(MUSIC_KEY, musicEnabled ? '1' : '0'); } catch (_) {}
        syncPrefsUI();
        if (musicEnabled) startStudyMusic();
        else stopStudyMusic();
        triggerPop($('btn-music-studio-toggle'), 'anim-pop');
        triggerFeedback('toggle');
      });
    }
    if ($('prefs-backdrop')) $('prefs-backdrop').addEventListener('click', (e) => { if (e.target === $('prefs-backdrop')) closePrefsModal(); });
    if ($('pref-sound-toggle')) {
      $('pref-sound-toggle').addEventListener('change', (e) => {
        soundEnabled = Boolean(e.target.checked);
        try { localStorage.setItem(SOUND_KEY, soundEnabled ? '1' : '0'); } catch (_) {}
        if (!soundEnabled) {
          stopTimerAlarm();
        } else {
          playSoundFx('ok');
        }
      });
    }
    if ($('pref-haptic-toggle')) {
      $('pref-haptic-toggle').addEventListener('change', (e) => {
        hapticEnabled = Boolean(e.target.checked);
        try { localStorage.setItem(HAPTIC_KEY, hapticEnabled ? '1' : '0'); } catch (_) {}
        if (hapticEnabled) triggerHaptic('ok');
      });
    }
    if ($('pref-music-toggle')) {
      $('pref-music-toggle').addEventListener('change', (e) => {
        musicEnabled = Boolean(e.target.checked);
        try { localStorage.setItem(MUSIC_KEY, musicEnabled ? '1' : '0'); } catch (_) {}
        syncPrefsUI();
        if (musicEnabled) startStudyMusic();
        else stopStudyMusic();
        triggerFeedback('toggle');
      });
    }
    if ($('pref-ambience-toggle')) {
      $('pref-ambience-toggle').addEventListener('change', (e) => {
        musicAmbienceEnabled = Boolean(e.target.checked);
        try { localStorage.setItem(MUSIC_AMBIENCE_KEY, musicAmbienceEnabled ? '1' : '0'); } catch (_) {}
        syncPrefsUI();
        if (musicEnabled) startStudyMusic();
        triggerFeedback('toggle');
      });
    }
    if ($('pref-autonext-toggle')) {
      $('pref-autonext-toggle').addEventListener('change', (e) => {
        autoNextEnabled = Boolean(e.target.checked);
        try { localStorage.setItem(AUTO_NEXT_KEY, autoNextEnabled ? '1' : '0'); } catch (_) {}
        triggerFeedback('toggle');
      });
    }
    if ($('pref-liquid-toggle')) {
      $('pref-liquid-toggle').addEventListener('change', (e) => {
        const next = Boolean(e.target.checked);
        applyLiquidFx(next, true);
        triggerPop($('btn-liquid-fx'), 'anim-pop');
        triggerFeedback(next ? 'morph' : 'toggle');
      });
    }
    if ($('pref-dark-toggle')) {
      $('pref-dark-toggle').addEventListener('change', (e) => {
        applyTheme(Boolean(e.target.checked));
        triggerPop($('btn-theme'), 'anim-spin');
        triggerFeedback('toggle');
      });
    }
    if ($('music-genre-grid')) {
      $('music-genre-grid').querySelectorAll('.music-genre-card').forEach((card) => {
        card.addEventListener('click', () => {
          const nextStyle = card.getAttribute('data-music-style') || 'cafe';
          musicStyle = MUSIC_GENRES[nextStyle] ? nextStyle : 'cafe';
          try { localStorage.setItem(MUSIC_STYLE_KEY, musicStyle); } catch (_) {}
          if (!musicEnabled) {
            musicEnabled = true;
            try { localStorage.setItem(MUSIC_KEY, '1'); } catch (_) {}
          }
          syncPrefsUI();
          triggerPop(card, 'anim-pop');
          triggerFeedback('toggle');
          startStudyMusic();
        });
      });
    }
    if ($('pref-music-vol')) {
      const volInp = $('pref-music-vol');
      const volSlider = $('music-vol-slider');
      let sliderPointerId = null;
      const updateVolFromClientX = (clientX) => {
        if (!volSlider) return;
        const rect = volSlider.getBoundingClientRect();
        if (rect.width <= 0) return;
        const rel = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const pct = Math.round(5 + rel * 95);
        updateMusicVolume(pct / 100);
        syncMusicVolSliderUI();
      };
      if (volSlider) {
        volSlider.addEventListener('pointerdown', (e) => {
          if (e.button && e.button !== 0) return;
          sliderPointerId = e.pointerId;
          volSlider.classList.add('is-dragging');
          updateVolFromClientX(e.clientX);
        }, { passive: true });
        window.addEventListener('pointermove', (e) => {
          if (sliderPointerId === null || e.pointerId !== sliderPointerId) return;
          updateVolFromClientX(e.clientX);
        }, { passive: true });
        const endSliderDrag = (e) => {
          if (sliderPointerId === null || e.pointerId !== sliderPointerId) return;
          sliderPointerId = null;
          volSlider.classList.remove('is-dragging');
          triggerFeedback('tap');
        };
        window.addEventListener('pointerup', endSliderDrag, { passive: true });
        window.addEventListener('pointercancel', endSliderDrag, { passive: true });
      }
      volInp.addEventListener('input', (e) => {
        const pct = Math.max(5, Math.min(100, Number(e.target.value) || 35));
        updateMusicVolume(pct / 100);
        syncMusicVolSliderUI();
      });
    }
    if ($('btn-stop-alarm')) {
      $('btn-stop-alarm').addEventListener('click', () => {
        stopTimerAlarm();
        triggerFeedback('tap');
      });
    }
    if ($('btn-close-install-help')) $('btn-close-install-help').addEventListener('click', () => closeInstallHelpModal());
    if ($('btn-dismiss-install-help')) $('btn-dismiss-install-help').addEventListener('click', () => closeInstallHelpModal());
    if ($('install-help-backdrop')) $('install-help-backdrop').addEventListener('click', (e) => { if (e.target === $('install-help-backdrop')) closeInstallHelpModal(); });
    document.addEventListener('change', (e) => {
      const inp = e.target;
      if (inp && !['pref-sound-toggle', 'pref-haptic-toggle', 'pref-music-toggle', 'pref-ambience-toggle', 'pref-autonext-toggle', 'pref-liquid-toggle', 'pref-dark-toggle'].includes(inp.id) && inp.closest && inp.closest('.ios-switch-row')) {
        triggerFeedback('toggle');
      }
    });
    if (musicEnabled) {
      const unlockMusicOnce = () => {
        document.removeEventListener('pointerdown', unlockMusicOnce);
        document.removeEventListener('keydown', unlockMusicOnce);
        if (musicEnabled && !musicSchedulerId) startStudyMusic();
      };
      document.addEventListener('pointerdown', unlockMusicOnce, { passive: true });
      document.addEventListener('keydown', unlockMusicOnce);
    }
    $('btn-nav-back').addEventListener('click', handleBack);
    bindExamExitSlider();
    $('btn-close-exam-exit').addEventListener('click', () => closeExamExitModal());
    $('exam-exit-backdrop').addEventListener('click', (e) => {
      if (e.target === $('exam-exit-backdrop')) closeExamExitModal();
    });
    $('btn-account').addEventListener('click', () => openAccountModal('login', $('btn-account')));
    $('btn-close-account').addEventListener('click', () => closeAccountModal());
    $('account-backdrop').addEventListener('click', (e) => { if (e.target === $('account-backdrop')) closeAccountModal(); });
    $('btn-close-kpi').addEventListener('click', () => closeKpiModal());
    $('kpi-backdrop').addEventListener('click', (e) => { if (e.target === $('kpi-backdrop')) closeKpiModal(); });
    bindHubScrollMotion();

    $('auth-tab-login').addEventListener('click', () => { setAuthTab('login'); triggerFeedback('toggle'); });
    $('auth-tab-register').addEventListener('click', () => { setAuthTab('register'); triggerFeedback('toggle'); });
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

    $('seg-practice').addEventListener('click', () => { appState.evalMode = 'practice'; syncModeUI(); triggerFeedback('toggle'); });
    $('seg-exam').addEventListener('click', () => { appState.evalMode = 'exam'; syncModeUI(); triggerFeedback('toggle'); });
    $('btn-start-random').addEventListener('click', startRandom);
    $('btn-start-wrong').addEventListener('click', startSavedWrong);
    $('btn-open-study').addEventListener('click', () => openStudy($('btn-open-study')));
    $('btn-open-chapters').addEventListener('click', () => openChaptersMenu('fwd', $('btn-open-chapters')));
    $('btn-reset-all-chapters').addEventListener('click', () => {
      triggerFeedback('toggle');
      resetChapterQuestions(appState.subjectKey, null, null);
      renderChaptersMenu();
    });
    if ($('btn-reset-all-study')) {
      $('btn-reset-all-study').addEventListener('click', () => {
        triggerFeedback('toggle');
        resetStudyQuestions(appState.subjectKey, null, null);
        renderStudyChapters();
      });
    }

    $('btn-q-prev').addEventListener('click', () => goQuizDelta(-1));
    $('btn-q-next').addEventListener('click', () => goQuizDelta(1));
    $('btn-quiz-back-cats').addEventListener('click', () => {
      const ses = appState.activeSession;
      const reverseSnap = captureCardShellMorph($('view-quiz').querySelector('.quiz-layout'));
      const originCat = ses?.originCategory || ses?.label || null;
      stopQuizTimer();
      flushChapterProgress();
      openChaptersMenu('back', undefined, reverseSnap ? { reverseSnap, category: originCat } : undefined);
    });
    $('btn-q-flag').addEventListener('click', toggleFlag);
    $('btn-q-map-mobile').addEventListener('click', () => openMapSheet($('btn-q-map-mobile')));
    $('btn-close-sheet').addEventListener('click', () => closeMapSheet());
    $('sheet-backdrop').addEventListener('click', (e) => { if (e.target === $('sheet-backdrop')) closeMapSheet(); });
    $('btn-finish-desktop').addEventListener('click', () => finishQuiz({ timedOut: false }));
    $('btn-finish-mobile').addEventListener('click', () => finishQuiz({ timedOut: false }));

    $('btn-retry-wrong').addEventListener('click', () => {
      const list = appState.activeSession?.wrongItems || [];
      if (list.length > 0) startSession(list, 'Reluare greșeli (' + list.length + ')', false, 'practice', true, 'wrong');
    });
    $('btn-sum-home').addEventListener('click', () => {
      const sourceSnap = captureCardShellMorph($('view-summary'));
      closeViewToSubject(sourceSnap, getSubjectReturnTarget('summary', appState.activeSession));
    });
    $('rev-filter-wrong').addEventListener('click', () => { renderReview('wrong'); triggerFeedback('toggle'); });
    $('rev-filter-all').addEventListener('click', () => { renderReview('all'); triggerFeedback('toggle'); });

    $('study-search').addEventListener('input', renderStudyChapters);
    $('study-only-code').addEventListener('change', renderStudyChapters);
    $('btn-study-back-cats').addEventListener('click', () => {
      const reverseSnap = captureCardShellMorph($('study-deck-panel'));
      flushStudyProgress();
      showStudyChapters(true, reverseSnap ? { reverseSnap } : undefined);
    });
    $('btn-study-toggle-ans').addEventListener('click', () => {
      appState.study.hideAnswers = !appState.study.hideAnswers;
      renderStudyCard();
    });
    $('btn-study-list').addEventListener('click', () => openStudyJumpSheet($('btn-study-list')));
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
        if (autoNextTimerId) { clearTimeout(autoNextTimerId); autoNextTimerId = 0; }
        if (dir < 0) {
          ses.idx--;
          renderQuiz({ skipCardCascade: true });
        } else {
          const nextIdx = findSmartNextQuizIdx(ses);
          if (nextIdx !== null) {
            ses.idx = nextIdx;
            renderQuiz({ skipCardCascade: true });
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
          renderStudyCard(true);
        } else {
          const nextIdx = findSmartNextStudyIdx(st);
          if (nextIdx !== null) {
            advanceStudyFromCurrent(nextIdx);
          }
        }
      }
    );

    document.addEventListener('keydown', (e) => {
      if (!$('exam-exit-backdrop').classList.contains('hidden')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeExamExitModal();
        }
        return;
      }
      if (e.key === 'Escape') {
        if ($('prefs-backdrop') && !$('prefs-backdrop').classList.contains('hidden')) { closePrefsModal(); return; }
        if ($('install-help-backdrop') && !$('install-help-backdrop').classList.contains('hidden')) { closeInstallHelpModal(); return; }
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
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushChapterStore();
        flushStudyProgress();
        flushChapterProgress();
      }
    });
    window.addEventListener('pagehide', () => {
      flushChapterStore();
      flushStudyProgress();
      flushChapterProgress();
    });
    window.addEventListener('beforeunload', () => {
      flushChapterStore();
      flushStudyProgress();
      flushChapterProgress();
    });
  }

  let deferredInstallPrompt = null;

  function isStandalonePwa() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    } catch (_) {
      return false;
    }
  }

  function appendPwaInstallCard(bottom) {
    if (!bottom || IS_FILE || isStandalonePwa()) return;
    const prev = $('pwa-install-card');
    if (prev) prev.remove();
    const card = document.createElement('div');
    card.id = 'pwa-install-card';
    card.className = 'glass-card guest-cta-card hub-bottom-card';
    card.style.marginTop = '12px';
    card.setAttribute('data-scroll-fx', '1');
    card.innerHTML =
      '<div>' +
        '<div class="card-title">Aplicație pe ecran (fără bară de browser)</div>' +
        '<div class="muted-text-sm" id="pwa-install-desc">Instalează Platforma Grile direct pe telefon sau PC pentru ecran complet și acces rapid offline.</div>' +
      '</div>' +
      '<button type="button" class="ios-btn ios-btn-secondary ios-btn-sm" id="btn-install-pwa">Instalează aplicația</button>';
    bottom.appendChild(card);

    const installBtn = $('btn-install-pwa');
    installBtn.addEventListener('click', async () => {
      triggerFeedback('tap');
      if (deferredInstallPrompt) {
        try {
          deferredInstallPrompt.prompt();
          const res = await deferredInstallPrompt.userChoice;
          deferredInstallPrompt = null;
          if (res && res.outcome === 'accepted') {
            card.remove();
          }
        } catch (_) {
          openInstallHelpModal(installBtn);
        }
        return;
      }
      openInstallHelpModal(installBtn);
    });
  }

  function initPwaSupport() {
    if (IS_FILE) return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      const bottom = $('hub-bottom');
      if (bottom && !$('pwa-install-card')) appendPwaInstallCard(bottom);
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      const card = $('pwa-install-card');
      if (card) card.remove();
    });
  }

  applyTheme(document.documentElement.classList.contains('dark'));
  document.body.classList.toggle('mobile-perf', IS_TOUCH_MOBILE);
  initLiquidLensSvgMaps();
  applyLiquidFx((() => { try { return localStorage.getItem(LIQUID_FX_KEY) !== '0'; } catch (_) { return true; } })(), false);
  document.body.classList.toggle('hub-fixed-mode', appState.view === 'hub');
  initLiquidLight();
  bindEvents();
  syncPrefsUI();
  initSegmentedDrag();
  initPwaSupport();
  renderHub();
  initSession();
})();
