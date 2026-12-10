const BANKS={
"مشخصات":["#2f2b26","م","#0b0a09","#e9c874"],
"ملی ایران":["#1456a6","م","#061a3f","#f2d78e"],"ملت":["#c8102e","ملت"],"صادرات":["#3a3f9b","ص","#0f1238","#f0c987"],"سپه":["#e8710a","سپه"],
"کشاورزی":["#256b3a","ک","#0a2412","#eec27a"],"تجارت":["#1a4f9c","ت"],"رفاه کارگران":["#0b6e4f","ر"],"مسکن":["#d97706","مس"],
"پست‌بانک":["#00a651","پ"],"پاسارگاد":["#a37b0b","پا"],"پارسیان":["#8b1e3f","پر"],"سامان":["#0094d9","سا"],
"اقتصاد نوین":["#6b2c91","ن"],"شهر":["#d91e24","ش"],"آینده":["#4b5563","آ"],"دی":["#0e7490","دی"],
"توسعه تعاون":["#00843d","تع"],"صنعت و معدن":["#7c3aed","ص‌م"],"توسعه صادرات":["#0369a1","تص"],
"سینا":["#0d9488","سی"],"مهر ایران":["#067a5b","مه","#022b21","#f4dc9a"],"کارآفرین":["#9333ea","کا"],"ایران‌زمین":["#be123c","ای"],"قوامین":["#1d4ed8","ق"],"سایر":["#475569","؟"]};

let fontP;

const SK = 'bj_sec_v1';
const FK = 'bj_fail_v1';
const $ = id => document.getElementById(id);
const read = key => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const remember = (key, value) => {
  try { localStorage.setItem(key, value); } catch {}
};
let cards = [];
const clipboardArt = new WeakMap();
const LBL = {card: 'شماره کارت', sheba: 'شماره شبا', account: 'شماره حساب'};
const ALL = a => Object.keys(LBL).filter(key => a[key]);
const g4 = s => s.replace(/(.{4})/g, '$1 ').trim();
const fa = '۰۱۲۳۴۵۶۷۸۹';
const latin = value => String(value).replace(/[۰-۹]/g, digit => fa.indexOf(digit)).replace(/[٠-٩]/g, digit => digit.charCodeAt(0) - 1632);
const digits = value => latin(value).replace(/\D/g, '');
const esc = value => String(value ?? '').replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch]));
const svg = path => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
const icons = {
  add: svg('<path d="M12 5v14M5 12h14"/>'),
  edit: svg('<path d="M12 20h8M4 20l4-.8L20 7l-3-3L5 16z"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  image: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-8 8"/>')
};
const bankName = card => 'بانک ' + card.bank;
const cardName = card => card.info ? card.heading : card.title || bankName(card);
const number = (card, key) => key === 'account' ? card[key] : g4(card[key]);
const PALETTES = [
  {id: 'navy', name: 'سرمه‌ای', tone: '#19385b', shade: '#0e2038', ink: '#fff', soft: '#cfdeec', detail: '#709ccb', shape: 'rings'},
  {id: 'forest', name: 'سبز کاجی', tone: '#275c49', shade: '#153629', ink: '#fff', soft: '#d3e8d8', detail: '#80bb9b', shape: 'curve'},
  {id: 'plum', name: 'بنفش آلویی', tone: '#5d4068', shade: '#382a49', ink: '#fff', soft: '#e8d7ef', detail: '#b59bc6', shape: 'diagonal'},
  {id: 'sand', name: 'شنی', tone: '#f5e6ca', shade: '#e4c592', ink: '#342710', soft: '#604c2f', detail: '#9b7439', shape: 'rings'},
  {id: 'berry', name: 'زرشکی', tone: '#79364b', shade: '#492235', ink: '#fff', soft: '#f3dbe3', detail: '#d99bb4', shape: 'curve'},
  {id: 'teal', name: 'آبی نفتی', tone: '#22606b', shade: '#143842', ink: '#fff', soft: '#d0e9ec', detail: '#6ec1ca', shape: 'diagonal'},
  {id: 'charcoal', name: 'زغالی', tone: '#484c54', shade: '#252830', ink: '#fff', soft: '#e3e5e9', detail: '#a2aab9', shape: 'rings'},
  {id: 'rose', name: 'صورتی گِلی', tone: '#f5dedb', shade: '#e5bebe', ink: '#3e2630', soft: '#64454c', detail: '#aa6474', shape: 'diagonal'},
  {id: 'sky', name: 'آبی مه‌آلود', tone: '#dce9f1', shade: '#b4cedd', ink: '#1e3549', soft: '#3c5869', detail: '#4c86a5', shape: 'curve'},
  {id: 'sage', name: 'سبز زیتونی', tone: '#dfe9d2', shade: '#bfcea8', ink: '#2c3828', soft: '#475641', detail: '#668259', shape: 'rings'}
];
const paletteById = new Map(PALETTES.map(palette => [palette.id, palette]));
const FALLBACK_STYLE = PALETTES[0].id;
const cardStyle = card => paletteById.get(card.style) || PALETTES[0];
function paletteAttrs(palette) {
  return `data-shape="${palette.shape}" style="--tone:${palette.tone};--shade:${palette.shade};--card-ink:${palette.ink};--card-soft:${palette.soft};--card-detail:${palette.detail}"`;
}

