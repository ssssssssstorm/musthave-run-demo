// Telegram bot /start webhook + setWebhook / descriptions on boot.
// Uses TELEGRAM_BOT_TOKEN from the environment. Never logs the token or the webhook secret path.
'use strict';

const https = require('https');
const crypto = require('crypto');

const MENU_URL = process.env.MENU_BUTTON_URL || 'https://ssssssssstorm.github.io/musthave-run-demo/';
const PUBLIC_API = (process.env.API_PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || 'https://musthave-run-api.onrender.com').replace(/\/+$/, '');
const DEFAULT_BOT_USERNAME = 'musthave_run_bot';
const BOT_DISPLAY_NAME = 'MUSTHAVE RUN 🐾';


const START_HTML = [
  'MUSTHAVE RUN 💖',
  '',
  '🐾 Коржик, как самый милый и младший сотрудник лаунжа, был отправлен за новинкой. ',
  '',
  '<b>МАНГО, ПЕРСИК И АНАНАС</b>',
  'Микс сочной мякоти манго и нежного персика с ананасовым соком.',
  '',
  'Помоги Коржику собрать ингредиенты для аромата, преодолевая препятствия:',
  '',
  '▫️один тап – обычный прыжок',
  '▫️двойной тап – высокий прыжок',
  '▫️свайп вниз – пригнуться',
  '',
  'Не упускай возможности собрать все фрукты! Чем больше ингредиентов, тем сильнее похвалят Коржика!',
  '',
  'Первые пять игроков в рейтинге получат от нас блогер-бокс с новым ароматом MUSTHAVE! Удачи 🔥💖 ',
  '',
  'У тебя 5 попыток в сутки. Через 24 часа возвращайся в игру, чтобы ставить новые рекорды! ',
  '',
  'Нажми «Играть 🎮» внизу, чтобы начать забег! 🐾',
].join('\n');

const SHORT_DESC = '🐾 Коржик бежит за новым вкусом MUSTHAVE: Манго-Персик-Ананас! Тапай, пригибайся, жми «Старт». 5 попыток в сутки.';
const LONG_DESC = [
  'Коржик отправился за ингредиентами для нового аромата МАНГО, ПЕРСИК И АНАНАС 🐾 Помоги ему собрать как можно больше фруктов и преодолеть препятствия в новой игре MUSTHAVE RUN!',
  'Нажимай «СТАРТ», чтобы продолжить.',
].join('\n\n');

function secrets() {
  const token = process.env.TELEGRAM_BOT_TOKEN || '';
  if (!token) return null;
  return {
    token,
    pathKey: crypto.createHmac('sha256', token).update('musthave-run-tg-webhook').digest('hex').slice(0, 32),
    secret: crypto.createHmac('sha256', token).update('musthave-run-tg-secret').digest('hex'),
  };
}

function tgOnce(method, body, tok, timeoutMs) {
  const payload = body ? JSON.stringify(body) : '';
  const options = {
    hostname: 'api.telegram.org',
    path: '/bot' + tok + '/' + method,
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {},
    // A fresh socket each time: reused keep-alive sockets were reset by Telegram ("net" errors).
    agent: false,
  };
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    const req = https.request(options, (res) => {
      let d = '';
      res.on('data', (c) => { d += c; });
      res.on('end', () => {
        try { finish(JSON.parse(d)); } catch (_) { finish({ ok: false, description: 'bad_json', transient: true }); }
      });
    });
    req.on('error', (e) => finish({ ok: false, description: 'net', code: e && e.code, transient: true }));
    req.setTimeout(timeoutMs, () => { try { req.destroy(); } catch (_) {} finish({ ok: false, description: 'timeout', transient: true }); });
    if (payload) req.write(payload);
    req.end();
  });
}

async function tg(method, body, token) {
  const tok = token || (process.env.TELEGRAM_BOT_TOKEN || '');
  if (!tok) return { ok: false, description: 'no_token' };
  let r = await tgOnce(method, body, tok, 8000);
  for (let i = 0; i < 2 && r && r.transient; i++) {
    await new Promise((res) => setTimeout(res, 300 + i * 700));
    r = await tgOnce(method, body, tok, 8000);
  }
  if (r && r.transient) console.log('[tg] ' + method + ' failed ' + r.description + (r.code ? ' ' + r.code : ''));
  return r;
}

function isStartCommand(text) {
  if (typeof text !== 'string') return false;
  const first = text.trim().split(/\s+/)[0] || '';
  return first === '/start' || first.indexOf('/start@') === 0;
}

function startPayload() {
  return {
    text: START_HTML,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: {
      inline_keyboard: [[{ text: 'Играть 🎮', web_app: { url: MENU_URL } }]],
    },
  };
}

