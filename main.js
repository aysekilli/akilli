import { HERD, COWS, CRY_LABELS, CRY_GROUPS, SOZ_NODES, SOZ_EDGES } from './data.js';
import { misses, attempt, WINDOW, BAN, STEPS, council, neighbors, bridge } from './logic.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, parent) => {
  const el = document.createElementNS(SVG, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  parent?.append(el);
  return el;
};

/* language, theme and color-blind state */
let lang = 'tr';
let dark = false;
let cb = false;
try {
  if (localStorage.getItem('akilli_lang') === 'en') lang = 'en';
  if (localStorage.getItem('akilli_theme') === 'dark') dark = true;
  if (localStorage.getItem('akilli_cb') === 'on') cb = true;
} catch {}

const t = (tr, en) => (lang === 'tr' ? tr : en);
const num = (n, d = 0) => n.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const redraw = [];
let scene = null;

const live = $('#a11yLive');
const announce = (msg) => {
  if (!live) return;
  live.textContent = '';
  requestAnimationFrame(() => { live.textContent = msg; });
};

/* speech synthesis for accessibility */
const ttsBtn = $('#ttsBtn');
const SPEAK_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
const STOP_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const MOON_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
const SUN_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';

let speakingBtn = null;
let speakSession = 0;

function stopSpeech(say = false) {
  speakSession += 1;
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  if (ttsBtn) {
    ttsBtn.setAttribute('aria-pressed', 'false');
    ttsBtn.innerHTML = SPEAK_ICON;
    ttsBtn.setAttribute('aria-label', t('Sayfayı sesli oku', 'Read page aloud'));
  }
  $$('.speak').forEach((b) => {
    b.setAttribute('aria-pressed', 'false');
    const saved = texts.find(([el]) => el === b);
    if (saved) b.textContent = t(saved[1], saved[2]);
  });
  speakingBtn = null;
  if (say) announce(t('Seslendirme durduruldu.', 'Reading stopped.'));
}

function sectionText(el) {
  if (!el) return '';
  const parts = [];
  el.querySelectorAll('h1, h2, h3, p:not(.links):not(.sr), dt, dd').forEach((node) => {
    if (node.closest('[hidden], [aria-hidden="true"]')) return;
    const txt = node.textContent.replace(/\s+/g, ' ').trim();
    if (txt) parts.push(txt);
  });
  return parts.join('. ');
}

function speakChunks(chunks, btn) {
  stopSpeech(false);
  const clean = chunks.map((s) => s.trim()).filter(Boolean);
  if (!clean.length) return;
  if (!('speechSynthesis' in window)) {
    announce(t('Tarayıcı sesli okumayı desteklemiyor.', 'Speech synthesis is not supported in this browser.'));
    return;
  }
  const mySession = ++speakSession;
  speakingBtn = btn;
  if (btn === ttsBtn) {
    ttsBtn.setAttribute('aria-pressed', 'true');
    ttsBtn.innerHTML = STOP_ICON;
    ttsBtn.setAttribute('aria-label', t('Seslendirmeyi durdur', 'Stop reading'));
  } else {
    btn.setAttribute('aria-pressed', 'true');
    btn.textContent = t('Durdur', 'Stop');
  }
  let idx = 0;
  const next = () => {
    if (mySession !== speakSession) return;
    if (idx >= clean.length) { stopSpeech(false); return; }
    const u = new SpeechSynthesisUtterance(clean[idx++]);
    u.lang = lang === 'tr' ? 'tr-TR' : 'en-US';
    u.onend = next;
    u.onerror = () => { if (mySession === speakSession) stopSpeech(false); };
    window.speechSynthesis.speak(u);
  };
  next();
}

/* translations */
const texts = $$('[data-en]').map((el) => [el, el.textContent, el.dataset.en]);
const labels = $$('[data-en-label]').map((el) => [el, el.getAttribute('aria-label'), el.dataset.enLabel]);

