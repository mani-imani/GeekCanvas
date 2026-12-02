/* GeekCanvas v1.0.0 — text on any image. Runs fully in the browser. */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cv = $('#cv'), ctx = cv.getContext('2d');
const SAMPLE_SRC = 'assets/sample-canvas.svg';
const SAMPLE_DEFAULT = { w: 1600, h: 2000 };
const MAX_EDGE = 8192;
const MAX_PIXELS = 32 * 1000 * 1000;
const C = { w: SAMPLE_DEFAULT.w, h: SAMPLE_DEFAULT.h };
cv.width = C.w; cv.height = C.h;

const tok = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const faNum = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const rgba = (h, a) => hex(h) ? `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})` : h;
const isMobile = () => matchMedia('(max-width: 819px)').matches;
const dims = (w, h) => `${faNum(w)}×${faNum(h)}`;

const DEFAULT_TEXT = 'سلام دنیا\nاینجا GeekCanvas است';
const S = {
  text: DEFAULT_TEXT, font: 'Vazirmatn', align: 'center',
  color: tok('--gm-mark-bg'), bg: tok('--gm-mark-glyph'),
  bgOn: true, bold: true, shadow: false,
  op: 90, size: 9, width: 82, radius: 4,
  x: .5, y: .5,
  img: null, imgName: '', isSample: false, naturalW: 0, naturalH: 0, scaled: false,
  drag: false, box: { l: 0, t: 0, w: 0, h: 0 }
};

const SAVE_KEY = 'gc-draft-v1';
const savedKeys = ['text', 'font', 'align', 'color', 'bg', 'bgOn', 'bold', 'shadow', 'op', 'size', 'width', 'radius', 'x', 'y'];

/* ---------- persistence ---------- */
function restoreDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!d || typeof d !== 'object') return;
    if (typeof d.text === 'string') S.text = d.text.slice(0, 1200);
    if (typeof d.font === 'string' && d.font.length < 80) S.font = d.font;
    if (['right', 'center', 'left'].includes(d.align)) S.align = d.align;
    if (hex(d.color)) S.color = d.color;
    if (hex(d.bg)) S.bg = d.bg;
    if (typeof d.bgOn === 'boolean') S.bgOn = d.bgOn;
    if (typeof d.bold === 'boolean') S.bold = d.bold;
    if (typeof d.shadow === 'boolean') S.shadow = d.shadow;
    for (const k of ['op', 'size', 'width', 'radius']) {
      if (Number.isFinite(d[k])) S[k] = d[k];
    }
    S.op = clamp(S.op, 0, 100);
    S.size = clamp(S.size, 3, 18);
    S.width = clamp(S.width, 20, 96);
    S.radius = clamp(S.radius, 0, 24);
    if (Number.isFinite(d.x)) S.x = clamp(d.x, 0, 1);
    if (Number.isFinite(d.y)) S.y = clamp(d.y, 0, 1);
  } catch (e) { /* ignore a broken draft */ }
}
function saveDraft() {
  try {
    const d = {};
    for (const k of savedKeys) d[k] = S[k];
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
  } catch (e) { /* storage may be full or blocked */ }
}
let saveTimer;
let interacted = false;
['pointerdown', 'keydown', 'input'].forEach(ev => document.addEventListener(ev, () => { interacted = true; }, { capture: true, passive: true }));
function queueSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveDraft(); if (interacted) flashSaved(); }, 300);
}
function flashSaved() {
  const el = $('#saved');
  if (!el) return;
  el.textContent = 'پیش‌نویس ذخیره شد';
  el.classList.add('on');
  clearTimeout(flashSaved.t);
  flashSaved.t = setTimeout(() => el.classList.remove('on'), 1400);
}

/* ---------- fonts ---------- */
const customFonts = new Set();
const loadedFaces = new Map();
const fontEntry = name => FONTS.find(f => f[0] === name);
const fontLabel = name => (fontEntry(name) || [name, name])[1];
const hasBold = name => !!(fontEntry(name) || [])[2];

function fontPx() {
  return Math.max(6, Math.min(C.w, C.h) * S.size / 100);
}
function fstr() {
  return `${S.bold && hasBold(S.font) ? 700 : 400} ${fontPx()}px "${S.font}", sans-serif`;
}