function render() {
  $('grid').innerHTML = cards.map((card, index) => {
    const rows = card.info
      ? card.info.map(row => ({label: row.l, value: row.d || row.v, ltr: !row.addr}))
      : ALL(card).map(key => ({key, label: LBL[key], value: number(card, key), ltr: true}));
    return `<article class="acc" aria-labelledby="card-${index}" data-card="${index}">
      <div class="card-face" ${paletteAttrs(cardStyle(card))}>
        <header class="card-top">
          <div>
            <h3 id="card-${index}">${esc(cardName(card))}</h3>
            ${!card.info && card.title ? `<p>${esc(bankName(card))}</p>` : ''}
          </div>
          <span class="chip" aria-hidden="true"></span>
        </header>
        <dl class="card-fields">
          ${rows.map(row => `<div class="card-field${row.key === 'card' ? ' is-card-number' : ''}"><dt>${esc(row.label)}</dt><dd dir="${row.ltr ? 'ltr' : 'auto'}">${esc(row.value)}</dd></div>`).join('')}
        </dl>
        ${card.owner ? `<div class="owner"><span class="owner-label">صاحب حساب</span><strong>${esc(card.owner)}</strong></div>` : ''}
      </div>
      <div class="card-actions">
        <button class="card-action edit" type="button" data-action="edit">${icons.edit} ویرایش</button>
        ${card.info ? '' : `<button class="card-action" type="button" data-action="private" aria-label="CVV2 و تاریخ انقضا">${icons.lock} CVV2</button>`}
        <button class="card-action" type="button" data-action="text" aria-label="کپی متن">${icons.copy} کپی متن</button>
        <button class="card-action" type="button" data-action="image" aria-label="کپی تصویر">${icons.image} تصویر</button>
      </div>
    </article>`;
  }).join('') || '<p class="empty">هنوز کارتی ثبت نشده است.</p>';
}

let toastTimer;
function notify(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2500);
}
function copied(button, message) {
  button.classList.add('ok');
  setTimeout(() => button.classList.remove('ok'), 1250);
  notify(message);
}
async function copyText(value, parent = document.body) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const selected = document.activeElement;
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset:0 auto auto 0;opacity:0';
    parent.append(field);
    field.select();
    try {
      if (!document.execCommand('copy')) throw new Error('copy failed');
    } finally {
      field.remove();
      selected?.focus();
    }
  }
}
function cardText(card) {
  const lines = ['فرآورده‌های کنجدی سنتی بهجتی', cardName(card)];
  if (card.info) {
    for (const row of card.info) lines.push(row.l + ' - ' + row.v);
  } else {
    if (card.title) lines.push(bankName(card));
    lines.push('صاحب حساب - ' + card.owner);
    for (const key of ALL(card)) lines.push(LBL[key] + ' - ' + number(card, key));
  }
  lines.push('', 'لطفاً پیش از واریز، نام صاحب حساب را بررسی کنید.');
  return lines.join('\n');
}
function cardImage(card, index) {
  if (!clipboardArt.has(card)) {
    const image = drawCard(card, ALL(card), index).then(canvas => new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('image failed')), 'image/png');
    }));
    clipboardArt.set(card, image);
    image.catch(() => clipboardArt.delete(card));
  }
  return clipboardArt.get(card);
}
async function shareImage(card, index, button) {
  const image = cardImage(card, index);
  try {
    await navigator.clipboard.write([new ClipboardItem({'image/png': image})]);
    copied(button, 'تصویر کارت کپی شد.');
    return;
  } catch {}
  const file = new File([await image], 'bank-card-' + (index + 1) + '.png', {type: 'image/png'});
  try {
    if (navigator.canShare?.({files: [file]})) {
      await navigator.share({files: [file]});
      return;
    }
  } catch (error) {
    if (error?.name === 'AbortError') return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  notify('تصویر کارت دانلود شد.');
}

let installPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  $('inst').hidden = false;
});
window.addEventListener('appinstalled', () => {
  $('inst').hidden = true;
  notify('برنامه نصب شد.');
});
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (isIOS && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone) $('inst').hidden = false;
$('inst').onclick = async () => {
  if (installPrompt) {
    try { await installPrompt.prompt(); } catch {}
    installPrompt = null;
    $('inst').hidden = true;
  } else {
    notify('در سافاری از منوی اشتراک‌گذاری، «افزودن به صفحهٔ اصلی» را بزنید.');
  }
};
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