function applyVisualMode(say = false) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.cb = cb ? 'on' : 'off';
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.content = cb ? (dark ? '#12263A' : '#DDEBF7') : (dark ? '#13223A' : '#DCE9F5');
  }
  const tb = $('#themeBtn');
  if (tb) {
    tb.setAttribute('aria-pressed', String(dark));
    tb.innerHTML = dark ? SUN_ICON : MOON_ICON;
    tb.setAttribute('aria-label', dark ? t('Açık temaya geç', 'Switch to light theme') : t('Koyu temaya geç', 'Switch to dark theme'));
  }
  const cbb = $('#cbBtn');
  if (cbb) {
    cbb.setAttribute('aria-pressed', String(cb));
    cbb.setAttribute('aria-label', cb ? t('Renk körü modunu kapat', 'Disable color-blind mode') : t('Renk körü modunu aç', 'Enable color-blind mode'));
  }
  scene?.setTheme?.(dark, cb);
  redraw.forEach((f) => f());
  if (say) {
    announce(t(
      `${dark ? 'Koyu tema' : 'Açık tema'}, renk körü modu ${cb ? 'açık' : 'kapalı'}.`,
      `${dark ? 'Dark theme' : 'Light theme'}, color-blind mode ${cb ? 'on' : 'off'}.`
    ));
  }
}

function setLang(next) {
  stopSpeech(false);
  lang = next;
  document.documentElement.lang = lang;
  for (const [el, tr, en] of texts) el.textContent = t(tr, en);
  for (const [el, tr, en] of labels) el.setAttribute('aria-label', t(tr, en));
  const b = $('#lang');
  b.textContent = t('EN', 'TR');
  b.lang = t('en', 'tr');
  b.setAttribute('aria-label', t('Switch to English', 'Türkçeye geç'));
  applyVisualMode(false);
}

$('#lang').addEventListener('click', () => {
  setLang(lang === 'tr' ? 'en' : 'tr');
  try { localStorage.setItem('akilli_lang', lang); } catch {}
});

$('#themeBtn').addEventListener('click', () => {
  dark = !dark;
  try { localStorage.setItem('akilli_theme', dark ? 'dark' : 'light'); } catch {}
  applyVisualMode(true);
});

$('#cbBtn').addEventListener('click', () => {
  cb = !cb;
  try { localStorage.setItem('akilli_cb', cb ? 'on' : 'off'); } catch {}
  applyVisualMode(true);
});

ttsBtn?.addEventListener('click', () => {
  if (speakingBtn === ttsBtn) { stopSpeech(true); return; }
  const blocks = ['.hero', '.seg', '.mast', '.echo', '.ssh', '.dw', '.soz', '.kon', '#tools', '#journey', '#contact']
    .map((sel) => sectionText($(sel)));
  speakChunks(blocks, ttsBtn);
});

$$('.speak').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (speakingBtn === btn) { stopSpeech(true); return; }
    speakChunks([sectionText(btn.closest('header, section, footer'))], btn);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && speakingBtn) stopSpeech(true);
});

/* silhouettes */
const animal = (id) => HERD.find((a) => a.id === id);
const kinds = { cow: ['inek', 'cow'], horse: ['at', 'horse'], pig: ['domuz', 'pig'], sheep: ['koyun', 'sheep'] };
const outline = ({ p }) => {
  let d = '', x0 = 9, x1 = -9;
  for (let i = 0; i < p.length; i += 2) { d += `${i ? 'L' : 'M'}${p[i]} ${(1 - p[i + 1]).toFixed(3)}`; x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); }
  return { d: d + 'Z', x0, w: x1 - x0 };
};

/* opening */
{
  const stage = $('#stage'), tag = $('#eartag');
  let shown;
  const onPick = (a, at) => {
    if (shown !== a.id + lang) {
      shown = a.id + lang;
      tag.firstChild.textContent = t(...kinds[a.kind]);
      tag.lastChild.textContent = t(`${a.n} nokta`, `${a.n} points`);
      tag.hidden = false;
    }
    const half = tag.offsetWidth / 2;
    const x = Math.max(half + 8, Math.min(stage.clientWidth - half - 8, at.x));
    tag.style.transform = `translate(${x - half}px, ${at.y - tag.offsetHeight - 10}px)`;
  };
  import('./herd.js')
    .then(({ pasture }) => {
      scene = pasture(stage, $('h1'), HERD, onPick);
      scene.setTheme(dark, cb);
    })
    .catch(() => { // no WebGL: the same silhouettes, flat
      stage.replaceChildren();
      stage.removeAttribute('tabindex');
      stage.setAttribute('role', 'img');
      const label = labels.find(([el]) => el === stage);
      [label[1], label[2]] = ['Etiketlerden kurulan sürü', 'A herd built from labels'];
      stage.setAttribute('aria-label', t(label[1], label[2]));
      const s = svg('svg', { viewBox: '0 0 16 9', preserveAspectRatio: 'xMidYMax slice' }, stage);
      svg('path', { d: 'M0 5.2Q4 4.6 8 5.1T16 4.9V9H0Z', fill: 'var(--grass)' }, s);
      for (const [id, x, y, h, fill] of [['c18', 2, 6.2, 1.1, 'var(--paper)'], ['h13', 5, 6.4, 1.4, '#a6512b'], ['s1', 7.4, 6.6, .8, 'var(--paper)'], ['c5', 9.4, 6.9, 1.2, 'var(--ink)'], ['c1', 12.6, 8.4, 2.6, 'var(--paper)']])
        svg('path', { d: outline(animal(id)).d, fill, transform: `translate(${x} ${y - h}) scale(${h})` }, s);
    });
  redraw.push(() => scene?.refresh());
}

