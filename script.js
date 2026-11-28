/* =====================================================
   GANTI ISI SURAT DI SINI
   - setiap item = satu kartu (satu kalimat / dua kalimat pendek)
   - "stamp" (opsional) = cap merah yang muncul setelah kalimat selesai diketik
   ===================================================== */
const CONFIG = {
  from: "",                 // contoh: "Rama". Kosongkan kalau tidak mau ada nama.
  autoDefault: false,       // true = surat lanjut sendiri
  typeSpeed: 32,            // ms per huruf (makin kecil makin cepat)
  messages: [
    { t: "Halo, Medbrand. Iya, kalian. Yang sering saya chat jam sebelas malam: \"udah sampai mana?\"", stamp: "Maaf ya" },
    { t: "Setahun lalu kita masih saling canggung. Sekarang saya hafal siapa yang bilang \"sebentar lagi\" padahal laptopnya belum dibuka." },
    { t: "Setahun ini isinya feed, poster, caption, dan revisi. Banyak banget revisi. Ada \"final\", \"final_fix\", sampai \"final_fix_beneran\".", stamp: "Revisi ke-7" },
    { t: "Pernah warna di layar beda sama pas dicetak. Kita nggak bahas itu lagi. Sudah dimaafkan.", stamp: "Dimaafkan" },
    { t: "Tapi yang paling saya ingat bukan hasil desainnya. Tapi ngumpul, ketawa, dan foto bareng dengan pose jari yang entah kenapa kompak." },
    { t: "Makasih sudah mau capek bareng, begadang bareng, dan tetap bisa ketawa waktu deadline tinggal sejam.", stamp: "Acc" },
    { t: "Masih banyak halaman kosong di depan. Yuk kita isi bareng. Semoga revisinya lebih sedikit. Sedikit aja, jangan berharap banyak." },
    { t: "Oke, sudah cukup panjang. Ada sesuatu buat kalian. Ketuk kotaknya.", stamp: "Selesai" }
  ]
};

/* ---------- helper ---------- */
const $ = (s, r = document) => r.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
const screens = { intro: $('#intro'), letter: $('#letter'), gift: $('#gift'), board: $('#board') };
function show(name) {
  for (const [k, el] of Object.entries(screens)) el.classList.toggle('active', k === name);
}
function fixVh() { document.documentElement.style.setProperty('--vh', innerHeight * 0.01 + 'px'); }
addEventListener('resize', fixVh); fixVh();

/* ---------- 1. intro: huruf ala kertas tempel ---------- */
const TILES = [
  { c: 'M', bg: '#f2b632', fg: '#2b1d12', f: "'Abril Fatface'", r: -4 },
  { c: 'E', bg: '#3d79b5', fg: '#f6e9a2', f: "'Alfa Slab One'", r: 3 },
  { c: 'D', bg: '#d63f7f', fg: '#fbf5e6', f: "'Playfair Display'", r: -3 },
  { c: 'B', bg: '#fbf5e6', fg: '#2b1d12', f: "'Bevan'", r: 4 },
  { c: 'R', bg: '#7b3d94', fg: '#f2b632', f: "'Abril Fatface'", r: -2 },
  { c: 'A', bg: '#26221f', fg: '#fbf5e6', f: "'Chonburi'", r: 3 },
  { c: 'N', bg: '#f2b632', fg: '#7b3d94', f: "'Alfa Slab One'", r: -4 },
  { c: 'D', bg: '#fbf5e6', fg: '#d63f7f', f: "'Bevan'", r: 2 }
];
const PALETTE = [
  ['#f2b632', '#2b1d12'], ['#3d79b5', '#f6e9a2'], ['#d63f7f', '#fbf5e6'], ['#fbf5e6', '#2b1d12'],
  ['#7b3d94', '#f2b632'], ['#26221f', '#fbf5e6'], ['#e8742c', '#fbf5e6'], ['#b3261e', '#fbf5e6']
];
const FONTS = ["'Abril Fatface'", "'Alfa Slab One'", "'Playfair Display'", "'Bevan'", "'Chonburi'", "'Special Elite'"];
function styleTile(el, t) {
  el.style.background = t.bg; el.style.color = t.fg; el.style.fontFamily = t.f + ',serif';
  el.style.setProperty('--r', t.r + 'deg'); el.style.transform = `rotate(${t.r}deg)`;
}
const ransom = $('#ransom');
TILES.forEach((t, i) => {
  const el = document.createElement('span');
  el.className = 'tile'; el.textContent = t.c; styleTile(el, t);
  el.addEventListener('click', () => {
    const [bg, fg] = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    t.bg = bg; t.fg = fg; t.f = FONTS[Math.floor(Math.random() * FONTS.length)];
    t.r = Math.round((Math.random() * 10 - 5) * 10) / 10;
    el.classList.remove('spin'); void el.offsetWidth; el.classList.add('spin');
    setTimeout(() => styleTile(el, t), 250);
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 14, { spread: 1.2, power: 6 });
  });
  ransom.appendChild(el);
});
$('#btnStart').addEventListener('click', () => { show('letter'); musicStart(); startLetter(); });

