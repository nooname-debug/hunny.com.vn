// ============================================================
//  Hunny — shop window intro (scroll-driven) + showcase shop
//  Ảnh bánh: bộ ảnh tạo bằng ChatGPT (assets/cookies), không tự vẽ lại.
// ============================================================

// ---- Liên hệ: điền link thật (để trống = ẩn) ----
const CONTACT = {
  instagram: 'hunny.bakee',
};

const PRODUCTS = [
  { id: 'gingy-moc',   name: 'Gingy · Mộc',  tag: 'mộc mà không nhạt',     price: 11000, note: 'ít<br>ngọt' },
  { id: 'gingy-ve',    name: 'Gingy · Vẽ',   tag: 'bạn của Shrek',         price: 11000 },
  { id: 'hinh-nhan',   name: 'Hình nhân',    tag: 'dang tay đòi ôm',       price: 11000 },
  { id: 'cay-thong',   name: 'Cây thông',    tag: 'giòn tới tận ngọn',     price: 11000 },
  { id: 'gang-tay',    name: 'Găng tay',     tag: 'vừa tay, vừa miệng',    price: 11000 },
  { id: 'bong-tuyet',  name: 'Bông tuyết',   tag: 'tuyết này không lạnh',  price: 12000, x2: true },
  { id: 'ngoi-sao',    name: 'Ngôi sao',     tag: 'ăn là cười theo',       price: 12000, x2: true },
  { id: 'chuong',      name: 'Chuông',       tag: 'gõ nhẹ giòn rụm',       price: 12000 },
  { id: 'keo-gay',     name: 'Kẹo gậy',      tag: 'gậy phép của Noel',     price: 11000, x2: true },
  { id: 'nguoi-tuyet', name: 'Người tuyết',  tag: 'tròn trịa, khó nỡ ăn',  price: 12000 },
];

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const vnd = n => n.toLocaleString('vi-VN') + 'đ';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------
//  Intro scene
// ------------------------------------------------------------
const intro = $('#intro'), stage = $('#stage');
const shotFacade = $('#shot-facade'), shotInterior = $('#shot-interior'), shotOpen = $('#shot-open');
const bdFacade = $('.bd-facade'), bdInterior = $('.bd-interior'), bdOpen = $('.bd-open');
const info = $('#intro-info'), hint = $('#scroll-hint');
const plank = $('#plank'), plankBoard = $('.plank-board');

// Toạ độ đo trên ảnh GPT (1536 × 1024).
// Tay nắm cửa lò: ảnh mặt tiền (775, 605) ↔ ảnh bên trong (767, 549); lò bên trong to hơn 1.73 lần.
const FACADE_ANCHOR = { x: 772, y: 632 }, INTERIOR_ANCHOR = { x: 767, y: 549 }, K = 1.55;
// where the wooden sign hangs over the shop window on the facade (image px)
const SIGN = { x: 770, y: 140, w: 480, h: 146 };
const PLANK_CAP = 132 / 227; // carved end width ÷ plank height in plank.webp (1274x227)
const TRAY = { x: 768, y: 722 }; // centre of the full tray in oven-open-full
const FIRE = { x: 775, y: 566 }; // heart of the flames in the open-oven image

// the walk-in (shop → interior → oven opens on the full tray) takes ~92% of the scroll; a short hold on the tray ends it
const WALK = 0.783;
const walkP = p => Math.min(p * WALK, 0.72);

let L = { vw: 0, vh: 0, b: 1, portrait: false };
function layout() {
  const sticky = intro.querySelector('.intro-sticky');
  const full = sticky.clientHeight;                                  // the scene, including the bleed under the screen
  const bleed = Math.max(0, -parseFloat(getComputedStyle(sticky).marginBottom) || 0);
  // the layout width, not innerWidth: on iPhone innerWidth shrinks while the page is pinch-zoomed
  const vw = document.documentElement.clientWidth || innerWidth, vh = full - bleed;   // the part meant to be seen
  const portrait = vw / vh < 0.9;
  const b = portrait ? vw / 1000 : Math.max(vw / 1536, vh / 1024);
  // docked sign during the intro, and the full-width bar after it
  const dockW = Math.min(340, Math.max(210, vw * 0.26)), dockH = dockW / 3.3;
  document.documentElement.style.setProperty('--nav-h', `${Math.round(dockH + 14)}px`);
  const cover = Math.max(vw / 1536, full / 1024);   // image scale that fills the whole scene
  L = { vw, vh, full, b, cover, portrait, dockW, dockH, ih: innerHeight, iw: innerWidth };
}

