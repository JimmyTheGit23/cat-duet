import { CATS, CHAPTERS, SONGS, ZONES, RANK_NAMES, VOLUME_NAMES, CALIB_SAMPLES, MOD_TAG, findLevel, songLevel, chapterOf, clamp, smooth } from './petting.js';

export const loadArt = () => Promise.resolve();
export const artReady = () => true;
const BW = 574, BH = 758, ASPECT = BH / BW;
const MIN_TEXT = 28;               // platform rule: body >= 28, buttons/titles >= 36 (design units)
const BROWN = '#4a3228', SOFT = '#7a5648', MILK = '#fffaf2', PINK = '#ff9eaa', RED = '#d9475e';
const ZC = ['#ff7f5e', '#e9a92c', '#4fae7a', '#6f8fe0'];
const RANK_COLORS = ['#9b8a80', '#7a9c64', '#4f8fc9', '#c97a2b', '#d9475e'];
const ROOMS = [
  { bg: '#fdf0dc', tree: '#fff8ec', deco: '#e2b48a', ink: '#4a3228', soft: '#7a5648', kind: 'sun' },
  { bg: '#dde5ee', tree: '#ecf1f6', deco: '#98abc0', ink: '#34404d', soft: '#56677a', kind: 'rain' },
  { bg: '#232a48', tree: '#2c3559', deco: '#f3e4a6', ink: '#f6ecd8', soft: '#cfc6b2', kind: 'night' },
  { bg: '#3b2b5c', tree: '#48376e', deco: '#ffd36b', ink: '#fff3e6', soft: '#e4d4f0', kind: 'party' },
];
let INK = BROWN, SUB = SOFT;

// ---------------- layout ----------------
export function metrics(box, scene = 'feed') {
  if (!box) return null;
  const w = box.right - box.left, h = box.bottom - box.top, cx = (box.left + box.right) / 2, top = box.top;
  if (w < 176 || h < 264) return null;
  const detail = scene === 'detail';
  const pause = { x: box.left + 48, y: top + 46, w: 88, h: 88 };
  // The cat sits at the bottom so the four zones land in the lower half, in thumb reach.
  // The beat strip and hint hang directly above its ears.
  const EARS = .15, STACK = 120 + 10 + 68;
  const room = box.bottom - 6 - (top + 108) - STACK;
  const catH = Math.max(200 * ASPECT, Math.min((w * .94) * ASPECT, room / (1 - EARS), 540 * ASPECT));
  const catW = catH / ASPECT;
  const cat = { x: cx - catW / 2, y: box.bottom - 6 - catH, w: catW, h: catH };
  const msg = { x: cx, y: cat.y + catH * EARS - 34, w: w - 8, h: 68 };
  const strip = { x: cx, y: msg.y - 34 - 10 - 60, w: Math.min(w - 8, 640), h: 120 };

  const card = { x: box.left + 6, y: top + 100, w: w - 12, h: clamp(h * .34, 320, 440) };
  const bw = Math.min(300, (w - 26) / 2);
  const row1 = card.y + card.h + 62, row2 = row1 + 104;
  const btn = {
    replay: { x: cx - bw / 2 - 6, y: row1, w: bw, h: 88 }, retry: { x: cx + bw / 2 + 6, y: row1, w: bw, h: 88 },
    map: { x: cx - bw / 2 - 6, y: row2, w: bw, h: 88 }, next: { x: cx + bw / 2 + 6, y: row2, w: bw, h: 88 },
    wide: { x: cx, y: row2, w: Math.min(w - 16, 612), h: 88 },
    feedRetry: { x: cx, y: card.y + card.h + 62, w: Math.min(w - 16, 420), h: 88 },
  };

  const album = { x: box.left + 50, y: top + 46, w: 88, h: 88 };
  const gear = { x: box.right - 50, y: top + 46, w: 88, h: 88 };
  const pageY = top + 182;
  const prev = { x: box.left + 50, y: pageY, w: 88, h: 88 }, next = { x: box.right - 50, y: pageY, w: 88, h: 88 };
  const listTop = top + 252, listBottom = box.bottom - 116, gap = 16;
  const cardH = Math.max(300, Math.min(380, (listBottom - listTop - gap) / 2));
  const y0 = listTop + Math.max(0, (listBottom - listTop - gap - cardH * 2) / 2);
  const cards = [0, 1].map(i => {
    const y = y0 + i * (cardH + gap), x = box.left + 4, cw = w - 8;
    const headS = Math.min(cardH * .62, cw * .3);
    const bx0 = x + headS + 22, bx1 = x + cw - 12, bwid = (bx1 - bx0 - 12) / 2;
    return {
      x, y, w: cw, h: cardH, head: { x: x + 10 + headS / 2, y: y + 30 + headS / 2, s: headS },
      tx: (bx0 + bx1) / 2, tw: bx1 - bx0,
      normal: { x: bx0 + bwid / 2, y: y + cardH - 56, w: bwid, h: 88 },
      hard: { x: bx1 - bwid / 2, y: y + cardH - 56, w: bwid, h: 88 },
    };
  });
  const tutBtn = { x: cx, y: box.bottom - 54, w: Math.min(w - 16, 420), h: 88 };

  const gtop = top + 140, gbottom = box.bottom - 116, cg = 12;
  const cellW = (w - 8 - cg) / 2, cellH = (gbottom - gtop - 3 * cg) / 4;
  const cells = CATS.map((_, i) => ({ x: box.left + 4 + (i % 2) * (cellW + cg), y: gtop + Math.floor(i / 2) * (cellH + cg), w: cellW, h: cellH }));

  const cw2 = Math.min(280, w * .44);
  const rows = [0, 1, 2, 3].map(i => {
    const y = top + 170 + i * 120;
    return { y, labelX: box.left + 20, ctl: { x: box.right - 8 - cw2 / 2, y, w: cw2, h: 88 } };
  });
  const back = { x: cx, y: box.bottom - 58, w: Math.min(w - 16, 420), h: 88 };
  const pz = {
    resume: { x: cx, y: top + h * .40, w: Math.min(w - 16, 420), h: 88 },
    restart: { x: cx, y: top + h * .40 + 108, w: Math.min(w - 16, 420), h: 88 },
    map: { x: cx, y: top + h * .40 + 216, w: Math.min(w - 16, 420), h: 88 },
  };
  const calib = { x: cx, y: top + h * .47, r: Math.min(w * .3, 190), retry: { x: cx, y: box.bottom - 166, w: Math.min(w - 16, 420), h: 88 } };
  return { box, cx, w, h, detail, pause, strip, msg, cat, card, btn, album, gear, prev, next, pageY, cards, tutBtn, cells, rows, back, pz, calib };
}

export function rectHit(p, r) { return Math.abs(p.x - r.x) <= r.w / 2 && Math.abs(p.y - r.y) <= r.h / 2; }
export function touchPoint(p, m) {
  const c = m.cat, x = (p.x - c.x) / c.w, y = (p.y - c.y) / c.h;
  return ((x - .5) / .49) ** 2 + ((y - .45) / .36) ** 2 <= 1 ? { x, y } : null;
}