/* ---------- musik (pakai WebAudio supaya volume bisa diatur juga di iPhone) ---------- */
const bgm = new Audio('assets/lagu.mp3');
bgm.loop = true; bgm.preload = 'auto';
const BASE_VOL = 0.85;
let actx = null, gain = null, level = BASE_VOL, userMuted = store.get('mute') === '1';
const btnMusic = $('#btnMusic');
function paintMusicBtn() {
  btnMusic.setAttribute('aria-pressed', String(userMuted));
  btnMusic.classList.toggle('off', userMuted);
  $('#musicLabel').textContent = userMuted ? 'musik mati' : 'musik nyala';
}
paintMusicBtn();
function ramp(sec) {
  const target = userMuted ? 0 : level;
  if (gain) {
    const t = actx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(target, t + Math.max(0.02, sec));
  } else bgm.volume = target;
}
function setLevel(v, sec = 1.2) { level = v; ramp(sec); }
function musicStart() {
  if (!actx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      actx = new AC(); gain = actx.createGain();
      actx.createMediaElementSource(bgm).connect(gain); gain.connect(actx.destination);
      gain.gain.value = userMuted ? 0 : BASE_VOL;
    } catch (e) { actx = null; gain = null; }
  }
  if (actx && actx.state === 'suspended') actx.resume();
  bgm.currentTime = 0; level = BASE_VOL; ramp(0.05);
  bgm.play().catch(() => {});
}
function musicStop(sec = 2) {
  setLevel(0, sec);
  setTimeout(() => { if (level === 0) bgm.pause(); }, sec * 1000 + 100);
}
// makin dekat ke akhir surat, makin kecil
function volForIndex(i) { return total > 1 ? BASE_VOL * (1 - 0.88 * i / (total - 1)) : BASE_VOL; }
btnMusic.addEventListener('click', () => {
  userMuted = !userMuted; store.set('mute', userMuted ? '1' : '0'); paintMusicBtn(); ramp(0.3);
  if (!userMuted && bgm.paused && level > 0) bgm.play().catch(() => {});
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) bgm.pause(); else if (level > 0 && !screens.intro.classList.contains('active')) bgm.play().catch(() => {});
});

/* ---------- 2. surat bertahap ---------- */
const note = $('#note'), noteText = $('#noteText'), typedEl = $('.typed', noteText), restEl = $('.rest', noteText);
const btnNext = $('#btnNext'), btnNextLabel = $('#btnNextLabel'), btnPrev = $('#btnPrev'), fill = $('.fill', btnNext);
const autoToggle = $('#autoToggle'), stampEl = $('#stamp');
const total = CONFIG.messages.length;
let lastNav = 0, lastFinish = 0;
let idx = 0, typing = false, typeTimer = 0, autoTimer = 0, busy = false;