/* segmentation: silhouettes filled up to their mask mAP50 (README of animalclassification) */
{
  const items = [['c14', .987], ['h13', .964], ['p0', .989], ['s1', .85]].map(([id, score]) => {
    const a = animal(id), { d, x0, w } = outline(a);
    const li = document.createElement('li');
    const s = svg('svg', { viewBox: `${x0} 0 ${w} 1`, preserveAspectRatio: 'xMinYMax meet', 'aria-hidden': 'true' }, li);
    svg('rect', { x: x0, y: 1 - score, width: w, height: score }, svg('clipPath', { id: `f-${id}` }, s));
    svg('path', { d, fill: 'var(--ink)', 'fill-opacity': .22 }, s);
    svg('path', { d, fill: 'var(--paper)', 'clip-path': `url(#f-${id})` }, s);
    const b = document.createElement('b'), name = document.createElement('span');
    li.append(b, name);
    $('#fill').append(li);
    return () => { b.textContent = num(score, 3); name.textContent = t(...kinds[a.kind]); };
  });
  redraw.push(() => items.forEach((f) => f()));
}

/* mastitis: 800 rows, one draggable line */
{
  const plot = $('#cowPlot'), cut = $('#cowCut'), out = $('#cowOut');
  const X = (c) => ((c - 34) / 5.5) * 800, Y = (s) => 440 - (s / 1040) * 430;
  const ptCircle = (x, y) => `M${(x - 4.5).toFixed(1)} ${y.toFixed(1)}a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0`;
  const ptSquare = (x, y) => `M${(x - 4).toFixed(1)} ${(y - 4).toFixed(1)}h8v8h-8z`;
  const ptDiamond = (x, y) => `M${x.toFixed(1)} ${(y - 5.5).toFixed(1)}l5.5 5.5-5.5 5.5-5.5-5.5z`;
  const pts = COWS.map(([c, s]) => {
    const x = X(c), y = Y(s);
    return [svg('path', { d: ptCircle(x, y), class: 'pt' }, plot), x, y];
  });
  const line = svg('line', { class: 'cut', y1: 0, y2: 480 }, plot);
  const draw = () => {
    const c = +cut.value, wrong = new Set(misses(COWS, c));
    COWS.forEach((cow, i) => {
      const [el, x, y] = pts[i];
      const cls = wrong.has(cow) ? 'w' : cow[2] ? 's' : '';
      el.setAttribute('class', cls ? `pt ${cls}` : 'pt');
      el.setAttribute('d', !cb ? ptCircle(x, y) : cls === 'w' ? ptDiamond(x, y) : cls === 's' ? ptSquare(x, y) : ptCircle(x, y));
    });
    line.setAttribute('x1', X(c)); line.setAttribute('x2', X(c));
    $('#cowMax').textContent = `${num(39.5, 1)} °C`;
    const deg = `${num(c, 2)} °C`;
    cut.setAttribute('aria-valuetext', deg);
    out.textContent = t(`Eşik ${deg}: 800 inekten ${wrong.size} tanesi yanlış.`, `Threshold ${deg}: ${wrong.size} of 800 cows wrong.`);
  };
  cut.addEventListener('input', draw);
  redraw.push(draw);
}