// One table drives both drawing and hit-testing, so a button can never be drawn
// in one place and tapped in another.
export function buttonsFor(p, m) {
  const out = [];
  const add = (id, rect, label, opts = {}) => out.push({ id, rect, label, ...opts });
  if (!m) return out;
  if (p.mode === 'playing' && m.detail) add('pause', m.pause, '', { icon: 'pause' });
  else if (p.mode === 'paused') {
    add('resume', m.pz.resume, '继续', { primary: true });
    add('restart', m.pz.restart, '重新开始');
    add('map', m.pz.map, p.level.kind === 'song' ? '回到选关' : '跳过');
  } else if (p.mode === 'result') {
    const r = p.result;
    if (!m.detail) add('retry', m.btn.feedRetry, '再来一次', { primary: true });
    else {
      add('replay', m.btn.replay, '回放');
      add('retry', m.btn.retry, '再来');
      const nxt = r.pass ? p.nextLevel() : null;
      if (nxt) {
        add('map', m.btn.map, '选关');
        add('next', m.btn.next, p.level.kind === 'tutorial' ? '开始第一首' : '下一首', { primary: true });
      } else add('map', m.btn.wide, '回到选关', { primary: true });
    }
  } else if (p.mode === 'replay') add('stop', { x: m.cx, y: m.box.top + m.h / 2, w: m.w, h: m.h }, '');
  else if (p.mode === 'map') {
    add('album', m.album, '', { icon: 'book' });
    add('gear', m.gear, '', { icon: 'gear' });
    if (p.page > 0) add('pagePrev', m.prev, '', { icon: 'prev' });
    if (p.page < CHAPTERS.length - 1) add('pageNext', m.next, '', { icon: 'next' });
    CHAPTERS[p.page].songs.forEach((si, k) => {
      const c = m.cards[k];
      for (const hard of [false, true]) {
        const L = songLevel(si, hard);
        add('play:' + L.id, hard ? c.hard : c.normal, hard ? '困难' : '普通', { level: L, locked: !p.unlocked(L), stars: p.stars(L.id) });
      }
    });
    add('tutorial', m.tutBtn, '重看教学');
  } else if (p.mode === 'album') add('albumBack', m.back, '返回', { primary: true });
  else if (p.mode === 'settings') {
    add('music', m.rows[0].ctl, VOLUME_NAMES[p.set.music]);
    add('sfx', m.rows[1].ctl, VOLUME_NAMES[p.set.sfx]);
    add('vib', m.rows[2].ctl, p.set.vib ? '开' : '关');
    add('calib', m.rows[3].ctl, '开始校准');
    add('back', m.back, '返回', { primary: true });
  } else if (p.mode === 'calib' && p.calib && p.calib.result !== null) {
    if (p.calib.result === 'fail') add('calib', m.calib.retry, '再试一次', { primary: true });
    add('calibDone', m.back, p.calib.result === 'fail' ? '返回' : '完成', { primary: p.calib.result !== 'fail' });
  }
  return out;
}

// ---------------- primitives ----------------
function path(ctx, fill, stroke, width, fn) {
  ctx.beginPath(); fn(ctx);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function oval(ctx, x, y, rx, ry, fill, stroke, w = 4, rot = 0) {
  if (!(rx > 0 && ry > 0)) return;
  path(ctx, fill, stroke, w, g => g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2));
}
function round(ctx, x, y, w, h, r, fill, border, line = 2) {
  if (!(w > 0 && h > 0)) return;
  r = Math.min(r, w / 2, h / 2);
  path(ctx, fill, border, line, g => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); });
}
function text(ctx, app, value, x, y, size, color, max, bold = false, align = 'center') {
  ctx.font = (bold ? 'bold ' : '') + Math.max(MIN_TEXT, size) + 'px ' + app.font;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(value, x, y, Math.max(1, max));
}
function sparkle(ctx, x, y, r, color) {
  if (!(r > 0)) return;
  path(ctx, color, null, 0, g => { g.moveTo(x, y - r); g.quadraticCurveTo(x + r * .18, y - r * .14, x + r, y); g.quadraticCurveTo(x + r * .18, y + r * .14, x, y + r); g.quadraticCurveTo(x - r * .18, y + r * .14, x - r, y); g.quadraticCurveTo(x - r * .18, y - r * .14, x, y - r); g.closePath(); });
}
function star5(ctx, x, y, r, fill, stroke) {
  path(ctx, fill, stroke, 2.5, g => {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r;
      if (i) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
  });
}
function stars(ctx, x, y, n, r) {
  for (let i = 0; i < 3; i++) star5(ctx, x + (i - 1) * r * 2.3, y, r, i < n ? '#f2b33d' : '#eadbcd', i < n ? '#b9781f' : '#cdb9a8');
}
function heart(ctx, x, y, s, fill, outline = null, w = 2) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  path(ctx, fill, outline, w, g => { g.moveTo(0, 9); g.bezierCurveTo(-19, -3, -10, -13, 0, -6); g.bezierCurveTo(10, -13, 19, -3, 0, 9); g.closePath(); });
  ctx.restore();
}
function noteGlyph(ctx, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  oval(ctx, -6, 10, 9, 7, color, null, 0, -.4);
  path(ctx, null, color, 4, g => { g.moveTo(2, 9); g.lineTo(2, -18); g.quadraticCurveTo(10, -12, 14, -4); });
  ctx.restore();
}
function lock(ctx, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  path(ctx, null, color, 4, g => { g.moveTo(-8, -2); g.lineTo(-8, -10); g.arc(0, -10, 8, Math.PI, 0); g.lineTo(8, -2); });
  round(ctx, -12, -3, 24, 18, 4, color);
  ctx.restore();
}
function icon(ctx, kind, x, y) {
  if (kind === 'pause') { round(ctx, x - 13, y - 17, 9, 34, 3, BROWN); round(ctx, x + 4, y - 17, 9, 34, 3, BROWN); }
  if (kind === 'gear') {
    for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(x, y); ctx.rotate(i * Math.PI / 4); round(ctx, -5, -22, 10, 12, 3, BROWN); ctx.restore(); }
    oval(ctx, x, y, 15, 15, null, BROWN, 7);
  }
  if (kind === 'book') {
    round(ctx, x - 20, y - 18, 40, 36, 5, null, BROWN, 4);
    path(ctx, null, BROWN, 4, g => { g.moveTo(x, y - 18); g.lineTo(x, y + 18); });
    heart(ctx, x - 10, y - 2, .55, RED); heart(ctx, x + 10, y - 2, .55, ZC[3]);
  }
  if (kind === 'prev' || kind === 'next') {
    const s = kind === 'prev' ? -1 : 1;
    path(ctx, null, BROWN, 7, g => { g.moveTo(x - s * 7, y - 16); g.lineTo(x + s * 9, y); g.lineTo(x - s * 7, y + 16); });
  }
}
function drawButton(ctx, app, b) {
  const r = b.rect, h = Math.min(76, r.h - 10), x = r.x - r.w / 2, y = r.y - h / 2;
  if (b.icon) { oval(ctx, r.x, r.y, 36, 36, '#fff7ed', '#c9a48e', 2.5); icon(ctx, b.icon, r.x, r.y); return; }
  const locked = b.locked;
  if (b.primary) round(ctx, x, y + 5, r.w, h, h / 2, '#3b241d');
  round(ctx, x, y, r.w, h, h / 2, locked ? '#ece3da' : b.primary ? '#633e32' : '#fff7ed', b.primary ? '#3b241d' : '#c9a48e', b.primary ? 3 : 2.5);
  const color = locked ? '#a8968a' : b.primary ? '#fff9f0' : BROWN;
  if (b.level) {
    if (locked) { lock(ctx, r.x - r.w * .22, r.y, 1, color); text(ctx, app, b.label, r.x + 14, r.y, 30, color, r.w - 60, true); }
    else { text(ctx, app, b.label, r.x - r.w * .2, r.y, 30, color, r.w * .45, true); stars(ctx, r.x + r.w * .22, r.y, b.stars, Math.min(12, r.w * .05)); }
    return;
  }
  text(ctx, app, b.label, r.x, r.y, 36, color, r.w - 24, true);
}

