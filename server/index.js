// MUSTHAVE RUN online leaderboard API
// - Telegram WebApp initData validation (HMAC-SHA256, bot token from env, stale auth_date rejected)
// - POST /api/score, GET /api/leaderboard, GET /api/health, DELETE /api/admin/player/:id (signed)
// Env: TELEGRAM_BOT_TOKEN (secret), DATABASE_URL, ALLOWED_ORIGINS (comma separated), PORT
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Pool } = require('pg');
const metaMod = require('./meta');

const PORT = +process.env.PORT || 10000;
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://musthave-run.onrender.com,https://ssssssssstorm.github.io')
  .split(',').map(s => s.trim()).filter(Boolean);
const SEASON_ID = +process.env.SEASON_ID || 1;
const AUTH_MAX_AGE_S = 24 * 3600;

// VIP usernames now live in the vip_usernames table (seeded from meta.SEED_VIPS).
const DEFAULT_LIVES = metaMod.DEFAULT_LIVES;
const VIP_LIVES = metaMod.VIP_LIVES;

// Anti-cheat limits (see README "Online leaderboard")
const LIMITS = {
  maxScore: 10000000, // high sanity cap only; long runs are limited by the rate checks
  maxRunMs: 2147483647, // no run length limit; absurd sanity bound = INT max (~24.8 days)
  scorePerSec: 10,      // combos x5 + fruit rain peak around ~6/s on average over long runs
  scoreSlack: 30,
  fruitsPerSec: 6,
  fruitSlack: 20,
  maxPointsPerFruit: 25, // golden (5) at x5 combo
  dailySlack: 3,         // runs per rolling 24h = daily lives + slack (client and server clocks/refills can drift)
  minSubmitGapMs: 2500,  // per user
};

if (!BOT_TOKEN) console.warn('[warn] TELEGRAM_BOT_TOKEN is not set: all authenticated requests will be rejected');
if (!process.env.DATABASE_URL) console.warn('[warn] DATABASE_URL is not set');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && !/localhost|127\.0\.0\.1|@dpg-[^.]+\/|@dpg-[^.:]+:/.test(process.env.DATABASE_URL)
    ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
});

const SCHEMA = `
CREATE TABLE IF NOT EXISTS seasons (
  id INT PRIMARY KEY,
  name TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ
);
INSERT INTO seasons (id, name) VALUES (1, 'Сезон #1') ON CONFLICT (id) DO NOTHING;
CREATE TABLE IF NOT EXISTS players (
  tg_id BIGINT PRIMARY KEY,
  username TEXT,
  first_name TEXT,
  last_name TEXT,
  photo_url TEXT,
  is_vip BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS runs (
  id BIGSERIAL PRIMARY KEY,
  season_id INT NOT NULL DEFAULT 1 REFERENCES seasons(id),
  tg_id BIGINT NOT NULL REFERENCES players(tg_id) ON DELETE CASCADE,
  client_run_id TEXT,
  score INT NOT NULL,
  run_time_ms INT NOT NULL,
  fruits INT,
  stats JSONB,
  accepted BOOLEAN NOT NULL,
  reject_reason TEXT,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS runs_user_time ON runs (tg_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS runs_user_client_id ON runs (tg_id, client_run_id) WHERE client_run_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS best_scores (
  season_id INT NOT NULL DEFAULT 1 REFERENCES seasons(id),
  tg_id BIGINT NOT NULL REFERENCES players(tg_id) ON DELETE CASCADE,
  best_score INT NOT NULL,
  run_id BIGINT,
  achieved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  runs_count INT NOT NULL DEFAULT 0,
  PRIMARY KEY (season_id, tg_id)
);
CREATE INDEX IF NOT EXISTS best_rank ON best_scores (season_id, best_score DESC, achieved_at ASC);
CREATE TABLE IF NOT EXISTS client_logs (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_hash TEXT,
  ua TEXT,
  tg_version TEXT,
  tg_platform TEXT,
  href TEXT,
  code TEXT,
  message TEXT,
  stack TEXT
);
CREATE INDEX IF NOT EXISTS client_logs_created ON client_logs (created_at DESC);
-- Runs reserved when the player presses play. A reserved run is never refused by the daily cap at submit.
CREATE TABLE IF NOT EXISTS run_starts (
  tg_id BIGINT NOT NULL,
  client_run_id TEXT NOT NULL,
  season_id INT NOT NULL DEFAULT 1,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  PRIMARY KEY (tg_id, client_run_id)
);
CREATE INDEX IF NOT EXISTS run_starts_user_time ON run_starts (tg_id, started_at DESC);
-- Every finished run a client could not get stored (daily cap, subscription, bad signature) is kept here for review.
CREATE TABLE IF NOT EXISTS held_scores (
  id BIGSERIAL PRIMARY KEY,
  tg_id BIGINT,
  client_run_id TEXT,
  score INT,
  run_time_ms BIGINT,
  stats JSONB,
  error TEXT,
  status INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS held_scores_user_run ON held_scores (tg_id, client_run_id);
`;

// ---------------- Telegram initData ----------------
const SECRET_KEY = BOT_TOKEN ? crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest() : null;