autoToggle.checked = store.get('auto') === null ? CONFIG.autoDefault : store.get('auto') === '1';
autoToggle.addEventListener('change', () => {
  store.set('auto', autoToggle.checked ? '1' : '0');
  if (autoToggle.checked) { if (!typing) scheduleAuto(); }
  else { cancelAuto(); if (!typing) btnNext.classList.add('ready'); }
});

const dots = $('#dots');
for (let i = 0; i < total; i++) {
  const d = document.createElement('i'); d.style.setProperty('--r', (i % 2 ? 4 : -4) + 'deg'); dots.appendChild(d);
}
function updateDots() {
  [...dots.children].forEach((d, i) => { d.classList.toggle('on', i < idx); d.classList.toggle('now', i === idx); });
}
function cancelAuto() {
  clearTimeout(autoTimer);
  fill.style.transition = 'none'; fill.style.transform = 'scaleX(0)';
  btnNext.classList.remove('autorun');
}
function scheduleAuto() {
  cancelAuto();
  if (!autoToggle.checked) return;
  const len = CONFIG.messages[idx].t.length;
  const ms = 1800 + len * 55;
  btnNext.classList.add('autorun');
  void fill.offsetWidth;
  fill.style.transition = `transform ${ms}ms linear`; fill.style.transform = 'scaleX(1)';
  autoTimer = setTimeout(next, ms);
}

function finishTyping() {
  clearTimeout(typeTimer);
  const m = CONFIG.messages[idx];
  typedEl.textContent = m.t; restEl.textContent = '';
  typing = false; lastFinish = Date.now(); note.classList.add('done');
  if (idx === total - 1) setLevel(0, 6);   // di kalimat terakhir, musik memudar sampai hilang
  btnNext.classList.remove('typing'); btnNext.classList.add('ready');
  btnNextLabel.textContent = idx === total - 1 ? 'Buka kejutan' : 'Lanjut';
  if (autoToggle.checked) { btnNext.classList.remove('ready'); scheduleAuto(); }
}
function typeLoop(pos) {
  const m = CONFIG.messages[idx];
  if (pos > m.t.length) return finishTyping();
  typedEl.textContent = m.t.slice(0, pos); restEl.textContent = m.t.slice(pos);
  const ch = m.t[pos - 1] || '';
  let d = CONFIG.typeSpeed * (0.6 + Math.random() * 0.8);
  if (/[.!?]/.test(ch)) d += 280; else if (/[,:;]/.test(ch)) d += 130;
  typeTimer = setTimeout(() => typeLoop(pos + 1), d);
}
async function showMessage(i, instant = false, fresh = false) {
  busy = true; cancelAuto(); clearTimeout(typeTimer);
  idx = i; lastNav = Date.now(); setLevel(volForIndex(i), 1.5);
  const m = CONFIG.messages[i];
  note.classList.remove('done');
  note.classList.remove('in'); note.classList.add('out');
  if (!instant && !fresh) await wait(260);
  note.classList.remove('out');
  note.style.setProperty('--r', (i % 2 ? 1.3 : -1.4) + 'deg');
  $('#noteNo').textContent = 'SURAT NO. ' + String(i + 1).padStart(2, '0');
  $('#noteOf').textContent = 'dari ' + String(total).padStart(2, '0');
  stampEl.textContent = m.stamp || '';
  typedEl.textContent = ''; restEl.textContent = m.t;
  btnPrev.disabled = i === 0;
  btnNext.classList.remove('ready'); btnNext.classList.add('typing');
  btnNextLabel.textContent = 'Percepat';
  updateDots();
  void note.offsetWidth; note.classList.add('in');
  typing = true; busy = false;
  if (instant) { finishTyping(); return; }
  typeTimer = setTimeout(() => typeLoop(1), 450);
}
function startLetter() { showMessage(0, false, true); }
function next() {
  if (busy) return;
  if (typing) return finishTyping();
  const now = Date.now();
  if (now - lastNav < 800 || now - lastFinish < 400) return;   // anti spam
  if (idx >= total - 1) return goGift();
  showMessage(idx + 1);
}
function prev() { if (busy || idx === 0 || Date.now() - lastNav < 800) return; showMessage(idx - 1, true); }
btnNext.addEventListener('click', next);
btnPrev.addEventListener('click', prev);
note.addEventListener('click', () => { if (typing && !busy) finishTyping(); });
addEventListener('keydown', e => {
  if (!screens.letter.classList.contains('active') || e.target.closest('input')) return;
  if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
  if (e.key === 'ArrowLeft') prev();
});

