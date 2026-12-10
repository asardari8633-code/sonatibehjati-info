const REPO = 'asardari8633-code/sonatibehjati-info';
const BRANCH = 'main';
const CONTENTS = 'https://api.github.com/repos/' + REPO + '/contents/cards.json';
const SITE_ORIGIN = 'https://asardari8633-code.github.io';
const STYLES = new Set(['navy', 'forest', 'plum', 'sand', 'berry', 'teal', 'charcoal', 'rose', 'sky', 'sage']);
const MESSAGES = {add: 'Add payment card', edit: 'Edit payment card', remove: 'Remove payment card'};

function reply(status, body, origin) {
  const headers = {
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff'
  };
  if (origin === SITE_ORIGIN) {
    headers['Access-Control-Allow-Origin'] = SITE_ORIGIN;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
  }
  return new Response(body == null ? null : JSON.stringify(body), {
    status,
    headers: {...headers, 'Content-Type': 'application/json; charset=utf-8'}
  });
}
function dataError(status, code) {
  return Object.assign(new Error(code), {status, code});
}
function fromBase64(input) {
  return new TextDecoder().decode(Uint8Array.from(atob(input), value => value.charCodeAt(0)));
}
function toBase64(input) {
  let binary = '';
  for (const byte of new TextEncoder().encode(input)) binary += String.fromCharCode(byte);
  return btoa(binary);
}
async function github(env, method, data) {
  let response;
  try {
    response = await fetch(CONTENTS + (method === 'GET' ? '?ref=' + BRANCH : ''), {
      method,
      signal: AbortSignal.timeout(10000),
      headers: {
        'Accept': 'application/vnd.github+json',
        'Authorization': 'Bearer ' + env.REPO_CONTENTS_TOKEN,
        'Content-Type': 'application/json',
        'User-Agent': 'Behjati-card-manager'
      },
      body: data ? JSON.stringify(data) : undefined
    });
  } catch {
    throw dataError(502, 'github_unavailable');
  }
  if (method === 'PUT' && [409, 422].includes(response.status)) throw dataError(409, 'changed');
  if ([401, 403, 404].includes(response.status)) throw dataError(503, 'unavailable');
  if (!response.ok) throw dataError(502, 'github_unavailable');
  return response.json();
}
async function snapshot(env) {
  const file = await github(env, 'GET');
  try {
    const cards = JSON.parse(fromBase64(file.content));
    if (file.encoding !== 'base64' || !Array.isArray(cards) || !/^[a-f0-9]{40}$/.test(file.sha)) throw Error();
    return {sha: file.sha, cards};
  } catch {
    throw dataError(502, 'github_unavailable');
  }
}
function checked(value, size, required = false) {
  if (typeof value !== 'string' || value.length > size || (required && !value.trim())) throw dataError(400, 'invalid_card');
  return value.trim();
}
function verifyCardNumber(number) {
  return /^\d{16}$/.test(number) && [...number].reverse().reduce((sum, digit, index) => {
    const doubled = Number(digit) * (index % 2 + 1);
    return sum + (doubled > 9 ? doubled - 9 : doubled);
  }, 0) % 10 === 0;
}
function verifyIban(number) {
  return /^IR\d{24}$/.test(number) && BigInt(number.slice(4) + '1827' + number.slice(2, 4)) % 97n === 1n;
}
function record(input, id, previous) {
  if (!input || typeof input !== 'object' || !STYLES.has(input.style)) throw dataError(400, 'invalid_card');
  if (previous?.info) {
    if (!Array.isArray(input.info) || input.info.length !== previous.info.length) throw dataError(400, 'invalid_card');
    return {...previous, style: input.style, heading: checked(input.heading, 80, true), info: input.info.map((row, i) => {
      const value = checked(row?.v, 180, true);
      return {...previous.info[i], l: checked(row?.l, 40, true), v: value, d: value === previous.info[i].v ? previous.info[i].d : ''};
    })};
  }
  const bank = checked(input.bank, 80, true);
  const title = checked(input.title, 80);
  const owner = checked(input.owner, 100, true);
  const card = checked(input.card, 24);
  const sheba = checked(input.sheba, 36);
  const account = checked(input.account, 30);
  if (!card && !sheba && !account) throw dataError(400, 'invalid_card');
  if (card && card !== previous?.card && !verifyCardNumber(card)) throw dataError(400, 'invalid_card');
  if (sheba && sheba !== previous?.sheba && !verifyIban(sheba)) throw dataError(400, 'invalid_card');
  if (account && account !== previous?.account && !/^\d{1,24}$/.test(account)) throw dataError(400, 'invalid_card');
  return {id, bank, title, owner, card, sheba, account, style: input.style};
}
async function smallJson(request) {
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) throw dataError(415, 'invalid_card');
  if (Number(request.headers.get('Content-Length')) > 4096 || !request.body) throw dataError(413, 'invalid_card');
  const reader = request.body.getReader();
  const buffer = new Uint8Array(4096);
  let length = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    if (length + value.byteLength > buffer.byteLength) {
      await reader.cancel();
      throw dataError(413, 'invalid_card');
    }
    buffer.set(value, length);
    length += value.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(buffer.subarray(0, length)));
  } catch {
    throw dataError(400, 'invalid_card');
  }
}
async function operation(request) {
  const input = await smallJson(request);
  if (!input || !Object.hasOwn(MESSAGES, input.type) || !/^[a-f0-9]{40}$/.test(input.sha)) throw dataError(400, 'invalid_card');
  if (input.type !== 'add' && (typeof input.id !== 'string' || input.id.length > 100)) throw dataError(400, 'invalid_card');
  return input;
}
async function update(request, env) {
  if (env.CARD_WRITE_LIMIT) {
    const key = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rate = await env.CARD_WRITE_LIMIT.limit({key});
    if (!rate.success) throw dataError(429, 'rate_limited');
  }
  const change = await operation(request);
  const current = await snapshot(env);
  if (change.sha !== current.sha) throw dataError(409, 'changed');
  const index = current.cards.findIndex(card => card.id === change.id);
  if (change.type !== 'add' && index < 0) throw dataError(409, 'changed');
  if (change.type === 'add') {
    if (current.cards.length >= 100) throw dataError(400, 'list_full');
    current.cards.push(record(change.card, 'n' + crypto.randomUUID()));
  } else if (change.type === 'edit') {
    current.cards[index] = record(change.card, change.id, current.cards[index]);
  } else {
    current.cards.splice(index, 1);
  }
  const result = await github(env, 'PUT', {
    branch: BRANCH,
    sha: current.sha,
    message: MESSAGES[change.type],
    content: toBase64(JSON.stringify(current.cards, null, 2) + '\n')
  });
  return {cards: current.cards, sha: result.content.sha};
}
const encoder = new TextEncoder();
const decoder = new TextDecoder();
function encodeBytes(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
const decodeBytes = text => Uint8Array.from(atob(text), value => value.charCodeAt(0));
async function keyFor(env, name, algorithm, usages) {
  const material = await crypto.subtle.digest('SHA-256', encoder.encode(name + ':' + env.RUNTIME_KEY));
  return crypto.subtle.importKey('raw', material, algorithm, false, usages);
}
async function signSession(env) {
  const expires = Date.now() + 1800000;
  const message = expires + '.' + crypto.randomUUID();
  const key = await keyFor(env, 'session', {name:'HMAC', hash:'SHA-256'}, ['sign']);
  const signed = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return {token: message + '.' + encodeBytes(new Uint8Array(signed)), expires};
}
async function verifySession(header, env) {
  const match = /^Bearer (\d{13}\.[a-f\d-]{36})\.([A-Za-z0-9+/]{43}=)$/.exec(header || '');
  if (!match || Number(match[1].slice(0, 13)) <= Date.now()) return false;
  const key = await keyFor(env, 'session', {name:'HMAC', hash:'SHA-256'}, ['verify']);
  return crypto.subtle.verify('HMAC', key, decodeBytes(match[2]), encoder.encode(match[1]));
}
async function samePin(value, secret) {
  const input = /^[0-9]{7}$/.test(value || '') ? value : 'invalid';
  const lists = await Promise.all([input, secret].map(item => crypto.subtle.digest('SHA-256', encoder.encode(item))));
  const left = new Uint8Array(lists[0]), right = new Uint8Array(lists[1]);
  return left.reduce((diff, byte, i) => diff | (byte ^ right[i]), 0) === 0;
}
async function countLogin(env, request) {
  const period = Math.floor(Date.now() / 900000);
  const remote = request.headers.get('CF-Connecting-IP') || 'unknown';
  const keyed = await crypto.subtle.digest('SHA-256', encoder.encode(remote + ':' + env.RUNTIME_KEY));
  const quota = 'ip:' + encodeBytes(new Uint8Array(keyed));
  const increment = name => env.DB.prepare(
    'INSERT INTO login_counts (name, period, attempts) VALUES (?, ?, 1) ' +
    'ON CONFLICT(name) DO UPDATE SET attempts = CASE WHEN period = excluded.period THEN attempts + 1 ELSE 1 END, ' +
    'period = excluded.period RETURNING attempts'
  ).bind(name, period);
  const [global, individual] = await env.DB.batch([
    increment('all'), increment(quota), env.DB.prepare('DELETE FROM login_counts WHERE period < ?').bind(period - 1)
  ]);
  if (global.results[0].attempts > 30 || individual.results[0].attempts > 7) throw dataError(429, 'rate_limited');
}
async function storedCredential(env) {
  if (env.REPO_CONTENTS_TOKEN) return env.REPO_CONTENTS_TOKEN;
  const saved = await env.DB.prepare("SELECT iv, payload FROM service_config WHERE name = 'github'").first();
  if (!saved) return '';
  const key = await keyFor(env, 'repository', 'AES-GCM', ['decrypt']);
  const clear = await crypto.subtle.decrypt({name:'AES-GCM', iv:decodeBytes(saved.iv)}, key, decodeBytes(saved.payload));
  return decoder.decode(clear);
}
function setupPage(message = '', form = true, status = 200) {
  return new Response(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>اتصال به گیت‌هاب</title>
  <body style="font:18px Tahoma,sans-serif;line-height:1.75;color:#172e2a;padding:25px;max-width:560px;margin:6vh auto;background:#f7f5ef">
  <h1>اتصال اولیهٔ گیت‌هاب</h1>
  ${message ? '<p role="status">' + message + '</p>' : ''}
  ${form ? '<p>کلید Fine-grained مخزن <bdi>sonatibehjati-info</bdi> را اینجا وارد کنید. این مرحله فقط برای مالک سایت است.</p><form method="post"><label for="key">کلید دسترسی گیت‌هاب</label><input id="key" name="key" type="password" dir="ltr" autocomplete="off" required maxlength="255" style="display:block;width:100%;padding:10px;font:inherit;box-sizing:border-box"><button type="submit" style="margin-top:16px;background:#205a4b;color:white;padding:10px 20px;font:inherit;border:0;border-radius:6px">اتصال مخزن</button></form>' : ''}
  </body></html>`, {status, headers: {
    'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store',
    'Referrer-Policy':'no-referrer', 'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"
  }});
}
async function setup(request, url, env) {
  if (env.SETUP_ENABLED !== 'yes' || !request.headers.get('oai-authenticated-user-id')) return setupPage('این بخش فقط برای راه‌اندازی توسط مالک در دسترس است.', false, 403);
  if (await storedCredential(env)) return setupPage('اتصال گیت‌هاب قبلاً ثبت شده است.', false);
  if (request.method === 'GET') return setupPage();
  if (request.method !== 'POST' || request.headers.get('Origin') !== url.origin) return setupPage('درخواست نامعتبر است.', false, 403);
  const input = (await request.formData()).get('key');
  const token = typeof input === 'string' ? input.trim() : '';
  if (!/^github_pat_[A-Za-z0-9_]{20,}$/.test(token) || token.length > 255) return setupPage('کلید Fine-grained معتبر را وارد کنید.', true, 400);
  try {
    await snapshot({REPO_CONTENTS_TOKEN:token});
  } catch {
    return setupPage('اتصال مخزن برقرار نشد. دسترسی کلید به همین مخزن را بررسی کنید.', true, 400);
  }
  const key = await keyFor(env, 'repository', 'AES-GCM', ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const payload = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, encoder.encode(token));
  await env.DB.prepare('INSERT OR IGNORE INTO service_config (name, iv, payload) VALUES (?, ?, ?)')
    .bind('github', encodeBytes(iv), encodeBytes(new Uint8Array(payload))).run();
  return setupPage('اتصال گیت‌هاب ثبت شد. می‌توانید این پنجره را ببندید.', false);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const url = new URL(request.url);
    try {
      if (url.pathname === '/setup') return setup(request, url, env);
      if (!['/cards', '/login'].includes(url.pathname)) return reply(404, {code: 'not_found'}, origin);
      if (origin && origin !== SITE_ORIGIN) return reply(403, {code: 'not_allowed'}, origin);
      if (request.method === 'OPTIONS' && origin === SITE_ORIGIN) return reply(204, null, origin);
      if (request.method === 'POST' && origin !== SITE_ORIGIN) return reply(403, {code: 'not_allowed'}, origin);
      if (!env.RUNTIME_KEY || !env.MANAGER_PIN) return reply(503, {code: 'unavailable'}, origin);
      if (url.pathname === '/login' && request.method === 'POST') {
        const input = await smallJson(request);
        await countLogin(env, request);
        if (!await samePin(input?.pin, env.MANAGER_PIN)) return reply(401, {code:'wrong_pin'}, origin);
        return reply(200, await signSession(env), origin);
      }
      if (url.pathname === '/cards' && ['GET', 'POST'].includes(request.method)) {
        if (request.method === 'POST' && !await verifySession(request.headers.get('Authorization'), env)) return reply(401, {code:'login_required'}, origin);
        const token = await storedCredential(env);
        if (!token) return reply(503, {code:'unavailable'}, origin);
        const target = {REPO_CONTENTS_TOKEN:token, CARD_WRITE_LIMIT:env.CARD_WRITE_LIMIT};
        if (request.method === 'GET') return reply(200, await snapshot(target), origin);
        return reply(200, await update(request, target), origin);
      }
      return reply(405, {code: 'not_allowed'}, origin);
    } catch (error) {
      return reply(error.status || 502, {code: error.code || 'github_unavailable'}, origin);
    }
  }
};