async function drawCard(card, keys) {
  const palette = cardStyle(card);
  const W = 1280;
  const rows = card.info
    ? card.info.map(row => ({label: row.l, value: row.d || row.v, ltr: !row.addr}))
    : keys.map(key => ({key, label: LBL[key], value: number(card, key), ltr: true}));
  const H = Math.max(807, 383 + rows.length * 140);
  const font = 'Vazirmatn, Tahoma, sans-serif';
  if (!fontP) fontP = document.fonts?.load('700 48px Vazirmatn').catch(() => {});
  await fontP;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const pen = canvas.getContext('2d');
  const round = (x, y, w, h, radius) => {
    pen.beginPath();
    pen.moveTo(x + radius, y);
    pen.arcTo(x + w, y, x + w, y + h, radius);
    pen.arcTo(x + w, y + h, x, y + h, radius);
    pen.arcTo(x, y + h, x, y, radius);
    pen.arcTo(x, y, x + w, y, radius);
    pen.closePath();
  };
  round(0, 0, W, H, 54);
  pen.clip();
  const surface = pen.createLinearGradient(W, 0, 0, H);
  surface.addColorStop(0, palette.tone);
  surface.addColorStop(1, palette.shade);
  pen.fillStyle = surface;
  pen.fillRect(0, 0, W, H);

  pen.save();
  pen.fillStyle = palette.detail;
  pen.strokeStyle = palette.detail;
  pen.globalAlpha = .14;
  if (palette.shape === 'diagonal') {
    pen.rotate(-.63);
    round(-49, -100, 430, 620, 42);
    pen.fill();
    round(410, -100, 58, 620, 25);
    pen.fill();
  } else if (palette.shape === 'curve') {
    pen.beginPath();
    pen.ellipse(80, -116, 463, 438, .3, 0, Math.PI * 2);
    pen.fill();
  } else {
    pen.lineWidth = 45;
    for (const r of [300, 385, 470]) {
      pen.beginPath();
      pen.arc(90, H + 100, r, 0, Math.PI * 2);
      pen.stroke();
    }
  }
  pen.restore();

  const text = (value, x, y, size, color, ltr = false, max = 1110) => {
    pen.font = '700 ' + size + 'px ' + (ltr ? 'Consolas, monospace' : font);
    pen.direction = ltr ? 'ltr' : 'rtl';
    pen.textAlign = ltr ? 'left' : 'right';
    pen.fillStyle = color;
    pen.fillText(value, x, y, max);
  };
  round(83, 75, 110, 82, 16);
  pen.fillStyle = '#e4c68e';
  pen.fill();
  pen.strokeStyle = '#947047';
  pen.lineWidth = 2.5;
  pen.beginPath();
  pen.moveTo(83, 116);
  pen.lineTo(193, 116);
  pen.moveTo(121, 76);
  pen.lineTo(121, 155);
  pen.moveTo(155, 76);
  pen.lineTo(155, 155);
  pen.stroke();

  text(cardName(card), W - 82, 134, 57, palette.ink, false, 920);
  if (!card.info && card.title) text(bankName(card), W - 82, 187, 33, palette.soft);
  rows.forEach(({key, label, value, ltr}, index) => {
    const y = 247 + index * 140;
    text(label, W - 82, y, 34, palette.soft);
    text(value, ltr ? 83 : W - 82, y + 67, key === 'card' ? 78 : 55, palette.ink, ltr);
  });
  if (card.owner) {
    pen.fillStyle = palette.detail;
    pen.globalAlpha = .5;
    pen.fillRect(83, H - 164, W - 166, 2);
    pen.globalAlpha = 1;
    text('صاحب حساب', W - 82, H - 113, 30, palette.soft);
    text(card.owner, W - 82, H - 63, 39, palette.ink, false, 795);
  }
  text('سنتی بهجتی', 290, H - 63, 27, palette.soft, false, 220);
  return canvas;
}

const SEC0="UJzd6ZYFsBxBvg2WWASu8F8T0ATIw+bWbYnf+7QO+EKGz5+JqFJ+JfHaF9mI8a1kp0HXTQZ+3uy8yeVQ0JTqYRBVZVnXqA63v60rEtpKtc27k3R4D0XQSYOI8iTzFdkGUbrE/ANyUauZBFEH5FH6C9RhEQ2A3oRWIlHBU+CohbBOivaGxlTVuGusZuFF+HaLqtDxmjLqgW0IbSfLRe/OKSk/H0nyl/KOvuH5pB7rajOo3BqhnfV3jJ231NE1Bi2TfRGiJgLq111BJD5aKjtJkevW89BmTPncAeE1R/sHOFYBjmNABxvp";