/* ---------- 3. kotak ---------- */
const box = $('#box');
let opened = false;
function goGift() {
  if (screens.gift.classList.contains('active')) return;
  cancelAuto(); clearTimeout(typeTimer); musicStop(1.5);
  resetGift(); show('gift');
}
function resetGift() {
  opened = false;
  box.className = 'box';
  screens.gift.classList.remove('leaving', 'opening');
  $('#giftLine').textContent = 'satu lagi. ketuk kotaknya.';
}
box.addEventListener('click', async () => {
  if (opened) return; opened = true;
  screens.gift.classList.add('opening');
  box.classList.add('shake');
  await wait(560);
  box.classList.remove('shake'); box.classList.add('opened');
  const r = box.getBoundingClientRect();
  const mx = r.left + r.width * 0.5, my = r.top + r.height * 0.42;
  burst(mx, my, 110, { spread: 1, power: 13, up: true });
  await wait(450);
  burst(mx, my, 60, { spread: 1, power: 10, up: true });
  $('#giftLine').textContent = 'taraaa.';
  await wait(1100);
  // kotak menghilang perlahan, bingkai muncul dari bawahnya
  enterBoard();
  screens.gift.classList.add('leaving');
  await wait(2100);
  screens.gift.classList.remove('active', 'leaving', 'opening');
  garland.classList.add('hide');
});

/* ---------- 4. bingkai ---------- */
const boardEl = $('#board'), pan = $('#pan'), inner = $('#inner');
const IMG_W = 1920, IMG_H = 1080;
let W = 0, H = 0, px = 0, py = 0;
function layoutBoard(reset) {
  const vw = innerWidth, vh = innerHeight;
  W = Math.max(vw, vh * IMG_W / IMG_H); H = W * IMG_H / IMG_W;
  pan.style.setProperty('--W', W + 'px'); pan.style.setProperty('--H', H + 'px');
  if (reset) { px = vw / 2 - W * 0.492; py = vh / 2 - H * 0.48; }
  clampPan(); applyPan();
}
function clampPan() { px = Math.min(0, Math.max(innerWidth - W, px)); py = Math.min(0, Math.max(innerHeight - H, py)); }
function applyPan() { pan.style.transform = `translate(${px}px,${py}px)`; }
addEventListener('resize', () => { if (boardEl.classList.contains('active')) layoutBoard(false); });