function validateInitData(initData) {
  if (process.env.PREVIEW_MODE === 'true' && typeof initData === 'string' && initData.startsWith('preview:')) {
    const rawId = initData.slice('preview:'.length).trim();
    const id = /^\d{1,15}$/.test(rawId) ? Number(rawId) : 999000001;
    return {
      ok: true,
      preview: true,
      user: {
        id,
        username: 'preview_tester',
        first_name: 'Тестер',
        last_name: 'NY',
        photo_url: null,
      },
    };
  }
  if (!SECRET_KEY) return { ok: false, error: 'server_not_configured' };
  if (typeof initData !== 'string' || !initData || initData.length > 4096) return { ok: false, error: 'no_init_data' };
  let params;
  try { params = new URLSearchParams(initData); } catch (_) { return { ok: false, error: 'bad_init_data' }; }
  const hash = params.get('hash');
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return { ok: false, error: 'bad_hash' };
  const pairs = [];
  for (const [k, v] of params.entries()) if (k !== 'hash') pairs.push(k + '=' + v);
  pairs.sort();
  const calc = crypto.createHmac('sha256', SECRET_KEY).update(pairs.join('\n')).digest();
  const given = Buffer.from(hash, 'hex');
  if (given.length !== calc.length || !crypto.timingSafeEqual(given, calc)) return { ok: false, error: 'bad_signature' };
  const authDate = +params.get('auth_date');
  const now = Math.floor(Date.now() / 1000);
  if (!authDate || now - authDate > AUTH_MAX_AGE_S) return { ok: false, error: 'stale_auth' };
  if (authDate - now > 300) return { ok: false, error: 'future_auth' };
  let user;
  try { user = JSON.parse(params.get('user') || 'null'); } catch (_) { user = null; }
  if (!user || !Number.isSafeInteger(user.id) || user.id <= 0) return { ok: false, error: 'no_user' };
  const clip = (s, n) => (typeof s === 'string' ? s.slice(0, n) : null);
  const photo = clip(user.photo_url, 512);
  return {
    ok: true,
    user: {
      id: user.id,
      username: clip(user.username, 64),
      first_name: clip(user.first_name, 64),
      last_name: clip(user.last_name, 64),
      photo_url: photo && /^https:\/\//.test(photo) ? photo : null,
    },
  };
}

function isVip(username) {
  return metaMod.SEED_VIPS.indexOf(metaMod.normUser(username)) !== -1;
}

// ---------------- rate limiting (in memory, single instance) ----------------
const buckets = new Map();
function rateLimit(key, capacity, refillPerSec) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b) { b = { tokens: capacity, t: now }; buckets.set(key, b); }
  b.tokens = Math.min(capacity, b.tokens + ((now - b.t) / 1000) * refillPerSec);
  b.t = now;
  if (b.tokens < 1) return false;
  b.tokens -= 1;
  return true;
}
setInterval(() => {
  const cut = Date.now() - 10 * 60 * 1000;
  for (const [k, b] of buckets) if (b.t < cut) buckets.delete(k);
}, 60 * 1000).unref();
const lastSubmit = new Map();