const REPO = 'asardari8633-code/sonatibehjati-info';
const BRANCH = 'main';
const CONTENTS = 'https://api.github.com/repos/' + REPO + '/contents/cards.json';
const dialog = $('secov');
const panel = $('secbox');
let active;
let githubToken = '';
let tokenTimer;
let cardRevision = 0;

const fromBase64 = input => Uint8Array.from(atob(input), c => c.charCodeAt(0));
function toBase64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
const onlyStrings = (record, keys) => Object.fromEntries(keys.map(key => [key, record[key] == null ? '' : String(record[key])]));
function publicCards(input) {
  if (!Array.isArray(input) || input.some(card => !card || typeof card.id !== 'string' || !card.id)) throw new Error('invalid cards');
  if (new Set(input.map(card => card.id)).size !== input.length) throw new Error('duplicate cards');
  return input.map(card => {
    const clean = onlyStrings(card, ['id', 'bank', 'title', 'owner', 'card', 'sheba', 'account']);
    clean.style = cardStyle(card).id;
    if (Array.isArray(card.info)) {
      clean.heading = String(card.heading ?? '');
      clean.info = card.info.map(row => ({...onlyStrings(row, ['l', 'v', 'd']), addr: Boolean(row.addr)}));
    }
    return clean;
  });
}