function enterBoard() {
  layoutBoard(true);
  boardEl.classList.remove('enter'); void boardEl.offsetWidth; boardEl.classList.add('enter');
  show('board');   // gift tetap aktif di atasnya, lalu memudar
  screens.gift.classList.add('active');
  setTimeout(() => burst(innerWidth / 2, innerHeight * 0.3, 70, { spread: 1.4, power: 9, up: false, rain: true }), 1400);
  // di layar sempit: geser papan sekali sebagai petunjuk bahwa papannya bisa digeser
  setTimeout(() => {
    if (moved || W <= innerWidth + 120 || !boardEl.classList.contains('active')) return;
    const x0 = px, amp = Math.min(90, (W - innerWidth) / 2 - 10), t0 = performance.now(), dur = 1800;
    (function step(t) {
      const k = Math.min(1, (t - t0) / dur);
      if (drag || moved) return;
      px = x0 + Math.sin(k * Math.PI * 2) * amp; clampPan(); applyPan();
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }, 3600);
}

/* drag untuk geser (berguna di layar sempit) */
let drag = null, moved = false;
boardEl.addEventListener('pointerdown', e => {
  if (e.target.closest('#clean')) return;
  drag = { x: e.clientX, y: e.clientY, px, py, id: e.pointerId }; moved = false;
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!moved && Math.hypot(dx, dy) > 8) { moved = true; boardEl.classList.add('dragging'); hideBubbles(); }
  if (moved) { px = drag.px + dx; py = drag.py + dy; clampPan(); applyPan(); }
});
addEventListener('pointerup', e => {
  if (drag && e.pointerId === drag.id) { drag = null; boardEl.classList.remove('dragging'); setTimeout(() => moved = false, 0); }
});
addEventListener('pointercancel', () => { drag = null; boardEl.classList.remove('dragging'); });

/* stiker yang bisa dicolek */
const HOTS = [
  { l: 16.4, t: 45, w: 8.3, h: 20, say: 'ssst. semua ini hasil kalian, lho.' },
  { l: 76.5, t: 21, w: 14.5, h: 36, say: 'kamu juga ada di foto itu. iya, kamu.' },
  { l: 46.3, t: 91.5, w: 4.4, h: 8.3, say: 'bug di desain? bukan. ini kepik beneran.' },
  { l: 83.7, t: 6, w: 8, h: 14.5, say: 'dua belas bulan, dua belas bintang. hitung sendiri.' },
  { l: 74.7, t: 58.5, w: 5.7, h: 10, say: 'kata badge-nya, bukan kata saya. tapi saya setuju.' },
  { l: 19, t: 79.5, w: 8.4, h: 14.8, say: 'tenang. ini bukan lagu deadline.' },
  { l: 32.8, t: 80.5, w: 11.8, h: 11, say: 'rotinya lebih rapi dari file final_fix_3.' }
];
HOTS.forEach(h => {
  const b = document.createElement('button');
  b.className = 'hot'; b.type = 'button'; b.setAttribute('aria-label', h.say);
  Object.assign(b.style, { left: h.l + '%', top: h.t + '%', width: h.w + '%', height: h.h + '%' });
  b.addEventListener('click', () => { if (!moved) bubble(h, b); });
  inner.appendChild(b);
});
let bubbleTimer = 0;
function hideBubbles() {
  clearTimeout(bubbleTimer);
  inner.querySelectorAll('.bubble').forEach(b => { b.classList.add('bye'); setTimeout(() => b.remove(), 240); });
}
function bubble(h, anchor) {
  hideBubbles();
  const a = anchor.getBoundingClientRect();
  const below = a.top < 90;
  const el = document.createElement('div');
  el.className = 'bubble' + (below ? ' below' : ''); el.textContent = h.say;
  el.style.setProperty('--r', (Math.random() * 4 - 2).toFixed(1) + 'deg');
  el.style.left = (h.l + h.w / 2) + '%';
  el.style.top = (below ? h.t + h.h : h.t) + '%';
  inner.appendChild(el);
  // jaga agar tidak keluar layar
  const cx = a.left + a.width / 2, half = el.offsetWidth / 2;
  if (cx - half < 8) el.style.marginLeft = (8 - (cx - half)) + 'px';
  else if (cx + half > innerWidth - 8) el.style.marginLeft = (innerWidth - 8 - (cx + half)) + 'px';
  burst(a.left + a.width / 2, a.top + a.height / 2, 10, { spread: 1.4, power: 5 });
  bubbleTimer = setTimeout(hideBubbles, 2800);
}
$('#btnAgain').addEventListener('click', () => {
  closeClean(); hideBubbles();
  boardEl.classList.remove('active', 'enter');
  $('#photoHint').classList.remove('gone');
  idx = 0; garland.classList.remove('hide'); show('intro');
});

/* foto bersih (bingkai aja) */
const clean = $('#clean'), card = $('#cleanCard'), hotPhoto = $('#hotPhoto');
const cleanImg = $('img', card);
if (CONFIG.from) $('#cleanCaption').textContent = 'Terima kasih, dari ' + CONFIG.from;
let cleanOpen = false, closedAt = 0, cardDown = null, cardMoved = false;
function openClean() {
  if (cleanOpen) return; cleanOpen = true;
  hideBubbles(); $('#photoHint').classList.add('gone');
  const a = hotPhoto.getBoundingClientRect();
  clean.classList.add('show'); clean.setAttribute('aria-hidden', 'false');
  const c = card.getBoundingClientRect();
  const dx = (a.left + a.width / 2) - (c.left + c.width / 2), dy = (a.top + a.height / 2) - (c.top + c.height / 2);
  const s = Math.min(a.width / c.width, 1) * 0.9;
  card.animate([
    { transform: `translate(${dx}px,${dy}px) scale(${s}) rotate(-3deg)`, opacity: 0 },
    { transform: 'translate(0,0) scale(1.04) rotate(.8deg)', opacity: 1, offset: .7 },
    { transform: 'translate(0,0) scale(1) rotate(0)', opacity: 1 }
  ], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1)' });
  burst(innerWidth / 2, innerHeight / 2, 40, { spread: 1.2, power: 8 });
}
function closeClean() {
  if (!cleanOpen) return; cleanOpen = false; closedAt = Date.now();
  clean.classList.remove('show'); clean.setAttribute('aria-hidden', 'true');
  card.style.transform = '';
}
hotPhoto.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !drag && Date.now() - closedAt > 700) openClean(); });
hotPhoto.addEventListener('click', () => { if (!moved && Date.now() - closedAt > 300) openClean(); });
clean.addEventListener('click', () => { if (!cardMoved) closeClean(); });
card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') closeClean(); });
// miring mengikuti jari / kursor
function tilt(e) {
  const r = card.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  card.style.transform = `rotateY(${(x * 16).toFixed(1)}deg) rotateX(${(-y * 14).toFixed(1)}deg) scale(1.02)`;
}
card.addEventListener('pointermove', e => { if (cardDown && Math.hypot(e.clientX - cardDown.x, e.clientY - cardDown.y) > 8) cardMoved = true; tilt(e); });
card.addEventListener('pointerdown', e => { cardDown = { x: e.clientX, y: e.clientY }; cardMoved = false; tilt(e); });
card.addEventListener('pointerup', e => { cardDown = null; if (e.pointerType !== 'mouse') card.style.transform = ''; setTimeout(() => cardMoved = false, 0); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeClean(); });