// ---------------- helpers ----------------
function clientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  return (xf ? String(xf).split(',')[0] : req.socket.remoteAddress || '').trim();
}
function ipHash(ip) {
  return crypto.createHash('sha256').update('mh-ip:' + ip + ':' + (BOT_TOKEN ? BOT_TOKEN.slice(-6) : '')).digest('hex').slice(0, 16);
}
function originAllowed(origin) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.some(o => o === origin || (o.endsWith(':*') && origin.startsWith(o.slice(0, -1)) && /^\d+$/.test(origin.slice(o.length - 1))))) {
    return true;
  }
  try {
    const u = new URL(origin);
    if (u.protocol !== 'https:') return false;
    if (u.hostname === 'ssssssssstorm.github.io') return true;
    if (u.hostname === 'netlify.app' || u.hostname.endsWith('.netlify.app')) return true;
    return false;
  } catch (_) {
    return false;
  }
}
function corsHeaders(req) {
  const origin = req.headers.origin;
  const allowed = originAllowed(origin);
  if (allowed) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Vary': 'Origin',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data, X-Admin-Ts, X-Admin-Sig, X-Preview-Date, X-Admin-Session, X-Admin-Action, Authorization',
      'Access-Control-Max-Age': '600',
    };
  }
  return { 'Vary': 'Origin' };
}
function send(req, res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  }, corsHeaders(req)));
  res.end(data);
}
function readJson(req, limit = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('too_large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (_) { reject(Object.assign(new Error('bad_json'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function displayName(r) {
  if (r.username) return '@' + r.username;
  const n = [r.first_name, r.last_name].filter(Boolean).join(' ').trim();
  return n || 'Игрок';
}
const intIn = (v, lo, hi) => Number.isFinite(+v) && Math.floor(+v) === +v && +v >= lo && +v <= hi;

function cleanStats(rs) {
  const out = {};
  if (!rs || typeof rs !== 'object') return out;
  const keys = ['runTimeMs', 'fruits', 'golden', 'maxMult', 'bounces', 'birdsPassed', 'magnets', 'shields', 'shieldBreaks', 'rains', 'smokes', 'doubles', 'comboBreaks', 'missed', 'bonusLives'];
  // Durations are stored as sent (sanity bound ~24.8 days, INT max); the old 1e7 cap cut run_time_ms at 10000 s.
  for (const k of keys) if (Number.isFinite(+rs[k])) out[k] = Math.max(0, Math.min(k === 'runTimeMs' ? LIMITS.maxRunMs : 1e7, Math.floor(+rs[k])));
  if (out.bonusLives !== undefined) out.bonusLives = Math.max(0, Math.min(3, out.bonusLives));
  if (typeof rs.v === 'string') out.v = rs.v.slice(0, 16);
  return out;
}

// plausibility checks: returns null when plausible, otherwise a reason code
function plausibility(score, runTimeMs, fruits, golden) {
  const sec = runTimeMs / 1000;
  if (!intIn(score, 0, LIMITS.maxScore)) return 'bad_score';
  if (!intIn(runTimeMs, 0, LIMITS.maxRunMs)) return 'bad_run_time'; // only invalid or absurd (> ~24.8 days) durations
  if (!intIn(fruits, 0, 1e6) || !intIn(golden, 0, 1e6) || golden > fruits) return 'bad_fruits';
  if (score > LIMITS.scorePerSec * sec + LIMITS.scoreSlack) return 'score_rate';
  if (fruits > LIMITS.fruitsPerSec * sec + LIMITS.fruitSlack) return 'fruit_rate';
  if (score < fruits) return 'score_below_fruits';
  if (score > (fruits - golden) * 5 + golden * LIMITS.maxPointsPerFruit) return 'score_vs_fruits';
  return null;
}

async function upsertPlayer(client, u) {
  const r = await client.query(
    `INSERT INTO players (tg_id, username, first_name, last_name, photo_url, is_vip)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (tg_id) DO UPDATE SET username = COALESCE(EXCLUDED.username, players.username),
       first_name = COALESCE(EXCLUDED.first_name, players.first_name),
       last_name = COALESCE(EXCLUDED.last_name, players.last_name),
       photo_url = COALESCE(EXCLUDED.photo_url, players.photo_url),
       is_vip = players.is_vip OR EXCLUDED.is_vip, updated_at = now()
     RETURNING is_vip, banned, vip_until, x2_until, active_skin, unlocked_skins, start_shields, (xmax = 0) AS inserted`,
    [u.id, u.username, u.first_name, u.last_name, u.photo_url, isVip(u.username)]
  );
  return r.rows[0];
}

async function rankOfTotal(client, tgId, seasonId) {
  const sid = seasonId || await meta.currentSeason();
  const r = await client.query(
    `WITH totals AS (
       SELECT p.tg_id,
         (COALESCE((SELECT SUM(r.score) FROM runs r WHERE r.season_id = $1 AND r.tg_id = p.tg_id AND r.accepted = true), 0)
          + COALESCE((SELECT SUM(g.amount) FROM score_grants g WHERE g.season_id = $1 AND g.tg_id = p.tg_id), 0))::bigint AS total_score,
         COALESCE((SELECT COUNT(*) FROM runs r WHERE r.season_id = $1 AND r.tg_id = p.tg_id AND r.accepted = true), 0)::int AS runs_count
       FROM players p
       WHERE NOT p.banned
     ), ranked AS (
       SELECT tg_id, total_score, runs_count,
              ROW_NUMBER() OVER (ORDER BY total_score DESC, runs_count DESC, tg_id ASC) AS rank
       FROM totals
       WHERE total_score > 0
     )
     SELECT rank, total_score, runs_count FROM ranked WHERE tg_id = $2`,
    [sid, tgId]
  );
  if (!r.rows.length) return null;
  return { rank: +r.rows[0].rank, total: Number(r.rows[0].total_score), runsCount: +r.rows[0].runs_count };
}

async function rankOf(client, tgId, seasonId) {
  const sid = seasonId || await meta.currentSeason();
  const r = await client.query(
    `SELECT b.best_score, b.achieved_at,
       (SELECT COUNT(*) FROM best_scores x JOIN players px ON px.tg_id = x.tg_id
         WHERE x.season_id = b.season_id AND NOT px.banned AND (x.best_score > b.best_score
          OR (x.best_score = b.best_score AND (x.achieved_at < b.achieved_at OR (x.achieved_at = b.achieved_at AND x.tg_id < b.tg_id))))) + 1 AS rank
     FROM best_scores b JOIN players pb ON pb.tg_id = b.tg_id
     WHERE b.season_id = $1 AND b.tg_id = $2 AND NOT pb.banned`,
    [sid, tgId]
  );
  if (!r.rows.length) return null;
  return { rank: +r.rows[0].rank, best: r.rows[0].best_score };
}

// ---------------- handlers ----------------
// Every score submission that did not end up in the runs table is recorded here,
// so lost results can be found (and restored) later.
function logScoreAttempt(tgId, status, error, body, ip) {
  try {
    const rs = (body && body.runStats) || {};
    const score = intIn(+(body && body.score), 0, 2147483647) ? +body.score : null;
    const rt = intIn(+rs.runTimeMs, 0, 2147483647) ? +rs.runTimeMs : null;
    const crid = body && typeof body.clientRunId === 'string' ? body.clientRunId.slice(0, 40) : null;
    console.log('[score] fail status=' + status + ' error=' + error + ' user=' + (tgId || '-') + ' score=' + score + ' t=' + rt);
    pool.query(
      'INSERT INTO score_attempts (tg_id, status, error, score, run_time_ms, client_run_id, ip_hash) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [tgId || null, status, String(error || '').slice(0, 64), score, rt, crid, ipHash(ip)]
    ).catch(() => {});
  } catch (_) {}
}


// Keep a finished run that could not be stored, so it can be reviewed and restored later.
function holdScore(tgId, status, error, body) {
  try {
    const rs = cleanStats((body && body.runStats) || {});
    const score = intIn(+(body && body.score), 0, 2147483647) ? +body.score : null;
    const crid = body && typeof body.clientRunId === 'string' ? body.clientRunId.slice(0, 40) : null;
    if (!crid) return;
    pool.query(
      `INSERT INTO held_scores (tg_id, client_run_id, score, run_time_ms, stats, error, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (tg_id, client_run_id) DO UPDATE SET updated_at = now(), error = EXCLUDED.error, status = EXCLUDED.status`,
      [tgId || null, crid, score, rs.runTimeMs !== undefined ? rs.runTimeMs : null, rs, String(error || '').slice(0, 64), status]
    ).catch(() => {});
  } catch (_) {}
}

// Daily allowance of runs, same formula the daily cap used.
// left  = runs the server still accepts (includes the drift slack)
// shown = lives the player sees (no slack), freeAt = next 00:00 MSK when lives are gone
async function runAllowance(db, tgId, vipNow, cut) {
  const bonusWin = sessionApi.dailyWindow([tgId], cut.cutoff);
  const prevBonus = await db.query(
    `SELECT COALESCE(SUM(GREATEST(0, LEAST(3, COALESCE((stats->>'bonusLives')::int, 0)))), 0)::int AS bonus
     FROM runs WHERE tg_id = $1 AND accepted = true AND ` + bonusWin.sql,
    bonusWin.params
  );
  const grantBonus = await sessionApi.grantsLast24h(db, tgId, cut.cutoff);
  const cntWin = sessionApi.dailyWindow([tgId], cut.cutoff);
  const cnt = await db.query(`SELECT created_at AS ts FROM runs WHERE tg_id = $1 AND ` + cntWin.sql + ' ORDER BY created_at', cntWin.params);
  // A reserved start whose result never arrived (app closed, crash) holds a life only for a short while,
  // so an abandoned start can never lock a player out for a day.
  const openWin = sessionApi.dailyWindow([tgId], cut.cutoff);
  const open = await db.query(
    `SELECT s.started_at AS ts FROM run_starts s WHERE s.tg_id = $1 AND s.submitted_at IS NULL
       AND s.started_at > now() - interval '10 minutes'
       AND ` + openWin.sql.replace(/created_at/g, 's.started_at') +
    ` AND NOT EXISTS (SELECT 1 FROM runs r WHERE r.tg_id = s.tg_id AND r.client_run_id = s.client_run_id)`,
    openWin.params
  );
  const base = (vipNow ? VIP_LIVES : DEFAULT_LIVES) + (prevBonus.rows[0].bonus || 0) + grantBonus;
  const allowance = base + LIMITS.dailySlack;
  const times = cnt.rows.map((x) => new Date(x.ts).getTime()).concat(open.rows.map((x) => new Date(x.ts).getTime())).sort((x, y) => x - y);
  const used = times.length;
  const shown = Math.max(0, base - used);
  // Lives come back at the next 00:00 Moscow time.
  const freeAt = shown === 0 ? metaMod.mskNextWindowStart().toISOString() : null;
  return { allowance, used, left: Math.max(0, allowance - used), shown, freeAt };
}

async function handleRunStart(req, res) {
  const ip = clientIp(req);
  if (!rateLimit('ip-score:' + ip, 600, 600 / 60)) return send(req, res, 429, { ok: false, error: 'rate_limited' });
  const body = await readJson(req);
  const auth = validateInitData(body.initData);
  if (!auth.ok) return send(req, res, 401, { ok: false, error: auth.error });
  const u = auth.user;
  if (!rateLimit('u-start:' + u.id, 20, 20 / 60)) return send(req, res, 429, { ok: false, error: 'rate_limited', retry: true });
  const clientRunId = typeof body.clientRunId === 'string' && /^[A-Za-z0-9_-]{6,40}$/.test(body.clientRunId) ? body.clientRunId : null;
  if (!clientRunId) return send(req, res, 400, { ok: false, error: 'bad_run_id' });
  try { await gate.assertSubscribedOrThrow(u); } catch (e) {
    if (e.payload) return send(req, res, e.status || 403, e.payload);
    // Telegram or the database is having a bad moment: never lock the player out because of it.
    console.log('[start] failopen gate ' + (e && e.message));
    return send(req, res, 200, { ok: true, allowed: true, failopen: true });
  }
  try {
    const seasonId = await meta.currentSeason();
    const prow = await upsertPlayer(pool, u);
    if (prow && prow.banned) return send(req, res, 403, { ok: false, error: 'banned' });
    const effNow = adventApi.getEffectiveNow(req, body);
    const vipTemp = !!(prow && prow.vip_until && new Date(prow.vip_until).getTime() > effNow.getTime());
    const vipNow = !!(prow && prow.is_vip) || vipTemp || (await meta.isVipUsername(u.username));
    const x2Active = !!(prow && prow.x2_until && new Date(prow.x2_until).getTime() > effNow.getTime());
    const cut = await sessionApi.livesCutoff(pool, u.id, vipNow);
    const maxLives = vipNow ? VIP_LIVES : DEFAULT_LIVES;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [u.id]);
      const ex = await client.query('SELECT 1 FROM run_starts WHERE tg_id = $1 AND client_run_id = $2', [u.id, clientRunId]);
      const a = await runAllowance(client, u.id, vipNow, cut);
      if (ex.rows.length) {
        await client.query('COMMIT');
        return send(req, res, 200, { ok: true, allowed: true, duplicate: true, left: a.left, vip: vipNow, maxLives: maxLives });
      }
      if (a.left <= 0) {
        await client.query('COMMIT');
        return send(req, res, 200, { ok: true, allowed: false, left: 0, freeAt: a.freeAt, vip: vipNow, maxLives: maxLives });
      }
      await client.query('INSERT INTO run_starts (tg_id, client_run_id, season_id) VALUES ($1, $2, $3)', [u.id, clientRunId, seasonId]);
      let startShield = false;
      let startShieldsLeft = 0;
      try {
        const sh = await client.query(
          'UPDATE players SET start_shields = start_shields - 1 WHERE tg_id = $1 AND start_shields > 0 RETURNING start_shields',
          [u.id]
        );
        if (sh.rows.length) {
          startShield = true;
          startShieldsLeft = sh.rows[0].start_shields;
        }
      } catch (_) {}
      await client.query('COMMIT');
      // livesLeft = lives shown to the player, counting the one this run uses
      return send(req, res, 200, {
        ok: true, allowed: true, left: a.left - 1, livesLeft: Math.max(1, a.shown),
        vip: vipNow, maxLives: maxLives, startShield, startShieldsLeft, x2Active,
      });
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      throw e;
    } finally {
      client.release();
    }
  } catch (e) {
    // Any server-side trouble must let the player play; the result is still accepted at submit.
    console.log('[start] failopen ' + (e && e.message));
    return send(req, res, 200, { ok: true, allowed: true, failopen: true });
  }
}