function uniqueFontName(base) {
  let name = (base || 'فونت من').trim().replace(/["'\\]/g, '').slice(0, 40) || 'فونت من';
  if (!FONTS.some(f => f[0] === name)) return name;
  let i = 2;
  while (FONTS.some(f => f[0] === `${name} ${i}`)) i++;
  return `${name} ${i}`;
}
const openDb = () => new Promise((res, rej) => {
  const r = indexedDB.open('geekcanvas', 2);
  r.onupgradeneeded = () => {
    const db = r.result;
    if (!db.objectStoreNames.contains('fonts')) db.createObjectStore('fonts', { keyPath: 'name' });
    if (!db.objectStoreNames.contains('photo')) db.createObjectStore('photo', { keyPath: 'id' });
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
async function dbPut(name, buf) {
  try {
    const d = await openDb();
    await new Promise((res, rej) => {
      const t = d.transaction('fonts', 'readwrite');
      t.objectStore('fonts').put({ name, buf });
      t.oncomplete = res; t.onerror = () => rej(t.error);
    });
  } catch (e) { /* private mode / blocked storage */ }
}
async function dbDelete(name) {
  try {
    const d = await openDb();
    await new Promise((res) => {
      const t = d.transaction('fonts', 'readwrite');
      t.objectStore('fonts').delete(name);
      t.oncomplete = res; t.onerror = res;
    });
  } catch (e) { /* ignore */ }
}
async function photoPut(blob, name) {
  try {
    const d = await openDb();
    await new Promise(res => {
      const t = d.transaction('photo', 'readwrite');
      t.objectStore('photo').put({ id: 'current', blob, name });
      t.oncomplete = res; t.onerror = res; t.onabort = res;
    });
  } catch (e) { /* private mode / quota */ }
}
async function photoDelete() {
  try {
    const d = await openDb();
    await new Promise(res => {
      const t = d.transaction('photo', 'readwrite');
      t.objectStore('photo').delete('current');
      t.oncomplete = res; t.onerror = res; t.onabort = res;
    });
  } catch (e) { /* ignore */ }
}
async function restorePhoto() {
  try {
    const d = await openDb();
    const rec = await new Promise(res => {
      const r = d.transaction('photo').objectStore('photo').get('current');
      r.onsuccess = () => res(r.result || null);
      r.onerror = () => res(null);
    });
    if (!rec || !rec.blob) return false;
    return await new Promise(res => {
      const url = URL.createObjectURL(rec.blob);
      const im = new Image();
      im.onload = () => { URL.revokeObjectURL(url); applyImage(im, rec.name || 'عکس انتخابی', false); res(true); };
      im.onerror = () => { URL.revokeObjectURL(url); res(false); };
      im.src = url;
    });
  } catch (e) { return false; }
}
async function addFont(name, buf, { select = false, store = true } = {}) {
  try {
    const face = new FontFace(name, buf);
    await face.load();
    document.fonts.add(face);
    loadedFaces.set(name, face);
    if (!fontEntry(name)) FONTS.push([name, name, 0]);
    customFonts.add(name);
    if (select) { S.font = name; S.bold = false; }
    if (store) await dbPut(name, buf);
    return true;
  } catch (e) {
    toast(`فونت «${name}» باز نشد.`);
    return false;
  }
}
async function deleteFont(name) {
  if (!customFonts.has(name)) return;
  try { const f = loadedFaces.get(name); if (f) document.fonts.delete(f); } catch (e) { /* ignore */ }
  loadedFaces.delete(name);
  customFonts.delete(name);
  const i = FONTS.findIndex(f => f[0] === name);
  if (i > -1) FONTS.splice(i, 1);
  await dbDelete(name);
  if (S.font === name) { S.font = 'Vazirmatn'; S.bold = true; }
  renderFonts(); syncControls(); go(); queueSave();
  toast(`فونت «${name}» حذف شد.`);
}

function renderFonts() {
  const grid = $('#fontgrid');
  if (!grid) return;
  grid.textContent = '';
  FONTS.forEach(([name, label]) => {
    const wrap = document.createElement('div');
    wrap.className = 'gc-font-option' + (S.font === name ? ' is-active' : '');
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'gc-font-select';
    pick.dataset.font = name;
    pick.setAttribute('aria-pressed', S.font === name ? 'true' : 'false');
    const sample = document.createElement('span');
    sample.className = 'gc-font-sample';
    sample.style.fontFamily = `"${name}", sans-serif`;
    sample.textContent = 'سلام دنیا';
    const nm = document.createElement('span');
    nm.className = 'gc-font-name';
    if (customFonts.has(name)) {
      const bdi = document.createElement('bdi');
      bdi.textContent = label;
      nm.append(bdi, ' · افزوده');
    } else {
      nm.textContent = label;
    }
    pick.append(sample, nm);
    pick.addEventListener('click', () => {
      S.font = name;
      if (!hasBold(name)) S.bold = false;
      renderFonts(); syncControls(); go(); queueSave();
      closeDialog($('#fontdlg'));
    });
    wrap.append(pick);
    if (customFonts.has(name)) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'gc-font-del';
      del.setAttribute('aria-label', `حذف فونت ${label}`);
      del.title = 'حذف این فونت';
      const tpl = $('#tpl-trash');
      if (tpl) del.append(tpl.content.cloneNode(true));
      del.addEventListener('click', e => { e.stopPropagation(); deleteFont(name); });
      wrap.append(del);
    }
    grid.append(wrap);
  });
}

/* ---------- drawing ---------- */
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('fa', { granularity: 'grapheme' }) : null;
function glyphs(word) {
  return segmenter ? [...segmenter.segment(word)].map(s => s.segment) : Array.from(word);
}
function wrapLine(text, maxW) {
  if (!text) return [''];
  const words = text.split(' ');
  const out = [];
  let cur = '';
  for (const word of words) {
    const candidate = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxW) { cur = candidate; continue; }
    if (cur) { out.push(cur); cur = ''; }
    if (ctx.measureText(word).width <= maxW) { cur = word; continue; }
    let piece = '';
    for (const ch of glyphs(word)) {
      const test = piece + ch;
      if (piece && ctx.measureText(test).width > maxW) { out.push(piece); piece = ch; }
      else piece = test;
    }
    cur = piece;
  }
  out.push(cur);
  return out;
}

function draw() {
  ctx.clearRect(0, 0, C.w, C.h);
  if (S.img) {
    ctx.drawImage(S.img, 0, 0, C.w, C.h);
  } else {
    ctx.fillStyle = tok('--gm-mark-bg');
    ctx.fillRect(0, 0, C.w, C.h);
  }

  const text = S.text.replace(/\r/g, '');
  if (text.trim()) {
    ctx.save();
    ctx.font = fstr();
    ctx.direction = /[\u0590-\u08FF]/.test(text) ? 'rtl' : 'ltr';
    const minEdge = Math.min(C.w, C.h);
    const size = fontPx();
    const pad = size * .4, lh = size * 1.6;
    const maxW = Math.max(C.w * S.width / 100 - pad * 2, 20);
    const lines = [];
    for (const p of text.split('\n')) lines.push(...wrapLine(p, maxW));
    const tw = Math.max(0, ...lines.map(l => ctx.measureText(l).width));
    const bw = Math.min(C.w, tw + pad * 2);
    const bh = Math.min(C.h, lines.length * lh + pad * .8);
    let l = clamp(S.x * C.w - bw / 2, 0, Math.max(0, C.w - bw));
    let t = clamp(S.y * C.h - bh / 2, 0, Math.max(0, C.h - bh));
    S.x = (l + bw / 2) / C.w;
    S.y = (t + bh / 2) / C.h;
    S.box = { l, t, w: bw, h: bh };

    if (S.bgOn) {
      ctx.fillStyle = rgba(S.bg, S.op / 100);
      ctx.beginPath();
      ctx.roundRect(l, t, bw, bh, Math.min(minEdge * S.radius / 100, bh / 2));
      ctx.fill();
    }
    if (S.shadow) {
      ctx.shadowColor = rgba(tok('--gm-mark-bg'), .55);
      ctx.shadowBlur = Math.max(2, size * .18);
      ctx.shadowOffsetY = Math.max(1, size * .04);
    }
    ctx.fillStyle = S.color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = S.align;
    const ax = S.align === 'right' ? l + bw - pad : S.align === 'left' ? l + pad : S.x * C.w;
    lines.forEach((ln, i) => ctx.fillText(ln, ax, t + pad * .4 + lh * (i + .5)));
    ctx.restore();

    if (S.drag) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(l - minEdge * .012, t - minEdge * .012, bw + minEdge * .024, bh + minEdge * .024,
        Math.min(minEdge * S.radius / 100, bh / 2) + minEdge * .012);
      ctx.lineWidth = Math.max(2, minEdge * .007);
      ctx.strokeStyle = tok('--gm-mark-bg');
      ctx.stroke();
      ctx.lineWidth = Math.max(1, minEdge * .0025);
      ctx.setLineDash([minEdge * .014, minEdge * .01]);
      ctx.strokeStyle = tok('--gm-mark-glyph');
      ctx.stroke();
      ctx.restore();
    }
  } else {
    S.box = { l: 0, t: 0, w: 0, h: 0 };
  }
}

let frame = 0;
function go() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(async () => {
    try { await document.fonts.load(fstr(), `${S.text}م`); } catch (e) { /* fall back */ }
    draw();
    queueSave();
  });
}

/* ---------- canvas sizing / photo ---------- */
function setCanvasSize(w, h) {
  C.w = Math.max(1, Math.round(w));
  C.h = Math.max(1, Math.round(h));
  cv.width = C.w;
  cv.height = C.h;
  fitCanvas();
}
function outputPixels(nw, nh) {
  if (!nw || !nh) return { w: SAMPLE_DEFAULT.w, h: SAMPLE_DEFAULT.h, scale: 1 };
  const longEdge = Math.max(nw, nh);
  const scale = Math.min(1, MAX_EDGE / longEdge, Math.sqrt(MAX_PIXELS / (nw * nh)));
  return {
    w: Math.max(1, Math.round(nw * scale)),
    h: Math.max(1, Math.round(nh * scale)),
    scale
  };
}
function applyImage(im, name, isSample, blob) {
  const nw = im.naturalWidth || im.width || SAMPLE_DEFAULT.w;
  const nh = im.naturalHeight || im.height || SAMPLE_DEFAULT.h;
  const out = outputPixels(nw, nh);
  S.img = im;
  S.imgName = name;
  S.isSample = isSample;
  S.naturalW = nw;
  S.naturalH = nh;
  S.scaled = out.scale < .999;
  if (isSample) photoDelete();
  else if (blob) photoPut(blob, name);
  setCanvasSize(out.w, out.h);
  syncPhoto();
  syncControls();
  go();
}
function loadSample(notify = false) {
  const im = new Image();
  im.decoding = 'async';
  im.onload = () => {
    applyImage(im, 'تصویر نمونه', true);
    if (notify) toast('تصویر نمونه بازگشت.');
  };
  im.onerror = () => {
    if (notify) toast('تصویر نمونه باز نشد. یک عکس انتخاب کن.');
  };
  im.src = SAMPLE_SRC;
}

/* ---------- toast / dialog ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 2800);
}
function closeDialog(d) { if (d && d.open) d.close(); }

/* ---------- controls ---------- */
function press(el, on) { if (el) el.setAttribute('aria-pressed', on ? 'true' : 'false'); }

function setOutput(key) {
  const ids = { size: '#sz-out', width: '#wd-out', op: '#op-out', radius: '#rd-out' };
  const o = $(ids[key]);
  if (o) o.textContent = `${faNum(Math.round(S[key]))}٪`;
}
function syncControls() {
  if (!hasBold(S.font)) S.bold = false;
  $$('[data-k]').forEach(inp => {
    inp.value = S[inp.dataset.k];
    setOutput(inp.dataset.k);
  });
  $$('[data-a]').forEach(b => press(b, b.dataset.a === S.align));

  const boldBtn = $('#tb');
  if (boldBtn) {
    const ok = hasBold(S.font);
    boldBtn.disabled = !ok;
    boldBtn.title = ok ? '' : 'این فونت نسخه‌ی ضخیم ندارد.';
    press(boldBtn, ok && S.bold);
  }
  press($('#tg'), S.bgOn);
  press($('#ts'), S.shadow);
  const op = $('#op'), opField = $('#op-field');
  if (op) op.disabled = !S.bgOn;
  if (opField) opField.style.opacity = S.bgOn ? '1' : '.55';

  $('#c1').value = S.color;
  $('#c2').value = S.bg;
  $('#fontcur').textContent = fontLabel(S.font);
  const sample = $('#fontsample');
  if (sample) sample.style.fontFamily = `"${S.font}", sans-serif`;
  syncPhoto();
}
function syncPhoto() {
  const has = !!S.img;
  $('#br').disabled = !has;
  $('#photo-name').textContent = has ? (S.isSample ? 'تصویر نمونه' : (S.imgName || 'عکس انتخابی')) : 'بدون عکس';
  $('#photo-size').textContent = has
    ? `ابعاد عکس: ${dims(S.naturalW, S.naturalH)}`
    : 'برای شروع، یک عکس انتخاب کن.';
  $('#canvas-size').textContent = `ابعاد خروجی: ${dims(C.w, C.h)}`;
  const note = $('#size-note');
  if (note) {
    note.hidden = !S.scaled;
    note.textContent = S.scaled
      ? `عکس بزرگ‌تر از سقف امن مرورگر بود؛ خروجی با ابعاد ${dims(C.w, C.h)} ساخته می‌شود.`
      : '';
  }
}

function loadFile(f) {
  if (!f) return;
  if (!f.type.startsWith('image/')) { toast('این فایل عکس نیست.'); return; }
  const url = URL.createObjectURL(f);
  const im = new Image();
  im.onload = () => {
    URL.revokeObjectURL(url);
    applyImage(im, f.name || 'عکس انتخابی', false, f);
    toast('عکس اضافه شد. متن را می‌توانی روی آن جابه‌جا کنی.');
  };
  im.onerror = () => {
    URL.revokeObjectURL(url);
    toast('این عکس باز نشد. عکس دیگری را امتحان کن.');
  };
  im.src = url;
}

function initControls() {
  $('#tx').value = S.text;
  $('#tx').addEventListener('input', e => { S.text = e.target.value; go(); });

  $('#fontpick').addEventListener('click', () => {
    renderFonts();
    const d = $('#fontdlg');
    if (!d.open) d.showModal();
  });
  $('#fclose').addEventListener('click', () => closeDialog($('#fontdlg')));
  $('#fontdlg').addEventListener('click', e => {
    if (e.target === $('#fontdlg')) closeDialog($('#fontdlg'));
  });
  $('#fontadd').addEventListener('click', () => $('#ff').click());
  $('#ff').addEventListener('change', async e => {
    let added = 0, last = null;
    for (const file of e.target.files) {
      const base = file.name.replace(/\.[^.]+$/, '').replace(/["'\\]/g, '');
      const name = uniqueFontName(base);
      const buf = await file.arrayBuffer();
      if (await addFont(name, buf, { select: false, store: true })) { added++; last = name; }
    }
    e.target.value = '';
    if (added) {
      S.font = last; S.bold = false;
      renderFonts(); syncControls(); go(); queueSave();
      toast(added === 1 ? `فونت «${last}» اضافه شد.` : `${faNum(added)} فونت اضافه شد.`);
    }
  });

  $$('[data-a]').forEach(b => b.addEventListener('click', () => {
    S.align = b.dataset.a; syncControls(); go();
  }));
  $('#tb').addEventListener('click', () => {
    if (!hasBold(S.font)) return;
    S.bold = !S.bold; syncControls(); go();
  });

  for (const [id, key] of [['tg', 'bgOn'], ['ts', 'shadow']]) {
    $('#' + id).addEventListener('click', () => { S[key] = !S[key]; syncControls(); go(); });
  }
  $('#c1').addEventListener('input', e => { S.color = e.target.value; go(); });
  $('#c2').addEventListener('input', e => { S.bg = e.target.value; S.bgOn = true; syncControls(); go(); });
  $$('[data-k]').forEach(inp => inp.addEventListener('input', () => {
    S[inp.dataset.k] = +inp.value;
    setOutput(inp.dataset.k);
    go();
  }));
  $('#center').addEventListener('click', () => { S.x = .5; S.y = .5; go(); });

  $('#fi').addEventListener('change', e => {
    loadFile(e.target.files[0]);
    e.target.value = '';
  });
  $('#bh').addEventListener('click', () => $('#fi').click());
  $('#bi').addEventListener('click', () => $('#fi').click());
  $('#bs').addEventListener('click', () => loadSample(true));
  $('#br').addEventListener('click', () => {
    if (!S.img) return;
    S.img = null; S.imgName = ''; S.isSample = false;
    S.naturalW = 0; S.naturalH = 0; S.scaled = false;
    photoDelete();
    setCanvasSize(SAMPLE_DEFAULT.w, SAMPLE_DEFAULT.h);
    syncPhoto(); syncControls(); go();
    toast('عکس حذف شد.');
  });
}

/* ---------- tabs / sheet ---------- */
function setPanel(open) {
  const p = $('#panel'), toggle = $('#sheet-toggle');
  p.dataset.open = open ? 'true' : 'false';
  if (toggle) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'بستن تنظیمات' : 'باز کردن تنظیمات');
  }
}
function selectTab(name, { focus = false, open = true } = {}) {
  const tabs = $$('.gc-tab');
  tabs.forEach(t => {
    const on = t.dataset.tab === name;
    t.setAttribute('aria-selected', on ? 'true' : 'false');
    t.tabIndex = on ? 0 : -1;
    if (on && focus) t.focus();
  });
  $$('.gc-tabpanel').forEach(p => { p.hidden = p.dataset.panel !== name; });
  const selected = tabs.find(t => t.dataset.tab === name);
  if (selected) selected.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (open && isMobile()) setPanel(true);
}
function initTabs() {
  const tabs = $$('.gc-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => selectTab(tab.dataset.tab, { open: true }));
    tab.addEventListener('keydown', e => {
      const i = tabs.indexOf(tab);
      let n = -1;
      if (e.key === 'ArrowLeft') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowRight') n = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      if (n < 0) return;
      e.preventDefault();
      selectTab(tabs[n].dataset.tab, { focus: true, open: isMobile() });
    });
  });
  $('#sheet-toggle').addEventListener('click', () => {
    setPanel($('#panel').dataset.open !== 'true');
  });
  selectTab('text', { open: false });
}