/* EchoBaby: the real file inventory, before and after merging identical hashes */
{
  const canvas = $('#cries'), btn = $('#cryBtn'), out = $('#cryOut'), g = canvas.getContext('2d');
  const tone = (l) => (l === 'hungry' ? 0 : ['laugh', 'noise', 'silence'].includes(l) ? 2 : 1);
  const clash = CRY_GROUPS.map((x) => new Set(x).size > 1);
  const files = CRY_GROUPS.flatMap((x, i) => x.map((l, k) => ({ i, keep: k === 0, tone: tone(CRY_LABELS[l]) })));
  files.map((f, i) => [f, i]).sort((a, b) => a[0].tone - b[0].tone || a[1] - b[1]).forEach(([f], i) => { f.from = i; });
  const order = CRY_GROUPS.map((_, i) => i).sort((a, b) => clash[b] - clash[a]);
  const rank = []; order.forEach((i, r) => { rank[i] = r; });
  const total = files.length, unique = CRY_GROUPS.length, clashes = clash.filter(Boolean).length;
  let merged = false, k = 0, raf = 0, W, H;
  const spot = (i, n) => {
    const s = Math.sqrt((W * H) / n), cols = Math.max(1, Math.floor(W / s)), step = Math.min(W / cols, H / Math.ceil(n / cols));
    return [(i % cols + .5) * (W / cols), (Math.floor(i / cols) + .5) * step, step * .36];
  };
  const paint = () => {
    if (!W || !H) return;
    g.clearRect(0, 0, W, H);
    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue('--ink').trim() || '#14213b';
    const paper = cs.getPropertyValue('--paper').trim() || '#fff';
    const tag = cs.getPropertyValue('--tag').trim() || '#ffd21f';
    const sick = cs.getPropertyValue('--sick').trim() || '#e0457a';
    const e = k * k * (3 - 2 * k);
    for (const f of files) {
      if (k === 1 && !f.keep) continue;
      const a = spot(f.from, total), b = spot(rank[f.i], unique);
      const px = a[0] + (b[0] - a[0]) * e, py = a[1] + (b[1] - a[1]) * e, r = a[2] + (b[2] - a[2]) * e;
      const isClash = k > .5 && clash[f.i];
      g.beginPath();
      if (cb && isClash) {
        const d = r * 1.15;
        g.moveTo(px, py - d); g.lineTo(px + d, py); g.lineTo(px, py + d); g.lineTo(px - d, py); g.closePath();
      } else if (cb && f.tone === 0) {
        const d = r * .88;
        g.rect(px - d, py - d, d * 2, d * 2);
      } else {
        g.arc(px, py, r, 0, 7);
      }
      g.fillStyle = isClash ? tag : [sick, ink, paper][f.tone];
      g.fill();
      if (f.tone === 2 || isClash) { g.strokeStyle = ink; g.lineWidth = 1.5; g.stroke(); }
    }
  };
  const run = () => {
    cancelAnimationFrame(raf);
    const from = k, to = merged ? 1 : 0, t0 = performance.now();
    const step = (now) => {
      const p = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - t0) / 1100));
      k = from + (to - from) * p;
      paint();
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const words = () => {
    btn.textContent = merged ? t('Kopyaları geri getir', 'Bring the copies back') : t('Aynı kayıtları birleştir', 'Merge identical recordings');
    out.textContent = merged
      ? t(`${num(unique)} benzersiz ses kaldı. ${clashes} tanesinin etiketleri çelişiyor.`, `${num(unique)} unique sounds left. ${clashes} of them carry contradicting labels.`)
      : t(`${num(total)} ses dosyası.`, `${num(total)} audio files.`);
    canvas.setAttribute('aria-label', out.textContent);
    paint();
  };
  btn.addEventListener('click', () => { merged = !merged; words(); run(); });
  new ResizeObserver(() => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    const r = Math.min(devicePixelRatio, 2);
    canvas.width = W * r; canvas.height = H * r;
    g.setTransform(r, 0, 0, r, 0, 0);
    paint();
  }).observe(canvas);
  redraw.push(words);
}

