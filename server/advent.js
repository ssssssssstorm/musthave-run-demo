// 12-day New Year Advent Calendar (30.12.2026 - 10.01.2027 MSK) & Skin selector API.
'use strict';

const metaMod = require('./meta');

const SKIN_LABELS = {
  default: 'Обычный',
  cap: 'Колпак',
  santa: 'Санта',
  reindeer: 'Олень',
  tree: 'Ёлка',
  snowman: 'Снеговик',
  sweater: 'В свитере',
  dino: 'Динозавр',
};

const ADVENT_DAYS = [
  { date: '2026-12-30', dayNum: 1, label: '30 ДЕК', type: 'shield', amount: 1, title: 'Щит на 1 игру', desc: 'Защита со старта на следующую игру', icon: 'shield' },
  { date: '2026-12-31', dayNum: 2, label: '31 ДЕК', type: 'skin', skin: 'santa', title: 'Скин Санты', desc: 'Новогодний костюм Санты для Коржика', icon: 'skin_santa' },
  { date: '2027-01-01', dayNum: 3, label: '1 ЯНВ', type: 'score', amount: 10000, title: '+10 000 очков', desc: 'Бонус к общему зачёту сезона', icon: 'score' },
  { date: '2027-01-02', dayNum: 4, label: '2 ЯНВ', type: 'lives', amount: 10, title: '+10 жизней', desc: 'Дополнительные попытки на забеги', icon: 'lives' },
  { date: '2027-01-03', dayNum: 5, label: '3 ЯНВ', type: 'score', amount: 10000, title: '+10 000 очков', desc: 'Бонус к общему зачёту сезона', icon: 'score' },
  { date: '2027-01-04', dayNum: 6, label: '4 ЯНВ', type: 'skins_bundle', skins: ['reindeer', 'tree', 'snowman', 'sweater', 'dino'], title: 'Все 5 скинов', desc: 'Все 5 праздничных костюмов Коржика сразу!', icon: 'skin_ny' },
  { date: '2027-01-05', dayNum: 7, label: '5 ЯНВ', type: 'lives', amount: 5, title: '+5 жизней', desc: 'Дополнительные попытки на забеги', icon: 'lives' },
  { date: '2027-01-06', dayNum: 8, label: '6 ЯНВ', type: 'x2', title: 'Множитель x2', desc: 'Двойные очки за каждую игру 6 января!', icon: 'x2' },
  { date: '2027-01-07', dayNum: 9, label: '7 ЯНВ', type: 'vip', hours: 12, title: 'VIP на 12 часов', desc: '100 жизней на 12 часов', icon: 'vip' },
  { date: '2027-01-08', dayNum: 10, label: '8 ЯНВ', type: 'shield', amount: 3, title: 'Щит на 3 игры', desc: 'Защита со старта на первые 3 игры', icon: 'shield' },
  { date: '2027-01-09', dayNum: 11, label: '9 ЯНВ', type: 'score', amount: 30000, title: '+30 000 очков', desc: 'Крупный бонус к общему зачёту', icon: 'score' },
  { date: '2027-01-10', dayNum: 12, label: '10 ЯНВ', type: 'mystery', title: 'Бокс-сюрприз', desc: 'Случайный подарок из прошлых дней!', icon: 'mystery' },
];

const DAY_BY_DATE = new Map(ADVENT_DAYS.map((d) => [d.date, d]));

function isPreviewMode() {
  return process.env.PREVIEW_MODE === 'true';
}

// Effective "now" Date. Only honors x-preview-date / previewDate when PREVIEW_MODE=true.
function getEffectiveNow(req, body) {
  if (isPreviewMode()) {
    const raw = (req && req.headers && req.headers['x-preview-date']) || (body && body.previewDate) || '';
    const m = String(raw).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
      // Noon MSK on the simulated date so day-based & 12h checks are clean
      return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 9, 0, 0));
    }
  }
  return new Date();
}