/* ---------- pointer & keyboard ---------- */
function point(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) * C.w / r.width, (e.clientY - r.top) * C.h / r.height];
}
function fitCanvas() {
  const wrap = $('.gc-canvas-wrap');
  if (!wrap) return;
  const r = wrap.getBoundingClientRect();
  const scale = Math.min(r.width / C.w, r.height / C.h);
  if (!Number.isFinite(scale) || scale <= 0) return;
  cv.style.width = `${Math.max(1, Math.floor(C.w * scale))}px`;
  cv.style.height = `${Math.max(1, Math.floor(C.h * scale))}px`;
}
let mode = null, grab = null;
cv.addEventListener('pointerdown', e => {
  if (e.button !== undefined && e.button !== 0) return;
  const [x, y] = point(e);
  if (!(S.box.w > 0)) return;
  mode = 'text'; grab = [x - S.x * C.w, y - S.y * C.h]; S.drag = true;
  cv.setPointerCapture(e.pointerId);
  $('#hint').classList.add('is-off');
  go();
});
cv.addEventListener('pointermove', e => {
  if (!mode) return;
  const [x, y] = point(e);
  S.x = clamp(x - grab[0], 0, C.w) / C.w;
  S.y = clamp(y - grab[1], 0, C.h) / C.h;
  go();
});
function endDrag() {
  if (!mode) return;
  mode = null; grab = null; S.drag = false;
  go();
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!d) return;
  e.preventDefault();
  const step = Math.min(C.w, C.h) * (e.shiftKey ? .06 : .012);
  S.x = clamp(S.x + d[0] * step / C.w, 0, 1);
  S.y = clamp(S.y + d[1] * step / C.h, 0, 1);
  $('#hint').classList.add('is-off');
  go();
});