/* SSH: five failures in a minute */
{
  const btn = $('#sshBtn'), out = $('#sshOut'), log = $('#sshLog'), marks = [...document.querySelectorAll('#tally path:not(.ghost)')];
  const users = ['admin', 'root', 'ubuntu', 'pi', 'oracle'], ip = '203.0.113.7';
  let state = { times: [], blocked: false }, timer;
  // failures leave the tally after a minute and the block lifts after an hour, as in detector.py
  const expire = () => {
    clearTimeout(timer);
    if (!state.times.length) return;
    timer = setTimeout(() => {
      const cut = Date.now() - WINDOW;
      state = { times: state.blocked ? [] : state.times.filter((x) => x > cut), blocked: false };
      while (log.children.length > state.times.length) log.firstChild.remove();
      draw(); expire();
    }, state.blocked ? BAN : state.times[0] + WINDOW - Date.now() + 5);
  };
  const draw = () => {
    const n = state.times.length;
    marks.forEach((m, i) => m.classList.toggle('on', i < n));
    btn.textContent = state.blocked ? t('Engeli kaldır', 'Lift the block') : t('Yanlış şifre dene', 'Try a wrong password');
    out.textContent = state.blocked ? t(`${ip} bir saat engellendi.`, `${ip} is blocked for an hour.`)
      : n ? t(`${n} hatalı deneme.`, `${n} failed ${n === 1 ? 'attempt' : 'attempts'}.`) : t('Henüz deneme yok.', 'No attempts yet.');
  };
  btn.addEventListener('click', () => {
    if (state.blocked) { state = { times: [], blocked: false }; log.replaceChildren(); expire(); return draw(); }
    state = attempt(state.times, Date.now());
    const li = document.createElement('li');
    li.textContent = `Failed password for ${users[state.times.length - 1]} from ${ip} port ${40000 + Math.floor(Math.random() * 20000)} ssh2`;
    log.append(li);
    while (log.children.length > state.times.length) log.firstChild.remove();
    draw(); expire();
  });
  redraw.push(draw);
}

/* Data Wrangle Assist */
{
  const dirty = [['C0001', 35.4, 17.3], ['C0002', 35.7, 20.4], ['C0002', 35.7, 20.4], ['C0003', 34.9, null], ['C0004', 36.1, 185], ['C0005', 35.2, 19.1], ['C0006', 35.9, 18.2]];
  const table = $('#dwTable'), code = $('#dwCode');
  const names = { dup: ['Kopya satırı sil', 'Drop duplicate row'], fill: ['Eksik değeri doldur', 'Fill missing value'], clip: ['Aykırı değeri kırp', 'Clip the outlier'] };
  let done = [];
  const btns = Object.keys(STEPS).map((k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip';
    b.addEventListener('click', () => { if (!done.includes(k)) { done = [...done, k]; draw(); } });
    $('#dwBtns').append(b);
    return [b, k];
  });
  const undo = document.createElement('button');
  undo.type = 'button'; undo.className = 'chip';
  undo.addEventListener('click', () => { done = done.slice(0, -1); draw(); });
  $('#dwBtns').append(undo);
  const cell = (tag, text, cls = '') => { const c = document.createElement(tag); c.textContent = text; c.className = cls; if (tag === 'th') c.scope = 'col'; return c; };
  function draw() {
    // aria-disabled keeps keyboard focus on the button that was just used
    for (const [b, k] of btns) { b.textContent = t(...names[k]); b.setAttribute('aria-pressed', done.includes(k)); b.style.pointerEvents = done.includes(k) ? 'none' : ''; b.setAttribute('aria-disabled', done.includes(k)); }
    undo.textContent = t('Geri al', 'Undo');
    undo.disabled = !done.length;
    const rows = done.reduce((r, k) => STEPS[k].run(r), dirty);
    const head = document.createElement('tr');
    head.append(cell('th', t('küpe', 'ear tag')), cell('th', t('sıcaklık', 'temperature')), cell('th', t('sut', 'milk yield')));
    table.replaceChildren(head, ...rows.map((r, i) => {
      const tr = document.createElement('tr'), dup = rows.findIndex((o) => o.join() === r.join()) < i ? 'bad' : '';
      const was = dirty.find((o) => o[0] === r[0])[2];
      const c = r[2] == null || r[2] > 100 ? 'bad' : r[2] !== was ? 'fixed' : dup;
      tr.append(cell('td', r[0], dup), cell('td', num(r[1], 1), dup), cell('td', r[2] == null ? 'NaN' : num(r[2], 1), c));
      return tr;
    }));
    code.replaceChildren(...["import pandas as pd\n\ndf = pd.read_csv('suru.csv')", ...done.map((k) => STEPS[k].code)].map((s) => {
      const el = document.createElement('span'); el.textContent = s + '\n\n'; return el;
    }));
  }
  redraw.push(draw);
}