// ---------------- scenery ----------------
function backdrop(ctx, app, roomIdx, p) {
  const R = ROOMS[roomIdx] || ROOMS[0];
  INK = R.ink; SUB = R.soft;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  ctx.fillStyle = R.bg; ctx.fillRect(0, 0, app.canvas.width, app.canvas.height);
  app.applyDesignTransform(ctx);
  if (p.shake > 0) { const k = p.shake * 18; ctx.translate(Math.sin(p.time * 91) * k, Math.cos(p.time * 77) * k); }
  const t = p.time, beat = p.running ? Math.max(0, 1 - (p.beatInBar % 1) * 3) : 0;
  oval(ctx, 360, 900, 335, 560, R.tree);
  if (R.kind === 'sun') {
    for (const [x, y, r] of [[68, 420, 12], [120, 260, 9], [85, 980, 10], [650, 1180, 11]]) sparkle(ctx, x, y, r * (1 + beat * .25), R.deco);
  } else if (R.kind === 'rain') {
    round(ctx, 70, 400, 580, 270, 22, '#c9d6e3', '#a9b9ca', 6);
    path(ctx, null, '#a9b9ca', 6, g => { g.moveTo(360, 400); g.lineTo(360, 670); });
    ctx.save(); ctx.beginPath(); ctx.rect(76, 406, 568, 258); ctx.clip();
    for (let i = 0; i < 22; i++) {
      const x = 80 + (i * 97) % 570, y = 400 + ((t * 420 + i * 131) % 300);
      path(ctx, null, '#eef3f8', 3, g => { g.moveTo(x, y); g.lineTo(x - 6, y + 26); });
    }
    ctx.restore();
    for (const [x, y, r] of [[90, 700, 9], [640, 760, 10], [80, 1100, 8], [650, 1240, 9]]) oval(ctx, x, y, r, r * 1.3, R.deco);
  } else if (R.kind === 'night') {
    ctx.save(); ctx.globalAlpha *= .18; oval(ctx, 590, 520, 110, 110, '#f6e7b0'); ctx.restore();
    oval(ctx, 590, 520, 60, 60, '#f6e7b0');
    oval(ctx, 568, 503, 49, 49, R.bg);
    for (let i = 0; i < 18; i++) {
      const x = 40 + (i * 173) % 640, y = 380 + (i * 97) % 520, tw = .5 + .5 * Math.sin(t * 2 + i * 1.7);
      sparkle(ctx, x, y, (4 + (i % 3) * 3) * (.7 + tw * .5), R.deco);
    }
    path(ctx, '#1a1f36', null, 0, g => { g.moveTo(0, 1360); for (let x = 0; x <= 720; x += 60) { g.lineTo(x, 1330 + (x % 120 ? 18 : 0)); } g.lineTo(720, 1560); g.lineTo(0, 1560); g.closePath(); });
  } else {
    path(ctx, null, '#8d78b8', 4, g => { g.moveTo(-10, 400); g.quadraticCurveTo(360, 530, 730, 400); });
    for (let i = 0; i < 9; i++) {
      const u = i / 8, x = -10 + u * 740, y = 400 + 4 * u * (1 - u) * 65 + 12;
      const on = (i + Math.floor(p.beatInBar)) % 3 === 0 || !p.running;
      oval(ctx, x, y, 11, 14, on ? ['#ffd36b', '#ff8fa8', '#8fe0ff'][i % 3] : '#6a5a8e');
    }
    for (let i = 0; i < 16; i++) {
      const x = (i * 131 + t * 30) % 720, y = 320 + ((i * 211 + t * 60) % 1100);
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i);
      round(ctx, -6, -3, 12, 6, 2, ['#ffd36b', '#ff8fa8', '#8fe0ff', '#9fe39a'][i % 4]);
      ctx.restore();
    }
  }
}

