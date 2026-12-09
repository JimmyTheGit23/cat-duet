// Game core for 摸摸猫咪头. The cat sings a phrase, the player answers it by touching the
// same zones on the same beats. Some cats twist the answer: reversed order (栗子) or
// mirrored left/right (煤球). Feed runs one short challenge; the detail page holds the
// full game: tutorial, four chapters, two difficulties per song, album and settings.
import { CHAPTERS, SONGS, FEED, TUTORIAL, METRO } from './songs.js';
import { CATS } from './cats.js';

export { CATS, CHAPTERS, SONGS };
export const ZONES = [
  { id: 'crown',  name: '脑门', x: .50,  y: .27, lx: 0,   ly: -.65 },
  { id: 'cheekL', name: '左脸', x: .205, y: .52, lx: -.9, ly: .1 },
  { id: 'cheekR', name: '右脸', x: .795, y: .52, lx: .9,  ly: .1 },
  { id: 'chin',   name: '下巴', x: .50,  y: .63, lx: 0,   ly: .75 },
];
export const WINDOWS = { easy: { p: 130, g: 280 }, normal: { p: 110, g: 230 }, hard: { p: 80, g: 170 } };
export const NEAR_MS = 480;
export const MILESTONES = [8, 16, 24, 32, 40, 48];
export const RANK_NAMES = ['D', 'C', 'B', 'A', 'S'];
export const PASS_RANK = 2;
export const VOLUME_STEPS = [0, .35, .7, 1];
export const VOLUME_NAMES = ['关', '低', '中', '高'];
export const CALIB_SAMPLES = 8;
export const MOD_TAG = { rev: '倒', mir: '镜' };
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const smooth = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const approach = (a, b, dt, rate) => a + (b - a) * (1 - Math.exp(-dt * rate));

export function rankOf(acc) { return acc >= .95 ? 4 : acc >= .85 ? 3 : acc >= .70 ? 2 : acc >= .50 ? 1 : 0; }