function normUnlocked(arr) {
  const set = new Set(['default', 'cap']);
  if (Array.isArray(arr)) {
    for (const s of arr) {
      if (metaMod.VALID_SKINS.includes(s)) set.add(s);
    }
  }
  return Array.from(set);
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function createAdvent({ pool, meta, validateInitData, readJson, send, rateLimit, upsertPlayer }) {
  async function getPlayerExtras(db, tgId, now) {
    const r = await db.query(
      'SELECT active_skin, unlocked_skins, start_shields, vip_until, x2_until FROM players WHERE tg_id = $1',
      [tgId]
    );
    const row = r.rows[0] || {};
    const unlockedSkins = normUnlocked(row.unlocked_skins);
    const activeSkin = unlockedSkins.includes(row.active_skin) ? row.active_skin : 'cap';
    const nowMs = now.getTime();
    const vipUntil = row.vip_until && new Date(row.vip_until).getTime() > nowMs ? new Date(row.vip_until).toISOString() : null;
    const x2Until = row.x2_until && new Date(row.x2_until).getTime() > nowMs ? new Date(row.x2_until).toISOString() : null;
    return {
      activeSkin,
      unlockedSkins,
      startShields: Math.max(0, row.start_shields || 0),
      vipUntil,
      x2Until,
      x2Active: !!x2Until,
    };
  }

  async function buildAdventState(db, tgId, now) {
    const today = metaMod.mskDateStr(now);
    const claimsRes = await db.query(
      'SELECT day_date, reward_type, reward_detail, claimed_at FROM advent_claims WHERE tg_id = $1',
      [tgId]
    );
    const claims = new Map();
    for (const c of claimsRes.rows) claims.set(c.day_date, c);
    let hasUnclaimedToday = false;
    const days = ADVENT_DAYS.map((d) => {
      const claim = claims.get(d.date);
      let status = 'locked';
      if (claim) {
        status = 'claimed';
      } else if (d.date === today) {
        status = 'available';
        hasUnclaimedToday = true;
      } else if (d.date < today) {
        status = 'missed';
      }
      return {
        date: d.date,
        dayNum: d.dayNum,
        label: d.label,
        type: d.type,
        title: d.title,
        desc: d.desc,
        icon: d.icon,
        status,
        claimedDetail: claim ? claim.reward_detail : null,
      };
    });
    const player = await getPlayerExtras(db, tgId, now);
    return {
      today,
      active: today >= ADVENT_DAYS[0].date && today <= ADVENT_DAYS[ADVENT_DAYS.length - 1].date,
      hasUnclaimedToday,
      days,
      player,
    };
  }

  async function hasUnclaimedToday(db, tgId, now) {
    const today = metaMod.mskDateStr(now);
    if (!DAY_BY_DATE.has(today)) return false;
    const r = await db.query('SELECT 1 FROM advent_claims WHERE tg_id = $1 AND day_date = $2', [tgId, today]);
    return r.rows.length === 0;
  }

  async function applyReward(client, tgId, seasonId, dayDef, now) {
    const prow = await client.query('SELECT unlocked_skins, active_skin FROM players WHERE tg_id = $1 FOR UPDATE', [tgId]);
    const unlocked = normUnlocked(prow.rows[0] && prow.rows[0].unlocked_skins);
    let spec = dayDef;
    let fromMystery = false;

    if (dayDef.type === 'mystery') {
      fromMystery = true;
      const unownedNy = ['santa', 'reindeer', 'tree', 'snowman', 'sweater', 'dino'].filter((s) => !unlocked.includes(s));
      const poolRewards = [
        { type: 'score', amount: 10000, title: '+10 000 очков', icon: 'score' },
        { type: 'lives', amount: 10, title: '+10 жизней', icon: 'lives' },
        { type: 'shield', amount: 3, title: 'Щит на 3 игры', icon: 'shield' },
        { type: 'vip', hours: 12, title: 'VIP на 12 часов', icon: 'vip' },
        { type: 'x2', title: 'Множитель x2 до конца дня', icon: 'x2' },
      ];
      if (unownedNy.length) {
        const chosen = pickRandom(unownedNy);
        const icon = chosen === 'santa' ? 'skin_santa' : chosen === 'dino' ? 'skin_dino' : 'skin_ny';
        poolRewards.push({ type: 'skin', skin: chosen, title: 'Скин: ' + (SKIN_LABELS[chosen] || chosen), icon });
      }
      spec = pickRandom(poolRewards);
    }

    const detail = {
      type: spec.type,
      title: spec.title,
      icon: spec.icon || dayDef.icon,
      fromMystery,
    };

    if (spec.type === 'shield') {
      const amt = spec.amount || 1;
      await client.query('UPDATE players SET start_shields = COALESCE(start_shields, 0) + $2 WHERE tg_id = $1', [tgId, amt]);
      detail.amount = amt;
      detail.message = amt === 1 ? 'Щит получен: он защитит Коржика в следующей игре.' : ('Щиты получены: защитят Коржика в следующих ' + amt + ' играх.');
    } else if (spec.type === 'skins_bundle') {
      const skinPool = Array.isArray(spec.skins) && spec.skins.length ? spec.skins : ['reindeer', 'tree', 'snowman', 'sweater', 'dino'];
      for (const s of skinPool) {
        if (!unlocked.includes(s)) unlocked.push(s);
      }
      await client.query('UPDATE players SET unlocked_skins = $2 WHERE tg_id = $1', [tgId, unlocked]);
      const labels = skinPool.map((s) => (s === 'sweater' ? 'Свитер' : (SKIN_LABELS[s] || s)));
      detail.skins = skinPool.slice();
      detail.skinLabels = labels;
      detail.title = 'Все 5 скинов';
      detail.message = 'Все 5 скинов открыты в «СКИНЫ»: ' + labels.join(', ') + '!';
    } else if (spec.type === 'ny_skin') {
      const skinPool = spec.skins || metaMod.NY_SKINS;
      const unowned = skinPool.filter((s) => !unlocked.includes(s));
      const chosen = pickRandom(unowned.length ? unowned : skinPool);
      if (!unlocked.includes(chosen)) unlocked.push(chosen);
      await client.query('UPDATE players SET unlocked_skins = $2, active_skin = $3 WHERE tg_id = $1', [tgId, unlocked, chosen]);
      detail.skin = chosen;
      detail.skinLabel = SKIN_LABELS[chosen] || chosen;
      detail.title = 'Скин: ' + detail.skinLabel;
      detail.message = 'Новый костюм «' + detail.skinLabel + '» уже надет на Коржика!';
    } else if (spec.type === 'skin') {
      const chosen = spec.skin;
      if (!unlocked.includes(chosen)) unlocked.push(chosen);
      await client.query('UPDATE players SET unlocked_skins = $2, active_skin = $3 WHERE tg_id = $1', [tgId, unlocked, chosen]);
      detail.skin = chosen;
      detail.skinLabel = SKIN_LABELS[chosen] || chosen;
      detail.title = 'Скин: ' + detail.skinLabel;
      detail.message = 'Костюм «' + detail.skinLabel + '» разблокирован и надет!';
    } else if (spec.type === 'score') {
      const amt = spec.amount || 10000;
      await client.query(
        'INSERT INTO score_grants (season_id, tg_id, kind, amount, meta) VALUES ($1, $2, $3, $4, $5)',
        [seasonId, tgId, 'advent', amt, { day: dayDef.date, fromMystery }]
      );
      detail.amount = amt;
      detail.message = '+' + amt.toLocaleString('ru-RU') + ' очков добавлено в «Общий результат»!';
    } else if (spec.type === 'lives') {
      const amt = spec.amount || 5;
      await client.query(
        'INSERT INTO life_grants (tg_id, kind, amount, meta) VALUES ($1, $2, $3, $4)',
        [tgId, 'advent', amt, { day: dayDef.date, fromMystery }]
      );
      detail.amount = amt;
      detail.message = '+' + amt + ' жизней добавлено к твоим попыткам!';
    } else if (spec.type === 'vip') {
      const hours = spec.hours || 12;
      const until = new Date(now.getTime() + hours * 3600 * 1000);
      await client.query(
        'UPDATE players SET vip_until = GREATEST(COALESCE(vip_until, $2), $2) WHERE tg_id = $1',
        [tgId, until.toISOString()]
      );
      detail.hours = hours;
      detail.vipUntil = until.toISOString();
      detail.message = 'VIP-пропуск на ' + hours + ' часов (100 жизней) активен!';
    } else if (spec.type === 'x2') {
      const endOfDay = metaMod.mskDayEnd(dayDef.date);
      const until = endOfDay.getTime() > now.getTime() ? endOfDay : new Date(now.getTime() + 12 * 3600 * 1000);
      await client.query(
        'UPDATE players SET x2_until = GREATEST(COALESCE(x2_until, $2), $2) WHERE tg_id = $1',
        [tgId, until.toISOString()]
      );
      detail.x2Until = until.toISOString();
      detail.message = 'Множитель x2 на очки активен до конца дня (по Москве)!';
    }

    return detail;
  }

  async function handleAdventGet(req, res) {
    const initData = req.headers['x-telegram-init-data'] || '';
    const auth = validateInitData(String(initData));
    if (!auth.ok) return send(req, res, 401, { ok: false, error: auth.error });
    const u = auth.user;
    if (!rateLimit('u-adv:' + u.id, 60, 60 / 60)) return send(req, res, 429, { ok: false, error: 'rate_limited' });
    const row = await upsertPlayer(pool, u);
    if (row && row.banned) return send(req, res, 403, { ok: false, error: 'banned' });
    const now = getEffectiveNow(req);
    const state = await buildAdventState(pool, u.id, now);
    return send(req, res, 200, Object.assign({ ok: true }, state));
  }

  async function handleAdventClaim(req, res) {
    const body = await readJson(req);
    const auth = validateInitData(body.initData || req.headers['x-telegram-init-data'] || '');
    if (!auth.ok) return send(req, res, 401, { ok: false, error: auth.error });
    const u = auth.user;
    if (!rateLimit('u-advc:' + u.id, 30, 30 / 60)) return send(req, res, 429, { ok: false, error: 'rate_limited' });
    const row = await upsertPlayer(pool, u);
    if (row && row.banned) return send(req, res, 403, { ok: false, error: 'banned' });
    const now = getEffectiveNow(req, body);
    const today = metaMod.mskDateStr(now);
    const date = typeof body.date === 'string' ? body.date.trim() : today;
    const dayDef = DAY_BY_DATE.get(date);
    if (!dayDef) return send(req, res, 400, { ok: false, error: 'invalid_day' });
    if (date !== today) {
      return send(req, res, 400, { ok: false, error: date < today ? 'day_missed' : 'day_locked', today });
    }
    const seasonId = await meta.currentSeason();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const existing = await client.query(
        'SELECT reward_detail FROM advent_claims WHERE tg_id = $1 AND day_date = $2',
        [u.id, date]
      );
      if (existing.rows.length) {
        await client.query('COMMIT');
        const state = await buildAdventState(pool, u.id, now);
        return send(req, res, 200, Object.assign({ ok: true, alreadyClaimed: true, reward: existing.rows[0].reward_detail }, state));
      }
      const reward = await applyReward(client, u.id, seasonId, dayDef, now);
      await client.query(
        'INSERT INTO advent_claims (tg_id, day_date, reward_type, reward_detail) VALUES ($1, $2, $3, $4)',
        [u.id, date, reward.type, reward]
      );
      await client.query('COMMIT');
      const state = await buildAdventState(pool, u.id, now);
      return send(req, res, 200, Object.assign({ ok: true, alreadyClaimed: false, reward }, state));
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (_) {}
      throw e;
    } finally {
      client.release();
    }
  }

  async function handleSkinSet(req, res) {
    const body = await readJson(req);
    const auth = validateInitData(body.initData || req.headers['x-telegram-init-data'] || '');
    if (!auth.ok) return send(req, res, 401, { ok: false, error: auth.error });
    const u = auth.user;
    if (!rateLimit('u-skin:' + u.id, 60, 60 / 60)) return send(req, res, 429, { ok: false, error: 'rate_limited' });
    const row = await upsertPlayer(pool, u);
    if (row && row.banned) return send(req, res, 403, { ok: false, error: 'banned' });
    const skin = typeof body.skin === 'string' ? body.skin.trim() : '';
    if (!metaMod.VALID_SKINS.includes(skin)) return send(req, res, 400, { ok: false, error: 'invalid_skin' });
    const unlocked = normUnlocked(row.unlocked_skins);
    if (!unlocked.includes(skin)) return send(req, res, 403, { ok: false, error: 'skin_locked', unlockedSkins: unlocked });
    await pool.query('UPDATE players SET active_skin = $2 WHERE tg_id = $1', [u.id, skin]);
    return send(req, res, 200, { ok: true, activeSkin: skin, unlockedSkins: unlocked });
  }

  // Preview-only helpers (completely disabled unless PREVIEW_MODE=true)
  async function handlePreviewAction(req, res, action) {
    if (!isPreviewMode()) return send(req, res, 404, { ok: false, error: 'not_found' });
    const body = await readJson(req);
    const auth = validateInitData(body.initData || req.headers['x-telegram-init-data'] || '');
    if (!auth.ok) return send(req, res, 401, { ok: false, error: auth.error });
    const u = auth.user;
    await upsertPlayer(pool, u);
    const now = getEffectiveNow(req, body);
    if (action === 'reset') {
      await pool.query('DELETE FROM advent_claims WHERE tg_id = $1', [u.id]);
      await pool.query('DELETE FROM score_grants WHERE tg_id = $1 AND kind = $2', [u.id, 'advent']);
      await pool.query('DELETE FROM life_grants WHERE tg_id = $1 AND kind = $2', [u.id, 'advent']);
      await pool.query(
        "UPDATE players SET start_shields = 0, vip_until = NULL, x2_until = NULL, active_skin = 'cap', unlocked_skins = ARRAY['default','cap'] WHERE tg_id = $1",
        [u.id]
      );
      const state = await buildAdventState(pool, u.id, now);
      return send(req, res, 200, Object.assign({ ok: true, reset: true }, state));
    }
    if (action === 'unlock-skins') {
      await pool.query('UPDATE players SET unlocked_skins = $2 WHERE tg_id = $1', [u.id, metaMod.VALID_SKINS]);
      const state = await buildAdventState(pool, u.id, now);
      return send(req, res, 200, Object.assign({ ok: true }, state));
    }
    if (action === 'add-lives') {
      await pool.query('INSERT INTO life_grants (tg_id, kind, amount, meta) VALUES ($1, $2, $3, $4)', [u.id, 'preview', 5, { preview: true }]);
      return send(req, res, 200, { ok: true, added: 5 });
    }
    return send(req, res, 404, { ok: false, error: 'unknown_action' });
  }

  return {
    ADVENT_DAYS,
    SKIN_LABELS,
    getEffectiveNow,
    getPlayerExtras,
    buildAdventState,
    hasUnclaimedToday,
    handleAdventGet,
    handleAdventClaim,
    handleSkinSet,
    handlePreviewAction,
  };
}

module.exports = { createAdvent, ADVENT_DAYS, SKIN_LABELS, getEffectiveNow, isPreviewMode };