// ---------------- the cats ----------------
function facePath(ctx, chubby = 0) {
  const k = 1 + chubby, X = x => 287 + (x - 287) * k;
  ctx.moveTo(287, 152);
  ctx.bezierCurveTo(X(418), 152, X(508), 212, X(526), 314);
  ctx.bezierCurveTo(X(544), 416, X(488), 516, 287, 518);
  ctx.bezierCurveTo(X(86), 516, X(30), 416, X(48), 314);
  ctx.bezierCurveTo(X(66), 212, X(156), 152, 287, 152);
  ctx.closePath();
}
function ear(ctx, L, side, twitch, flatten) {
  const color = L.pattern === 'points' || L.pattern === 'siamese' ? L.mark
    : L.pattern === 'cow' && side > 0 ? L.mark
    : L.pattern === 'calico' ? (side < 0 ? L.mark : L.mark2) : L.fur;
  ctx.save();
  if (L.ear === 'fold') {
    ctx.translate(287 + side * 150, 206 + flatten * 10);
    ctx.scale(side, 1); ctx.rotate(twitch * .5);
    path(ctx, color, L.line, 8, g => { g.moveTo(-54, 22); g.quadraticCurveTo(-14, -44, 52, -8); g.quadraticCurveTo(46, 30, -54, 22); g.closePath(); });
    path(ctx, L.inner, null, 0, g => { g.moveTo(-26, 14); g.quadraticCurveTo(0, -18, 32, -2); g.quadraticCurveTo(26, 16, -26, 14); g.closePath(); });
    ctx.restore();
    return;
  }
  const big = L.ear === 'big' ? 1.25 : 1;
  ctx.translate(287 + side * 148, 224 + flatten * 16);
  ctx.scale(side * (big > 1 ? 1.08 : 1), big); ctx.rotate(twitch + flatten * .42);
  if (L.rim) path(ctx, null, L.rim, 16, g => { g.moveTo(-68, 24); g.bezierCurveTo(-56, -42, -8, -96, 38, -96); g.bezierCurveTo(78, -96, 92, -32, 66, 46); });
  path(ctx, color, L.line, 8.5, g => { g.moveTo(-68, 24); g.bezierCurveTo(-56, -42, -8, -96, 38, -96); g.bezierCurveTo(78, -96, 92, -32, 66, 46); g.closePath(); });
  path(ctx, L.inner, null, 0, g => { g.moveTo(-28, 18); g.bezierCurveTo(-18, -26, 10, -64, 34, -64); g.bezierCurveTo(58, -64, 64, -18, 44, 28); g.closePath(); });
  if (L.ear === 'tufted') {
    path(ctx, null, L.cream, 5, g => { g.moveTo(10, 10); g.lineTo(30, -40); g.moveTo(24, 16); g.lineTo(44, -30); g.moveTo(-4, 14); g.lineTo(12, -26); });
    path(ctx, L.fur, L.line, 4, g => { g.moveTo(30, -94); g.lineTo(44, -128); g.lineTo(52, -92); });
  } else path(ctx, L.cream, null, 0, g => { g.moveTo(-30, 22); g.quadraticCurveTo(0, 4, 16, 18); g.quadraticCurveTo(32, 8, 46, 28); g.closePath(); });
  ctx.restore();
}
function eye(ctx, iris, line, x, y, shut, lookX, lookY, sign, glow) {
  const b = clamp(shut), closed = smooth((b - .52) / .42);
  const ry = Math.max(2, 42 * (1 - b * .92)), rx = 41 * (1 + b * .06);
  if (closed < .99) {
    ctx.save(); ctx.globalAlpha *= 1 - closed;
    if (glow) { ctx.save(); ctx.globalAlpha *= .35 * glow; oval(ctx, x, y, rx + 16, ry + 16, iris[1]); ctx.restore(); }
    oval(ctx, x, y + 3 * b, rx, ry, '#2d1c16');
    oval(ctx, x + lookX * 9, y + 3 * b + ry * .16 + lookY * 6, rx * .84, ry * .76, iris[0]);
    oval(ctx, x + lookX * 10, y + 3 * b + ry * .26 + lookY * 6, rx * .68, ry * .56, iris[1]);
    oval(ctx, x + lookX * 11, y + 2 * b + lookY * 6, rx * (glow ? .3 : .62), ry * .68, '#1d120e');
    oval(ctx, x - 13 + lookX * 5, y - ry * .34 + 3 * b, Math.min(13.5, rx * .34), Math.min(11.5, ry * .30), '#ffffff', null, 0, -.25);
    oval(ctx, x + 13 + lookX * 5, y + ry * .32 + 3 * b, Math.min(6.5, rx * .16), Math.min(5.5, ry * .15), '#ffffff');
    ctx.restore();
  }
  if (closed > 0) {
    ctx.save(); ctx.globalAlpha *= closed;
    path(ctx, null, line, 8.5, g => { g.moveTo(x - 35, y + 8); g.bezierCurveTo(x - 16, y - 24, x + 16, y - 24, x + 35, y + 8); });
    path(ctx, null, line, 6.5, g => { g.moveTo(x + sign * 28, y - 1); g.lineTo(x + sign * 39, y - 8); });
    ctx.restore();
  }
}
function pattern(ctx, L) {
  const P = L.pattern;
  if (P === 'cow') {
    oval(ctx, 132, 232, 118, 96, L.mark, null, 0, -.35);
    oval(ctx, 446, 240, 122, 102, L.mark, null, 0, .35);
    oval(ctx, 287, 456, 205, 112, L.cream);
    return;
  }
  if (P === 'points' || P === 'siamese') {
    ctx.save(); ctx.globalAlpha *= P === 'siamese' ? .9 : .5;
    oval(ctx, 287, P === 'siamese' ? 400 : 330, P === 'siamese' ? 175 : 210, P === 'siamese' ? 140 : 150, L.mark);
    ctx.restore();
    if (P === 'points') {
      path(ctx, L.cream, null, 0, g => { g.moveTo(287, 230); g.lineTo(350, 420); g.lineTo(224, 420); g.closePath(); });
      oval(ctx, 287, 458, 198, 106, L.cream);
    }
    return;
  }
  if (P === 'calico') {
    oval(ctx, 170, 230, 140, 110, L.mark, null, 0, -.4);
    oval(ctx, 440, 236, 120, 96, L.mark2, null, 0, .35);
    oval(ctx, 470, 440, 70, 50, L.mark, null, 0, .3);
    oval(ctx, 287, 462, 190, 100, L.cream);
    return;
  }
  if (P === 'solid' || P === 'none') { oval(ctx, 287, 458, 198, 106, L.cream); return; }
  oval(ctx, 287, 458, 198, 106, L.cream);
  for (let i = -1; i <= 1; i++) round(ctx, 287 + i * 48 - 11, 146, 22, i === 0 ? 64 : 48, 11, L.mark);
  for (const side of [-1, 1]) {
    round(ctx, 287 + side * 212 - 26, 336, 52, 15, 7.5, L.mark);
    round(ctx, 287 + side * 218 - 22, 366, 44, 15, 7.5, L.mark);
  }
  if (P === 'tabbyM') path(ctx, null, L.mark, 10, g => { g.moveTo(222, 236); g.lineTo(250, 192); g.lineTo(287, 226); g.lineTo(324, 192); g.lineTo(352, 236); });
}
function headAccessory(ctx, L, p) {
  const t = p.time || 0;
  if (L.acc === 'flower') {
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + .3; oval(ctx, 160 + Math.cos(a) * 16, 182 + Math.sin(a) * 16, 13, 13, '#ffb3c7', '#e07a95', 2.5); }
    oval(ctx, 160, 182, 9, 9, '#ffd66b');
  } else if (L.acc === 'moon') {
    ctx.save(); ctx.globalAlpha *= .35 + .2 * Math.sin(t * 2); oval(ctx, 424, 178, 34, 34, '#f5dc6a'); ctx.restore();
    oval(ctx, 424, 178, 22, 22, '#f5dc6a');
    oval(ctx, 414, 170, 18, 18, L.fur);
  } else if (L.acc === 'headphones') {
    path(ctx, null, '#3d4a5c', 18, g => { g.moveTo(92, 300); g.bezierCurveTo(110, 80, 464, 80, 482, 300); });
    path(ctx, null, '#5fd1c0', 6, g => { g.moveTo(98, 290); g.bezierCurveTo(118, 96, 456, 96, 476, 290); });
    for (const x of [74, 500]) { round(ctx, x - 26, 270, 52, 96, 22, '#3d4a5c'); round(ctx, x - 16, 284, 32, 68, 14, '#5fd1c0'); }
  } else if (L.acc === 'partyhat') {
    ctx.save(); ctx.translate(318, 168); ctx.rotate(.3 + Math.sin(t * 4) * .04);
    path(ctx, '#ffd36b', L.line, 6, g => { g.moveTo(-46, 6); g.lineTo(46, 6); g.lineTo(0, -96); g.closePath(); });
    path(ctx, null, '#ff6f91', 9, g => { g.moveTo(-28, -30); g.lineTo(18, -14); g.moveTo(-12, -64); g.lineTo(10, -56); });
    oval(ctx, 0, -100, 14, 14, '#8fe0ff', L.line, 4);
    ctx.restore();
  }
}
export function head(ctx, L, p) {
  const flat = clamp((p.annoy || 0) * 1.3);
  const twitch = Math.sin((p.time || 0) * 19) * (p.impulse || 0) * .14;
  const sz = p.sing > .05 && p.singZone >= 0 ? ZONES[p.singZone] : null;
  ear(ctx, L, -1, twitch * .7, flat);
  ear(ctx, L, 1, -twitch, flat);
  if (L.fluff) for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(287, 0); ctx.scale(side, 1);
    path(ctx, L.fur, L.line, 6, g => { g.moveTo(236, 360); g.lineTo(282, 380); g.lineTo(252, 410); g.lineTo(290, 432); g.lineTo(246, 456); g.lineTo(270, 486); g.lineTo(206, 476); g.closePath(); });
    ctx.restore();
  }
  if (L.rim) path(ctx, null, L.rim, 16, g => facePath(g, L.chubby));
  path(ctx, L.fur, null, 0, g => facePath(g, L.chubby));
  ctx.save(); ctx.beginPath(); facePath(ctx, L.chubby); ctx.clip();
  path(ctx, L.shade, null, 0, g => { g.moveTo(20, 392); g.quadraticCurveTo(287, 488, 554, 392); g.lineTo(560, 540); g.lineTo(14, 540); g.closePath(); });
  pattern(ctx, L);
  oval(ctx, 245, 208, 72, 28, 'rgba(255,255,255,0.22)', null, 0, -.15);
  ctx.restore();
  path(ctx, null, L.line, 8.5, g => facePath(g, L.chubby));
  if (L.pattern !== 'solid') path(ctx, L.fur, L.line, 7.5, g => { g.moveTo(266, 155); g.quadraticCurveTo(278, 134, 290, 150); g.quadraticCurveTo(302, 136, 310, 155); });
  const happy = p.mode === 'result' && p.result?.pass ? 1 : clamp((p.combo || 0) / 12);
  const lookX = sz ? sz.lx : 0, lookY = sz ? sz.ly : 0;
  const glow = L.glow ? .6 + .4 * Math.sin((p.time || 0) * 3) + (sz ? .5 : 0) : 0;
  const whisk = L.rim || L.line, dark = Boolean(L.rim);
  for (const side of [-1, 1]) {
    const x = 287 + side * 98;
    eye(ctx, side > 0 && L.iris2 ? L.iris2 : L.iris, dark ? L.rim : L.line, x, 358, p.shut || 0, lookX, lookY, side, glow);
    const bx = 287 + side * 154;
    oval(ctx, bx, 408, 36 + happy * 7, 18 + happy * 3.5, dark ? 'rgba(220,120,150,0.35)' : 'rgba(255,132,150,0.58)');
    ctx.save(); ctx.translate(287, 0); ctx.scale(side, 1);
    path(ctx, null, whisk, 4.5, g => { g.moveTo(192, 396); g.quadraticCurveTo(234, 388, 258, 397); g.moveTo(196, 422); g.quadraticCurveTo(236, 420, 260, 432); });
    ctx.restore();
  }
  const muzzle = L.pattern === 'siamese' ? '#6a5242' : dark ? '#47414f' : '#fffcf7';
  oval(ctx, 266, 408, 28, 22, muzzle); oval(ctx, 308, 408, 28, 22, muzzle);
  if (p.sing > .05) {
    const chatter = CATS.find(c => c.look === L)?.move.chatter ? Math.abs(Math.sin((p.time || 0) * 26)) : 1;
    const o = smooth(p.sing) * (.45 + .55 * chatter);
    oval(ctx, 287, 436, 20 + o * 6, 8 + o * 20, '#c9566b', L.line, 4.5);
    oval(ctx, 287, 446 + o * 6, 11, 4 + o * 5, '#ff9fb0');
  } else if (happy > .1) {
    ctx.save(); ctx.globalAlpha *= clamp(happy);
    path(ctx, '#ff8fa0', L.line, 4.2, g => { g.moveTo(268, 412); g.quadraticCurveTo(287, 444 + happy * 8, 306, 412); g.closePath(); });
    ctx.restore();
  }
  oval(ctx, 287, 389, 14, 10, dark ? '#c97a92' : PINK, L.line, 4.2); oval(ctx, 283, 386, 4.5, 2.5, '#ffdbe2');
  path(ctx, null, dark ? L.rim : L.line, 5.2, g => {
    g.moveTo(287, 399); g.lineTo(287, 408);
    g.moveTo(287, 408); g.bezierCurveTo(282, 426, 256, 426, 250, 411);
    g.moveTo(287, 408); g.bezierCurveTo(292, 426, 318, 426, 324, 411);
  });
  headAccessory(ctx, L, p);
}
function body(ctx, L, p, bob) {
  oval(ctx, 287, 666, 248, 54, L.matDark);
  oval(ctx, 287, 648, 252, 55, L.mat, L.line, 6.5);
  if (L.acc === 'fish') {
    ctx.save(); ctx.translate(486, 632); ctx.rotate(-.2);
    path(ctx, '#7fb7e6', '#3d6c96', 4, g => { g.moveTo(-34, 0); g.quadraticCurveTo(-6, -20, 22, -2); g.lineTo(38, -14); g.lineTo(34, 2); g.lineTo(38, 16); g.lineTo(22, 4); g.quadraticCurveTo(-6, 22, -34, 0); g.closePath(); });
    oval(ctx, -18, -3, 3.5, 3.5, '#24425e');
    ctx.restore();
  }
  ctx.save(); ctx.translate(0, bob * .6);
  const wag = Math.sin(p.running ? p.beatInBar * Math.PI : (p.time || 0) * 3) * 22;
  const tail = L.pattern === 'cow' ? L.mark : L.pattern === 'calico' ? L.mark : L.pattern === 'points' || L.pattern === 'siamese' ? L.mark : L.shade;
  if (L.rim) path(ctx, null, L.rim, 50, g => { g.moveTo(418, 604); g.bezierCurveTo(504, 612, 530 + wag, 564, 508 + wag, 522); });
  path(ctx, null, L.line, 42, g => { g.moveTo(418, 604); g.bezierCurveTo(504, 612, 530 + wag, 564, 508 + wag, 522); });
  path(ctx, null, tail, 28, g => { g.moveTo(418, 604); g.bezierCurveTo(504, 612, 530 + wag, 564, 508 + wag, 522); });
  if (L.rim) oval(ctx, 287, 566, 162, 100, null, L.rim, 8);
  oval(ctx, 287, 566, 156, 94, L.fur, L.line, 7.5);
  if (L.fluff) path(ctx, L.cream, null, 0, g => { g.moveTo(200, 520); for (let i = 0; i <= 8; i++) g.lineTo(200 + i * 21.75, 520 + (i % 2 ? 22 : 0)); g.lineTo(374, 600); g.lineTo(200, 600); g.closePath(); });
  oval(ctx, 287, 564, 96, 66, L.cream);
  const tap = p.running ? Math.max(0, 1 - (p.beatInBar % 1) * 4) : 0;
  [206, 368].forEach((x, i) => {
    const lift = (Math.floor(p.beatInBar || 0) % 2 === i ? tap : 0) * 10;
    oval(ctx, x, 628 - lift, 48, 30, L.pattern === 'solid' ? L.fur : L.cream, L.rim || L.line, 6.5);
  });
  if (L.acc === 'bowtie') {
    path(ctx, '#e04f5f', L.line, 4, g => { g.moveTo(287, 512); g.lineTo(236, 488); g.lineTo(236, 536); g.closePath(); g.moveTo(287, 512); g.lineTo(338, 488); g.lineTo(338, 536); g.closePath(); });
    oval(ctx, 287, 512, 12, 12, '#b8323f', L.line, 3);
  } else if (L.acc === 'bell') {
    path(ctx, null, '#5f8f5a', 14, g => { g.moveTo(196, 498); g.quadraticCurveTo(287, 530, 378, 498); });
    oval(ctx, 287, 538, 20, 20, '#f2c14e', '#a87a1f', 4);
    path(ctx, null, '#a87a1f', 3, g => { g.moveTo(276, 540); g.lineTo(298, 540); });
  } else if (L.acc === 'scarf') {
    round(ctx, 170, 486, 234, 38, 19, '#d9475e', L.line, 4);
    for (let x = 196; x < 400; x += 36) round(ctx, x, 490, 14, 30, 4, '#fff2e6');
    path(ctx, '#d9475e', L.line, 4, g => { g.moveTo(360, 516); g.lineTo(392, 600); g.lineTo(356, 604); g.lineTo(334, 520); g.closePath(); });
  }
  ctx.restore();
}
// Drawn in the cat's local 574x758 space so rings follow the head.
function zoneLayer(ctx, app, p) {
  const live = ['ready', 'playing', 'paused', 'resuming', 'replay'].includes(p.mode);
  if (live) ZONES.forEach((z, i) => { ctx.save(); ctx.globalAlpha *= .34; oval(ctx, z.x * BW, z.y * BH, 44, 44, null, ZC[i], 6); ctx.restore(); });
  if (p.sing > .05 && p.singZone >= 0) {
    const z = ZONES[p.singZone], x = z.x * BW, y = z.y * BH, o = p.sing;
    ctx.save(); ctx.globalAlpha *= o;
    oval(ctx, x, y, 40 + (1 - o) * 44, 40 + (1 - o) * 44, null, ZC[p.singZone], 9);
    oval(ctx, x, y, 36, 36, ZC[p.singZone] + '66');
    noteGlyph(ctx, x + 44, y - 36 - (1 - o) * 40, 1.7, ZC[p.singZone]);
    ctx.restore();
  }
  if (p.mode === 'playing' || p.mode === 'paused' || p.mode === 'resuming') {
    const lead = p.chart.beat * 1.25, g = p.level.win.g;
    for (const n of p.chart.notes) {
      if (n.state !== 'pending' || !n.hint) continue;
      const left = n.ms - (p.elapsed - p.offset);
      if (left > lead || left < -g) continue;
      const z = ZONES[n.zone], x = z.x * BW, y = z.y * BH, t = clamp(left / lead);
      oval(ctx, x, y, 40, 40, null, '#fffaf2', 6);
      oval(ctx, x, y, 40 + t * 76, 40 + t * 76, null, ZC[n.zone], 7);
      if (Math.abs(left) < p.level.win.p) oval(ctx, x, y, 32, 32, ZC[n.zone]);
    }
  }
  for (const q of p.pops) {
    const z = ZONES[q.zone], x = z.x * BW, y = z.y * BH - 56 - q.t * 70;
    ctx.save(); ctx.globalAlpha *= clamp(1 - q.t / .8);
    const col = q.kind === 'perfect' ? RED : q.kind === 'good' ? '#c98a2b' : '#8a7a70';
    if (q.kind !== 'bad') heart(ctx, x - 52, y + 6, 1.2, ZC[q.zone], '#fffaf2', 2);
    round(ctx, x - 40, y - 26, 110, 52, 20, 'rgba(255,250,242,0.85)');
    text(ctx, app, q.text, x + 15, y, 40, col, 110, true);
    ctx.restore();
  }
}
function drawCat(ctx, app, p, rect, withZones = true) {
  const L = CATS[p.catIdx].look, sc = rect.w / BW;
  const bob = p.running ? Math.sin(p.beatInBar * Math.PI * 2) * 2.4 : 1;
  ctx.save(); ctx.translate(rect.x, rect.y); ctx.scale(sc, sc);
  body(ctx, L, p, bob);
  ctx.save();
  ctx.translate(287 + p.headX, 372 + p.headY);
  ctx.rotate(p.tilt);
  const sq = (p.impulse || 0) * .5;
  ctx.scale(1 + sq * .05, 1 - sq * .06);
  ctx.translate(-287, -372);
  head(ctx, L, p);
  if (withZones) zoneLayer(ctx, app, p);
  ctx.restore();
  ctx.restore();
}
const idle = (i, over = {}) => ({ catIdx: i, annoy: 0, time: 0, impulse: 0, combo: 0, shut: .04, sing: 0, singZone: -1, mode: 'idle', result: null, running: false, beatInBar: 0, headX: 0, headY: 0, tilt: 0, pops: [], ...over });
function miniHead(ctx, i, x, y, s, hidden) {
  if (hidden) {
    oval(ctx, x, y, s * .42, s * .38, '#5a4a66');
    path(ctx, '#5a4a66', null, 0, g => { g.moveTo(x - s * .4, y - s * .12); g.lineTo(x - s * .3, y - s * .5); g.lineTo(x - s * .1, y - s * .32); g.moveTo(x + s * .4, y - s * .12); g.lineTo(x + s * .3, y - s * .5); g.lineTo(x + s * .1, y - s * .32); });
    ctx.font = 'bold ' + Math.round(s * .4) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f2e6ff';
    ctx.fillText('?', x, y + 4);
    return;
  }
  const k = s / 560;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-287, -330);
  head(ctx, CATS[i].look, idle(i));
  ctx.restore();
}
// Used by the cover renderer: a whole cat at any size, optionally singing.
export function drawCatFigure(ctx, app, i, x, y, w, over = {}) {
  const p = idle(i, over);
  drawCat(ctx, app, p, { x: x - w / 2, y, w, h: w * ASPECT }, false);
}

