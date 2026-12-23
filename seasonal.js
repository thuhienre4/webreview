/*
 * Hiệu ứng tự động theo dịp lễ (chạy theo ngày trên máy người xem):
 *   Giáng sinh   1/12 – 26/12   bông tuyết 6 cánh rơi, xoay nhẹ
 *   Năm mới      31/12 – 3/1    pháo giấy
 *   Tết Âm lịch  7 ngày trước → 7 ngày sau mùng 1   hoa đào, hoa mai rơi
 *   Valentine    7/2 – 14/2     trái tim bay lên
 *   Halloween    24/10 – 31/10  bí ngô, dơi bay
 *   Black Friday thứ Sáu sau Lễ Tạ ơn → Cyber Monday   thẻ giảm giá rơi
 * Thử trước một dịp: thêm ?season=christmas | newyear | tet | valentine | halloween | blackfriday
 * Tải sau khi trang hiện xong, không chặn click, tôn trọng "giảm chuyển động", dừng khi ẩn tab,
 * người xem có thể tắt bằng nút nhỏ góc dưới bên trái (nhớ lựa chọn).
 */
(() => {
  'use strict';
  const KEY = 'rh-season-off';
  // Mùng 1 Tết Nguyên Đán (dương lịch).
  const TET = { 2026: '2026-02-17', 2027: '2027-02-06', 2028: '2028-01-26', 2029: '2029-02-13', 2030: '2030-02-03', 2031: '2031-01-23', 2032: '2032-02-11' };
  const DAY = 864e5;

  function blackFriday(year) {
    const nov1 = new Date(year, 10, 1);
    const firstThu = 1 + ((4 - nov1.getDay() + 7) % 7);
    return new Date(year, 10, firstThu + 21 + 1); // thứ Sáu sau thứ Năm thứ tư
  }

  function pickSeason(now) {
    const forced = new URLSearchParams(location.search).get('season');
    if (forced) return forced;
    const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
    const t = new Date(y, now.getMonth(), d).getTime();
    for (const yy of [y, y + 1]) {
      if (!TET[yy]) continue;
      const [ty, tm, td] = TET[yy].split('-').map(Number);
      const tet = new Date(ty, tm - 1, td).getTime();
      if (t >= tet - 7 * DAY && t <= tet + 7 * DAY) return 'tet';
    }
    if ((m === 12 && d >= 31) || (m === 1 && d <= 3)) return 'newyear';
    if (m === 12 && d <= 26) return 'christmas';
    if (m === 2 && d >= 7 && d <= 14) return 'valentine';
    if (m === 10 && d >= 24) return 'halloween';
    const bf = blackFriday(y).getTime();
    if (t >= bf && t <= bf + 3 * DAY) return 'blackfriday';
    return '';
  }

  const SEASONS = {
    christmas:   { label: 'Christmas',    icon: '❄️', kinds: ['snow'] },
    newyear:     { label: 'New Year',     icon: '🎉', kinds: ['confetti'] },
    tet:         { label: 'Lunar New Year', icon: '🌸', kinds: ['petalPink', 'petalGold'] },
    valentine:   { label: "Valentine's",  icon: '💗', kinds: ['heart'] },
    halloween:   { label: 'Halloween',    icon: '🎃', kinds: ['emoji'], emoji: ['🎃', '🦇', '🍬'] },
    blackfriday: { label: 'Black Friday', icon: '🏷️', kinds: ['tag'] },
  };

  const season = pickSeason(new Date());
  const cfg = SEASONS[season];
  if (!cfg) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let canvas, ctx, lightsEl, raf = 0, running = false, parts = [], W = 0, H = 0, dpr = 1, last = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const CONFETTI = ['#7374f5', '#f5c84c', '#ff6b8b', '#3ccf91', '#4cb3ff', '#ff9d3c'];

  function spawn(fromTop) {
    const kind = cfg.kinds[Math.floor(Math.random() * cfg.kinds.length)];
    const up = kind === 'heart';
    const p = {
      kind, x: rnd(0, W), y: fromTop ? rnd(-H, 0) : rnd(0, H),
      r: kind === 'snow' ? rnd(7, 16) : kind === 'emoji' ? rnd(16, 26) : kind === 'tag' ? rnd(14, 20) : rnd(6, 11),
      vy: up ? -rnd(18, 40) : kind === 'snow' ? rnd(18, 42) : rnd(30, 70),
      vx: rnd(-12, 12), sway: rnd(0.6, 1.6), phase: rnd(0, 6.3), rot: rnd(0, 6.3), vr: rnd(-1.5, 1.5),
      a: kind === 'snow' ? rnd(0.55, 0.95) : rnd(0.55, 0.95),
      c: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
      e: cfg.emoji ? cfg.emoji[Math.floor(Math.random() * cfg.emoji.length)] : '',
    };
    if (up && fromTop) p.y = H + rnd(0, H);
    return p;
  }

  // Bông tuyết 6 cánh: mỗi cánh có 2 cặp nhánh nhỏ, viền xanh nhạt để thấy rõ trên nền trắng.
  function snowflake(p) {
    const r = p.r;
    ctx.rotate(p.rot * 0.4);
    ctx.lineCap = 'round';
    for (const [color, width] of [['rgba(99,110,230,.55)', Math.max(2.4, r * 0.24)], ['#ffffff', Math.max(1.1, r * 0.11)]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const cos = Math.cos(a), sin = Math.sin(a);
        const pt = (x, y) => [x * cos - y * sin, x * sin + y * cos];
        let [x, y] = pt(0, 0); ctx.moveTo(x, y);
        [x, y] = pt(r, 0); ctx.lineTo(x, y);
        for (const [at, len] of [[0.45, 0.32], [0.72, 0.22]]) {
          [x, y] = pt(r * at, 0); ctx.moveTo(x, y);
          [x, y] = pt(r * (at + len * 0.7), r * len); ctx.lineTo(x, y);
          [x, y] = pt(r * at, 0); ctx.moveTo(x, y);
          [x, y] = pt(r * (at + len * 0.7), -r * len); ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
  }

  function petal(p, fill) {
    ctx.fillStyle = fill;
    for (let i = 0; i < 5; i++) {
      ctx.rotate(Math.PI * 2 / 5);
      ctx.beginPath();
      ctx.ellipse(0, -p.r * 0.55, p.r * 0.32, p.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f5c84c';
    ctx.beginPath(); ctx.arc(0, 0, p.r * 0.16, 0, Math.PI * 2); ctx.fill();
  }

  function draw(p) {
    ctx.save();
    ctx.globalAlpha = p.a;
    ctx.translate(p.x, p.y);
    switch (p.kind) {
      case 'snow': snowflake(p); break;
      case 'confetti':
        ctx.rotate(p.rot); ctx.fillStyle = p.c;
        ctx.fillRect(-p.r * 0.5, -p.r * 0.22, p.r, p.r * 0.44);
        break;
      case 'petalPink': ctx.rotate(p.rot); petal(p, '#ffb3c7'); break;
      case 'petalGold': ctx.rotate(p.rot); petal(p, '#ffd34d'); break;
      case 'heart': {
        const s = p.r / 10;
        ctx.scale(s, s); ctx.fillStyle = '#ff5c8a';
        ctx.beginPath(); ctx.moveTo(0, 4);
        ctx.bezierCurveTo(-10, -4, -6, -12, 0, -6);
        ctx.bezierCurveTo(6, -12, 10, -4, 0, 4);
        ctx.fill();
        break;
      }
      case 'tag':
        ctx.rotate(p.rot * 0.3);
        ctx.fillStyle = '#111827'; ctx.strokeStyle = '#f5c84c'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1, 4) : ctx.rect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f5c84c'; ctx.font = `700 ${Math.round(p.r * 0.8)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('%', 0, 1);
        break;
      case 'emoji':
        ctx.rotate(Math.sin(p.phase) * 0.3);
        ctx.font = `${Math.round(p.r)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.e, 0, 0);
        break;
    }
    ctx.restore();
  }

  function frame(ts) {
    if (!running) return;
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.phase += dt * p.sway;
      p.x += (p.vx + Math.sin(p.phase) * 18) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const out = p.vy < 0 ? p.y < -40 : p.y > H + 40;
      if (out || p.x < -60 || p.x > W + 60) { parts[i] = spawn(false); parts[i].y = p.vy < 0 ? H + 30 : -30; }
      draw(p);
    }
    raf = requestAnimationFrame(frame);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(Math.min(70, Math.max(18, W / 22)) * (cfg.kinds[0] === 'emoji' ? 0.35 : cfg.kinds[0] === 'snow' ? 0.7 : 1));
    while (parts.length < want) parts.push(spawn(true));
    parts.length = want;
  }

  function addLights() {
    lightsEl = document.createElement('div');
    lightsEl.className = 'rh-season-lights';
    lightsEl.setAttribute('aria-hidden', 'true');
    const n = Math.ceil(innerWidth / 46);
    let html = '';
    for (let i = 0; i < n; i++) html += `<i style="--c:${['#ff4d4d', '#f5c84c', '#3ccf91', '#4cb3ff'][i % 4]};animation-delay:${(i % 4) * 0.35}s"></i>`;
    lightsEl.innerHTML = html;
    document.body.appendChild(lightsEl);
  }

  function addStyle() {
    const css = `
.rh-season-canvas{position:fixed;inset:0;z-index:2147483000;pointer-events:none}
.rh-season-lights{position:fixed;top:0;left:0;right:0;height:16px;z-index:2147483001;pointer-events:none;display:flex;justify-content:space-around;
  background:linear-gradient(#2a2f45,#2a2f45) 0 3px/100% 1.5px no-repeat}
.rh-season-lights i{width:7px;height:11px;margin-top:4px;border-radius:50% 50% 45% 45%;background:var(--c);box-shadow:0 0 8px var(--c);animation:rhBlink 1.4s ease-in-out infinite alternate}
@keyframes rhBlink{from{opacity:.35;box-shadow:none}to{opacity:1}}
.rh-season-toggle{position:fixed;left:14px;bottom:14px;z-index:2147483002;width:40px;height:40px;border:1px solid rgba(115,116,245,.25);border-radius:50%;
  background:rgba(255,255,255,.92);box-shadow:0 6px 18px rgba(30,35,50,.15);font-size:19px;line-height:1;cursor:pointer}
.rh-season-toggle[aria-pressed="false"]{opacity:.55;filter:grayscale(1)}
@media print{.rh-season-canvas,.rh-season-lights,.rh-season-toggle{display:none}}`;
    const st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
  }

  function start() {
    if (running) return;
    canvas = document.createElement('canvas');
    canvas.className = 'rh-season-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    if (cfg.lights) addLights();
    running = true; last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    canvas?.remove(); lightsEl?.remove();
    canvas = lightsEl = null; parts = [];
  }

  function addToggle() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rh-season-toggle';
    b.textContent = cfg.icon;
    const sync = () => {
      const on = localStorage.getItem(KEY) !== season;
      b.setAttribute('aria-pressed', String(on));
      const t = `${cfg.label} effects: ${on ? 'on (click to turn off)' : 'off (click to turn on)'}`;
      b.title = t; b.setAttribute('aria-label', t);
    };
    b.addEventListener('click', () => {
      if (localStorage.getItem(KEY) === season) { localStorage.removeItem(KEY); start(); }
      else { localStorage.setItem(KEY, season); stop(); }
      sync();
    });
    sync();
    document.body.appendChild(b);
  }

  function boot() {
    addStyle();
    addToggle();
    if (localStorage.getItem(KEY) !== season) start();
    addEventListener('resize', () => { if (running) resize(); }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!canvas) return;
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    });
  }

  // Chờ trang hiện xong rồi mới chạy để không ảnh hưởng tốc độ tải.
  const later = () => ('requestIdleCallback' in window ? requestIdleCallback(boot, { timeout: 2500 }) : setTimeout(boot, 800));
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
})();
