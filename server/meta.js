// Shared constants, settings, VIP/admin lookups, season, schema extras.
'use strict';

const SEED_VIPS = ['pnkmnmr', 'musthave_pinkman', 'ttvwraithh', 'andreisibiriakov', 've1er8'];
const ADMIN_USERNAMES = ['ttvwraithh', 'pnkmnmr', 'pnkmnmrp', 'musthave_pinkman'];
const DEFAULT_LIVES = 10;
const VIP_LIVES = 100;
const REFILL_HOURS = 12;
const REF_DAILY_CAP = 100; // referral lives per inviter per day (10 friends x 10 lives)
const REF_REWARD = 10; // lives per qualified invited friend
const SUB_CACHE_MS = 10 * 60 * 1000;
const CHANNEL = {
  username: 'musthavetobacco',
  url: 'https://t.me/musthavetobacco',
  chatId: '@musthavetobacco',
};
const BOT_USERNAME = 'musthave_run_bot'; // fallback if getMe is unavailable

const NY_SKINS = ['santa', 'reindeer', 'tree', 'snowman', 'sweater'];
const VALID_SKINS = ['default', 'cap', 'santa', 'reindeer', 'tree', 'snowman', 'sweater', 'dino'];

const SCHEMA_EXTRA = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO settings (key, value) VALUES ('gate_enabled', 'true') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('current_season', '1') ON CONFLICT (key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('reset_epoch', '0') ON CONFLICT (key) DO NOTHING;
ALTER TABLE players ADD COLUMN IF NOT EXISTS lives_reset_at TIMESTAMPTZ;
ALTER TABLE players ADD COLUMN IF NOT EXISTS active_skin TEXT NOT NULL DEFAULT 'cap';
ALTER TABLE players ADD COLUMN IF NOT EXISTS unlocked_skins TEXT[] NOT NULL DEFAULT ARRAY['default','cap'];
ALTER TABLE players ADD COLUMN IF NOT EXISTS start_shields INT NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS vip_until TIMESTAMPTZ;
ALTER TABLE players ADD COLUMN IF NOT EXISTS x2_until TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS vip_usernames (
  username TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO vip_usernames (username) VALUES
  ('pnkmnmr'), ('musthave_pinkman'), ('ttvwraithh'), ('andreisibiriakov'), ('ve1er8')
  ON CONFLICT (username) DO NOTHING;
ALTER TABLE players ADD COLUMN IF NOT EXISTS banned BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE players ADD COLUMN IF NOT EXISTS sub_status TEXT;
ALTER TABLE players ADD COLUMN IF NOT EXISTS sub_checked_at TIMESTAMPTZ;
ALTER TABLE players ADD COLUMN IF NOT EXISTS invited_by BIGINT;
ALTER TABLE seasons ADD COLUMN IF NOT EXISTS note TEXT;
CREATE TABLE IF NOT EXISTS referrals (
  invitee_tg_id BIGINT PRIMARY KEY REFERENCES players(tg_id) ON DELETE CASCADE,
  inviter_tg_id BIGINT NOT NULL REFERENCES players(tg_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  qualified BOOLEAN NOT NULL DEFAULT false,
  qualified_at TIMESTAMPTZ,
  CONSTRAINT referrals_no_self CHECK (invitee_tg_id <> inviter_tg_id)
);
CREATE INDEX IF NOT EXISTS referrals_inviter ON referrals (inviter_tg_id);
CREATE TABLE IF NOT EXISTS life_grants (
  id BIGSERIAL PRIMARY KEY,
  tg_id BIGINT NOT NULL REFERENCES players(tg_id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  amount INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  claimed_at TIMESTAMPTZ,
  meta JSONB
);
CREATE INDEX IF NOT EXISTS life_grants_user ON life_grants (tg_id, created_at DESC);
CREATE TABLE IF NOT EXISTS advent_claims (
  tg_id BIGINT NOT NULL REFERENCES players(tg_id) ON DELETE CASCADE,
  day_date TEXT NOT NULL,
  reward_type TEXT NOT NULL,
  reward_detail JSONB,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tg_id, day_date)
);
CREATE TABLE IF NOT EXISTS score_grants (
  id BIGSERIAL PRIMARY KEY,
  season_id INT NOT NULL,
  tg_id BIGINT NOT NULL REFERENCES players(tg_id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  amount INT NOT NULL,
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS score_grants_season_user ON score_grants (season_id, tg_id);
CREATE TABLE IF NOT EXISTS bot_users (
  tg_id BIGINT PRIMARY KEY,
  chat_id BIGINT NOT NULL,
  username TEXT,
  first_name TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_start_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  start_payload TEXT
);
CREATE TABLE IF NOT EXISTS admin_audit (
  id BIGSERIAL PRIMARY KEY,
  actor TEXT,
  action TEXT,
  detail JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_audit_created ON admin_audit (created_at DESC);
CREATE TABLE IF NOT EXISTS score_attempts (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  tg_id BIGINT,
  status INT,
  error TEXT,
  score INT,
  run_time_ms INT,
  client_run_id TEXT,
  ip_hash TEXT
);
CREATE INDEX IF NOT EXISTS score_attempts_created ON score_attempts (created_at DESC);
UPDATE players SET is_vip = true
  WHERE lower(regexp_replace(coalesce(username, ''), '^@', '')) IN
    (SELECT username FROM vip_usernames);
`;

// Start of the current day in Moscow time (UTC+3, no DST) as a Date.
function mskDayStart(now) {
  const t = (now ? new Date(now).getTime() : Date.now()) + 3 * 3600 * 1000;
  const d = new Date(t);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - 3 * 3600 * 1000);
}

// Start of the current 12-hour Moscow window (00:00 or 12:00 MSK) as a Date.
function mskWindowStart(now) {
  const t = (now ? new Date(now).getTime() : Date.now()) + 3 * 3600 * 1000;
  const d = new Date(t);
  const half = d.getUTCHours() >= 12 ? 12 : 0;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), half) - 3 * 3600 * 1000);
}

// Start of the next 12-hour Moscow window (next 00:00 or 12:00 MSK) as a Date.
function mskNextWindowStart(now) {
  return new Date(mskWindowStart(now).getTime() + REFILL_HOURS * 3600 * 1000);
}

// Current date string 'YYYY-MM-DD' in Moscow time (UTC+3).
function mskDateStr(now) {
  const t = (now ? new Date(now).getTime() : Date.now()) + 3 * 3600 * 1000;
  const d = new Date(t);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

// End of a given MSK calendar date 'YYYY-MM-DD' (= next day 00:00 MSK) as a Date.
function mskDayEnd(dateStr) {
  const parts = String(dateStr || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return new Date(mskDayStart().getTime() + 24 * 3600 * 1000);
  }
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + 1) - 3 * 3600 * 1000);
}

function normUser(raw) {
  return String(raw || '').trim().replace(/^@+/, '').toLowerCase();
}

function isAdminUsername(username) {
  if (process.env.PREVIEW_MODE === 'true' && normUser(username) === 'preview_tester') return true;
  return ADMIN_USERNAMES.indexOf(normUser(username)) !== -1;
}

function createMeta(pool) {
  let vipCache = { t: 0, set: new Set(SEED_VIPS) };
  let seasonCache = { t: 0, id: 1 };
  let settingsCache = { t: 0, map: {} };

  async function vipSet() {
    const now = Date.now();
    if (now - vipCache.t < 15000 && vipCache.set.size) return vipCache.set;
    try {
      const r = await pool.query('SELECT username FROM vip_usernames');
      const s = new Set(SEED_VIPS);
      for (const row of r.rows) s.add(normUser(row.username));
      vipCache = { t: now, set: s };
    } catch (_) {}
    return vipCache.set;
  }

  async function isVipUsername(username) {
    if (!username) return false;
    const set = await vipSet();
    return set.has(normUser(username));
  }

  async function isVipUser(user) {
    if (!user) return false;
    if (await isVipUsername(user.username)) return true;
    if (user.is_vip || user.isVip) return true;
    if (user.vip_until && new Date(user.vip_until).getTime() > Date.now()) return true;
    return false;
  }

  async function getSetting(key, fallback) {
    const now = Date.now();
    if (now - settingsCache.t > 5000) {
      try {
        const r = await pool.query('SELECT key, value FROM settings');
        const map = {};
        for (const row of r.rows) map[row.key] = row.value;
        settingsCache = { t: now, map };
      } catch (_) {}
    }
    if (Object.prototype.hasOwnProperty.call(settingsCache.map, key)) return settingsCache.map[key];
    return fallback;
  }

  async function setSetting(key, value) {
    await pool.query(
      `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [key, String(value)]
    );
    settingsCache.t = 0;
    if (key === 'current_season') seasonCache.t = 0;
  }

  async function currentSeason() {
    const now = Date.now();
    if (now - seasonCache.t < 5000 && seasonCache.id) return seasonCache.id;
    let id = +process.env.SEASON_ID || 1;
    try {
      const v = await getSetting('current_season', String(id));
      const n = parseInt(v, 10);
      if (Number.isFinite(n) && n > 0) id = n;
    } catch (_) {}
    seasonCache = { t: now, id };
    return id;
  }

  function invalidate() {
    vipCache.t = 0;
    seasonCache.t = 0;
    settingsCache.t = 0;
  }

  async function audit(actor, action, detail) {
    try {
      await pool.query(
        'INSERT INTO admin_audit (actor, action, detail) VALUES ($1, $2, $3)',
        [String(actor || '').slice(0, 80), String(action || '').slice(0, 64), detail || null]
      );
    } catch (e) {
      console.error('[audit]', e && e.message);
    }
  }

  return {
    vipSet,
    isVipUsername,
    isVipUser,
    getSetting,
    setSetting,
    currentSeason,
    invalidate,
    audit,
  };
}

module.exports = {
  SEED_VIPS,
  ADMIN_USERNAMES,
  DEFAULT_LIVES,
  VIP_LIVES,
  REFILL_HOURS,
  REF_DAILY_CAP,
  REF_REWARD,
  SUB_CACHE_MS,
  CHANNEL,
  BOT_USERNAME,
  NY_SKINS,
  VALID_SKINS,
  SCHEMA_EXTRA,
  normUser,
  mskDayStart,
  mskWindowStart,
  mskNextWindowStart,
  mskDateStr,
  mskDayEnd,
  isAdminUsername,
  createMeta,
};