function introProgress() {
  const r = intro.getBoundingClientRect();
  const dist = intro.offsetHeight - L.vh;
  return dist > 0 ? clamp(-r.top / dist) : 0;
}

// camera zoom on the interior image (1 = interior fitted the way the facade starts)
function zoomAt(p) {
  const zEnd = L.portrait ? 1.75 : 1.7;
  const k = [[0, 1 / K], [0.4, L.portrait ? 1.2 : 1], [0.56, L.portrait ? 1.65 : 1.22], [0.72, zEnd]];
  for (let i = 1; i < k.length; i++) {
    if (p <= k[i][0]) {
      const t = smooth(k[i - 1][0], k[i][0], p);
      return Math.exp(lerp(Math.log(k[i - 1][1]), Math.log(k[i][1]), t));
    }
  }
  return k[k.length - 1][1];
}


// put image point (ax, ay) at screen point (sx, sy) with scale s
const place = (el, s, ax, ay, sx, sy) =>
  el.style.transform = `translate3d(${(sx - ax * s).toFixed(2)}px, ${(sy - ay * s).toFixed(2)}px, 0) scale(${s.toFixed(5)})`;

const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeIn = t => t * t * t;
const backOut = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// camera: which image point (fx, fy) sits at screen point (sx, sy), at image scale si
function cam(P) {
  const { vw, vh, full, b, cover } = L;
  const p = walkP(P);
  // never smaller than the screen: the facade covers it at first, the interior once we are inside
  // (the interior already covers by the time the facade starts fading at 0.26, so nothing shows through)
  const si = Math.max(zoomAt(p) * b, lerp(cover / K, cover, smooth(0.08, 0.26, p)));
  const tf = smooth(0.5, 0.72, p); // handle → tray
  const fx = lerp(INTERIOR_ANCHOR.x, TRAY.x, tf);
  const fy = lerp(INTERIOR_ANCHOR.y, TRAY.y, tf);
  // the focus starts where the fitted facade puts it and eases to the centre
  const b0 = Math.max(b, cover);   // the facade's scale at the start (fills the screen)
  const s0x = vw / 2 + (FACADE_ANCHOR.x - 768) * b0, s0y = vh / 2 + (FACADE_ANCHOR.y - 512) * b0;
  const m = smooth(0, 0.45, p);
  let sx = lerp(s0x, vw / 2, m), sy = lerp(s0y, vh * 0.54, m) + vh * 0.08 * tf; // tray sits a bit low: room for the docked sign
  // keep the image that shows covering the whole scene (no empty band at any edge): the facade first, the interior once inside
  const fit = (ax, ay, s) => {
    let dx = 0, dy = 0;
    const l = sx - ax * s, r = sx + (1536 - ax) * s, t = sy - ay * s, btm = sy + (1024 - ay) * s;
    if (l > 0) dx = -l; else if (r < vw) dx = vw - r;
    if (t > 0) dy = -t; else if (btm < full) dy = full - btm;
    return [dx, dy];
  };
  const fIn = fit(fx, fy, si);
  const fOut = fit(FACADE_ANCHOR.x + (fx - INTERIOR_ANCHOR.x) / K, FACADE_ANCHOR.y + (fy - INTERIOR_ANCHOR.y) / K, si * K);
  // each image gets its own fit: the interior/oven always cover; the facade (and its sign) shifted by fdx, fdy
  sx += fIn[0]; sy += fIn[1];
  return { si, fx, fy, sx, sy, fdx: fOut[0] - fIn[0], fdy: fOut[1] - fIn[1] };
}

