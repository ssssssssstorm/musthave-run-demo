// Telegram WebApp SDK wrapper + fullscreen / safe-area handling + backend stubs
// Private link between telegram.js and game.js (score submit / run start are not on window.MH_TG).
let mhLink = null;
window.MH_TG = (function () {
  // The SDK is loaded async and may arrive after this file (slow telegram.org): resolve it lazily.
  let tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  function refreshTg() {
    if (!tg && window.Telegram && window.Telegram.WebApp) tg = window.Telegram.WebApp;
    return tg;
  }

  // Launch params straight from the URL hash (saved before anything could change it).
  // Used when the SDK is missing or not ready yet, so the player still gets an account.
  const HASH_PARAMS = (function () {
    try {
      const raw = String(window.__MH_HASH || window.location.hash || '').replace(/^#/, '');
      return new URLSearchParams(raw);
    } catch (_) { return new URLSearchParams(''); }
  })();
  function hashInitData() {
    try { return HASH_PARAMS.get('tgWebAppData') || ''; } catch (_) { return ''; }
  }
  function hashUser() {
    try {
      const d = new URLSearchParams(hashInitData());
      const u = JSON.parse(d.get('user') || 'null');
      return u && u.id ? u : null;
    } catch (_) { return null; }
  }
  function platform() {
    try {
      const t = refreshTg();
      if (t && t.platform && t.platform !== 'unknown') return String(t.platform);
    } catch (_) {}
    return String(HASH_PARAMS.get('tgWebAppPlatform') || 'unknown');
  }
  function isDesktop() {
    return /^(tdesktop|macos|weba|webk|web|unigram)$/i.test(platform());
  }

  // Online leaderboard API. `?api=<url>` overrides the list for local testing.
  // Try a RU-reachable proxy first (Netlify, once imported — see README), then Render.
  const IS_PREVIEW_HOST = /musthave-run-ny-preview/.test(window.location.pathname) || /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
  const PROD_API = 'https://br-crimson-fog-bharpzub-api.compute.c-10.eu-central-1.aws.neon.tech';
  const STAGING_API = 'https://br-restless-snow-bhp63vjs-api.compute.c-10.eu-central-1.aws.neon.tech';
  const DEFAULT_API = IS_PREVIEW_HOST ? STAGING_API : PROD_API;
  const API_BASES = IS_PREVIEW_HOST
    ? [STAGING_API]
    : ['https://musthave-run-api.netlify.app', PROD_API];
  const urlParams = new URLSearchParams(window.location.search);
  const apiParam = urlParams.get('api');
  const PREVIEW_MODE = IS_PREVIEW_HOST && (urlParams.get('preview') === '1' || window.MH_PREVIEW_MODE === true);
  let previewDate = urlParams.get('date') || (PREVIEW_MODE ? '2026-12-30' : '');
  function isPreviewMode() { return PREVIEW_MODE; }
  function getPreviewDate() { return previewDate; }
  function setPreviewDate(d) { previewDate = String(d || ''); }
  function isKnownOrigin(origin) {
    if (!origin) return false;
    if (origin === 'https://musthave-run.onrender.com') return true;
    if (origin === 'https://ssssssssstorm.github.io') return true;
    try {
      const host = new URL(origin).hostname;
      if (host === 'netlify.app' || host.slice(-12) === '.netlify.app') return true;
    } catch (_) {}
    return false;
  }
  function resolveApiBases() {
    if (window.MH_STAGING_API) return [String(window.MH_STAGING_API).replace(/\/+$/, '')];
    if (apiParam && (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || PREVIEW_MODE) && /^https?:\/\//.test(apiParam)) return [apiParam.replace(/\/+$/, '')];
    try {
      if (isKnownOrigin(window.location.origin)) {
        const bases = [];
        for (let i = 0; i < API_BASES.length; i++) {
          const b = String(API_BASES[i] || '').replace(/\/+$/, '');
          if (b && bases.indexOf(b) === -1) bases.push(b);
        }
        return bases;
      }
    } catch (_) {}
    return []; // local / unknown origin: skip, so the console isn't filled with CORS errors
  }
  const CONFIG = {
    channelUsername: 'musthavetobacco',
    channelUrl: 'https://t.me/musthavetobacco',
    botUsername: 'musthave_run_bot',
    subscriptionApi: null,
    apiBases: resolveApiBases(),
    apiBaseUrl: resolveApiBases()[0] || null,
  };
  const PENDING_KEY = 'mh_pending_scores_v1';

  function tgAtLeast(ver) {
    try {
      if (!refreshTg() || typeof tg.isVersionAtLeast !== 'function') return false;
      return !!tg.isVersionAtLeast(ver);
    } catch (e) {
      return false;
    }
  }

  function applySafeAreaVars() {
    const root = document.documentElement;
    if (!refreshTg()) return;
    let sa = { top: 0, bottom: 0, left: 0, right: 0 };
    let ca = { top: 0, bottom: 0, left: 0, right: 0 };
    try { if (tg.safeAreaInset) sa = tg.safeAreaInset; } catch (e) {}
    try { if (tg.contentSafeAreaInset) ca = tg.contentSafeAreaInset; } catch (e) {}
    const topTotal = (sa.top || 0) + (ca.top || 0);
    const bottomTotal = (sa.bottom || 0) + (ca.bottom || 0);
    root.style.setProperty('--tg-safe-area-inset-top', `${sa.top || 0}px`);
    root.style.setProperty('--tg-safe-area-inset-bottom', `${sa.bottom || 0}px`);
    root.style.setProperty('--tg-safe-area-inset-left', `${sa.left || 0}px`);
    root.style.setProperty('--tg-safe-area-inset-right', `${sa.right || 0}px`);
    root.style.setProperty('--tg-content-safe-area-inset-top', `${ca.top || 0}px`);
    root.style.setProperty('--tg-content-safe-area-inset-bottom', `${ca.bottom || 0}px`);
    root.style.setProperty('--tg-safe-top-total', `${topTotal}px`);
    root.style.setProperty('--tg-safe-bottom-total', `${bottomTotal}px`);
  }

  function tryFullscreen() {
    if (!refreshTg()) return;
    try {
      if (typeof tg.expand === 'function') tg.expand();
      // Desktop clients (macOS, Windows, web) do not need fullscreen, and on macOS it can leave the window blank.
      if (isDesktop()) return;
      const canFs = typeof tg.requestFullscreen === 'function' && tgAtLeast('8.0');
      if (canFs && !tg.isFullscreen) {
        tg.requestFullscreen();
      }
    } catch (_) {}
  }

  function notifyViewport() {
    applySafeAreaVars();
    window.dispatchEvent(new Event('mh-viewport'));
  }

  function setChromeTheme(kind) {
    if (!refreshTg()) return;
    try {
      const col = kind === 'sunset' ? '#2A154B' : '#120624';
      if (typeof tg.setHeaderColor === 'function' && tgAtLeast('6.1')) tg.setHeaderColor(col);
      if (typeof tg.setBackgroundColor === 'function' && tgAtLeast('6.1')) tg.setBackgroundColor(col);
    } catch (_) {}
  }

  // Reserve a life on the server before a run starts. Resolves { ok, allowed } or { ok:false } on network failure.
  async function startRun(clientRunId) {
    if (!getInitData()) return { ok: false, error: 'not_telegram', demo: true };
    try {
      return await postInit('/api/run/start', { clientRunId: clientRunId }, 6000);
    } catch (_) {
      return { ok: false, error: 'network' };
    }
  }

  let inited = false;
  function init() {
    if (!inited) {
      warmUp();
      setTimeout(() => { flushPending().catch(() => {}); }, 2500);
      try {
        window.addEventListener('online', function () { flushPending().catch(() => {}); });
        document.addEventListener('visibilitychange', function () { if (!document.hidden) flushPending().catch(() => {}); });
        setInterval(function () { if (!document.hidden) flushPending().catch(() => {}); }, 60000);
      } catch (_) {}
    }
    if (!refreshTg()) {
      // SDK not here yet: finish the setup as soon as it loads.
      window.__MH_SDK_LOADED = function () { try { init(); } catch (_) {} };
      inited = true;
      return;
    }
    if (inited === 'tg') return;
    inited = 'tg';
    try {
      if (typeof tg.ready === 'function') tg.ready();
      tryFullscreen();
      if (typeof tg.disableVerticalSwipes === 'function' && tgAtLeast('7.7')) {
        tg.disableVerticalSwipes();
      }
      setChromeTheme('night');
      applySafeAreaVars();

      if (typeof tg.onEvent === 'function') {
        const ev = function (name) {
          try { tg.onEvent(name, notifyViewport); } catch (e) {}
        };
        ev('viewportChanged');
        ev('fullscreenChanged');
        ev('safeAreaChanged');
        ev('contentSafeAreaChanged');
      }

      // Some mobile Telegram clients only allow fullscreen after a user gesture
      const onFirstTap = function () {
        tryFullscreen();
        window.removeEventListener('pointerdown', onFirstTap, true);
        window.removeEventListener('touchstart', onFirstTap, true);
      };
      window.addEventListener('pointerdown', onFirstTap, true);
      window.addEventListener('touchstart', onFirstTap, true);
    } catch (_) {}
  }

  function haptic(type = 'light') {
    if (!refreshTg() || !tg.HapticFeedback || isDesktop()) return;
    try {
      if (type === 'error' || type === 'success' || type === 'warning') {
        tg.HapticFeedback.notificationOccurred(type);
      } else {
        tg.HapticFeedback.impactOccurred(type);
      }
    } catch (_) {}
  }

  function getInitData() {
    if (PREVIEW_MODE) {
      const real = (refreshTg() && tg.initData) || hashInitData();
      if (real) return real;
      return 'preview:999000001';
    }
    const app = refreshTg();
    try {
      if (app && typeof app.initData === 'string' && app.initData.length > 20) return app.initData;
    } catch (_) {}
    const h = hashInitData();
    return h && h.length > 20 ? h : '';
  }

  function isTelegram() {
    return !!getInitData();
  }

  function fetchOne(base, path, opts, timeoutMs) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(function () { ctl.abort(); }, timeoutMs) : 0;
    const raced = ctl
      ? fetch(base + path, Object.assign({}, opts, { signal: ctl.signal }))
      : Promise.race([
          fetch(base + path, opts),
          new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, timeoutMs); })
        ]);
    return Promise.resolve(raced).then(function (res) {
      return res.json().then(function (data) {
        return { status: res.status, data: data || {}, base: base };
      }).catch(function () {
        return { status: res.status, data: {}, base: base };
      });
    }).then(function (out) {
      if (timer) clearTimeout(timer);
      return out;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  async function apiFetch(path, opts, timeoutMs) {
    if (PREVIEW_MODE && previewDate) {
      opts = Object.assign({}, opts || {});
      opts.headers = Object.assign({}, opts.headers || {}, { 'X-Preview-Date': previewDate });
    }
    opts = opts || {};
    const bases = CONFIG.apiBases && CONFIG.apiBases.length ? CONFIG.apiBases : (CONFIG.apiBaseUrl ? [CONFIG.apiBaseUrl] : []);
    if (!bases.length) throw new Error('no_api');
    let last = null;
    for (let i = 0; i < bases.length; i++) {
      const many = bases.length > 1;
      const ms = timeoutMs != null ? timeoutMs : (many && i < bases.length - 1 ? 8000 : 25000);
      try {
        const res = await fetchOne(bases[i], path, opts, ms);
        CONFIG.apiBaseUrl = bases[i];
        if (res.status >= 500 && i < bases.length - 1) { last = res; continue; }
        return res;
      } catch (e) {
        last = e;
      }
    }
    if (last && typeof last.status === 'number') return last;
    throw last || new Error('no_api');
  }

  // Free Render services sleep when idle: wake the API as soon as the app opens
  function warmUp() {
    if (!CONFIG.apiBases || !CONFIG.apiBases.length) return;
    // Hit every candidate so a sleeping origin can wake while the proxy answers.
    for (let i = 0; i < CONFIG.apiBases.length; i++) {
      fetchOne(CONFIG.apiBases[i], '/api/health', {}, 60000).catch(function () {});
    }
  }

  // Results that could not be saved are kept here and resent (with fresh launch data) later.
  function readPending() {
    try {
      const list = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]') || [];
      const cut = Date.now() - 30 * 24 * 3600 * 1000;
      return list.filter(function (it) { return it && it.clientRunId && (!it.t || it.t > cut); });
    } catch (_) { return []; }
  }
  function writePending(list) {
    try { localStorage.setItem(PENDING_KEY, JSON.stringify(list.slice(-100))); } catch (_) {}
  }
  function addPending(item) {
    const list = readPending().filter(function (it) { return it.clientRunId !== item.clientRunId; });
    list.push(item);
    writePending(list);
  }
  function removePending(id) {
    writePending(readPending().filter(function (it) { return it.clientRunId !== id; }));
  }

  async function postScore(item) {
    const initData = getInitData();
    if (!initData) throw new Error('not_telegram');
    // Never store launch data with a queued result: always send the current one (old data expires).
    const body = { initData: initData, score: item.score, runStats: item.runStats || {}, clientRunId: item.clientRunId };
    return apiFetch('/api/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }, 20000);
  }

  // Final answers: the server stored the run (accepted or not) or refused it for good.
  function isFinal(r) {
    if (!r) return false;
    if (r.status === 200) return true;
    if (r.status === 400 || r.status === 413) return true;
    if (r.status === 403 && r.data && r.data.error === 'banned') return true;
    // Old responses: a daily cap refusal is final for this client, the server keeps the run in held_scores.
    if (r.status === 429 && r.data && r.data.error === 'daily_cap') return true;
    return false;
  }

  let flushing = false;
  async function flushPending() {
    if (flushing) return;
    const list = readPending();
    if (!list.length || !getInitData()) return;
    flushing = true;
    try {
      for (const item of list) {
        try {
          const r = await postScore(item);
          if (isFinal(r)) removePending(item.clientRunId);
        } catch (_) {}
        await new Promise(function (res) { setTimeout(res, 2700); });
      }
    } finally {
      flushing = false;
    }
  }

  let lastSubmit = Promise.resolve(null);
  function submitScore(score, runStats, clientRunId) {
    if (!getInitData()) {
      lastSubmit = Promise.resolve({ ok: false, offline: true, error: 'not_telegram' });
      return lastSubmit;
    }
    const item = { score: score, runStats: runStats || {}, clientRunId: clientRunId, t: Date.now() };
    // Keep it in the queue until the server confirms, so closing the app mid-send loses nothing.
    addPending(item);
    lastSubmit = (async () => {
      const waits = [0, 2000, 5000, 10000, 20000, 40000];
      let last = null;
      for (let i = 0; i < waits.length; i++) {
        if (waits[i]) await new Promise(function (res) { setTimeout(res, waits[i]); });
        try {
          const r = await postScore(item);
          last = r;
          if (isFinal(r)) {
            removePending(clientRunId);
            if (r.status === 200) flushPending().catch(() => {});
            return Object.assign({ status: r.status }, r.data);
          }
        } catch (e) {
          last = null;
        }
      }
      return Object.assign({ ok: false, offline: true, queued: true, error: 'network' }, last ? { status: last.status } : {});
    })();
    return lastSubmit;
  }

  async function fetchLeaderboard(limit, mode) {
    await Promise.race([lastSubmit.catch(() => null), new Promise(r => setTimeout(r, 6000))]);
    const initData = getInitData();
    const headers = initData ? { 'X-Telegram-Init-Data': initData } : {};
    const selectedMode = mode === 'total' ? 'total' : 'best';
    const n = Math.max(1, Math.min(50, parseInt(limit, 10) || 50));
    const r = await apiFetch('/api/leaderboard?limit=' + n + '&mode=' + selectedMode, { headers });
    if (r.status !== 200 || !r.data.ok) throw new Error('leaderboard_' + r.status);
    // Never display best-run scores under the total tab.
    if (selectedMode === 'total' && r.data.mode !== 'total') throw new Error('leaderboard_mode_mismatch');
    return r.data;
  }

  function getWebApp() {
    return refreshTg() || null;
  }

  function getUser() {
    const app = getWebApp();
    let u = null;
    try { u = app && app.initDataUnsafe && app.initDataUnsafe.user ? app.initDataUnsafe.user : null; } catch (_) {}
    if (!u) u = hashUser();
    if (u) {
      return {
        id: String(u.id),
        name: u.first_name || u.username || 'Игрок',
        username: u.username || null,
        isTelegram: true,
      };
    }
    return {
      id: 'demo-player',
      name: 'Ты (Гость)',
      username: null,
      isTelegram: false,
    };
  }

  function openTelegramLink(url) {
    const app = getWebApp();
    if (app && typeof app.openTelegramLink === 'function') {
      try { app.openTelegramLink(url); return true; } catch (_) {}
    }
    if (app && typeof app.openLink === 'function') {
      try { app.openLink(url); return true; } catch (_) {}
    }
    try { window.open(url, '_blank', 'noopener'); return true; } catch (_) { return false; }
  }

  function openChannel() {
    openTelegramLink(CONFIG.channelUrl);
  }

  function getStartParam() {
    try {
      const app = getWebApp();
      if (app && app.initDataUnsafe && app.initDataUnsafe.start_param) {
        return String(app.initDataUnsafe.start_param);
      }
    } catch (_) {}
    try {
      const sp = new URLSearchParams(hashInitData()).get('start_param') || HASH_PARAMS.get('tgWebAppStartParam');
      if (sp) return String(sp);
    } catch (_) {}
    try {
      const q = new URLSearchParams(window.location.search);
      return q.get('tgWebAppStartParam') || q.get('startapp') || q.get('start') || '';
    } catch (_) { return ''; }
  }

  function setBotUsername(name) {
    const n = String(name || '').trim().replace(/^@+/, '');
    if (n) CONFIG.botUsername = n;
    return CONFIG.botUsername;
  }

  // The server knows whether the bot has a Main Mini App and sends the right link; this is the fallback.
  let serverRefLink = '';
  function setReferralLink(link) {
    if (typeof link === 'string' && /^https:\/\/t\.me\//.test(link)) serverRefLink = link;
  }
  function referralLink(userId) {
    const id = userId || (getUser() && getUser().id);
    if (!id || id === 'demo-player') return '';
    if (serverRefLink) return serverRefLink;
    return 'https://t.me/' + CONFIG.botUsername + '?start=ref_' + id;
  }

  function shareReferral(userId) {
    const link = referralLink(userId);
    if (!link) return false;
    const text = 'Сыграй в MUSTHAVE RUN! Собери фрукты с Коржиком и помоги ему с новым ароматом!';
    const share = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(text);
    return openTelegramLink(share);
  }

  const SUB_CACHE_KEY = 'mh_sub_ok_v1';
  function readSubCache() {
    try {
      const raw = sessionStorage.getItem(SUB_CACHE_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      if (o && o.t && Date.now() - o.t < 10 * 60 * 1000) return o;
    } catch (_) {}
    return null;
  }
  function writeSubCache(data) {
    try { sessionStorage.setItem(SUB_CACHE_KEY, JSON.stringify({ t: Date.now(), data: data })); } catch (_) {}
  }

  async function postInit(path, extra, timeoutMs) {
    const initData = getInitData();
    if (!initData) return { ok: false, error: 'not_telegram', demo: true };
    const body = Object.assign({ initData: initData, startParam: getStartParam() }, extra || {});
    const r = await apiFetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }, timeoutMs);
    return Object.assign({ status: r.status }, r.data);
  }

  async function openSession() {
    const r = await postInit('/api/session', {}, 20000);
    if (r && r.ok && r.gate && r.gate.subscribed) writeSubCache({ subscribed: true });
    return r;
  }

  async function checkSubscription() {
    const cached = readSubCache();
    if (cached && cached.data && cached.data.subscribed) {
      return Object.assign({ cached: true }, cached.data);
    }
    if (!getInitData()) {
      return { subscribed: true, required: false, open: true, demo: true };
    }
    try {
      const r = await postInit('/api/sub/check', {}, 20000);
      if (r && r.ok && r.subscribed) writeSubCache(r);
      return r;
    } catch (_) {
      return { ok: false, subscribed: false, required: false, open: true, error: 'network' };
    }
  }

  try {
    window.addEventListener('mh:link', function (ev) {
      const d = ev && ev.detail;
      if (mhLink || !d || typeof d !== 'function') return;
      mhLink = true;
      d({ submitScore: submitScore, startRun: startRun });
    });
  } catch (_) {}
  async function fetchAdvent() {
    const initData = getInitData();
    if (!initData) return { ok: false, error: 'not_telegram' };
    const r = await apiFetch('/api/advent', { method: 'GET', headers: { 'X-Telegram-Init-Data': initData } }, 18000);
    return r.data;
  }

  async function claimAdvent(date) {
    return await postInit('/api/advent/claim', { date: date }, 18000);
  }

  async function setSkin(skin) {
    return await postInit('/api/skin', { skin: skin }, 18000);
  }

  async function previewAction(action) {
    if (!PREVIEW_MODE) return { ok: false, error: 'not_preview' };
    const path = action === 'reset' ? '/api/advent/reset'
               : action === 'unlock-skins' ? '/api/preview/unlock-skins'
               : '/api/preview/add-lives';
    return await postInit(path, {}, 18000);
  }

  return {
    CONFIG,
    isPreviewMode,
    getPreviewDate,
    setPreviewDate,
    fetchAdvent,
    claimAdvent,
    setSkin,
    previewAction,
    init,
    setChromeTheme,
    haptic,
    getUser,
    openChannel,
    openTelegramLink,
    getStartParam,
    referralLink,
    setReferralLink,
    setBotUsername,
    shareReferral,
    openSession,
    checkSubscription,
    fetchLeaderboard,
    flushPending,
    warmUp,
    isTelegram,
        isDesktop,
    platform,
    pendingCount: function () { return readPending().length; },
  };
})();