/* Sözcüklük: concept relation graph (linxiconGraph.js) */
{
  const PAIRS = [['yakamoz', 'kitap'], ['sabah', 'vefa'], ['yakamoz', 'kahve']];
  const byId = Object.fromEntries(SOZ_NODES.map(([id, tr, en, x, y]) => [id, { id, tr, en, x, y }]));
  const labelOf = (id) => t(byId[id].tr, byId[id].en);
  const graphEl = $('#sozGraph'), pairsEl = $('#sozPairs'), nextEl = $('#sozNext'), outEl = $('#sozOut');
  let pairIdx = 0, chain = [PAIRS[0][0]];

  const edgeEls = SOZ_EDGES.map(([a, b]) => {
    const line = svg('line', { x1: byId[a].x, y1: byId[a].y, x2: byId[b].x, y2: byId[b].y }, graphEl);
    return [line, a, b];
  });

  const stepTo = (id) => {
    const target = PAIRS[pairIdx][1];
    const last = chain[chain.length - 1];
    if (last === target || chain.includes(id) || !neighbors(SOZ_EDGES, last).includes(id)) return;
    chain = [...chain, id];
    draw();
  };

  const nodeEls = Object.values(byId).map(({ id, x, y }) => {
    const g = svg('g', { class: 'node', transform: `translate(${x}, ${y})`, tabindex: '0', role: 'button' }, graphEl);
    const rect = svg('rect', { height: 34, y: -17, rx: 17 }, g);
    const txt = svg('text', { x: 0, y: 0 }, g);
    g.addEventListener('click', () => stepTo(id));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stepTo(id); }
    });
    return { id, g, rect, txt };
  });

  const pairBtns = PAIRS.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip';
    b.addEventListener('click', () => { pairIdx = i; chain = [PAIRS[i][0]]; draw(); });
    pairsEl.append(b);
    return b;
  });

  $('#sozSolve').addEventListener('click', () => {
    const [start, target] = PAIRS[pairIdx];
    chain = bridge(SOZ_EDGES, start, target) || [start];
    draw();
  });
  $('#sozReset').addEventListener('click', () => {
    chain = [PAIRS[pairIdx][0]];
    draw();
  });

  function draw() {
    const [start, target] = PAIRS[pairIdx];
    const last = chain[chain.length - 1];
    const won = last === target;
    pairBtns.forEach((b, i) => {
      b.textContent = `${labelOf(PAIRS[i][0])} -> ${labelOf(PAIRS[i][1])}`;
      b.setAttribute('aria-pressed', String(i === pairIdx));
    });

    const activeEdges = new Set();
    for (let i = 0; i < chain.length - 1; i++) {
      activeEdges.add(`${chain[i]}:${chain[i + 1]}`);
      activeEdges.add(`${chain[i + 1]}:${chain[i]}`);
    }
    edgeEls.forEach(([line, a, b]) => {
      line.setAttribute('class', activeEdges.has(`${a}:${b}`) ? 'active' : '');
    });

    nodeEls.forEach(({ id, g, rect, txt }) => {
      const lbl = labelOf(id);
      const w = Math.max(76, lbl.length * 9 + 22);
      rect.setAttribute('width', w);
      rect.setAttribute('x', -w / 2);
      rect.setAttribute('rx', cb && id === target ? 4 : 17);
      txt.textContent = lbl;
      const inChain = chain.includes(id);
      const isGoal = id === target && !inChain;
      g.setAttribute('class', inChain ? 'node in' : isGoal ? 'node goal' : 'node');
      g.setAttribute('aria-label', lbl);
    });

    const avail = won ? [] : neighbors(SOZ_EDGES, last).filter((n) => !chain.includes(n));
    nextEl.replaceChildren(...avail.map((id) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip';
      b.textContent = `+ ${labelOf(id)}`;
      b.addEventListener('click', () => stepTo(id));
      return b;
    }));

    const textChain = chain.map(labelOf).join(' -> ');
    if (won) {
      const best = bridge(SOZ_EDGES, start, target).length - 1;
      const steps = chain.length - 1;
      outEl.textContent = t(
        `${steps} adımda bağlandı (en kısa yol ${best} adım): ${textChain}`,
        `Connected in ${steps} steps (shortest ${best}): ${textChain}`
      );
    } else {
      outEl.textContent = t(
        `Yol: ${textChain} · Hedef: ${labelOf(target)}`,
        `Path: ${textChain} · Target: ${labelOf(target)}`
      );
    }
  }
  redraw.push(draw);
}