/* ---------- confetti kertas ---------- */
const cv = $('#confetti'), ctx = cv.getContext('2d');
let parts = [], raf = 0, dpr = 1;
function sizeCv() { dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
sizeCv(); addEventListener('resize', sizeCv);
const CONF_COLORS = ['#f2b632', '#3d79b5', '#d63f7f', '#fbf5e6', '#7b3d94', '#e8742c', '#26221f'];
function burst(x, y, n, o = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const power = o.power || 8, spread = o.spread || 1;
  for (let i = 0; i < n; i++) {
    const a = o.rain ? Math.PI / 2 + (Math.random() - .5) * 0.6 : (o.up ? -Math.PI / 2 : Math.random() * Math.PI * 2) + (Math.random() - .5) * Math.PI * spread;
    const v = power * (0.4 + Math.random() * 0.8);
    parts.push({
      x: o.rain ? Math.random() * innerWidth : x, y: o.rain ? -20 - Math.random() * 200 : y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.rain ? .5 : 1),
      w: 6 + Math.random() * 8, h: 8 + Math.random() * 12, rot: Math.random() * 6, vr: (Math.random() - .5) * .35,
      c: CONF_COLORS[Math.floor(Math.random() * CONF_COLORS.length)], life: 0, max: 110 + Math.random() * 90
    });
  }
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life < p.max && p.y < innerHeight + 40);
  for (const p of parts) {
    p.life++; p.vy += 0.28; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.globalAlpha = Math.min(1, (p.max - p.life) / 30);
    ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 1.5)) + 2);
    ctx.restore();
  }
  raf = parts.length ? requestAnimationFrame(tick) : 0;
  if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
}