async function handleScore(req, res) {
  const ip = clientIp(req);
  // Russian players all arrive through one proxy, so the IP limit is only a coarse flood guard;
  // the real limit is per Telegram user (below).
  if (!rateLimit('ip-score:' + ip, 600, 600 / 60)) return send(req, res, 429, { ok: false, error: 'rate_limited' });
  const body = await readJson(req);
  const auth = validateInitData(body.initData);
  if (!auth.ok) {
    logScoreAttempt(null, 401, auth.error, body, ip);
    holdScore(null, 401, auth.error, body);
    return send(req, res, 401, { ok: false, error: auth.error });
  }
  const u = auth.user;
  if (!rateLimit('u-score:' + u.id, 40, 40 / 60)) {
    logScoreAttempt(u.id, 429, 'rate_limited', body, ip);
    return send(req, res, 429, { ok: false, error: 'rate_limited', retry: true });
  }
  const seasonId = await meta.currentSeason();
  try { await gate.assertSubscribedOrThrow(u); } catch (e) {
    if (e.payload) {
      logScoreAttempt(u.id, e.status || 403, e.payload.error, body, ip);
      holdScore(u.id, e.status || 403, e.payload.error, body);
      return send(req, res, e.status || 403, e.payload);
    }
    throw e;
  }

  const rs = cleanStats(body.runStats);
  const score = +body.score;
  const runTimeMs = rs.runTimeMs !== undefined ? rs.runTimeMs : -1;
  const fruits = rs.fruits !== undefined ? rs.fruits : -1;
  const golden = rs.golden || 0;
  const clientRunId = typeof body.clientRunId === 'string' && /^[A-Za-z0-9_-]{6,40}$/.test(body.clientRunId) ? body.clientRunId : null;
  let reason = plausibility(score, runTimeMs, fruits, golden);

  // Pre-work on the pool (no held transaction connection while another query is needed).
  const prow = await upsertPlayer(pool, u);
  if (prow && prow.banned) return send(req, res, 403, { ok: false, error: 'banned' });
  const effNow = adventApi.getEffectiveNow(req, body);
  const vipTemp = !!(prow && prow.vip_until && new Date(prow.vip_until).getTime() > effNow.getTime());
  const vipNow = !!(prow && prow.is_vip) || vipTemp || (await meta.isVipUsername(u.username));
  const x2Active = !!(prow && prow.x2_until && new Date(prow.x2_until).getTime() > effNow.getTime());
  const cut = await sessionApi.livesCutoff(pool, u.id, vipNow);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (clientRunId) {
      const dup = await client.query('SELECT id, accepted, reject_reason FROM runs WHERE tg_id = $1 AND client_run_id = $2', [u.id, clientRunId]);
      if (dup.rows.length) {
        await client.query('COMMIT');
        const rk = await rankOf(client, u.id, seasonId);
        return send(req, res, 200, { ok: true, duplicate: true, accepted: dup.rows[0].accepted, reason: dup.rows[0].reject_reason || undefined, best: rk ? rk.best : 0, rank: rk ? rk.rank : null });
      }
    }
    // No minimum gap between submits: queued results flushed back-to-back (e.g. after subscribing)
    // are separate finished runs. Duplicates are caught by client_run_id above; floods by the rate limit.
    const rawScore = intIn(score, 0, 2147483647) ? score : 0;
    const x2Applied = !reason && x2Active && rawScore > 0;
    const safeScore = x2Applied ? Math.min(2147483647, rawScore * 2) : rawScore;
    if (x2Applied) { rs.x2 = true; rs.rawScore = rawScore; }
    const expectedBonus = (safeScore >= 500 ? 1 : 0) + (safeScore >= 1000 ? 1 : 0) + (safeScore >= 1250 ? 1 : 0);
    const claimedBonus = intIn(rs.bonusLives, 0, 3) ? rs.bonusLives : 0;
    // Extra daily runs equal the bonuses actually earned on accepted 24h runs (plus this run, if it is plausible).
    const currentBonus = reason ? 0 : Math.min(claimedBonus, expectedBonus);
    if (!reason) rs.bonusLives = currentBonus;
    // Runs reserved at start are always stored. Old clients without a reservation keep the daily cap,
    // but a refused result is held on the server instead of being dropped.
    let reserved = false;
    // The reservation/cap bookkeeping must never stop a finished run from being stored:
    // if it fails for any reason (inside a savepoint so the transaction survives), the run is accepted.
    try {
      await client.query('SAVEPOINT cap_check');
      if (clientRunId) {
        const st = await client.query('SELECT 1 FROM run_starts WHERE tg_id = $1 AND client_run_id = $2', [u.id, clientRunId]);
        reserved = st.rows.length > 0;
      }
      if (!reserved) {
        const a = await runAllowance(client, u.id, vipNow, cut);
        const maxRuns = a.allowance + currentBonus;
        if (a.used >= maxRuns) {
          await client.query('ROLLBACK');
          logScoreAttempt(u.id, 429, 'daily_cap', body, ip);
          holdScore(u.id, 429, 'daily_cap', body);
          return send(req, res, 200, { ok: true, accepted: false, held: true, reason: 'daily_cap', maxRuns });
        }
      }
      await client.query('RELEASE SAVEPOINT cap_check');
    } catch (capErr) {
      console.log('[score] failopen cap check ' + (capErr && capErr.message));
      try { await client.query('ROLLBACK TO SAVEPOINT cap_check'); } catch (_) {}
    }
    const safeTime = intIn(runTimeMs, 0, LIMITS.maxRunMs) ? runTimeMs : 0;
    const ins = await client.query(
      `INSERT INTO runs (season_id, tg_id, client_run_id, score, run_time_ms, fruits, stats, accepted, reject_reason, ip_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [seasonId, u.id, clientRunId, safeScore, safeTime, fruits >= 0 ? fruits : null, rs, !reason, reason, ipHash(ip)]
    );
    let isNewBest = false;
    if (!reason) {
      const up = await client.query(
        `INSERT INTO best_scores (season_id, tg_id, best_score, run_id, achieved_at, runs_count)
         VALUES ($1, $2, $3, $4, now(), 1)
         ON CONFLICT (season_id, tg_id) DO UPDATE SET
           runs_count = best_scores.runs_count + 1,
           best_score = GREATEST(best_scores.best_score, EXCLUDED.best_score),
           run_id = CASE WHEN EXCLUDED.best_score > best_scores.best_score THEN EXCLUDED.run_id ELSE best_scores.run_id END,
           achieved_at = CASE WHEN EXCLUDED.best_score > best_scores.best_score THEN now() ELSE best_scores.achieved_at END
         RETURNING best_score, run_id`,
        [seasonId, u.id, safeScore, ins.rows[0].id]
      );
      isNewBest = String(up.rows[0].run_id) === String(ins.rows[0].id);
    }
    await client.query('COMMIT');
    const rk = await rankOf(client, u.id, seasonId);
    if (clientRunId) {
      await pool.query('UPDATE run_starts SET submitted_at = now() WHERE tg_id = $1 AND client_run_id = $2 AND submitted_at IS NULL', [u.id, clientRunId]).catch(() => {});
    }
    if (reason) console.log(`[score] rejected user=${u.id} reason=${reason} score=${safeScore} t=${safeTime}`);
    return send(req, res, 200, { ok: true, accepted: !reason, reason: reason || undefined, isNewBest, best: rk ? rk.best : 0, rank: rk ? rk.rank : null, x2Applied, finalScore: safeScore });
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    logScoreAttempt(u.id, 500, 'server_error', body, ip);
    throw e;
  } finally {
    client.release();
  }
}

async function handleLeaderboard(req, res, url) {
  const seasonId = await meta.currentSeason();
  const ip = clientIp(req);
  if (!rateLimit('ip-lb:' + ip, 900, 900 / 60)) return send(req, res, 429, { ok: false, error: 'rate_limited' });
  const limit = Math.max(1, Math.min(50, parseInt(url.searchParams.get('limit') || '50', 10) || 50));
  const mode = url.searchParams.get('mode') === 'total' ? 'total' : 'best';
  const initData = req.headers['x-telegram-init-data'];
  let me = null;
  let authError = null;
  let meId = null;
  if (initData) {
    const auth = validateInitData(String(initData));
    if (auth.ok) meId = auth.user.id;
    else authError = auth.error;
  }
  if (mode === 'total') {
    const top = await pool.query(
      `WITH totals AS (
         SELECT p.tg_id, p.username, p.first_name, p.last_name, p.photo_url,
           (COALESCE((SELECT SUM(r.score) FROM runs r WHERE r.season_id = $1 AND r.tg_id = p.tg_id AND r.accepted = true), 0)
            + COALESCE((SELECT SUM(g.amount) FROM score_grants g WHERE g.season_id = $1 AND g.tg_id = p.tg_id), 0))::bigint AS total_score,
           COALESCE((SELECT COUNT(*) FROM runs r WHERE r.season_id = $1 AND r.tg_id = p.tg_id AND r.accepted = true), 0)::int AS runs_count
         FROM players p
         WHERE NOT p.banned
       )
       SELECT tg_id, username, first_name, last_name, photo_url, total_score, runs_count
       FROM totals
       WHERE total_score > 0
       ORDER BY total_score DESC, runs_count DESC, tg_id ASC
       LIMIT $2`,
      [seasonId, limit]
    );
    const totalRes = await pool.query(
      `WITH totals AS (
         SELECT p.tg_id,
           (COALESCE((SELECT SUM(r.score) FROM runs r WHERE r.season_id = $1 AND r.tg_id = p.tg_id AND r.accepted = true), 0)
            + COALESCE((SELECT SUM(g.amount) FROM score_grants g WHERE g.season_id = $1 AND g.tg_id = p.tg_id), 0))::bigint AS total_score
         FROM players p
         WHERE NOT p.banned
       )
       SELECT COUNT(*)::int AS n FROM totals WHERE total_score > 0`,
      [seasonId]
    );
    const rows = top.rows.map((r, i) => ({
      rank: i + 1,
      name: displayName(r),
      username: r.username || null,
      firstName: r.first_name || null,
      photo: r.photo_url || null,
      score: Number(r.total_score),
      runsCount: r.runs_count,
      isMe: meId !== null && String(r.tg_id) === String(meId),
    }));
    if (meId !== null) {
      const rk = await rankOfTotal(pool, meId, seasonId);
      if (rk) {
        const p = await pool.query('SELECT username, first_name, last_name, photo_url FROM players WHERE tg_id = $1', [meId]);
        me = { rank: rk.rank, best: rk.total, totalScore: rk.total, name: displayName(p.rows[0] || {}), inTop: rk.rank <= rows.length, total: totalRes.rows[0].n };
      } else {
        me = { rank: null, best: 0, totalScore: 0, inTop: false, total: totalRes.rows[0].n };
      }
    }
    return send(req, res, 200, { ok: true, mode: 'total', season: seasonId, total: totalRes.rows[0].n, top: rows, me, authError: authError || undefined });
  }
  const top = await pool.query(
    `SELECT b.tg_id, b.best_score, p.username, p.first_name, p.last_name, p.photo_url
     FROM best_scores b JOIN players p ON p.tg_id = b.tg_id
     WHERE b.season_id = $1 AND NOT p.banned
     ORDER BY b.best_score DESC, b.achieved_at ASC, b.tg_id ASC LIMIT $2`,
    [seasonId, limit]
  );
  const total = await pool.query('SELECT COUNT(*)::int AS n FROM best_scores b JOIN players p ON p.tg_id = b.tg_id WHERE b.season_id = $1 AND NOT p.banned', [seasonId]);
  const rows = top.rows.map((r, i) => ({
    rank: i + 1,
    name: displayName(r),
    username: r.username || null,
    firstName: r.first_name || null,
    photo: r.photo_url || null,
    score: r.best_score,
    isMe: meId !== null && String(r.tg_id) === String(meId),
  }));
  if (meId !== null) {
    const rk = await rankOf(pool, meId);
    if (rk) {
      const p = await pool.query('SELECT username, first_name, last_name, photo_url FROM players WHERE tg_id = $1', [meId]);
      me = { rank: rk.rank, best: rk.best, name: displayName(p.rows[0] || {}), inTop: rk.rank <= rows.length, total: total.rows[0].n };
    } else {
      me = { rank: null, best: 0, inTop: false, total: total.rows[0].n };
    }
  }
  return send(req, res, 200, { ok: true, season: seasonId, total: total.rows[0].n, top: rows, me, authError: authError || undefined });
}

function checkAdmin(req, action) {
  if (!BOT_TOKEN) return false;
  const ts = +req.headers['x-admin-ts'];
  const sig = String(req.headers['x-admin-sig'] || '');
  if (!ts || Math.abs(Date.now() / 1000 - ts) > 300 || !/^[0-9a-f]{64}$/.test(sig)) return false;
  const calc = crypto.createHmac('sha256', BOT_TOKEN).update('admin:' + ts + ':' + action).digest();
  try { return crypto.timingSafeEqual(calc, Buffer.from(sig, 'hex')); } catch (e) { return false; }
}

function sendOpenCors(req, res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data, X-Admin-Ts, X-Admin-Sig, X-Preview-Date',
  });
  res.end(data);
}

async function handleClientLog(req, res) {
  const ip = clientIp(req);
  if (!rateLimit('ip-clog:' + ip, 120, 120 / 60)) return sendOpenCors(req, res, 429, { ok: false, error: 'rate_limited' });
  let body;
  try { body = await readJson(req, 8 * 1024); } catch (e) { return sendOpenCors(req, res, 400, { ok: false }); }
  const clip = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const row = {
    ua: clip(body.ua, 400),
    tg_version: clip(body.tgVersion, 32),
    tg_platform: clip(body.tgPlatform, 32),
    href: clip(body.href, 300),
    code: clip(body.code, 32) || 'JS',
    message: clip(body.message, 1500),
    stack: clip(body.stack, 2000),
  };
  await pool.query(
    `INSERT INTO client_logs (ip_hash, ua, tg_version, tg_platform, href, code, message, stack)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [ipHash(ip), row.ua, row.tg_version, row.tg_platform, row.href, row.code, row.message, row.stack]
  );
  console.log('[clientlog]', row.code, row.tg_platform, row.message.slice(0, 80));
  return sendOpenCors(req, res, 200, { ok: true });
}