// ---------------- play screen ----------------
function header(ctx, app, p, m) {
  const { box, cx, w } = m, L = p.level;
  const pad = m.detail && (p.mode === 'playing' || p.mode === 'resuming') ? 100 : 0;
  const title = L.kind === 'feed' ? '跟猫合唱 · 一句挑战' : L.kind === 'tutorial' ? '新手教学' : '《' + L.track.title + '》' + (L.hard ? ' 困难' : '');
  let sub;
  if (p.live) sub = '分数 ' + p.score + ' · 连击 ' + p.combo + ' · ' + Math.min(p.round + 1, p.chart.rounds) + '/' + p.chart.rounds + ' 句';
  else if (L.kind === 'feed') sub = '它先唱一句，你照着摸';
  else if (L.kind === 'tutorial') sub = '大约 20 秒，学会就开始第一首';
  else sub = p.cat.label + ' · ' + p.cat.breed + ' · 特点：' + p.cat.trait;
  text(ctx, app, title, cx, box.top + 30, 36, INK, w - pad * 2 - 10, true);
  text(ctx, app, sub, cx, box.top + 78, 28, SUB, w - pad * 2 - 10);
}
function strip(ctx, app, p, m) {
  const r = m.strip, x0 = r.x - r.w / 2, y0 = r.y - r.h / 2;
  round(ctx, x0, y0, r.w, r.h, 24, MILK, '#dfbea8', 2.5);
  const phase = p.mode === 'ready' ? 'ready' : p.phase, inner = r.w - 84, lx = x0 + 70;
  const R = p.mode === 'ready' ? 0 : p.round, mod = p.chart.mods[R];
  const tag = phase === 'answer' ? (MOD_TAG[mod] || '跟') : { call: '听', count: '备', tail: '收', ready: '示' }[phase] || '·';
  oval(ctx, x0 + 36, r.y, 26, 26, phase === 'answer' ? (mod ? '#7a5bc4' : RED) : phase === 'call' ? '#c97a2b' : '#b9a69a');
  text(ctx, app, tag, x0 + 36, r.y + 1, 30, '#ffffff', 44, true);
  const T = p.chart.bpb * p.chart.callBars;
  for (let b = 0; b < T; b++) {
    const bx = lx + inner * (b + .5) / T;
    path(ctx, null, b % p.chart.bpb === 0 ? '#e0c8b6' : '#efe2d6', b % p.chart.bpb === 0 ? 4 : 3, g => { g.moveTo(bx, r.y - 50); g.lineTo(bx, r.y - 4); });
  }
  const answer = phase === 'answer';
  const rows = answer ? p.chart.notes.filter(n => n.round === R) : p.chart.calls.filter(c => c.round === R);
  let prevX = -1e9, row = 0;
  rows.forEach(n => {
    const bx = lx + inner * (n.beat + .5) / T, z = n.zone;
    row = bx - prevX < 72 ? 1 - row : 0;
    prevX = bx;
    let fill = null, stroke = '#cbb8aa', label = '';
    if (!answer) {
      if (phase === 'ready' || phase === 'count' || phase === 'tail' || n.sung) { fill = ZC[z]; label = ZONES[z].name; }
    } else if (n.state === 'perfect' || n.state === 'good') { fill = ZC[z]; label = n.state === 'perfect' ? '完美' : '不错'; }
    else if (n.state === 'miss') { fill = '#d9d0c9'; label = '漏'; }
    else if (n.state === 'wrong') { fill = '#d9d0c9'; label = '错'; }
    else if (p.roundHint) { stroke = ZC[z]; label = ZONES[z].name; }
    else { stroke = '#b9a69a'; label = '?'; }
    oval(ctx, bx, r.y - 27, 18, 18, fill || '#fffaf2', fill ? null : stroke, 4);
    if (label) text(ctx, app, label, bx, r.y + 12 + row * 30, 28, fill ? BROWN : '#8a6a5b', 74, true);
  });
  if (p.live && (phase === 'call' || phase === 'answer')) {
    const px = lx + inner * (p.segBeat + .5) / T;
    if (px < lx + inner) path(ctx, null, answer ? RED : '#c97a2b', 5, g => { g.moveTo(px, r.y - 54); g.lineTo(px, r.y - 4); });
  }
}
function message(ctx, app, p, m) {
  const r = m.msg, L = p.level;
  let msg, color = BROWN, size = 30;
  if (p.mode === 'ready') {
    msg = L.kind === 'tutorial' ? '点猫开始教学' : '点猫开始 · 它先唱，你照着摸';
    round(ctx, r.x - r.w / 2, r.y - r.h / 2 + 5, r.w, r.h, 22, '#3b241d');
    round(ctx, r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, 22, '#633e32', '#3b241d', 3);
    text(ctx, app, msg, r.x, r.y, 32, '#fff9f0', r.w - 24, true);
    return;
  }
  const mod = p.mod;
  if (p.judgeTimer > 0) {
    msg = p.judgeText; size = 34;
    color = p.judgeKind === 'perfect' ? RED : p.judgeKind === 'good' ? '#b0782a' : p.judgeKind === 'bad' ? '#8a5a52' : BROWN;
  } else if (L.kind === 'tutorial' && (p.phase === 'call' || p.phase === 'answer')) {
    msg = L.captions[p.round][p.phase === 'call' ? 0 : 1];
  } else if (p.phase === 'count') msg = '准备……';
  else if (p.phase === 'call') {
    if (mod === 'rev') { msg = '这句要倒着跟，先记住顺序'; color = '#6a4bb0'; }
    else if (mod === 'mir') { msg = '这句要左右反着跟'; color = '#6a4bb0'; }
    else msg = p.roundHint ? '听：它唱到哪，哪里就亮' : '这句没提示，记住它唱了哪里';
  } else if (p.phase === 'answer') {
    if (mod === 'rev') { msg = '倒着摸：从最后一个开始'; color = '#6a4bb0'; }
    else if (mod === 'mir') { msg = '镜像：它唱左脸，你摸右脸'; color = '#6a4bb0'; }
    else msg = p.roundHint ? '轮到你：圈缩到最小时摸' : '轮到你：按刚才的顺序摸';
  } else msg = '收尾';
  round(ctx, r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, 22, MILK, '#dfbea8', 2.5);
  text(ctx, app, msg, r.x, r.y, size, color, r.w - 24, true);
}
// Combo milestones take over the hint bar, so the celebration never covers the strip or the zones.
function burst(ctx, app, p, m) {
  const t = 1 - p.burstTimer / 1.2, r = m.msg;
  ctx.save();
  ctx.globalAlpha *= clamp(p.burstTimer / .35);
  round(ctx, r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, 22, '#fff0ef', RED, 4);
  const s = 1 + (1 - smooth(clamp(t * 3))) * .35;
  ctx.translate(r.x, r.y); ctx.scale(s, s);
  text(ctx, app, p.burst + '！', 0, 0, 44, RED, r.w - 40, true);
  ctx.restore();
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1, k = (i >> 1) / 4, d = r.w * .22 + t * r.w * .3;
    sparkle(ctx, r.x + side * d, r.y + (k - .5) * r.h * 1.6 - t * 30, 14 * (1 - t), i % 3 ? '#ffd56b' : '#ff8fa8');
  }
}
function countdown(ctx, app, p, m) {
  const n = Math.max(1, Math.ceil(p.resumeLeft / .4)), f = (p.resumeLeft % .4) / .4;
  ctx.save(); ctx.globalAlpha *= .4 + .6 * f;
  oval(ctx, m.cx, m.cat.y + m.cat.h * .42, 90, 90, 'rgba(255,250,242,0.9)', BROWN, 4);
  text(ctx, app, String(n), m.cx, m.cat.y + m.cat.h * .42, 110, BROWN, 160, true);
  ctx.restore();
}
function resultCard(ctx, app, p, m) {
  const r = p.result, c = m.card, cx = m.cx, L = p.level;
  ctx.save(); ctx.globalAlpha *= smooth(p.age / .4);
  round(ctx, c.x, c.y + 6, c.w, c.h, 28, '#d8b29c');
  round(ctx, c.x, c.y, c.w, c.h, 28, MILK, '#dfbea8', 2.5);
  const rs = 1 + (1 - smooth(p.age / .5)) * .8;
  ctx.save(); ctx.translate(cx, c.y + c.h * .2); ctx.scale(rs, rs);
  text(ctx, app, RANK_NAMES[r.rank], 0, 0, Math.min(108, c.h * .3), RANK_COLORS[r.rank], 200, true);
  ctx.restore();
  if (L.kind === 'song') stars(ctx, cx, c.y + c.h * .39, r.stars, 18);
  const tags = [];
  if (r.ap) tags.push('全完美'); else if (r.fc) tags.push('全连击');
  if (r.newBest) tags.push('新纪录');
  if (r.gained > 0) tags.push('+' + r.gained + ' 星');
  if (tags.length) text(ctx, app, tags.join(' · '), cx, c.y + c.h * .51, 30, RED, c.w - 24, true);
  text(ctx, app, '分数 ' + r.score + ' · 准度 ' + Math.round(r.acc * 100) + '% · 连击 ' + r.maxCombo, cx, c.y + c.h * .63, 28, BROWN, c.w - 24, true);
  let note, quote = '';
  if (L.kind === 'feed') note = '完整版有 8 只猫、16 关，在详情页';
  else if (L.kind === 'tutorial') note = '学会了，开始第一首吧';
  else {
    note = r.opened || (r.pass ? (L.hard ? '困难通关' : p.cat.label + ' 已收服，困难已解锁') : '达到 B 就能过关');
    quote = p.cat.label + '：「' + (r.pass ? p.cat.win : p.cat.lose) + '」';
  }
  text(ctx, app, note, cx, c.y + c.h * .75, 28, r.opened ? '#6a4bb0' : SOFT, c.w - 24, Boolean(r.opened));
  if (quote) text(ctx, app, quote, cx, c.y + c.h * .88, 28, SOFT, c.w - 24);
  ctx.restore();
}