/* ---------- drop & paste ---------- */
const stage = $('.gc-stage');
const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
let dropDepth = 0;
document.addEventListener('dragenter', e => { if (hasFiles(e)) { dropDepth++; stage.classList.add('is-drop'); } });
document.addEventListener('dragleave', e => {
  if (hasFiles(e) && --dropDepth <= 0) { dropDepth = 0; stage.classList.remove('is-drop'); }
});
document.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
document.addEventListener('drop', e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dropDepth = 0; stage.classList.remove('is-drop');
  loadFile([...e.dataTransfer.files].find(f => f.type.startsWith('image/')) || e.dataTransfer.files[0]);
});
document.addEventListener('paste', e => {
  const item = [...(e.clipboardData ? e.clipboardData.items : [])].find(i => i.kind === 'file' && i.type.startsWith('image/'));
  if (!item) return;
  e.preventDefault();
  loadFile(item.getAsFile());
});

/* ---------- export ---------- */
function fileName() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `geekcanvas-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.png`;
}
function download(blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName();
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function exportImage() {
  if (!S.text.trim() && !S.img) { toast('اول یک عکس یا متن اضافه کن.'); return; }
  const btn = $('#exp');
  btn.disabled = true;
  try {
    try { await document.fonts.load(fstr(), `${S.text}م`); } catch (e) { /* fall back */ }
    S.drag = false;
    draw();
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    if (!blob) { toast('ساخت عکس ممکن نشد. دوباره امتحان کن.'); return; }
    const file = new File([blob], fileName(), { type: 'image/png' });
    const coarse = matchMedia('(pointer: coarse)').matches;
    if (coarse && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'GeekCanvas' });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    download(blob);
    toast('عکس ذخیره شد.');
  } catch (e) {
    toast('ساخت عکس ممکن نشد. عکس کوچک‌تری را امتحان کن.');
  } finally {
    btn.disabled = false;
  }
}