async function handleClientLogList(req, res, url) {
  if (!checkAdmin(req, 'logs')) return send(req, res, 403, { ok: false });
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '50', 10) || 50));
  const r = await pool.query(
    `SELECT id, created_at, code, message, ua, tg_version, tg_platform, href, ip_hash
     FROM client_logs ORDER BY id DESC LIMIT $1`,
    [limit]
  );
  return send(req, res, 200, { ok: true, logs: r.rows });
}

// Admin delete (for removing test rows). Signed with the bot token: sig = HMAC_SHA256(token, "admin:" + ts + ":" + id)
async function handleAdminDelete(req, res, id) {
  if (!checkAdmin(req, id)) return send(req, res, 403, { ok: false });
  const r1 = await pool.query('DELETE FROM runs WHERE tg_id = $1', [id]);
  const r2 = await pool.query('DELETE FROM best_scores WHERE tg_id = $1', [id]);
  const r3 = await pool.query('DELETE FROM players WHERE tg_id = $1', [id]);
  return send(req, res, 200, { ok: true, deleted: { runs: r1.rowCount, best: r2.rowCount, players: r3.rowCount } });
}


const meta = metaMod.createMeta(pool);
const gate = require('./gate').createGate(pool, meta);
const sessionApi = require('./session').createSession(pool, meta, gate);
if (sessionApi && typeof sessionApi.setRunAllowance === 'function') sessionApi.setRunAllowance((db, id, vip, cut) => runAllowance(db, id, vip, cut));
const adventApi = require('./advent').createAdvent({ pool, meta, validateInitData, readJson, send, rateLimit, upsertPlayer: sessionApi.upsertPlayer });
if (sessionApi && typeof sessionApi.setAdventApi === 'function') sessionApi.setAdventApi(adventApi);
let adminApi = null;
function getAdminApi() {
  if (!adminApi) {
    adminApi = require('./admin').createAdmin(pool, meta, gate, sessionApi, {
      send, readJson, validateInitData, checkAdminHmac: checkAdmin, clientIp, rateLimit, corsHeaders,
    });
  }
  return adminApi;
}