/* KONSEY */
{
  const seats = [['tr', 'Türkiye', 'Türkiye'], ['fr', 'Fransa', 'France'], ['ch', 'İsviçre', 'Switzerland'], ['us', 'ABD', 'USA'], ['ru', 'Rusya', 'Russia'], ['br', 'Brezilya', 'Brazil'], ['jp', 'Japonya', 'Japan']];
  const usual = { tr: 'yes', jp: 'yes', fr: 'no', br: 'no', us: 'no', ru: 'no', ch: 'abstain' };
  const say = { yes: ['Evet', 'Yes'], no: ['Hayır', 'No'], abstain: ['Çekimser', 'Abstain'] };
  let me = 'us', vote = null;
  const lis = seats.map(([id], i) => {
    const li = document.createElement('li'), a = Math.PI * (1 - i / 6);
    li.style.left = `${50 + 41 * Math.cos(a)}%`;
    li.style.top = `${84 - 66 * Math.sin(a)}%`;
    li.append(document.createElement('i'), document.createElement('span'));
    $('#seats').append(li);
    return [li, id];
  });
  const chips = (host, keys, on) => keys.map((k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip';
    b.addEventListener('click', () => { on(k); draw(); });
    host.append(b);
    return [b, k];
  });
  const cs = chips($('#konCountry'), ['us', 'ch', 'ru'], (k) => { me = k; });
  const vs = chips($('#konVote'), ['yes', 'no', 'abstain'], (k) => { vote = k; });
  const nameOf = (id) => { const s = seats.find((x) => x[0] === id); return t(s[1], s[2]); };
  function draw() {
    cs.forEach(([b, k]) => { b.textContent = nameOf(k); b.setAttribute('aria-pressed', k === me); });
    vs.forEach(([b, k]) => { b.textContent = t(...say[k]); b.setAttribute('aria-pressed', k === vote); });
    const votes = { ...usual, [me]: vote };
    lis.forEach(([li, id]) => {
      const v = vote && votes[id];
      li.className = `${v || ''} ${id === me ? 'me' : ''}`;
      li.firstChild.textContent = v ? (id === me && me === 'us' && v !== 'abstain' ? '2×' : '') + t(...say[v]) : '';
      li.lastChild.textContent = nameOf(id);
    });
    const power = { us: t('ABD’nin gücü: oyu iki sayılır.', 'US power: its vote counts twice.'), ch: t('İsviçre’nin gücü: çekimser kalınca 15 puan alır.', 'Swiss power: 15 points for abstaining.'), ru: t('Rusya’nın gücü: önerge reddedilince 15 puan alır.', 'Russian power: 15 points when a motion is rejected.') }[me];
    if (!vote) { $('#konOut').textContent = power; return; }
    const r = council(Object.entries(votes).map(([id, v]) => ({ id, vote: v })), me);
    // bulletin lines come from the game's own crisis file
    $('#konOut').textContent = (r.passed
      ? t(`${r.yes} evet, ${r.no} hayır: kabul. Genel Kurul penguenlerle tarihi somon anlaşmasını imzaladı; denizaltı turist teknesine çevrildi.`, `Passed with ${r.yes} yes and ${r.no} no. The assembly signed a historic salmon deal with the penguins; the submarine became a tour boat.`)
      : t(`${r.yes} evet, ${r.no} hayır: ret. Penguenler misilleme olarak tüm hava durumu uydularına buz fırlattı.`, `Rejected with ${r.yes} yes and ${r.no} no. In retaliation the penguins threw ice at every weather satellite.`))
      + ' ' + (r.points ? t(`${nameOf(me)} ${r.points} puan aldı.`, `${nameOf(me)} earned ${r.points} points.`) : power);
  }
  redraw.push(draw);
}

/* footer */
for (const [id, h] of [['c18', 1], ['h13', 1.25], ['s1', .62], ['c1', 1.05], ['c5', .85], ['s7', .6], ['h18', 1.1], ['c35', .85]]) {
  const { d, x0, w } = outline(animal(id));
  const s = svg('svg', { viewBox: `${x0} 0 ${w} 1` }, $('#parade'));
  s.style.setProperty('--h', h);
  svg('path', { d }, s);
}
$('#copy').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('kll.aye.07@gmail.com'); } catch { location.href = 'mailto:kll.aye.07@gmail.com'; return; }
  b.textContent = t('Adres kopyalandı', 'Address copied');
  setTimeout(() => { b.textContent = t('Adresi kopyala', 'Copy address'); }, 1800);
});

setLang(lang);