/* ---------- theme ---------- */
function initTheme() {
  const root = document.documentElement, buttons = $$('#th button');
  const setTheme = t => {
    if (t) root.dataset.theme = t; else delete root.dataset.theme;
    buttons.forEach(b => press(b, b.dataset.t === t));
  };
  buttons.forEach(b => b.addEventListener('click', () => {
    setTheme(b.dataset.t);
    try {
      if (b.dataset.t) localStorage.setItem('gc-theme', b.dataset.t);
      else localStorage.removeItem('gc-theme');
    } catch (e) { /* ignore */ }
    go();
  }));
  try { setTheme(localStorage.getItem('gc-theme') || ''); } catch (e) { setTheme(''); }
}

/* ---------- PWA: offline cache + one-time install card ---------- */
function initPwa() {
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let seen = '';
  try { seen = localStorage.getItem('gc-install') || ''; } catch (e) { /* ignore */ }
  if (standalone || seen) return;

  const card = $('#install'), go = $('#install-go'), no = $('#install-no'), msg = $('#install-msg');
  const remember = v => { try { localStorage.setItem('gc-install', v); } catch (e) { /* ignore */ } };
  const hide = () => { card.hidden = true; };
  const show = () => { if (!localStorage.getItem('gc-install')) card.hidden = false; };
  let deferred = null;

  no.addEventListener('click', () => { remember('dismissed'); hide(); });
  go.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    const r = await deferred.userChoice.catch(() => null);
    deferred = null;
    remember(r && r.outcome === 'accepted' ? 'installed' : 'dismissed');
    hide();
  });
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    go.hidden = false;
    setTimeout(show, 2500);
  });
  addEventListener('appinstalled', () => { remember('installed'); hide(); });

  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) {
    msg.textContent = 'دکمه‌ی اشتراک‌گذاری مرورگر را بزن و «افزودن به صفحه‌ی اصلی» را انتخاب کن.';
    no.textContent = 'فهمیدم';
    setTimeout(show, 2500);
  }
}