const ROOT_DIR = path.join(__dirname, '..');
const STATIC_MAP = {
  '/admin': 'admin.html',
  '/admin.html': 'admin.html',
  '/admin.css': 'admin.css',
  '/js/admin.js': 'js/admin.js',
  '/fonts/PressStart2P-Regular.ttf': 'fonts/PressStart2P-Regular.ttf',
};
const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.ttf': 'font/ttf',
};
function handleStatic(req, res, pathname) {
  const rel = STATIC_MAP[pathname];
  if (!rel || req.method !== 'GET') return false;
  const full = path.join(ROOT_DIR, rel);
  if (!full.startsWith(ROOT_DIR) || !fs.existsSync(full)) return false;
  const ext = path.extname(full);
  res.writeHead(200, {
    'Content-Type': STATIC_MIME[ext] || 'application/octet-stream',
    'Cache-Control': (pathname.indexOf('.html') !== -1 || pathname.indexOf('/admin') !== -1 || pathname.indexOf('/js/admin') !== -1) ? 'no-store' : 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(full).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch (_) { return send(req, res, 400, { ok: false }); }
  try {
    if (req.method === 'OPTIONS') {
      if (url.pathname === '/api/clientlog') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data, X-Admin-Ts, X-Admin-Sig, X-Preview-Date',
          'Access-Control-Max-Age': '600',
        });
      } else {
        res.writeHead(204, corsHeaders(req));
      }
      return res.end();
    }
    if (handleStatic(req, res, url.pathname)) return;
    if (url.pathname === '/api/health' || url.pathname === '/') {
      let db = false;
      // Never let a busy pool fail the health check (Render restarts the instance on a timeout).
      try {
        await Promise.race([pool.query('SELECT 1'), new Promise((_, rej) => setTimeout(() => rej(new Error('busy')), 1500))]);
        db = true;
      } catch (e) { db = e && e.message === 'busy'; }
      let season = SEASON_ID;
      try { season = await meta.currentSeason(); } catch (_) {}
      let botUsername = require('./meta').BOT_USERNAME;
      try { botUsername = await require('./telegram-bot').getBotUsername(); } catch (_) {}
      return send(req, res, db ? 200 : 503, { ok: db, service: 'musthave-run-api', season: season, db, botUsername: botUsername });
    }
    if (url.pathname === '/api/session' && req.method === 'POST') return await sessionApi.handleSession(req, res, { readJson, send, validateInitData, rateLimit, clientIp });
    if (url.pathname === '/api/sub/check' && req.method === 'POST') return await sessionApi.handleSubCheck(req, res, { readJson, send, validateInitData, rateLimit, clientIp });
    if (url.pathname.indexOf('/api/admin/') === 0) {
      const r = await getAdminApi().handle(req, res, url);
      if (r !== 'next') return;
    }
    if (url.pathname === '/api/score' && req.method === 'POST') return await handleScore(req, res);
    if (url.pathname === '/api/run/start' && req.method === 'POST') return await handleRunStart(req, res);
    if (url.pathname === '/api/leaderboard' && req.method === 'GET') return await handleLeaderboard(req, res, url);
    if (url.pathname === '/api/advent' && req.method === 'GET') return await adventApi.handleAdventGet(req, res);
    if (url.pathname === '/api/advent/claim' && req.method === 'POST') return await adventApi.handleAdventClaim(req, res);
    if (url.pathname === '/api/skin' && req.method === 'POST') return await adventApi.handleSkinSet(req, res);
    if (url.pathname === '/api/advent/reset' && req.method === 'POST') return await adventApi.handlePreviewAction(req, res, 'reset');
    if (url.pathname === '/api/preview/unlock-skins' && req.method === 'POST') return await adventApi.handlePreviewAction(req, res, 'unlock-skins');
    if (url.pathname === '/api/preview/add-lives' && req.method === 'POST') return await adventApi.handlePreviewAction(req, res, 'add-lives');
    if (url.pathname === '/api/clientlog' && req.method === 'POST') return await handleClientLog(req, res);
    if (url.pathname === '/api/clientlog' && req.method === 'GET') return await handleClientLogList(req, res, url);
    const tgBot = require('./telegram-bot');
    if (req.method === 'POST' && tgBot.matchesWebhookPath(url.pathname)) {
      return await tgBot.handleWebhook(req, res, readJson);
    }
    const m = url.pathname.match(/^\/api\/admin\/player\/(\d{1,20})$/);
    if (m && req.method === 'DELETE') return await handleAdminDelete(req, res, m[1]);
    return send(req, res, 404, { ok: false, error: 'not_found' });
  } catch (e) {
    const status = e.status || 500;
    if (status === 500) console.error('[error]', e && e.message);
    if (!res.headersSent) send(req, res, status, e.payload || { ok: false, error: status === 500 ? 'server_error' : e.message });
  }
});