let ip = 0, lastT = 0;
function renderIntro(time) {
  const dt = lastT ? Math.min(64, time - lastT) : 16;
  lastT = time;
  const r = intro.getBoundingClientRect();
  if (r.bottom < -10) { ip = 1; return; }   // intro scrolled past (also after a jump / restored scroll)
  const target = introProgress();
  // frame-rate independent easing toward the scroll position (~120 ms)
  ip += (target - ip) * (reduced ? 1 : 1 - Math.exp(-dt / 120));
  if (Math.abs(target - ip) < 0.0002) ip = target;
  const p = ip, { vw, vh, portrait } = L;
  const q = walkP(p);                       // shop-walk progress

  const { si, fx, fy, sx, sy, fdx, fdy } = cam(p);
  place(shotInterior, si, fx, fy, sx, sy);
  place(shotOpen, si, fx, fy, sx, sy);
  // the facade is drawn so its oven lines up with the interior's oven
  place(shotFacade, si * K, FACADE_ANCHOR.x + (fx - INTERIOR_ANCHOR.x) / K, FACADE_ANCHOR.y + (fy - INTERIOR_ANCHOR.y) / K, sx + fdx, sy + fdy);

  const inside = smooth(0.26, 0.4, q);   // facade → interior
  const open = smooth(0.46, 0.58, q);    // oven opens
  shotFacade.style.opacity = (1 - inside).toFixed(3);
  shotFacade.style.visibility = inside >= 1 ? 'hidden' : 'visible';
  shotOpen.style.opacity = open.toFixed(3);
  bdFacade.style.opacity = (1 - inside).toFixed(3);
  bdInterior.style.opacity = (inside * (1 - open)).toFixed(3);
  bdOpen.style.opacity = open.toFixed(3);

  const io = 1 - smooth(0, 0.03, p);
  info.style.opacity = io.toFixed(3); hint.style.opacity = io.toFixed(3);
  info.style.visibility = hint.style.visibility = io < 0.01 ? 'hidden' : 'visible';
}

// ------------------------------------------------------------
//  Shop: each cookie floats in its own glass box; the price is written on the plinth
// ------------------------------------------------------------
const gbGrid = $('#gb-grid');
gbGrid.innerHTML = PRODUCTS.map((p, i) => `
  <article class="gb reveal" data-id="${p.id}" style="--i:${i};--c:${i % 5}">
    <a class="gb-box" href="#order" aria-label="${p.name}${p.x2 ? ' (x2)' : ''}, ${vnd(p.price)} một chiếc">
      <img class="gb-case" src="assets/ui/glass-box.webp?v=1" alt="" width="720" height="855" loading="lazy">
      <img class="gb-shadow" src="assets/cookies/vt/${p.id}.webp?v=1" alt="" aria-hidden="true" loading="lazy">
      <div class="gb-float"><div class="gb-tilt"><img class="gb-cookie" src="assets/cookies/vt/${p.id}.webp?v=1" alt="Bánh gừng Giáng Sinh vẽ tay hình ${p.name}" loading="lazy"></div></div>
      ${p.x2 ? '<span class="gb-x2"><img src="assets/ui/x2-card.webp?v=1" alt="" width="360" height="219" loading="lazy"><b>x2</b></span>' : ''}
      <div class="gb-plinth"><b>${p.name}</b><span>${vnd(p.price)}</span></div>
    </a>
    <p class="gb-tag">${p.tag}${p.note ? ` · <em>${p.note.replace('<br>', ' ')}</em>` : ''}</p>
  </article>`).join('');