show('intro');

/* ---------- untaian tali + foto yang berjatuhan (latar) ---------- */
const garland = $('#garland');
const PHOTO_COUNT = 40;
let photoQueue = [];
function nextPhoto() {
  if (!photoQueue.length) {
    photoQueue = Array.from({ length: PHOTO_COUNT }, (_, i) => i + 1);
    for (let i = photoQueue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [photoQueue[i], photoQueue[j]] = [photoQueue[j], photoQueue[i]]; }
  }
  return 'assets/memories/m' + String(photoQueue.pop()).padStart(2, '0') + '.jpg';
}
function buildGarland() {
  garland.innerHTML = '';
  const vw = innerWidth;
  const strings = vw < 520 ? 3 : vw < 900 ? 4 : vw < 1300 ? 6 : 8;
  const perString = vw < 520 ? 3 : 2;
  const pw = Math.round(Math.min(150, Math.max(78, vw / (strings + 1.2) * 0.62)));
  for (let s = 0; s < strings; s++) {
    const str = document.createElement('div');
    str.className = 'strand';
    str.style.left = ((s + 0.5) / strings * 100 + (Math.random() * 3 - 1.5)) + '%';
    str.style.setProperty('--sw', (4 + Math.random() * 3).toFixed(1) + 's');
    str.style.setProperty('--swd', (-Math.random() * 6).toFixed(1) + 's');
    const dur = 20 + Math.random() * 10;
    for (let k = 0; k < perString; k++) {
      const h = document.createElement('div');
      h.className = 'hang';
      h.style.setProperty('--pw', (pw * (0.85 + Math.random() * 0.3)).toFixed(0) + 'px');
      h.style.setProperty('--dur', dur.toFixed(1) + 's');
      h.style.setProperty('--delay', (-(k / perString) * dur - Math.random() * 2).toFixed(1) + 's');
      h.style.setProperty('--swing', (3 + Math.random() * 5).toFixed(1) + 's');
      h.style.setProperty('--swingd', (-Math.random() * 4).toFixed(1) + 's');
      h.style.setProperty('--flip', (9 + Math.random() * 7).toFixed(1) + 's');
      h.style.setProperty('--flipd', (-Math.random() * 12).toFixed(1) + 's');
      h.dataset.dir = Math.random() < 0.5 ? 'a' : 'b';
      h.innerHTML = '<div class="sw"><i class="pin"></i><div class="ph"><div class="face f"><img alt="" draggable="false"></div><div class="face b"><img alt="" draggable="false"></div></div></div>';
      const imgs = h.querySelectorAll('img');
      imgs[0].src = nextPhoto(); imgs[1].src = nextPhoto();
      h.addEventListener('animationiteration', e => {
        if (e.target !== h) return;
        const im = h.querySelectorAll('img'); im[0].src = nextPhoto(); im[1].src = nextPhoto();
      });
      str.appendChild(h);
    }
    garland.appendChild(str);
  }
}
buildGarland();
let gw = innerWidth;
addEventListener('resize', () => { if (Math.abs(innerWidth - gw) > 80) { gw = innerWidth; buildGarland(); } });