function parseStartPayload(text) {
  if (typeof text !== 'string') return '';
  const parts = text.trim().split(/\s+/);
  if (!parts.length) return '';
  const first = parts[0] || '';
  if (first !== '/start' && first.indexOf('/start@') !== 0) return '';
  return parts[1] || '';
}

let hooks = { onStart: null };

function setHooks(h) {
  hooks = Object.assign({}, hooks, h || {});
}

async function sendStart(chatId) {
  const body = Object.assign({ chat_id: chatId }, startPayload());
  return tg('sendMessage', body);
}

async function sendChatMessage(chatId, text, extra) {
  const body = Object.assign({ chat_id: chatId, text: String(text || '').slice(0, 4000), disable_web_page_preview: true }, extra || {});
  return tg('sendMessage', body);
}

function stubChatMember(userId) {
  if (process.env.MH_TG_STUB !== '1') return null;
  if (process.env.MH_TG_STUB_GATE_ERR) {
    return { ok: false, description: String(process.env.MH_TG_STUB_GATE_ERR) };
  }
  // Stub bot id is 1 (see getMe). Default: the bot is a channel admin unless MH_TG_STUB_BOT_ADMIN=0.
  if (String(userId) === '1') {
    const admin = process.env.MH_TG_STUB_BOT_ADMIN !== '0';
    return { ok: true, result: { status: admin ? 'administrator' : 'left' } };
  }
  let map = {};
  try { map = JSON.parse(process.env.MH_TG_STUB_MEMBERS || '{}'); } catch (_) { map = {}; }
  const st = map[String(userId)] || 'left';
  const isMember = st === 'restricted' ? true : (st === 'member' || st === 'administrator' || st === 'creator');
  return { ok: true, result: { status: st, is_member: st === 'restricted' ? true : undefined } };
}

async function getChatMember(chatId, userId) {
  const stub = stubChatMember(userId);
  if (stub) return stub;
  return tg('getChatMember', { chat_id: chatId, user_id: userId });
}

let cachedMe = null;
async function getMe() {
  if (process.env.MH_TG_STUB === '1') {
    return { ok: true, result: { id: 1, username: DEFAULT_BOT_USERNAME } };
  }
  if (cachedMe && cachedMe.ok) return cachedMe;
  cachedMe = await tg('getMe');
  return cachedMe;
}

function normalizeBotUsername(raw) {
  return String(raw || '').trim().replace(/^@+/, '');
}

async function getBotUsername() {
  try {
    const me = await getMe();
    const u = me && me.ok && me.result && me.result.username;
    const name = normalizeBotUsername(u);
    if (name) return name;
  } catch (_) {}
  return DEFAULT_BOT_USERNAME;
}

// Referral link: a direct Mini App link works only when the Main Mini App is enabled in BotFather.
// Otherwise use a /start deep link: the bot stores the payload and answers with the Play button.
let mainAppCache = { t: 0, on: false };
async function hasMainWebApp() {
  if (process.env.MH_TG_STUB === '1') return process.env.MH_TG_STUB_MAIN_APP === '1';
  const now = Date.now();
  if (now - mainAppCache.t < 10 * 60 * 1000) return mainAppCache.on;
  const me = await tg('getMe');
  if (me && me.ok && me.result) {
    cachedMe = me;
    mainAppCache = { t: now, on: !!me.result.has_main_web_app };
  } else {
    mainAppCache.t = now - 9 * 60 * 1000; // retry in a minute
  }
  return mainAppCache.on;
}

async function referralLink(userId) {
  const name = await getBotUsername();
  const main = await hasMainWebApp();
  return 'https://t.me/' + name + (main ? '?startapp=ref_' : '?start=ref_') + userId;
}

function invalidateMe() {
  cachedMe = null;
}

async function handleWebhook(req, res, readJson) {
  const sec = secrets();
  if (!sec) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end('{"ok":false}');
    return;
  }
  const hdr = String(req.headers['x-telegram-bot-api-secret-token'] || '');
  if (hdr !== sec.secret) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end('{"ok":false}');
    return;
  }
  let update;
  try { update = await readJson(req, 64 * 1024); } catch (e) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end('{"ok":false}');
    return;
  }
  const msg = update && update.message;
  if (msg && isStartCommand(msg.text) && msg.chat && msg.chat.id) {
    const payload = parseStartPayload(msg.text);
    if (typeof hooks.onStart === 'function') {
      try { await hooks.onStart(msg, payload); } catch (e) { console.error('[tg] onStart', e && e.message); }
    }
    const sent = await sendStart(msg.chat.id);
    if (!sent.ok) console.log('[tg] start_send_fail', sent.description || 'err');
    else console.log('[tg] start_ok');
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end('{"ok":true}');
}

function webhookPathSuffix() {
  const sec = secrets();
  return sec ? sec.pathKey : null;
}