// the cookie leans toward the pointer
$$('.gb-box', gbGrid).forEach(box => {
  const tilt = box.querySelector('.gb-tilt');
  box.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = box.getBoundingClientRect();
    tilt.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 34}deg`);
    tilt.style.setProperty('--rx', `${(0.4 - (e.clientY - r.top) / r.height) * 26}deg`);
  });
  box.addEventListener('pointerleave', () => { tilt.style.removeProperty('--rx'); tilt.style.removeProperty('--ry'); });
});

// ------------------------------------------------------------
//  Gift letter: the letter writes itself, then an empty glass box asks you to pick a cookie
// ------------------------------------------------------------
const gl = $('#gift-letter'), glLetter = $('#gl-letter'), glBags = $('#gl-bags'), glTrack = $('#gl-track'), glHint = $('#gl-hint');
{
  // beside the letter: one GPT glass box (the menu's own case) with the cookies standing in a line through it —
  // one inside, one waiting on each side; every few seconds the line slides one step to the left (a timer, not
  // tied to scroll). "Chọn bánh của bạn" is written on the plinth; the box links down to the menu
  glHint.innerHTML = 'Chiếc bánh nào <i>dành cho bạn</i>? <span>↓</span>';
  glTrack.innerHTML = `
    <div class="gl-item gl-pick" style="--r:0deg">
      <a class="gb-box gl-glass" href="#menu" aria-label="Chọn bánh của bạn: xem thực đơn">
        <img class="gb-case" src="assets/ui/glass-box-warm.webp?v=1" alt="" width="720" height="855" decoding="async" loading="lazy">
        ${PRODUCTS.map(p => `<div class="gl-slide" aria-hidden="true">
          <img class="gl-shade" src="assets/cookies/vt/${p.id}.webp?v=1" alt="" decoding="async" loading="lazy">
          <div class="gl-c"><img class="gl-cookie" src="assets/cookies/vt/${p.id}.webp?v=1" alt="" decoding="async" loading="lazy"></div>
        </div>`).join('')}
        <div class="gb-plinth"><b>Chọn bánh của bạn</b></div>
      </a>
    </div>`;
  const slides = $$('.gl-slide', glTrack), N = slides.length, glass = $('.gl-glass', glTrack), pick = $('.gl-pick', glTrack);
  let cur = 0, seen = false, rest = 0;
  // off = how far the line is being dragged, in steps (positive = towards the right)
  const place = (off = 0) => slides.forEach((el, i) => {
    let k = (i - cur + N) % N;
    if (k > N / 2) k -= N;                        // -4 … 5: 0 = in the box, ±1 = beside it, the rest hidden
    const s = k + off;
    el.style.setProperty('--s', Math.round(s * 1000) / 1000);
    el.classList.toggle('c', Math.abs(s) < .5);
    el.classList.toggle('side', Math.abs(s) >= .5 && Math.abs(s) < 1.5);
  });
  place();
  // where the box comes to rest depends on its measured height: measure again once the glass picture is in
  $('.gb-case', glass).addEventListener('load', () => glLayout());
  // drag / swipe sideways: the line follows the finger, then settles on the nearest cookie
  let drag = null, moved = false;
  const stepPx = () => glass.offsetWidth / 876 * parseFloat(getComputedStyle(pick).getPropertyValue('--step'));
  glass.addEventListener('dragstart', e => e.preventDefault());
  glass.addEventListener('pointerdown', e => {
    if (e.button) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, step: stepPx(), on: false };
    moved = false;
  });
  glass.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.on = moved = true; pick.classList.add('drag'); glass.setPointerCapture(e.pointerId);
    }
    place(clamp(dx / drag.step, -2.4, 2.4));
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.on) {
      const off = clamp((e.clientX - drag.x) / drag.step, -2.4, 2.4);
      // a short flick is enough to move one cookie
      const n = Math.abs(off) < .5 && Math.abs(off) > .12 ? Math.sign(off) : Math.round(off);
      cur = ((cur - n) % N + N) % N;
      pick.classList.remove('drag');
      place();
      rest = Date.now() + 6000;                   // let the chosen cookie stay a while before the line moves on
    }
    drag = null;
  };
  glass.addEventListener('pointerup', release);
  glass.addEventListener('pointercancel', release);
  glass.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
  new IntersectionObserver(es => {
    seen = es[0].isIntersecting;
    if (seen) $$('img[loading="lazy"]', glTrack).forEach(i => { i.loading = 'eager'; });   // the whole line, before it slides
  }, { rootMargin: '600px 0px' }).observe(glTrack);
  setInterval(() => { if (seen && !drag && !document.hidden && Date.now() > rest) { cur = (cur + 1) % N; place(); } }, 2800);
}
// the letter is GPT handwriting, written by a pen as you scroll: every ink pixel knows when the pen reaches it
// (ink-time.png = distance travelled along the stroke, stroke after stroke, line after line)
const INK = { ready: false, p: -1 };
(async () => {
  const cv = $('#gl-ink'), ctx = cv.getContext('2d');
  // the letter sits below the long intro: fetch its ink only once the first view is up
  await new Promise(go => {
    if (document.body.classList.contains('ready')) return go();
    new MutationObserver((_, o) => { if (document.body.classList.contains('ready')) { o.disconnect(); go(); } })
      .observe(document.body, { attributes: true, attributeFilter: ['class'] });
  });
  const load = u => fetch(u).then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  const [inkBmp, timeBmp] = await Promise.all([load('assets/scene/ink.webp?v=1'), load('assets/scene/ink-time.png?v=1')]);
  const W = inkBmp.width, H = inkBmp.height;
  try {
    const read = bmp => { const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0); return x.getImageData(0, 0, W, H).data; };
    const src = read(inkBmp), tm = read(timeBmp);
    // ink pixels sorted by pen time (counting sort; times fit in 16 bits)
    const cnt = new Uint32Array(65537);
    let n = 0, total = 0;
    for (let i = 0, k = 0; k < W * H; i += 4, k++) if (src[i + 3]) { const t = tm[i] * 256 + tm[i + 1]; if (t < 65535) { cnt[t + 1]++; n++; if (t > total) total = t; } }
    for (let t = 1; t < 65537; t++) cnt[t] += cnt[t - 1];
    const idx = new Uint32Array(n), tt = new Uint16Array(n), pos = cnt.slice();
    for (let i = 0, k = 0; k < W * H; i += 4, k++) if (src[i + 3]) { const t = tm[i] * 256 + tm[i + 1]; if (t < 65535) { const j = pos[t]++; idx[j] = k; tt[j] = t; } }
    const out = ctx.createImageData(W, H);
    Object.assign(INK, { ready: true, ctx, W, H, src, out, idx, tt, n, total, nib: 9 });
    INK.p = -1; renderLetter(true);
  } catch (e) { ctx.drawImage(inkBmp, 0, 0); }          // no pixel access: just show the letter
})();
// first sorted index whose pen time is >= t
const inkAt = t => { let lo = 0, hi = INK.n; while (lo < hi) { const m = (lo + hi) >> 1; if (INK.tt[m] < t) lo = m + 1; else hi = m; } return lo; };
function drawInk(q) {
  const P = q >= 1 ? INK.total + INK.nib + 1 : q * (INK.total + INK.nib);
  if (P === INK.p) return;
  const { W, src, out, idx, tt, nib } = INK, d = out.data;
  const lo = inkAt(Math.min(P, INK.p) - nib), hi = inkAt(Math.max(P, INK.p) + 1);
  INK.p = P;
  if (hi <= lo) return;
  let x0 = W, y0 = 1e9, x1 = 0, y1 = 0;
  for (let j = lo; j < hi; j++) {
    const k = idx[j], i = k * 4, a = (P - tt[j]) / nib;     // the nib: last few pixels of the stroke are still filling in
    d[i] = src[i]; d[i + 1] = src[i + 1]; d[i + 2] = src[i + 2];
    d[i + 3] = a <= 0 ? 0 : a >= 1 ? src[i + 3] : src[i + 3] * a;
    const x = k % W, y = (k / W) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  INK.ctx.putImageData(out, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
}
let GL = null, glT = 0;
function glLayout() {
  const vw = innerWidth, vh = innerHeight, mobile = vw <= 820;
  if (mobile) { gl.style.height = ''; GL = { mobile, vh, write: vh * 0.95 }; return; }
  const trackH = glTrack.offsetHeight, bagsH = glBags.offsetHeight;
  const write = vh * 1.5, gap = vh * 0.12;
  const start = bagsH;                       // the box waits below until the letter is fully written
  const rows = $$('.gl-item', glTrack).map(el => ({ el, c: el.offsetTop + el.offsetHeight / 2, f: -1 }));
  // rise until the (last) step sits in the middle, rest there a moment, then the page moves on to the menu
  const last = rows.length ? rows[rows.length - 1].c : trackH / 2;
  const travel = start - (bagsH * 0.5 - last), hold = vh * 0.35;
  gl.style.height = `${Math.round(vh + write + gap + travel + hold)}px`;
  GL = { mobile, vh, write, gap, start, travel, bagsH, rows };
}
function renderLetter(force) {
  if (!GL) return;
  const r = gl.getBoundingClientRect();
  if (!force && (r.bottom < -50 || r.top > GL.vh + 50)) {
    // jumped past the letter (a link to #menu): the room is warm, so the sticky snowy sky must not linger above the menu
    if (r.bottom < -50 && GL.w !== 1) { GL.w = 1; gl.style.setProperty('--w', 1); }
    return;
  }
  const target = -r.top;
  glT += (target - glT) * 0.16;
  if (Math.abs(target - glT) < 0.3) glT = target;
  const t = glT;
  // letter: the pen writes it as you scroll
  const q = reduced ? 1 : GL.mobile ? clamp((t + GL.vh * 0.15) / GL.write) : clamp(t / GL.write);
  if (INK.ready) drawInk(q);
  // background: snowy sky → warm room while the letter is being written
  const w = Math.round(smooth(0.06, 0.92, q) * 1000) / 1000;
  if (w !== GL.w) { GL.w = w; gl.style.setProperty('--w', w); }
  if (GL.mobile) return;
  // the cookies: wait until the letter is written, then rise 1:1 with the page; the row in the middle is in focus
  const m = Math.max(0, t - GL.write - GL.gap);
  const y = GL.start - Math.min(m, GL.travel);
  glTrack.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
  glHint.style.opacity = (clamp((q - 0.8) / 0.2) * (1 - clamp(m / (GL.bagsH * 0.18)))).toFixed(3);
  GL.rows.forEach(r => {
    let f = 1 - clamp(Math.abs(r.c + y - GL.bagsH * 0.5) / (GL.bagsH * 0.5));
    f = Math.round(f * f * (3 - 2 * f) * 100) / 100;
    // one object at a time: the one leaving (above the middle) fades out faster than the next one fades in
    const o = r.c + y < GL.bagsH * 0.5 ? Math.round(f * f * 100) / 100 : f;
    if (f !== r.f || o !== r.o) { r.f = f; r.o = o; r.el.style.setProperty('--f', f); r.el.style.setProperty('--o', o); }
  });
}
addEventListener('resize', glLayout);
addEventListener('load', glLayout);
glLayout();

// đặt bánh: chỉ qua Instagram
const igLink = CONTACT.instagram && `https://ig.me/m/${CONTACT.instagram}`;
if (igLink) $('#ig-order').href = igLink;

// reveal on scroll
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px' });
$$('.reveal').forEach(el => io.observe(el));

// header: the shop sign hangs on the facade, then docks at the top and stays there
let plankKey = '';
function renderHeader() {
  const { vw, dockW, dockH } = L;
  const c = cam(ip), sf = c.si * K;
  const ax = FACADE_ANCHOR.x + (c.fx - INTERIOR_ANCHOR.x) / K, ay = FACADE_ANCHOR.y + (c.fy - INTERIOR_ANCHOR.y) / K;
  const scene = { x: c.sx + c.fdx + (SIGN.x - ax) * sf, y: c.sy + c.fdy + (SIGN.y - ay) * sf, w: SIGN.w * sf, h: SIGN.h * sf };
  const dock = { x: vw / 2, y: 10 + dockH / 2, w: dockW, h: dockH };
  const d = easeIO(smooth(0, 0.14, walkP(ip)));
  const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
  const r = mix(scene, dock, d);
  const key = `${r.x.toFixed(1)}|${r.y.toFixed(1)}|${r.w.toFixed(1)}|${r.h.toFixed(1)}`;
  if (key === plankKey) return;
  plankKey = key;
  const cap = Math.min(r.h * PLANK_CAP, r.w / 2 - 1);
  plank.style.width = `${r.w.toFixed(1)}px`;
  plank.style.height = `${r.h.toFixed(1)}px`;
  plankBoard.style.borderLeftWidth = plankBoard.style.borderRightWidth = `${cap.toFixed(1)}px`;
  plank.style.transform = `translate3d(${(r.x - r.w / 2).toFixed(1)}px, ${(r.y - r.h / 2).toFixed(1)}px, 0)`;
}

// tap the sign: it swings and the snow on it shakes off, tumbling out to both sides.
// The flakes are pieces of the sign's own snow (plank.webp), not drawn shapes.
const PLANK_W = 2124, PLANK_H = 378;   // flake texture scale stays as before (backgroundSize is set explicitly)
function shakeSnow() {
  const r = plank.getBoundingClientRect();
  plank.classList.remove('swing'); void plank.offsetWidth; plank.classList.add('swing');
  if (reduced) return;
  const n = Math.round(Math.min(46, 18 + r.width / 12));
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i');
    el.className = 'flake';
    const size = 5 + Math.random() ** 2 * 15;
    const k = 0.32 + Math.random() * 0.25;               // texture scale: bits of the snow band
    el.style.width = el.style.height = `${size.toFixed(1)}px`;
    el.style.backgroundSize = `${(PLANK_W * k).toFixed(0)}px ${(PLANK_H * k).toFixed(0)}px`;
    el.style.backgroundPosition = `${(-(200 + Math.random() * 1700) * k).toFixed(0)}px ${(-(14 + Math.random() * 22) * k).toFixed(0)}px`;
    const u = Math.random();                              // where along the top edge it starts
    const x0 = r.left + r.width * (0.06 + u * 0.88), y0 = r.top + r.height * 0.08;
    const side = u < 0.5 ? -1 : 1;                        // left half flies left, right half flies right
    const vx = side * (60 + Math.random() * 220) * (0.6 + Math.abs(u - 0.5) * 1.6);
    const vy = -(70 + Math.random() * 170);               // a little pop upward first
    const g = 900 + Math.random() * 300;
    const T = 1.1 + Math.random() * 0.9;
    const spin = (Math.random() - 0.5) * 540;
    const frames = [];
    for (let j = 0; j <= 12; j++) {
      const t = (j / 12) * T;
      const drift = Math.sin(t * 5 + i) * 8;              // flutter
      frames.push({
        transform: `translate3d(${(x0 + vx * t + drift - size / 2).toFixed(1)}px, ${(y0 + vy * t + 0.5 * g * t * t - size / 2).toFixed(1)}px, 0) rotate(${(spin * t).toFixed(0)}deg) scale(${(1 - 0.35 * j / 12).toFixed(2)})`,
        opacity: j < 2 ? 1 : 1 - (j - 2) / 10,
      });
    }
    document.body.appendChild(el);
    const anim = el.animate(frames, { duration: T * 1000, delay: Math.random() * 120, easing: 'linear', fill: 'both' });
    anim.onfinish = () => el.remove();
  }
}
plank.addEventListener('click', shakeSnow);