/* ---------- boot ---------- */
restoreDraft();
initTheme();
initControls();
initTabs();
syncControls();
renderFonts();
fitCanvas();
const refit = () => requestAnimationFrame(fitCanvas);
new ResizeObserver(refit).observe($('.gc-canvas-wrap'));
addEventListener('resize', refit);
if (window.visualViewport) window.visualViewport.addEventListener('resize', refit);
restorePhoto().then(ok => { if (!ok) loadSample(); });
go();
$('#exp').addEventListener('click', exportImage);
addEventListener('pagehide', saveDraft);
initPwa();

// Load fonts saved in this browser (IndexedDB).
(async () => {
  try {
    const d = await openDb();
    const all = await new Promise(res => {
      const t = d.transaction('fonts').objectStore('fonts').getAll();
      t.onsuccess = () => res(t.result || []);
      t.onerror = () => res([]);
    });
    let changed = false;
    for (const f of all) {
      if (!f || typeof f.name !== 'string' || !f.buf || fontEntry(f.name)) continue;
      if (await addFont(f.name, f.buf.slice(0), { select: false, store: false })) changed = true;
    }
    if (changed) {
      if (!hasBold(S.font)) S.bold = false;
      renderFonts(); syncControls(); go();
    }
    if (!fontEntry(S.font)) {
      S.font = 'Vazirmatn';
      renderFonts(); syncControls(); go();
    }
  } catch (e) { /* IndexedDB unavailable */ }
})();

})();