function matchesWebhookPath(pathname) {
  const sec = secrets();
  return !!(sec && pathname === '/api/tg/webhook/' + sec.pathKey);
}

async function syncBot() {
  const sec = secrets();
  if (!sec) {
    console.log('[tg] skipped no_token');
    return { ok: false, reason: 'no_token' };
  }
  invalidateMe();
  const username = await getBotUsername();
  const hookUrl = PUBLIC_API + '/api/tg/webhook/' + sec.pathKey;
  const setW = await tg('setWebhook', {
    url: hookUrl,
    secret_token: sec.secret,
    allowed_updates: ['message'],
    drop_pending_updates: false,
  }, sec.token);
  const info = await tg('getWebhookInfo', null, sec.token);
  const desc = await tg('setMyDescription', { description: LONG_DESC }, sec.token);
  const shortD = await tg('setMyShortDescription', { short_description: SHORT_DESC }, sec.token);
  const nameRes = await tg('setMyName', { name: BOT_DISPLAY_NAME }, sec.token);
  const cmds = await tg('setMyCommands', {
    commands: [{ command: 'start', description: 'Играть в MUSTHAVE RUN' }],
  }, sec.token);
  let menu = { set_ok: false, get_ok: false, type: '', text: '', url: '' };
  try {
    const menuMod = require('./set-menu-button');
    const mr = await menuMod.syncMenuButton();
    const got = (mr && mr.got) || {};
    menu = {
      set_ok: !!(mr && mr.setRes && mr.setRes.ok),
      get_ok: !!(mr && mr.getRes && mr.getRes.ok),
      type: got.type || '',
      text: got.text || '',
      url: got.url || '',
    };
  } catch (e) {
    console.error('[menu] failed', e && e.message);
  }
  const infoUrl = info && info.result && info.result.url ? String(info.result.url) : '';
  const pathOk = infoUrl.indexOf('/api/tg/webhook/') !== -1 && infoUrl.indexOf(sec.pathKey) !== -1;
  const lastErr = (info && info.result && info.result.last_error_message) || '';
  const menuOk = !!(menu.set_ok && menu.url);
  console.log('[tg] bot=@' + username +
    ' webhook set_ok=' + !!setW.ok +
    (setW.description ? ' set_desc=' + String(setW.description).slice(0, 80) : '') +
    ' get_ok=' + !!info.ok +
    ' path_ok=' + pathOk +
    ' pending=' + ((info.result && info.result.pending_update_count) || 0) +
    (lastErr ? ' last_err=' + String(lastErr).slice(0, 80) : '') +
    ' desc_ok=' + !!desc.ok +
    ' short_ok=' + !!shortD.ok +
    ' name_ok=' + !!nameRes.ok +
    ' commands_ok=' + !!cmds.ok +
    ' menu_ok=' + menuOk +
    (menu.text ? ' menu_text=' + String(menu.text).slice(0, 24) : ''));
  return {
    ok: !!(setW.ok && pathOk && menuOk),
    pathOk,
    username,
    commandsOk: !!cmds.ok,
    descOk: !!desc.ok,
    shortOk: !!shortD.ok,
    menu: menu,
  };
}

async function webhookStatus() {
  const info = await tg('getWebhookInfo');
  const r = (info && info.result) || {};
  const url = String(r.url || '');
  let host = '';
  try { host = url ? new URL(url).host : ''; } catch (_) {}
  const sec = secrets();
  const pathOk = !!(sec && url.indexOf('/api/tg/webhook/' + sec.pathKey) !== -1);
  const username = await getBotUsername();
  let menu = { type: '', text: '', url: '' };
  try {
    const raw = await tg('getChatMenuButton');
    const mr = raw && raw.result ? raw.result : {};
    menu = {
      type: mr.type || '',
      text: mr.text || '',
      url: mr.web_app && mr.web_app.url ? mr.web_app.url : '',
    };
  } catch (_) {}
  return {
    ok: !!info.ok,
    host,
    pathSet: pathOk,
    pending: r.pending_update_count || 0,
    lastError: r.last_error_message || '',
    lastErrorAt: r.last_error_date || 0,
    maxConnections: r.max_connections || 0,
    botUsername: username,
    menu: menu,
  };
}

module.exports = {
  handleWebhook,
  matchesWebhookPath,
  webhookPathSuffix,
  syncBot,
  webhookStatus,
  startPayload,
  isStartCommand,
  parseStartPayload,
  setHooks,
  tg,
  sendChatMessage,
  getChatMember,
  getMe,
  getBotUsername,
  invalidateMe,
  hasMainWebApp,
  referralLink,
  DEFAULT_BOT_USERNAME,
  BOT_DISPLAY_NAME,
  secrets,
};