// ---------------- detail screens ----------------
function renderMap(ctx, app, p, m, buttons) {
  const { box, cx, w } = m;
  text(ctx, app, '选一只猫合奏', cx, box.top + 40, 40, INK, w - 220, true);
  star5(ctx, cx - 70, box.top + 92, 15, '#f2b33d', '#b9781f');
  text(ctx, app, p.totalStars + ' / ' + p.maxStars, cx + 10, box.top + 92, 30, INK, 200, true);
  const C = CHAPTERS[p.page], open = p.chapterOpen(p.page);
  const got = C.songs.reduce((n, i) => n + p.stars(SONGS[i].id + '-n') + p.stars(SONGS[i].id + '-h'), 0);
  text(ctx, app, '第 ' + (p.page + 1) + ' 章 · ' + C.title, cx, m.pageY - 18, 36, INK, w - 220, true);
  const darkRoom = ROOMS[p.page].kind === 'night' || ROOMS[p.page].kind === 'party';
  text(ctx, app, open ? '本章 ' + got + ' / ' + C.songs.length * 6 + ' 星' : '集齐 ' + C.stars + ' 颗星开启（已有 ' + p.totalStars + '）', cx, m.pageY + 24, 28, open ? SUB : darkRoom ? '#ffb4b4' : RED, w - 220, !open);
  C.songs.forEach((si, k) => {
    const c = m.cards[k], S = SONGS[si], cat = CATS[si];
    const L = songLevel(si, false), avail = p.unlocked(L) || p.owned(si), shown = p.revealed(si);
    round(ctx, c.x, c.y + 5, c.w, c.h, 26, 'rgba(0,0,0,0.15)');
    round(ctx, c.x, c.y, c.w, c.h, 26, avail ? MILK : '#f1e9e1', avail ? '#dfbea8' : '#d8cbbf', 2.5);
    miniHead(ctx, si, c.head.x, c.head.y, c.head.s, !shown);
    if (!avail && shown) lock(ctx, c.head.x + c.head.s * .34, c.head.y + c.head.s * .34, 1.6, '#9c8a7e');
    text(ctx, app, shown ? '《' + S.title + '》' : '神秘的派对主人', c.tx, c.y + 46, 36, avail ? BROWN : '#9c8a7e', c.tw, true);
    text(ctx, app, shown ? cat.label + ' · ' + S.genre + ' · ' + S.bpm + ' BPM' : '？？？', c.tx, c.y + 94, 28, SOFT, c.tw);
    text(ctx, app, shown ? '特点：' + cat.trait : p.lockReason(L), c.tx, c.y + 136, 28, avail ? '#b0563e' : '#9c8a7e', c.tw, true);
    if (shown) text(ctx, app, avail ? cat.intro : p.lockReason(L), c.tx, c.y + 178, 28, avail ? SOFT : '#9c8a7e', c.tw, !avail);
    if (avail && c.h > 300) {
      const rn = p.rec(S.id + '-n'), rh = p.rec(S.id + '-h');
      const line = rn.pass ? '最佳 ' + rn.best + ' · 普通 ' + RANK_NAMES[rn.rank] + (rh.rank >= 0 ? ' · 困难 ' + RANK_NAMES[rh.rank] : '') : (S.rounds.reduce((n, r) => n + r.answers.length, 0) + ' 个音 · 约 ' + Math.round(S.endMs / 1000) + ' 秒');
      text(ctx, app, line, c.tx, c.y + 220, 28, SOFT, c.tw);
    }
  });
  for (const b of buttons) drawButton(ctx, app, b);
  if (p.mapNoteTimer > 0) {
    ctx.save(); ctx.globalAlpha *= clamp(p.mapNoteTimer / .4);
    const r = m.tutBtn;
    round(ctx, r.x - r.w / 2, r.y - 132, r.w, 60, 22, '#fff0ef', RED, 3);
    text(ctx, app, p.mapNote, r.x, r.y - 102, 30, RED, r.w - 24, true);
    ctx.restore();
  }
}
function renderAlbum(ctx, app, p, m, buttons) {
  text(ctx, app, '猫咪图鉴', m.cx, m.box.top + 40, 40, INK, m.w - 40, true);
  text(ctx, app, '已收服 ' + p.ownedCount + ' / ' + CATS.length + ' · 星星 ' + p.totalStars + ' / ' + p.maxStars, m.cx, m.box.top + 92, 28, SUB, m.w - 40);
  CATS.forEach((cat, i) => {
    const c = m.cells[i], own = p.owned(i), shown = p.revealed(i);
    round(ctx, c.x, c.y, c.w, c.h, 22, own ? MILK : '#efe6dd', own ? '#dfbea8' : '#d8cbbf', 2.5);
    const s = Math.min(c.h * .44, 130);
    ctx.save(); if (!own) ctx.globalAlpha *= .45;
    miniHead(ctx, i, c.x + c.w / 2, c.y + 12 + s * .5, s, !shown);
    ctx.restore();
    const ty = c.y + 12 + s + 8;
    text(ctx, app, shown ? cat.label + ' · ' + cat.breed : '？？？', c.x + c.w / 2, ty + 14, 30, BROWN, c.w - 16, true);
    text(ctx, app, shown ? cat.trait : '隐藏的猫', c.x + c.w / 2, ty + 50, 28, '#b0563e', c.w - 16);
    const rn = p.rec(SONGS[i].id + '-n'), rh = p.rec(SONGS[i].id + '-h');
    const best = own ? '普通 ' + (rn.rank >= 0 ? RANK_NAMES[rn.rank] : '-') + ' · 困难 ' + (rh.rank >= 0 ? RANK_NAMES[rh.rank] : '-') : '未收服';
    if (ty + 84 < c.y + c.h - 4) text(ctx, app, best, c.x + c.w / 2, ty + 86, 28, SOFT, c.w - 16);
  });
  for (const b of buttons) drawButton(ctx, app, b);
}
function renderSettings(ctx, app, p, m, buttons) {
  text(ctx, app, '设置', m.cx, m.box.top + 40, 40, INK, m.w - 40, true);
  const labels = ['音乐音量', '音效音量', '震动反馈', '延迟校准'];
  m.rows.forEach((r, i) => {
    round(ctx, m.box.left + 4, r.y - 52, m.w - 8, 104, 22, MILK, '#e6d0c0', 2);
    text(ctx, app, labels[i], r.labelX, i === 3 ? r.y - 16 : r.y, 32, BROWN, m.w - r.ctl.w - 50, true, 'left');
    if (i === 3) text(ctx, app, '当前 ' + (p.offset >= 0 ? '+' : '') + Math.round(p.offset) + ' 毫秒', r.labelX, r.y + 22, 28, SOFT, m.w - r.ctl.w - 50, false, 'left');
  });
  text(ctx, app, '校准：跟着节拍器点 ' + CALIB_SAMPLES + ' 下，自动对齐判定线', m.cx, m.rows[3].y + 96, 28, SUB, m.w - 24);
  for (const b of buttons) drawButton(ctx, app, b);
}
function renderCalib(ctx, app, p, m, buttons) {
  const c = p.calib, C = m.calib;
  text(ctx, app, '延迟校准', m.cx, m.box.top + 40, 40, INK, m.w - 40, true);
  let msg = '';
  if (c && c.result === 'fail') msg = '没收到足够的点击，再试一次';
  else if (c && c.result !== null) msg = '判定线已调整为 ' + (c.result >= 0 ? '+' : '') + c.result + ' 毫秒';
  else if (c) msg = p.elapsed < c.beat * 4 ? '先听 4 拍……' : '听到「哒」就点一下屏幕';
  text(ctx, app, msg, m.cx, m.box.top + 110, 32, c?.result === 'fail' ? RED : INK, m.w - 24, true);
  const pulse = c && c.result === null ? Math.max(0, 1 - (p.elapsed / c.beat % 1) * 3) : 0;
  const hit = c ? clamp(1 - (p.time - c.flash) / .25) : 0;
  oval(ctx, C.x, C.y, C.r * (1 + pulse * .12), C.r * (1 + pulse * .12), hit > 0 ? '#ffd9c9' : MILK, '#c97a2b', 6 + pulse * 6);
  noteGlyph(ctx, C.x - 8, C.y - 4, 3, '#c97a2b');
  if (c && c.result === null) text(ctx, app, '已记录 ' + c.errs.length + ' / ' + CALIB_SAMPLES, m.cx, C.y + C.r + 50, 30, INK, m.w - 24, true);
  for (const b of buttons) drawButton(ctx, app, b);
}
function renderPause(ctx, app, p, m, buttons) {
  ctx.save(); ctx.globalAlpha *= .3; drawCat(ctx, app, p, m.cat); ctx.restore();
  text(ctx, app, '已暂停', m.cx, m.box.top + 40, 40, INK, m.w - 40, true);
  text(ctx, app, p.level.kind === 'song' ? '《' + p.level.track.title + '》' + (p.level.hard ? ' 困难' : '') : '新手教学', m.cx, m.box.top + 92, 28, SUB, m.w - 40);
  for (const b of buttons) drawButton(ctx, app, b);
}