async function migrate() {
  for (let i = 0; i < 10; i++) {
    try { await pool.query(SCHEMA); await pool.query(metaMod.SCHEMA_EXTRA); console.log('[db] schema ready'); return; } catch (e) {
      console.error('[db] migrate failed, retrying:', e.message);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
}

if (require.main === module) {
  migrate().finally(() => server.listen(PORT, () => {
    console.log('[api] listening on', PORT, 'origins', ALLOWED_ORIGINS.join(','));
    try {
      require('./set-menu-button').syncMenuButton().catch((e) => console.error('[menu] failed', e && e.message));
    } catch (e) {
      console.error('[menu] skipped', e && e.message);
    }
    try {
      const tgBot = require('./telegram-bot');
      tgBot.setHooks({ onStart: (msg, payload) => sessionApi.recordBotStart(msg, payload) });
      tgBot.syncBot().catch((e) => console.error('[tg] failed', e && e.message));
    } catch (e) {
      console.error('[tg] skipped', e && e.message);
    }
    if (process.env.PROXY_PROBE === '1') {
      require('./proxy-e2e').runProxyE2E().catch((e) => console.error('[proxy-e2e] fail', e && e.message));
    }
  }));
}
module.exports = { validateInitData, plausibility, server, migrate, pool, LIMITS };