function setCards(next) {
  cards = next;
  cardRevision++;
  $('load-status').hidden = true;
  render();
}
async function loadCards() {
  const started = cardRevision;
  try {
    const response = await fetch('cards.json', {cache: 'no-store', signal: AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error('cards unavailable');
    const next = publicCards(await response.json());
    if (started === cardRevision) {
      setCards(next);
      if (response.headers.get('X-Behjati-Offline')) {
        $('load-status').textContent = 'نسخهٔ آفلاین کارت‌ها نمایش داده می‌شود. برای دیدن آخرین تغییرات به اینترنت وصل شوید.';
        $('load-status').hidden = false;
      }
    }
  } catch {
    if (started === cardRevision && !$('load-status').hidden) {
      $('load-status').textContent = 'دریافت کارت‌ها امکان‌پذیر نشد. اتصال را بررسی کنید و صفحه را دوباره باز کنید.';
    }
  }
}

function githubSession(token) {
  githubToken = token;
  $('signout').hidden = !token;
  clearTimeout(tokenTimer);
  if (token) tokenTimer = setTimeout(() => {
    if (active?.busy) {
      githubSession(githubToken);
      return;
    }
    githubSession('');
    if (active?.type === 'github') closeDialog();
  }, 600000);
}
async function githubRequest(token, method, body) {
  let response;
  try {
    response = await fetch(CONTENTS + (method === 'GET' ? '?ref=' + encodeURIComponent(BRANCH) : ''), {
      method,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: {Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, ...(body ? {'Content-Type': 'application/json'} : {})},
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error('ارتباط با گیت‌هاب برقرار نشد. اتصال را بررسی کنید. اگر هنگام ثبت خطا رخ داده، پیش از تلاش دوباره وضعیت کارت را بررسی کنید.');
  }
  if (response.status === 401) {
    githubSession('');
    throw new Error('کلید گیت‌هاب معتبر نیست یا منقضی شده. پنجره را ببندید و با کلید معتبر وارد شوید.');
  }
  if (response.status === 403 || response.status === 404) {
    throw new Error('دسترسی به مخزن یا ثبت در شاخهٔ main ممکن نیست. دسترسی Contents: Read and write و تنظیمات شاخه را بررسی کنید.');
  }
  if (method === 'PUT' && (response.status === 409 || response.status === 422)) {
    throw new Error('گیت‌هاب تغییر را ثبت نکرد. ممکن است نسخهٔ فهرست عوض شده باشد. پنجره را ببندید و پس از دیدن آخرین نسخه دوباره اقدام کنید.');
  }
  if (!response.ok) throw new Error('گیت‌هاب پاسخ موفق نداد. دوباره تلاش کنید.');
  return response.json();
}
async function readGitHub(token) {
  const file = await githubRequest(token, 'GET');
  if (file.encoding !== 'base64' || typeof file.sha !== 'string') throw new Error('خواندن فایل کارت‌ها در مخزن ممکن نیست.');
  try {
    return {sha: file.sha, cards: publicCards(JSON.parse(new TextDecoder().decode(fromBase64(file.content))))};
  } catch {
    throw new Error('ساختار فایل کارت‌ها در مخزن معتبر نیست.');
  }
}
async function publishCards(next, message, success) {
  await runAction(async () => {
    const token = githubToken;
    if (!token) throw new Error('نشست مدیریت پایان یافته است. دوباره وارد شوید.');
    await githubRequest(token, 'PUT', {
      branch: BRANCH,
      sha: active.snapshot.sha,
      message,
      content: toBase64(new TextEncoder().encode(JSON.stringify(publicCards(next), null, 2) + '\n'))
    });
    setCards(next);
    githubSession(token);
    finish(success);
  });
}

function field(label, id, value = '', attributes = '', extra = '') {
  return `<label class="field ${extra}" for="${id}"><span>${label}</span><input id="${id}" value="${esc(value)}" ${attributes}></label>`;
}
function actions(content) {
  return `<p class="error" id="serr" role="alert"></p><div class="dialog-actions">${content}</div>`;
}
const cancel = '<button class="button secondary" type="button" data-close>انصراف</button>';

function openDialog(state, trigger) {
  active = {...state, trigger, busy: false};
  dialog.showModal();
}
function closeDialog() {
  if (!active?.busy) dialog.close();
}
function view(title, description, body, focus, narrow = false) {
  dialog.classList.toggle('narrow', narrow);
  panel.innerHTML = `<header class="dialog-top">
    <div><h2 id="secT">${title}</h2>${description ? '<p>' + description + '</p>' : ''}</div>
    <button class="close" type="button" data-close aria-label="بستن">×</button>
    </header>${body}`;
  if (focus) $(focus)?.focus();
}
function error(message) {
  $('serr').textContent = message;
}
function setBusy(busy) {
  active.busy = busy;
  panel.querySelectorAll('button, input, select').forEach(element => { element.disabled = busy; });
  panel.setAttribute('aria-busy', String(busy));
}
async function runAction(task) {
  if (active.busy) return;
  setBusy(true);
  try {
    error('');
    await task();
  } catch (failure) {
    error(failure.message || 'انجام عملیات ممکن نشد.');
  } finally {
    if (active && dialog.open) setBusy(false);
  }
}
function finish(message) {
  active.busy = false;
  dialog.close();
  notify(message);
}
panel.addEventListener('click', event => {
  if (event.target.closest('[data-close]')) closeDialog();
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) closeDialog();
});
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeDialog();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  const previous = active;
  active = null;
  clearTimeout(previous?.idle);
  panel.replaceChildren();
  panel.removeAttribute('aria-busy');
  if (!previous) return;
  const index = cards.findIndex(card => card.id === previous.id);
  const updated = index >= 0 ? $('grid').querySelector('[data-card="' + index + '"] [data-action="' + (previous.type === 'github' ? 'edit' : 'private') + '"]') : null;
  (previous.trigger?.isConnected ? previous.trigger : updated || $('cards-title')).focus({preventScroll: true});
});

function connectGitHub() {
  const help = 'https://github.com/settings/personal-access-tokens/new?name=Behjati%20Cards&target_name=asardari8633-code&contents=write';
  view('ورود به مدیریت کارت‌ها', 'برای ثبت تغییرات در مخزن، کلید دسترسی گیت‌هاب را وارد کنید.', `
    <form id="git-login">
      <div class="edit-fields">${field('کلید دسترسی گیت‌هاب', 'git-token', '', 'type="password" dir="ltr" autocomplete="off" spellcheck="false" required', 'span')}</div>
      <p class="form-note">کلید Fine-grained را فقط به مخزن <bdi>sonatibehjati-info</bdi> با سطح <bdi>Contents: Read and write</bdi> محدود کنید.</p>
      <p class="form-note"><a class="ticket-help" href="${help}" target="_blank" rel="noopener noreferrer">ساخت کلید در گیت‌هاب</a></p>
      ${actions('<button class="button primary" type="submit">ادامه</button>' + cancel)}
    </form>`, 'git-token', true);
  $('git-login').onsubmit = event => {
    event.preventDefault();
    const token = $('git-token').value.trim();
    if (!/^github_pat_[A-Za-z0-9_]+$/.test(token)) {
      error('کلید Fine-grained گیت‌هاب باید با github_pat_ شروع شود.');
      return;
    }
    loadEditor(token);
  };
}
async function loadEditor(token) {
  await runAction(async () => {
    const snapshot = await readGitHub(token);
    githubSession(token);
    active.snapshot = snapshot;
    setCards(snapshot.cards);
    const card = snapshot.cards.find(entry => entry.id === active.id);
    if (active.id && !card) {
      finish('این کارت در نسخهٔ فعلی مخزن وجود ندارد.');
      return;
    }
    editCard(card);
  });
}
function openEditor(card, trigger) {
  if (!window.isSecureContext || !/^https?:$/.test(location.protocol)) {
    notify('مدیریت کارت‌ها را در نسخهٔ HTTPS یا روی localhost باز کنید.');
    return;
  }
  openDialog({type: 'github', id: card?.id}, trigger);
  if (!githubToken) connectGitHub();
  else {
    view('دریافت آخرین نسخه از گیت‌هاب', '', actions(cancel), null, true);
    loadEditor(githubToken);
  }
}
function luhn(value) {
  let total = 0;
  [...value].reverse().forEach((digit, i) => {
    const n = Number(digit) * (i % 2 + 1);
    total += n > 9 ? n - 9 : n;
  });
  return total % 10 === 0;
}
function validSheba(value) {
  const remainder = value.slice(4) + '1827' + value.slice(2, 4);
  return BigInt(remainder) % 97n === 1n;
}
function editCard(card, draft) {
  const values = draft || card || {bank: 'ملی ایران', title: '', owner: '', card: '', sheba: '', account: '', style: FALLBACK_STYLE};
  const banks = Object.keys(BANKS).filter(name => name !== 'مشخصات');
  if (!banks.includes(values.bank) && !values.info) banks.push(values.bank);
  const chosen = cardStyle(values).id;
  const themePicker = `<fieldset class="theme-fieldset span">
    <legend>طرح کارت</legend>
    <div class="palette-grid">${PALETTES.map(palette => `<label class="palette-choice">
      <input type="radio" name="style" value="${palette.id}"${palette.id === chosen ? ' checked' : ''}>
      <span class="palette-preview" ${paletteAttrs(palette)}>${palette.name}</span>
    </label>`).join('')}</div>
  </fieldset>`;
  const titleField = field(values.info ? 'عنوان کارت' : 'عنوان کارت (اختیاری)', 'ft', values.info ? values.heading : values.title, 'maxlength="80"' + (values.info ? ' required' : ''), 'span');
  const bankFields = `
    <label class="field" for="fb"><span>بانک</span><select id="fb">${banks.map(name => `<option value="${esc(name)}"${name === values.bank ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select></label>
    ${field('نام صاحب حساب', 'fo', values.owner, 'maxlength="100" required')}
    ${field('شماره کارت', 'fk', values.card, 'dir="ltr" inputmode="numeric" maxlength="24"', 'span')}
    ${field('شماره شبا', 'fs', values.sheba, 'dir="ltr" maxlength="36" placeholder="IR" spellcheck="false"', 'span')}
    ${field('شماره حساب', 'fa', values.account, 'dir="ltr" inputmode="numeric" maxlength="30"', 'span')}
  `;
  const infoFields = values.info?.map((row, i) => `<div class="info-row span">
    ${field('نام فیلد', 'info-l-' + i, row.l, 'maxlength="40"')}
    <label class="field"><span>مقدار</span><textarea rows="1" dir="auto" id="info-v-${i}" maxlength="180">${esc(row.v)}</textarea></label>
  </div>`).join('');
  view(card ? 'ویرایش کارت' : 'افزودن کارت', card ? esc(cardName(card)) : '', `
    <form id="edit-card">
      <div class="edit-fields">${titleField}${themePicker}${values.info ? infoFields : bankFields}</div>
      <p class="form-note">تغییرات در گیت‌هاب ثبت می‌شود و پس از انتشار سایت برای همه قابل مشاهده است.</p>
      ${actions('<button class="button primary" type="submit">ذخیره در گیت‌هاب</button>' + cancel + (card ? '<button class="text-button remove" type="button" id="delete-card">حذف کارت</button>' : ''))}
    </form>`, 'ft');
  $('edit-card').oninput = () => githubSession(githubToken);
  const value = id => $(id).value.trim();
  function readDraft() {
    const style = $('edit-card').elements.style.value;
    if (values.info) {
      return {...values, style, heading: value('ft'), info: values.info.map((row, i) => {
        const newValue = value('info-v-' + i);
        return {...row, l: value('info-l-' + i), v: newValue, d: newValue === row.v ? row.d : ''};
      })};
    }
    return {id: card?.id || '', style, title: value('ft'), bank: value('fb'), owner: value('fo'), card: latin(value('fk')), sheba: latin(value('fs')).toUpperCase(), account: latin(value('fa'))};
  }
  if (card) $('delete-card').onclick = () => confirmDelete(card, readDraft());
  $('edit-card').onsubmit = event => {
    event.preventDefault();
    const next = readDraft();
    if (next.info) {
      if (!next.heading || next.info.some(row => !row.l || !row.v)) return error('عنوان و نام و مقدار فیلدهای کارت را کامل کنید.');
    } else {
      if (next.card !== card?.card) next.card = next.card.replace(/[\s-]/g, '');
      if (next.sheba !== card?.sheba) next.sheba = next.sheba.replace(/[\s-]/g, '');
      if (next.account !== card?.account) next.account = next.account.replace(/[\s-]/g, '');
      if (!next.owner) return error('نام صاحب حساب را وارد کنید.');
      if (!next.card && !next.sheba && !next.account) return error('حداقل یکی از شماره کارت، شبا یا حساب را وارد کنید.');
      if (next.card && next.card !== card?.card && !(/^\d{16}$/.test(next.card) && luhn(next.card))) return error('شماره کارت معتبر نیست. شماره باید ۱۶ رقم باشد.');
      if (next.sheba && next.sheba !== card?.sheba && !(/^IR\d{24}$/.test(next.sheba) && validSheba(next.sheba))) return error('شماره شبا معتبر نیست. شبا با IR شروع می‌شود و ۲۴ رقم دارد.');
      if (next.account && next.account !== card?.account && !/^\d{1,24}$/.test(next.account)) return error('شماره حساب باید حداکثر ۲۴ رقم باشد.');
    }
    let nextCards;
    if (card) nextCards = active.snapshot.cards.map(entry => entry.id === card.id ? next : entry);
    else {
      next.id = 'n' + crypto.randomUUID();
      nextCards = [...active.snapshot.cards, next];
    }
    publishCards(nextCards, card ? 'Edit payment card' : 'Add payment card', card ? 'تغییرات کارت در گیت‌هاب ثبت شد.' : 'کارت در گیت‌هاب ثبت شد.');
  };
}
function confirmDelete(card, draft) {
  view('حذف کارت', '«' + esc(cardName(card)) + '» از فهرست عمومی کارت‌ها حذف می‌شود.', actions(
    '<button class="button danger" type="button" id="confirm-delete">حذف و ثبت در گیت‌هاب</button><button type="button" class="button secondary" id="back-edit">بازگشت به ویرایش</button>'
  ), 'back-edit', true);
  $('back-edit').onclick = () => editCard(card, draft);
  $('confirm-delete').onclick = () => {
    const next = active.snapshot.cards.filter(entry => entry.id !== card.id);
    publishCards(next, 'Remove payment card', 'حذف کارت در گیت‌هاب ثبت شد.');
  };
}

$('addc').innerHTML = icons.add + ' افزودن کارت';
$('addc').onclick = event => openEditor(null, event.currentTarget);
$('signout').onclick = () => {
  githubSession('');
  notify('نشست مدیریت بسته شد.');
};
$('grid').addEventListener('click', async event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const index = Number(button.closest('[data-card]').dataset.card);
  const card = cards[index];
  if (button.dataset.action === 'edit') openEditor(card, button);
  if (button.dataset.action === 'private') openPrivate(card, button);
  try {
    if (button.dataset.action === 'text') {
      await copyText(cardText(card));
      copied(button, 'متن کارت کپی شد.');
    }
    if (button.dataset.action === 'image') await shareImage(card, index, button);
  } catch {
    notify('کپی انجام نشد.');
  }
});
loadCards();

async function secretKey(pin, salt, action) {
  const secret = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256'}, secret, {name: 'AES-GCM', length: 256}, false, [action]);
}
async function decryptDetails(pin) {
  const stored = fromBase64(read(SK) || SEC0);
  const key = await secretKey(pin, stored.slice(0, 16), 'decrypt');
  const bytes = await crypto.subtle.decrypt({name: 'AES-GCM', iv: stored.slice(16, 28)}, key, stored.slice(28));
  const parsed = JSON.parse(new TextDecoder().decode(bytes));
  return Array.isArray(parsed) ? Object.fromEntries(parsed.map((value, i) => ['c' + i, value])) : parsed;
}
async function encryptDetails(pin, values) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await secretKey(pin, salt, 'encrypt');
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, new TextEncoder().encode(JSON.stringify(values))));
  const bytes = new Uint8Array(salt.length + iv.length + encrypted.length);
  bytes.set(salt);
  bytes.set(iv, salt.length);
  bytes.set(encrypted, salt.length + iv.length);
  return toBase64(bytes);
}
function privateIdle() {
  clearTimeout(active.idle);
  active.idle = setTimeout(() => {
    if (active?.busy) privateIdle();
    else closeDialog();
  }, 90000);
}
function openPrivate(card, trigger) {
  if (!window.crypto?.subtle) {
    notify('اطلاعات رمزدار روی HTTPS یا localhost باز می‌شود.');
    return;
  }
  openDialog({type: 'private', id: card.id, label: cardName(card)}, trigger);
  view('اطلاعات رمزدار', esc(active.label), `<form id="private-unlock">
    <div class="edit-fields">${field('رمز ۴ رقمی', 'pin', '', 'class="pin" type="password" dir="ltr" inputmode="numeric" autocomplete="off" maxlength="4" required', 'span')}</div>
    ${actions('<button class="button primary" type="submit">باز کردن</button>' + cancel)}
  </form>`, 'pin', true);
  $('private-unlock').onsubmit = event => {
    event.preventDefault();
    const pin = digits($('pin').value);
    const wait = Math.ceil(((+read(FK + 'u') || 0) - Date.now()) / 1000);
    if (wait > 0) return error(wait + ' ثانیه دیگر دوباره تلاش کنید.');
    if (pin.length !== 4) return error('رمز باید ۴ رقم باشد.');
    runAction(async () => {
      try {
        active.details = await decryptDetails(pin);
      } catch {
        const failed = (+read(FK) || 0) + 1;
        remember(FK, String(failed >= 5 ? 0 : failed));
        if (failed >= 5) remember(FK + 'u', String(Date.now() + 30000));
        $('pin').value = '';
        throw new Error(failed >= 5 ? 'پس از ۳۰ ثانیه دوباره تلاش کنید.' : 'رمز اشتباه است.');
      }
      active.pin = pin;
      remember(FK, '0');
      showPrivate();
    });
  };
}
function showPrivate() {
  privateIdle();
  const values = active.details[active.id] || {};
  const row = (label, id, value) => `<div class="field span">
    <label for="${id}">${label}</label><div class="secret-row">
      <input id="${id}" value="${esc(value)}" readonly dir="ltr">
      ${value ? `<button class="button secondary secret-copy" type="button" data-value="${id}">کپی</button>` : ''}
    </div></div>`;
  view('CVV2 و تاریخ انقضا', esc(active.label), `
    <div class="edit-fields">${row('CVV2', 'cvv', values.c)}${row('تاریخ انقضا', 'expiry', values.e)}</div>
    ${actions('<button class="button primary" type="button" id="edit-secret">ویرایش</button><button class="button secondary" type="button" id="edit-pin">تغییر رمز</button><button class="button secondary" type="button" data-close>بستن</button>')}
    <p class="form-note">پس از ۹۰ ثانیه بی‌کاری، این بخش بسته می‌شود.</p>`, 'edit-secret', true);
  $('edit-secret').onclick = () => privateForm(false);
  $('edit-pin').onclick = () => privateForm(true);
  panel.querySelectorAll('.secret-copy').forEach(button => {
    button.onclick = async () => {
      const current = active;
      privateIdle();
      try {
        await copyText($(button.dataset.value).value, panel);
        if (current === active) button.textContent = 'کپی شد';
      } catch {
        if (current === active) error('کپی انجام نشد.');
      }
    };
  });
}
function privateForm(changePin) {
  privateIdle();
  const values = active.details[active.id] || {};
  const fields = changePin
    ? field('رمز جدید ۴ رقمی', 'new-pin', '', 'class="pin" type="password" dir="ltr" inputmode="numeric" maxlength="4" autocomplete="off" required', 'span')
    : field('CVV2', 'cvv-edit', values.c, 'dir="ltr" inputmode="numeric" maxlength="4" autocomplete="off"') +
      field('تاریخ انقضا', 'expiry-edit', values.e, 'dir="ltr" maxlength="7" placeholder="1407/06" autocomplete="off"');
  view(changePin ? 'تغییر رمز' : 'ویرایش اطلاعات رمزدار', esc(active.label), `
    <form id="private-edit">
      <div class="edit-fields">${fields}</div>
      <p class="form-note">ذخیرهٔ این بخش روی همین دستگاه انجام می‌شود.</p>
      ${actions('<button class="button primary" type="submit">ذخیره</button><button class="button secondary" type="button" id="private-back">بازگشت</button>')}
    </form>`, changePin ? 'new-pin' : 'cvv-edit', true);
  $('private-back').onclick = showPrivate;
  $('private-edit').oninput = privateIdle;
  $('private-edit').onsubmit = event => {
    event.preventDefault();
    const pin = changePin ? digits($('new-pin').value) : active.pin;
    if (pin.length !== 4) return error('رمز باید ۴ رقم باشد.');
    let next = active.details;
    if (!changePin) {
      const c = latin($('cvv-edit').value).trim();
      const e = latin($('expiry-edit').value).trim();
      if (c && !/^\d{3,4}$/.test(c)) return error('CVV2 باید ۳ یا ۴ رقم باشد.');
      if (e && !/^(?:\d{4}|\d{2})\/(?:0[1-9]|1[0-2])$/.test(e)) return error('تاریخ انقضا را با سال و ماه وارد کنید.');
      next = {...active.details, [active.id]: {c, e}};
    }
    runAction(async () => {
      try { localStorage.setItem(SK, await encryptDetails(pin, next)); }
      catch { throw new Error('ذخیره روی این دستگاه ممکن نشد.'); }
      active.pin = pin;
      active.details = next;
      showPrivate();
    });
  };
}