export function roomFor(p) {
  if (p.mode === 'map') return p.page;
  if (p.mode === 'album' || p.mode === 'settings' || p.mode === 'calib') return 0;
  return p.level.kind === 'song' ? chapterOf(p.level.song) : 0;
}
export function renderGame(ctx, app, p, m) {
  backdrop(ctx, app, roomFor(p), p);
  if (!m) return;
  const buttons = buttonsFor(p, m);
  if (p.mode === 'map') return renderMap(ctx, app, p, m, buttons);
  if (p.mode === 'album') return renderAlbum(ctx, app, p, m, buttons);
  if (p.mode === 'settings') return renderSettings(ctx, app, p, m, buttons);
  if (p.mode === 'calib') return renderCalib(ctx, app, p, m, buttons);
  if (p.mode === 'paused') return renderPause(ctx, app, p, m, buttons);
  header(ctx, app, p, m);
  ctx.save(); ctx.globalAlpha *= .7 + .3 * smooth((p.entered + .06) / .28);
  drawCat(ctx, app, p, m.cat); ctx.restore();
  if (p.mode === 'result') resultCard(ctx, app, p, m);
  else if (p.mode === 'replay') {
    const r = m.btn.wide;
    round(ctx, r.x - r.w / 2, r.y - 38, r.w, 76, 38, '#633e32', '#3b241d', 3);
    text(ctx, app, '回放中 · 点任意处停止', r.x, r.y, 32, '#fff9f0', r.w - 24, true);
  } else {
    strip(ctx, app, p, m);
    if (p.burstTimer > 0 && p.mode === 'playing') burst(ctx, app, p, m);
    else message(ctx, app, p, m);
    if (p.mode === 'resuming') countdown(ctx, app, p, m);
  }
  for (const b of buttons) if (b.id !== 'stop') drawButton(ctx, app, b);
}