// Nearest zone by on-screen distance: every touch on the face maps to a zone.
export function pickZone(x, y) {
  let best = 0, bd = Infinity;
  ZONES.forEach((z, i) => {
    const dx = (x - z.x) * 574, dy = (y - z.y) * 758, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}

export const chapterOf = (song) => CHAPTERS.findIndex(c => c.songs.includes(song));
export const LEVELS = SONGS.flatMap((track, i) => [
  { id: track.id + '-n', kind: 'song', song: i, cat: i, hard: false, track, win: track.easy ? WINDOWS.easy : WINDOWS.normal, diff: '普通' },
  { id: track.id + '-h', kind: 'song', song: i, cat: i, hard: true, track, win: WINDOWS.hard, diff: '困难' },
]);
export const FEED_LEVEL = { id: 'feed', kind: 'feed', song: 0, cat: 0, hard: false, track: FEED, win: WINDOWS.easy, diff: '' };
export const TUTORIAL_LEVEL = {
  id: 'tut', kind: 'tutorial', song: 0, cat: 0, hard: false, track: TUTORIAL, win: WINDOWS.easy, diff: '',
  captions: [
    ['先听：猫唱到哪，哪里就亮', '轮到你：圈缩到最小时摸脑门'],
    ['这次唱了两个地方', '照着顺序：先左脸，再右脸'],
    ['四个地方连着唱', '记住顺序，跟着拍子摸完'],
  ],
};
export const findLevel = (id) => LEVELS.find(l => l.id === id) || (id === 'tut' ? TUTORIAL_LEVEL : id === 'feed' ? FEED_LEVEL : null);
export const songLevel = (i, hard) => findLevel(SONGS[i].id + (hard ? '-h' : '-n'));

export function buildChart(track, hard) {
  const hint = hard ? 0 : track.hint;
  const calls = [], notes = [];
  let id = 0;
  track.rounds.forEach((R, r) => {
    for (const [b, z, ms] of R.calls) calls.push({ ms, zone: z, round: r, beat: b, sung: false });
    for (const [b, z, ms] of R.answers) notes.push({ id: id++, ms, zone: z, round: r, beat: b, hint: r < hint, state: 'pending', tapMs: null, played: false, sampled: false });
  });
  return {
    calls, notes, beat: track.beatMs, bar: track.barMs, seg: track.segMs, bpb: track.bpb, callBars: track.callBars,
    rounds: track.rounds.length, mods: track.rounds.map(R => R.mod || ''), endMs: track.endMs,
  };
}

export function createGame(onSave) {
  const g = {
    scene: 'feed', mode: 'ready', now: () => performance.now(),
    level: FEED_LEVEL, chart: buildChart(FEED, false),
    t0: 0, elapsed: 0, pausedAt: null, resumeLeft: 0, offset: 0, errs: [], lastSeg: -99,
    progress: { levels: {}, tut: false, feedBest: 0 },
    set: { music: 3, sfx: 3, vib: true },
    page: 0, calib: null, mapNote: '', mapNoteTimer: 0,
    time: 0, age: 0, entered: 0,
    combo: 0, maxCombo: 0, perfect: 0, good: 0, missed: 0, wrong: 0, score: 0,
    result: null, events: [], pops: [],
    singZone: -1, singAt: -9, sing: 0, impulse: 0, annoy: 0, side: 0,
    shake: 0, burst: '', burstTimer: 0, jump: 0,
    headX: 0, headY: 0, tilt: 0, shut: 0, blinkAt: 3,
    judgeText: '', judgeKind: 'normal', judgeTimer: 0,

    get catIdx() { return this.level.cat; },
    get cat() { return CATS[this.level.cat]; },
    get track() { return this.level.track; },
    get running() { return this.mode === 'playing' || this.mode === 'replay'; },
    get clocked() { return this.running || this.mode === 'calib'; },
    get live() { return this.running || this.mode === 'paused' || this.mode === 'resuming'; },
    get segIndex() { return Math.floor((this.elapsed - this.chart.bar) / this.chart.seg); },
    get phase() {
      if (!this.live) return 'idle';
      if (this.elapsed < this.chart.bar) return 'count';
      const s = this.segIndex;
      if (s >= 2 * this.chart.rounds) return 'tail';
      return s % 2 === 0 ? 'call' : 'answer';
    },
    get round() { return clamp(Math.floor(this.segIndex / 2), 0, this.chart.rounds - 1); },
    get mod() { return this.chart.mods[this.round] || ''; },
    get segBeat() { const s = this.chart.seg, x = this.elapsed - this.chart.bar; return (((x % s) + s) % s) / this.chart.beat; },
    get beatLen() { return this.mode === 'calib' && this.calib ? this.calib.beat : this.chart.beat; },
    get barBeats() { return this.mode === 'calib' ? 4 : this.chart.bpb; },
    get beatInBar() { const b = this.beatLen * this.barBeats; return (((this.elapsed % b) + b) % b) / this.beatLen; },
    get accuracy() { const n = this.chart.notes.length; return n ? (this.perfect + this.good * .6) / n : 0; },
    get roundHint() { return !this.level.hard && this.round < this.track.hint; },

    emit(type, data = {}) { this.events.push({ type, ...data }); },
    save() { onSave?.(); },
    pop(zone, text, kind) { this.pops.push({ zone, text, kind, t: 0 }); if (this.pops.length > 10) this.pops.shift(); },
    judge(text, kind) { this.judgeText = text; this.judgeKind = kind; this.judgeTimer = .9; },
    note(text) { this.mapNote = text; this.mapNoteTimer = 2.6; },

    // ---------- progress ----------
    rec(id) { return this.progress.levels[id] || { best: 0, rank: -1, fc: false, ap: false, pass: false }; },
    stars(id) { const r = this.rec(id); return (r.pass ? 1 : 0) + (r.fc ? 1 : 0) + (r.rank >= 4 ? 1 : 0); },
    get totalStars() { return LEVELS.reduce((n, l) => n + this.stars(l.id), 0); },
    get maxStars() { return LEVELS.length * 3; },
    owned(i) { return this.rec(SONGS[i].id + '-n').pass; },
    get ownedCount() { return SONGS.reduce((n, _, i) => n + (this.owned(i) ? 1 : 0), 0); },
    chapterOpen(c) { return this.totalStars >= CHAPTERS[c].stars; },
    // Why a level is closed, or '' when it is playable.
    lockReason(level) {
      if (!level || level.kind !== 'song') return '';
      const i = level.song, S = SONGS[i];
      if (level.hard) return this.owned(i) ? '' : '先通过普通难度';
      const c = chapterOf(i);
      if (!this.chapterOpen(c)) return '集齐 ' + CHAPTERS[c].stars + ' 颗星开启本章';
      if (i > 0 && !this.owned(i - 1)) return '先通过上一首';
      if (S.hidden && this.totalStars < S.gate) return '集齐 ' + S.gate + ' 颗星唤出隐藏猫';
      return '';
    },
    unlocked(level) { return this.lockReason(level) === ''; },
    revealed(i) { return !SONGS[i].hidden || this.unlocked(songLevel(i, false)) || this.owned(i); },
    nextLevel() {
      if (this.level.kind === 'tutorial') return songLevel(0, false);
      if (this.level.kind !== 'song' || this.level.song + 1 >= SONGS.length) return null;
      const n = songLevel(this.level.song + 1, this.level.hard);
      return this.unlocked(n) ? n : null;
    },
    latestPage() {
      let p = 0;
      SONGS.forEach((_, i) => { if (this.unlocked(songLevel(i, false))) p = chapterOf(i); });
      return p;
    },

    // ---------- scene / level flow ----------
    enterScene(name) {
      if (this.clocked || this.mode === 'paused' || this.mode === 'resuming') this.emit('stopTrack');
      this.scene = name;
      if (name === 'feed') { this.setLevel(FEED_LEVEL); this.mode = 'ready'; }
      else if (!this.progress.tut) { this.setLevel(TUTORIAL_LEVEL); this.mode = 'ready'; }
      else { this.mode = 'map'; this.page = this.latestPage(); this.age = 0; }
    },
    setLevel(level) {
      this.level = level;
      this.chart = buildChart(level.track, level.hard);
      this.t0 = 0; this.elapsed = 0; this.pausedAt = null; this.errs = []; this.lastSeg = -99;
      this.age = 0; this.entered = 0;
      this.combo = 0; this.maxCombo = 0; this.perfect = 0; this.good = 0; this.missed = 0; this.wrong = 0; this.score = 0;
      this.result = null; this.pops = [];
      this.singZone = -1; this.singAt = -9; this.sing = 0; this.impulse = 0; this.annoy = 0; this.side = 0;
      this.shake = 0; this.burst = ''; this.burstTimer = 0; this.jump = 0; this.judgeTimer = 0;
    },
    start() {
      if (this.mode !== 'ready') return false;
      this.mode = 'playing';
      this.t0 = this.now();
      this.elapsed = 0;
      this.lastSeg = -99;
      this.emit('track', { src: this.track.src });
      return true;
    },
    play(id) {
      const level = findLevel(id);
      if (!level) return false;
      const why = this.lockReason(level);
      if (why) { this.note(why); return false; }
      this.setLevel(level);
      this.mode = 'ready';
      return this.start();
    },
    playTutorial() { this.setLevel(TUTORIAL_LEVEL); this.mode = 'ready'; return this.start(); },
    retry() { const l = this.level; this.emit('stopTrack'); this.setLevel(l); this.mode = 'ready'; return this.start(); },
    next() { const n = this.nextLevel(); if (!n) { this.toMap(); return false; } return this.play(n.id); },
    toMap() {
      this.emit('stopTrack');
      if (this.scene === 'feed') { this.setLevel(FEED_LEVEL); this.mode = 'ready'; return; }
      if (this.level.kind === 'song') this.page = chapterOf(this.level.song);
      this.mode = 'map'; this.age = 0;
    },
    turnPage(d) {
      const p = clamp(this.page + d, 0, CHAPTERS.length - 1);
      if (p === this.page) return false;
      this.page = p; this.age = 0;
      return true;
    },
    openAlbum() { if (this.mode === 'map') { this.mode = 'album'; this.age = 0; } },
    closeAlbum() { if (this.mode === 'album') { this.mode = 'map'; this.age = 0; } },

    clockNow() { return this.clocked && this.pausedAt === null ? this.now() - this.t0 : this.elapsed; },

    // Judged at the moment of the touch. at = clock time captured on pointerdown, so a
    // Feed tap that is confirmed on release still counts from the press.
    hit(zone, x, at) {
      this.side = clamp((x - .5) * 3.4, -1, 1);
      this.impulse = 1;
      if (this.mode !== 'playing') return null;
      if (at === undefined) { this.elapsed = this.now() - this.t0; at = this.elapsed; }
      const W = this.level.win, t = at - this.offset;
      let near = null, d = Infinity, same = null, ds = Infinity;
      for (const n of this.chart.notes) {
        if (n.state !== 'pending') continue;
        const dd = Math.abs(n.ms - t);
        if (dd < d) { d = dd; near = n; }
        if (n.zone === zone && dd < ds) { ds = dd; same = n; }
      }
      if (same && ds <= W.g) { near = same; d = ds; }
      if (!near || d > W.g) {
        // Right zone just outside the window still teaches the offset about device latency.
        const s = this.chart.notes.find(q => !q.sampled && (q.state === 'pending' || q.state === 'miss') && q.zone === zone && Math.abs(q.ms - t) <= NEAR_MS);
        if (s) {
          s.sampled = true;
          const err = t - s.ms;
          this.errs.push(err);
          this.judge(err < 0 ? '早了一点' : '晚了一点', 'normal');
          return { kind: 'near', err };
        }
        if (this.phase === 'call' || this.phase === 'count') { this.judge('先听猫唱完这一句', 'normal'); return { kind: 'early' }; }
        this.judge('不在拍上', 'normal');
        return { kind: 'empty' };
      }
      if (near.zone !== zone) {
        near.state = 'wrong';           // spent: mashing cannot fish for hits
        this.wrong++;
        this.combo = 0;
        this.annoy = clamp(this.annoy + .35);
        const m = this.chart.mods[near.round];
        this.judge(m === 'rev' ? '要倒着摸' : m === 'mir' ? '左右反过来' : '摸错地方', 'bad');
        this.pop(zone, '错位', 'bad');
        this.emit('miss');
        return { kind: 'wrong' };
      }
      const kind = d <= W.p ? 'perfect' : 'good';
      const err = t - near.ms;
      near.state = kind;
      near.tapMs = at;
      this.errs.push(err);
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      if (kind === 'perfect') this.perfect++; else this.good++;
      this.score += (kind === 'perfect' ? 100 : 60) + Math.min(this.combo, 30) * 2;
      this.annoy = Math.max(0, this.annoy - .2);
      this.judge(kind === 'perfect' ? '完美' : err < 0 ? '不错 · 稍早' : '不错 · 稍晚', kind);
      this.pop(zone, kind === 'perfect' ? '完美' : '不错', kind);
      this.emit('tone', { key: this.track.key, zone, strength: kind === 'perfect' ? 1 : .7 });
      this.emit('vibrate');
      if (MILESTONES.includes(this.combo)) {
        this.burst = '连击 ' + this.combo;
        this.burstTimer = 1.2;
        this.shake = .35;
        this.jump = 1;
        this.emit('fanfare', { key: this.track.key });
      }
      return { kind, zone };
    },

    // Shift the judgement line toward the player's systematic timing bias. Runs after each answer.
    calibrate() {
      if (this.errs.length >= 2) {
        const mean = this.errs.reduce((a, b) => a + b, 0) / this.errs.length;
        this.offset = clamp(this.offset + clamp(mean, -160, 160) * .7, -120, 320);
      }
      this.errs = [];
    },

    finish() {
      const L = this.level, acc = this.accuracy, rank = rankOf(acc);
      const pass = L.kind === 'tutorial' ? true : rank >= PASS_RANK;
      const fc = this.missed === 0 && this.wrong === 0, ap = fc && this.good === 0;
      const starsBefore = this.totalStars;
      const result = { rank, acc, score: this.score, maxCombo: this.maxCombo, pass, fc, ap, newBest: false, stars: 0, gained: 0, opened: '' };
      if (L.kind === 'song') {
        const old = this.rec(L.id), before = this.stars(L.id);
        result.newBest = this.score > old.best;
        this.progress.levels[L.id] = { best: Math.max(old.best, this.score), rank: Math.max(old.rank, rank), fc: old.fc || fc, ap: old.ap || ap, pass: old.pass || pass };
        result.stars = this.stars(L.id);
        result.gained = result.stars - before;
        CHAPTERS.forEach((c, k) => { if (starsBefore < c.stars && this.totalStars >= c.stars) result.opened = '第 ' + (k + 1) + ' 章「' + c.title + '」开启'; });
        SONGS.forEach(S => { if (S.hidden && starsBefore < S.gate && this.totalStars >= S.gate) result.opened = '隐藏的猫出现了'; });
      } else if (L.kind === 'tutorial') {
        this.progress.tut = true;
      } else {
        result.newBest = this.score > this.progress.feedBest;
        this.progress.feedBest = Math.max(this.progress.feedBest, this.score);
      }
      this.result = result;
      this.mode = 'result';
      this.age = 0;
      if (pass) this.emit('fanfare', { key: this.track.key });
      this.save();
    },

    replay() {
      if (this.mode !== 'result') return false;
      this.mode = 'replay';
      this.t0 = this.now();
      this.elapsed = 0;
      for (const n of this.chart.notes) n.played = false;
      for (const c of this.chart.calls) c.sung = false;
      this.emit('track', { src: this.track.src });
      return true;
    },
    stopReplay() {
      if (this.mode !== 'replay') return false;
      this.mode = 'result';
      this.age = 1;
      this.emit('stopTrack');
      return true;
    },

    // ---------- pause ----------
    pause() {
      if (this.mode !== 'playing') return false;
      this.pausedAt = this.now();
      this.elapsed = this.pausedAt - this.t0;
      this.mode = 'paused';
      this.emit('pauseTrack');
      return true;
    },
    resume() {
      if (this.mode !== 'paused') return false;
      this.mode = 'resuming';
      this.resumeLeft = 1.2;
      return true;
    },
    // App hidden or audio interrupted: the detail page pauses, the short Feed challenge resets.
    systemHide() {
      if (this.mode === 'playing') {
        if (this.scene === 'detail') this.pause();
        else { this.emit('stopTrack'); this.setLevel(FEED_LEVEL); this.mode = 'ready'; }
      } else if (this.mode === 'resuming') this.mode = 'paused';
      else if (this.mode === 'replay') this.stopReplay();
      else if (this.mode === 'calib') { this.emit('stopTrack'); this.calib = null; this.mode = 'settings'; }
    },

    // ---------- settings ----------
    openSettings() { if (this.mode === 'map') { this.mode = 'settings'; this.age = 0; } },
    closeSettings() { if (this.mode === 'settings') { this.mode = 'map'; this.age = 0; } },
    cycle(kind) { this.set[kind] = (this.set[kind] + VOLUME_STEPS.length - 1) % VOLUME_STEPS.length; this.emit('volume'); this.save(); },
    toggleVib() { this.set.vib = !this.set.vib; if (this.set.vib) this.emit('vibrate'); this.save(); },
    startCalib() {
      this.mode = 'calib';
      this.calib = { beat: 60000 / METRO.bpm, beats: METRO.beats, errs: [], result: null, flash: -9 };
      this.t0 = this.now(); this.elapsed = 0; this.pausedAt = null;
      this.emit('track', { src: METRO.src });
    },
    calibTap(at) {
      const c = this.calib;
      if (this.mode !== 'calib' || !c || c.result !== null) return;
      if (at === undefined) at = this.now() - this.t0;
      c.flash = this.time;
      const idx = Math.round(at / c.beat);
      if (idx < 4 || idx >= c.beats) return;
      const err = at - idx * c.beat;
      if (Math.abs(err) > c.beat * .45) return;
      c.errs.push(err);
      if (c.errs.length >= CALIB_SAMPLES) this.finishCalib();
    },
    finishCalib() {
      const c = this.calib;
      if (c.errs.length < 4) { c.result = 'fail'; this.emit('stopTrack'); return; }
      const s = [...c.errs].sort((a, b) => a - b), mid = s.length >> 1;
      this.offset = clamp(Math.round(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2), -120, 320);
      c.result = this.offset;
      this.emit('stopTrack');
      this.save();
    },
    closeCalib() { if (this.mode === 'calib') { this.emit('stopTrack'); this.calib = null; this.mode = 'settings'; this.age = 0; } },

    // The audible track is the master clock: nudge the game clock toward its position.
    syncAudio(ms) {
      if (!this.clocked || this.pausedAt !== null || !(ms > 0)) return;
      const drift = ms - (this.now() - this.t0);
      if (Math.abs(drift) > 25 && Math.abs(drift) < 1500) this.t0 -= drift * .3;
    },

    // ---------- save ----------
    snapshot() {
      return { v: 6, levels: this.progress.levels, tut: this.progress.tut, feedBest: this.progress.feedBest, set: { ...this.set }, offset: Math.round(this.offset) };
    },
    restoreProgress(r) {
      if (!r) return;
      const merge = (id, x) => {
        if (!findLevel(id) || !x || typeof x !== 'object') return;
        const o = this.rec(id);
        const best = Number.isInteger(x.best) && x.best >= 0 && x.best <= 999999 ? x.best : 0;
        const rank = Number.isInteger(x.rank) && x.rank >= -1 && x.rank <= 4 ? x.rank : -1;
        this.progress.levels[id] = { best: Math.max(o.best, best), rank: Math.max(o.rank, rank), fc: o.fc || x.fc === true, ap: o.ap || x.ap === true, pass: o.pass || x.pass === true };
      };
      // Earlier builds indexed songs 0/1/2 = 橘子/团子/栗子.
      const OLD = ['ginger', 'patch', 'tabby'];
      if (r.v === 4) {
        for (let i = 0; i < 3; i++) merge(OLD[i] + '-n', { best: r.best?.[i], rank: r.rank?.[i], fc: r.fc?.[i], ap: r.ap?.[i], pass: Boolean((r.owned | 0) & (1 << i)) });
        if (r.owned) this.progress.tut = true;
      } else if (r.v === 5 || r.v === 6) {
        if (r.levels && typeof r.levels === 'object') for (const [id, x] of Object.entries(r.levels)) {
          const m = r.v === 5 && /^s([0-2])([nh])$/.exec(id);
          merge(m ? OLD[+m[1]] + '-' + m[2] : id, x);
        }
        if (r.tut === true) this.progress.tut = true;
        if (Number.isInteger(r.feedBest) && r.feedBest >= 0 && r.feedBest <= 999999) this.progress.feedBest = Math.max(this.progress.feedBest, r.feedBest);
        for (const k of ['music', 'sfx']) if (Number.isInteger(r.set?.[k]) && r.set[k] >= 0 && r.set[k] < VOLUME_STEPS.length) this.set[k] = r.set[k];
        if (typeof r.set?.vib === 'boolean') this.set.vib = r.set.vib;
      } else return;
      if (Number.isFinite(r.offset) && r.offset >= -120 && r.offset <= 320) this.offset = r.offset;
      if (this.scene === 'detail' && this.mode === 'ready' && this.level.kind === 'tutorial' && this.progress.tut) { this.mode = 'map'; this.page = this.latestPage(); this.age = 0; }
      this.emit('volume');
    },

    // ---------- frame ----------
    tick(dt) {
      this.time += dt; this.age += dt; this.entered += dt;
      this.impulse = Math.max(0, this.impulse - dt * 2.7);
      this.annoy = Math.max(0, this.annoy - dt * .25);
      this.shake = Math.max(0, this.shake - dt);
      this.jump = Math.max(0, this.jump - dt * 2.4);
      if (this.burstTimer > 0) this.burstTimer = Math.max(0, this.burstTimer - dt);
      if (this.judgeTimer > 0) this.judgeTimer = Math.max(0, this.judgeTimer - dt);
      if (this.mapNoteTimer > 0) this.mapNoteTimer = Math.max(0, this.mapNoteTimer - dt);
      for (const q of this.pops) q.t += dt;
      this.pops = this.pops.filter(q => q.t < .8);
      const c = this.chart;

      if (this.clocked && this.pausedAt === null) this.elapsed = this.now() - this.t0;

      if (this.mode === 'resuming') {
        this.resumeLeft -= dt;
        if (this.resumeLeft <= 0) {
          this.t0 += this.now() - this.pausedAt;
          this.pausedAt = null;
          this.mode = 'playing';
          this.emit('resumeTrack');
        }
      }

      if (this.mode === 'ready') {
        // Silent attract loop: the cat mouths the first phrase so the rule reads at a glance.
        const first = c.calls.filter(q => q.round === 0), loop = 2 * c.seg;
        const t = (this.time * 1000) % loop + c.bar;
        this.singZone = -1;
        for (const call of first) if (t >= call.ms && t < call.ms + c.beat * .75) { this.singZone = call.zone; this.singAt = this.time - (t - call.ms) / 1000; }
      }
      if (this.running) {
        for (const call of c.calls) if (!call.sung && this.elapsed >= call.ms) { call.sung = true; this.singZone = call.zone; this.singAt = this.time; }
      }

      if (this.mode === 'playing') {
        const s = this.segIndex;
        if (s !== this.lastSeg) {
          if (this.lastSeg >= 0 && this.lastSeg % 2 === 1) this.calibrate();
          this.lastSeg = s;
        }
        const G = this.level.win.g;
        for (const n of c.notes) {
          if (n.state === 'pending' && this.elapsed - this.offset > n.ms + G) {
            n.state = 'miss';
            this.missed++;
            this.combo = 0;
            this.annoy = clamp(this.annoy + .25);
            this.judge('漏了一拍', 'bad');
            this.pop(n.zone, '漏', 'bad');
          }
        }
        if (this.elapsed >= c.endMs) this.finish();
      } else if (this.mode === 'replay') {
        for (const n of c.notes) {
          if (!n.played && n.tapMs !== null && this.elapsed >= n.tapMs) {
            n.played = true;
            this.impulse = 1;
            this.side = ZONES[n.zone].lx * .5;
            this.pop(n.zone, n.state === 'perfect' ? '完美' : '不错', n.state);
            this.emit('tone', { key: this.track.key, zone: n.zone, strength: n.state === 'perfect' ? 1 : .7 });
          }
        }
        if (this.elapsed >= c.endMs + c.bar) { this.mode = 'result'; this.age = 1; this.emit('stopTrack'); }
      } else if (this.mode === 'calib' && this.calib && this.calib.result === null) {
        if (this.elapsed > (this.calib.beats + .5) * this.calib.beat) this.finishCalib();
      }

      // Personality: each cat moves to its own groove.
      const mv = this.cat.move;
      this.sing = clamp(1 - (this.time - this.singAt) / (c.beat * .75 / 1000));
      const sz = this.sing > .05 && this.singZone >= 0 ? ZONES[this.singZone] : null;
      const bip = this.beatInBar, beatPulse = Math.max(0, 1 - (bip % 1) * 3.5);
      let bob = this.running ? Math.sin(bip / this.barBeats * Math.PI * 2 * (this.barBeats / 2)) * 3 * mv.bob : Math.sin(this.time * 2.2) * 1.5;
      if (mv.bounce && this.running) bob -= beatPulse * 9 * mv.bounce;
      if (mv.float) bob += Math.sin(this.time * 1.3) * 5;
      let sway = mv.sway && this.running ? Math.sin(bip / this.barBeats * Math.PI * 2) * 22 : 0;
      const aloof = mv.aloof && !sz && this.mode !== 'result' ? Math.sin(this.time * .6) * 10 : 0;
      this.headX = approach(this.headX, (sz ? sz.lx * 18 : this.side * 14 * this.impulse) + sway + aloof, dt, 10);
      this.headY = approach(this.headY, bob - this.jump * 34 - (sz ? 4 : 0), dt, 12);
      this.tilt = approach(this.tilt, (sz ? sz.lx * .07 : this.side * .05 * this.impulse) * mv.tilt + sway * .004 + aloof * .006, dt, 9);
      const blinkT = (this.time - this.blinkAt) / .24;
      const blink = blinkT >= 0 && blinkT < 1 ? Math.sin(blinkT * Math.PI) ** 2 : 0;
      if (this.time > this.blinkAt + .3) this.blinkAt = this.time + 2.8 + Math.random() * 1.6;
      const happy = this.mode === 'result' && this.result?.pass ? .95 : clamp(this.combo / 14) * .6;
      this.shut = approach(this.shut, clamp(Math.max(blink, sz ? 0 : happy)), dt, 14);
    },
  };
  return g;
}
