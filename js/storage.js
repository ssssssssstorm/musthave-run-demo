// Persistent player state, daily lives w/ 24h reset, VIP whitelist, debug params & mock leaderboard
window.MH_STORAGE = (function () {
  const STORAGE_KEY = 'musthave_run_v1';
  const DEFAULT_MAX_LIVES = 10;
  const VIP_MAX_LIVES = 100;
  const RESET_MS = 12 * 60 * 60 * 1000;

  // Telegram usernames (no '@'), compared case-insensitively to initDataUnsafe.user.username
  const VIP_USERNAMES = ['pnkmnmr', 'musthave_pinkman', 'ttvwraithh', 'andreisibiriakov', 've1er8'];

  // localStorage throws in some private modes, Desktop iframes and blocked-storage WebViews
  const memoryStore = {};
  let store = null;
  function getStore() {
    if (store) return store;
    try {
      const k = STORAGE_KEY + '_probe';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      store = window.localStorage;
    } catch (e) {
      store = {
        getItem: function (key) { return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null; },
        setItem: function (key, val) { memoryStore[key] = String(val); },
        removeItem: function (key) { delete memoryStore[key]; },
      };
    }
    return store;
  }


  const MOCK_PLAYERS = [
    { id: 'u1', name: '@vibe_corgi', score: 38 },
    { id: 'u2', name: 'Алина_MH', score: 31 },
    { id: 'u3', name: '@darkside_pro', score: 26 },
    { id: 'u4', name: 'Димон', score: 22 },
    { id: 'u5', name: 'MangoQueen', score: 18 },
    { id: 'u6', name: '@kalyan_master', score: 15 },
    { id: 'u7', name: 'Кирилл', score: 11 },
    { id: 'u8', name: 'Peach_8bit', score: 8 },
    { id: 'u9', name: 'Лёха', score: 5 },
  ];

  function normalizeUsername(raw) {
    return String(raw || '').trim().replace(/^@+/, '').toLowerCase();
  }

  function resolveUsername() {
    const params = new URLSearchParams(window.location.search);
    if (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) && params.has('tguser')) {
      return normalizeUsername(params.get('tguser'));
    }
    try {
      const u = window.MH_TG && MH_TG.getUser && MH_TG.getUser();
      if (u && u.username) return normalizeUsername(u.username);
    } catch (_) {}
    return '';
  }

  function isVip(username) {
    const name = normalizeUsername(username || resolveUsername());
    return VIP_USERNAMES.indexOf(name) !== -1;
  }

  function getMaxLives(username) {
    return isVip(username) ? VIP_MAX_LIVES : DEFAULT_MAX_LIVES;
  }

  function defaultState(maxLives) {
    const cap = maxLives || DEFAULT_MAX_LIVES;
    return {
      lives: cap,
      maxLives: cap,
      depletedAt: null,
      bestScore: 0,
      subscribed: false,
      santaHat: true,
      activeSkin: 'cap',
      unlockedSkins: ['default', 'cap'],
      startShields: 0,
      x2Active: false,
      x2Until: null,
      vipUntil: null,
      sound: true,
      music: true,
      gamesPlayed: 0,
      resetEpoch: 0,
      livesResetAt: '',
    };
  }

  function applyVipUpgrade(state, newMax) {
    const oldMax = state.maxLives || DEFAULT_MAX_LIVES;
    if (newMax <= oldMax) {
      state.maxLives = newMax;
      return state;
    }
    // Preserve attempts already used today: remaining = newMax - used
    const used = state.lives <= 0
      ? oldMax
      : Math.max(0, oldMax - state.lives);
    state.lives = Math.max(0, newMax - used);
    state.maxLives = newMax;
    if (state.lives > 0) {
      state.depletedAt = null;
    }
    return state;
  }

  // VIP was taken away: shrink the cap back and keep the attempts already used today (mirror of applyVipUpgrade)
  function applyVipDowngrade(state, newMax) {
    const oldMax = state.maxLives || DEFAULT_MAX_LIVES;
    if (newMax >= oldMax) return state;
    if (state.lives > oldMax) {
      state.lives = Math.max(0, state.lives - (oldMax - newMax));
    } else {
      const used = state.lives <= 0 ? oldMax : Math.max(0, oldMax - state.lives);
      state.lives = Math.max(0, newMax - used);
    }
    state.maxLives = newMax;
    if (state.lives <= 0) {
      state.lives = 0;
      if (!state.depletedAt) state.depletedAt = Date.now();
    }
    return state;
  }

  // Each Telegram account on a device gets its own save (lives, record). The old shared save
  // is handed to the first account that opens the game after the update.
  let activeKey = STORAGE_KEY;
  function userId() {
    try {
      const u = window.MH_TG && MH_TG.getUser && MH_TG.getUser();
      if (u && u.isTelegram && u.id) return String(u.id);
    } catch (_) {}
    return '';
  }
  function readSave() {
    const id = userId();
    if (!id) { activeKey = STORAGE_KEY; return getStore().getItem(STORAGE_KEY); }
    activeKey = STORAGE_KEY + '_u' + id;
    const own = getStore().getItem(activeKey);
    if (own) return own;
    const legacy = getStore().getItem(STORAGE_KEY);
    if (!legacy) return null;
    try {
      const o = JSON.parse(legacy);
      if (o && o.owner && String(o.owner) !== id) return null;
      o.owner = id;
      getStore().setItem(STORAGE_KEY, JSON.stringify(o));
      return JSON.stringify(o);
    } catch (_) { return null; }
  }

  function load() {
    const params = new URLSearchParams(window.location.search);
    const dbg = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);
    if (dbg && params.get('reset') === '1') {
      try { readSave(); getStore().removeItem(activeKey); getStore().removeItem(STORAGE_KEY); } catch (e) {}
    }

    const username = resolveUsername();
    const maxLives = getMaxLives(username);
    let state = defaultState(maxLives);
    try {
      const raw = readSave();
      if (raw) {
        state = Object.assign(defaultState(DEFAULT_MAX_LIVES), JSON.parse(raw));
      }
    } catch (_) {}

    // Missing keys must stay ON. Never treat a legacy/partial save as muted.
    if (typeof state.sound !== 'boolean') state.sound = true;
    if (typeof state.music !== 'boolean') state.music = true;

    // Sync legacy santaHat with activeSkin
    if (!state.activeSkin) state.activeSkin = state.santaHat ? 'cap' : 'default';
    if (!Array.isArray(state.unlockedSkins) || !state.unlockedSkins.length) state.unlockedSkins = ['default', 'cap'];
    // Lives refill every 12 hours (00:00 and 12:00 Moscow time).
    if (state.lives <= 0 && (!state.depletedAt || state.depletedAt < mskWindowStartMs())) {
      state.lives = maxLives;
      state.depletedAt = null;
      state.maxLives = maxLives;
    }

    // If a VIP already burned some/all of their previous 5-life cap today, top up immediately
    // (Never shrink here: a cap raised by the server session, e.g. mass VIP, is kept until the server says otherwise.)
    if (maxLives > (state.maxLives || DEFAULT_MAX_LIVES)) applyVipUpgrade(state, maxLives);

    // Debug overrides for quick QA
    if (dbg && params.has('lives')) {
      const l = parseInt(params.get('lives'), 10);
      if (!Number.isNaN(l)) {
        state.lives = Math.max(0, Math.min(maxLives, l));
        state.depletedAt = state.lives === 0 ? (state.depletedAt || Date.now()) : null;
      }
    }
    if (dbg && params.get('sub') === '1') {
      state.subscribed = true;
    }

    save(state);
    return state;
  }

  function save(state) {
    try {
      getStore().setItem(activeKey, JSON.stringify(state));
    } catch (_) {}
  }

  function spendLife(state) {
    state.lives = Math.max(0, state.lives - 1);
    if (state.lives === 0 && !state.depletedAt) {
      state.depletedAt = Date.now();
    }
    save(state);
  }

  // Bonus lives from score milestones; may exceed the daily cap. Cleared only when
  // lives later drop to 0 and the 24h reset fires (lives return to the daily cap).
  function grantLife(state, n) {
    const add = Math.max(0, Math.floor(n || 1));
    if (!add) return state;
    state.lives = (state.lives || 0) + add;
    if (state.lives > 0) state.depletedAt = null;
    save(state);
    return state;
  }

  function applyServerLivesReset(state, payload, maxLives) {
    const epoch = payload && payload.resetEpoch != null ? parseInt(payload.resetEpoch, 10) : 0;
    const at = (payload && payload.livesResetAt) || '';
    const prevEpoch = state.resetEpoch || 0;
    const prevAt = state.livesResetAt || '';
    const epochBump = epoch && epoch > prevEpoch;
    const atBump = at && at > prevAt;
    if (epochBump || atBump) {
      const cap = maxLives || state.maxLives || DEFAULT_MAX_LIVES;
      // Refill to the full cap, but never take away bonus lives above it.
      state.lives = Math.max(cap, state.lives || 0);
      state.depletedAt = null;
      state.maxLives = cap;
      state.resetEpoch = epoch || prevEpoch;
      state.livesResetAt = at || prevAt;
      save(state);
      return true;
    }
    if (epoch && !state.resetEpoch) {
      state.resetEpoch = epoch;
      save(state);
    }
    return false;
  }

  // Start of the current 12-hour Moscow window (00:00 or 12:00 MSK, UTC+3, no DST), as epoch ms.
  function mskWindowStartMs(now) {
    const t = (now || Date.now()) + 3 * 3600 * 1000;
    return Math.floor(t / RESET_MS) * RESET_MS - 3 * 3600 * 1000;
  }

  // Milliseconds until the next 12-hour Moscow refill (00:00 or 12:00 MSK).
  function getRemainingResetMs(state) {
    if (state.lives > 0) return 0;
    if (state.freeAt) {
      const f = Date.parse(state.freeAt);
      if (Number.isFinite(f) && f > Date.now()) return Math.max(0, f - Date.now());
    }
    return Math.max(0, mskWindowStartMs() + RESET_MS - Date.now());
  }

  function getLeaderboard(state, user) {
    const list = MOCK_PLAYERS.map(function (p) { return Object.assign({}, p, { isMe: false }); });
    list.push({
      id: user.id,
      name: user.name,
      score: state.bestScore,
      isMe: true,
    });
    list.sort((a, b) => b.score - a.score || (a.isMe ? -1 : 1));
    return list;
  }

  return {
    MAX_LIVES: DEFAULT_MAX_LIVES,
    DEFAULT_MAX_LIVES,
    VIP_MAX_LIVES,
    VIP_USERNAMES,
    normalizeUsername,
    isVip,
    getMaxLives,
    applyVipUpgrade,
    applyVipDowngrade,
    load,
    save,
    spendLife,
    grantLife,
    applyServerLivesReset,
    getRemainingResetMs,
    getLeaderboard,
  };
})();