// ------------------------------------------------------------
//  Boot
// ------------------------------------------------------------
function loop(t) {
  if (innerHeight !== L.ih || innerWidth !== L.iw) layout();   // phone address bar slid in/out
  renderIntro(t);
  renderHeader();
  renderLetter();
  requestAnimationFrame(loop);
}

addEventListener('resize', () => { layout(); });
layout();
renderHeader();

// only the first picture gates the loader; the walk-in pictures keep loading behind it (needed only after scrolling)
const critical = [...$$('#intro img')].filter(img => /facade/.test(img.src)).map(img => img.decode ? img.decode().catch(() => {}) : Promise.resolve());
let done = 0;
critical.forEach(pr => pr.then(() => { done++; $('#loader .bar i').style.width = `${(done / critical.length) * 100}%`; }));
Promise.race([
  Promise.all([...critical, document.fonts ? document.fonts.ready : Promise.resolve()]),
  new Promise(r => setTimeout(r, 3000)),
]).then(() => {
  document.body.classList.add('ready');
  requestAnimationFrame(loop);
  // the walk-in pictures are needed only after scrolling: start them now that the first view is up
  $$('#intro img[data-src]').forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
});

// In-page links (the sign → top, "Cách đặt bánh" → #order) scroll smoothly without writing #… into the address bar
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const id = a.getAttribute('href').slice(1);
  e.preventDefault();
  if (id === 'top' || !id) scrollTo({ top: 0, behavior: 'smooth' });
  else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
});
if (location.hash === '#top') history.replaceState(null, '', location.pathname + location.search);

// The walk-in is a scroll-driven scene: a stray double-tap or pinch blows the whole page up (the sign fills the screen).
// Double-tap zoom is off everywhere (CSS touch-action); pinch / ctrl-wheel zoom is ignored while the intro is on screen.
const introOnScreen = () => intro.getBoundingClientRect().bottom > 0;
['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => { if (introOnScreen()) e.preventDefault(); }, { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && introOnScreen()) e.preventDefault(); }, { passive: false });
addEventListener('wheel', e => { if (e.ctrlKey && introOnScreen()) e.preventDefault(); }, { passive: false });
// a zoom Safari restored (reload, back/forward) is snapped back to 1, then pinch is allowed again
function unzoom() {
  if (!window.visualViewport || visualViewport.scale <= 1.01) return;
  const meta = document.querySelector('meta[name="viewport"]'), base = meta.content;
  meta.content = base + ', maximum-scale=1';
  setTimeout(() => { meta.content = base; layout(); }, 300);
}
unzoom();
addEventListener('pageshow', () => { unzoom(); layout(); });
// the scene's own height can change without the window's (100lvh settling after load): re-measure then too
if (window.ResizeObserver) new ResizeObserver(() => layout()).observe(intro.querySelector('.intro-sticky'));
