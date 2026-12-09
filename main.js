/// <reference path="./.dy/dy.d.ts" />
// 双场景共用画布、触摸进度和图鉴；Feed 首屏就绪后预加载详情分包。
//   - 生命周期只用 dy.onLifecycleChange：注册时同步拿到当前场景，之后切页、切后台、回前台都走它；还没收到场景（null）时按 Feed 处理
//   - 布局按 dy.getSafeArea() 的快照：在 safeArea 里、避开 avoidAreas；dy.onSafeAreaChange 到了就重排。没有快照时用保守留边
//   - 同步初始化时先拿 dy.deferFeedReady() 的 ready，首个场景画出来、点按接好后调用它，标记 SDK 首屏就绪
//   - 此模板使用宿主的详情跳转按钮，布局为它留出位置
// 通过全局 dy 使用已接入的能力（接口见 .dy/dy.d.ts）；文字绘制在画布上，中文字体随包提供（fonts/）。

import { createCloudProgress } from './cloud-progress.js';
import { createGame, VOLUME_STEPS } from './petting.js';
import { loadArt, artReady } from './cat-art.js';
import { createSound } from './cat-sound.js';
import { pointerToCanvasUV } from './pointer-coordinates.js';
import { createScene as createFeedScene } from './scenes/feed.js';

const ready = dy.deferFeedReady();

const TITLE = '摸摸猫咪头';
const W = 720;
const H = 1560;
const MIN_HIT = 88;
// 没有宿主快照时的保守留边（设计坐标，container.md「安全区」）
const FALLBACK = { left: 56, top: 196, right: W * 0.8, bottom: H * 0.75 };

// ---------------- 画布和坐标 ----------------
const canvas = document.createElement('canvas');
document.body.appendChild(canvas);
const view = { dpr: 0, scale: 1, ox: 0, oy: 0 };

function applyCanvasSize() {
  const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
  const nextW = Math.max(1, Math.round(window.innerWidth * nextDpr));
  const nextH = Math.max(1, Math.round(window.innerHeight * nextDpr));
  if (view.dpr === nextDpr && canvas.width === nextW && canvas.height === nextH) return false;
  view.dpr = nextDpr;
  if (canvas.width !== nextW) canvas.width = nextW;
  if (canvas.height !== nextH) canvas.height = nextH;
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2;
  view.oy = (canvas.height - H * view.scale) / 2;
  return true;
}

// 先确定主画布尺寸再取 2D 上下文，避免首屏重复重建底层 RenderBuffer。
applyCanvasSize();
const ctx = canvas.getContext('2d');
let snapshot = dy.getSafeArea();
let box = layoutBox();
let font = 'sans-serif';

// 逻辑像素（安全区快照）换成设计坐标 720×1560
function toDesign(x, y) {
  return { x: (x * view.dpr - view.ox) / view.scale, y: (y * view.dpr - view.oy) / view.scale };
}

function pointerToDesign(e) {
  const point = pointerToCanvasUV(e, canvas);
  if (!point) return null;
  return { x: (point.x * canvas.width - view.ox) / view.scale, y: (point.y * canvas.height - view.oy) / view.scale };
}

function designRect(rect) {
  const a = toDesign(rect.left, rect.top);
  const b = toDesign(rect.right, rect.bottom);
  return { left: a.x, top: a.y, right: b.x, bottom: b.y };
}

function usable(rect) {
  return rect.right - rect.left >= MIN_HIT * 2 && rect.bottom - rect.top >= MIN_HIT * 3;
}

// layoutBox 是能放按钮和文字的最大矩形：在 safeArea 里，避开每一块 avoidAreas；放不下时为 null
function layoutBox() {
  if (!snapshot) return FALLBACK;
  const safe = designRect(snapshot.safeArea);
  let candidates = [{ left: Math.max(0, safe.left), top: Math.max(0, safe.top), right: Math.min(W, safe.right), bottom: Math.min(H, safe.bottom) }];
  snapshot.avoidAreas.forEach(function (raw) {
    const avoid = designRect(raw);
    candidates = candidates
      .flatMap(function (r) {
        const left = Math.max(r.left, avoid.left);
        const top = Math.max(r.top, avoid.top);
        const right = Math.min(r.right, avoid.right);
        const bottom = Math.min(r.bottom, avoid.bottom);
        if (left >= right || top >= bottom) return [r];
        return [
          { left: r.left, top: r.top, right: left, bottom: r.bottom },
          { left: right, top: r.top, right: r.right, bottom: r.bottom },
          { left: r.left, top: r.top, right: r.right, bottom: top },
          { left: r.left, top: bottom, right: r.right, bottom: r.bottom },
        ];
      })
      .filter(usable);
  });
  return candidates.reduce(function (best, r) {
    return !best || (r.right - r.left) * (r.bottom - r.top) > (best.right - best.left) * (best.bottom - best.top) ? r : best;
  }, null);
}

// ---------------- 共享状态（Feed 和详情页共用） ----------------
const store = createGame(() => cloud.changed());
const cloud = createCloudProgress(
  () => store.snapshot(),
  (record) => {
    if (record?.v !== 4 && record?.v !== 5) return;
    store.restoreProgress(record);
    invalidate();
  }
);
const sound = createSound();
let audioInterrupted = false;
let lastVibrate = 0;
dy.onAudioInterruptionBegin?.(() => { audioInterrupted = true; store.systemHide(); sound.allowed(false); });
dy.onAudioInterruptionEnd?.(() => { audioInterrupted = false; sound.allowed(!paused); });

// The game core queues events; draining them once per frame keeps the judgement
// clock and the audio in the same frame. The audible track is the master clock.
function drainEvents() {
  for (const ev of store.events.splice(0)) {
    switch (ev.type) {
      case 'track': sound.startTrack(ev.src); break;
      case 'stopTrack': sound.stopTrack(); break;
      case 'pauseTrack': sound.pauseTrack(); break;
      case 'resumeTrack': sound.resumeTrack(); break;
      case 'tone': sound.playTone(ev.key, ev.zone, ev.strength); break;
      case 'miss': sound.playMiss(); break;
      case 'fanfare': sound.playFanfare(ev.key); break;
      case 'volume': sound.setVolumes(VOLUME_STEPS[store.set.music], VOLUME_STEPS[store.set.sfx]); break;
      case 'vibrate': {
        const t = performance.now();
        if (store.set.vib && t - lastVibrate > 60 && typeof dy.vibrateShort === 'function') { lastVibrate = t; try { dy.vibrateShort({}); } catch (_) {} }
        break;
      }
    }
  }
  store.syncAudio(sound.trackTimeMs());
}

const app = {
  title: TITLE,
  W: W,
  H: H,
  canvas: canvas,
  store: store,
  get font() {
    return font;
  },
  // box 是当前能放按钮和文字的矩形（设计坐标），放不下时为 null
  get box() {
    return box;
  },
  invalidate,
  applyDesignTransform(target) {
    target.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  },
  drainEvents,
};

// ---------------- 场景按需加载和切换 ----------------
function loadDetailModule() {
  return import('./scenes/detail.js');
}

const loaded = { feed: createFeedScene };
let active = null;
let activeName = '';
let wanted = '';
let switching = null;
let loadFailed = false;
let readyCalled = false;
let detailPreloaded = false;
let paused = true;
let last = 0;
let frameId = null;

function prefetchDetailIfFeed() {
  if (detailPreloaded || paused || activeName !== 'feed' || wanted !== 'feed') return;
  detailPreloaded = true;
  loadDetailModule().catch(function (err) {
    detailPreloaded = false;
    console.warn('[scene] 详情分包预加载失败', err);
  });
}

function render() {
  if (paused) return;
  if (active) {
    active.render(ctx);
  } else {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#101218';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (wanted !== 'detail' || activeName === wanted || !box) return;
  app.applyDesignTransform(ctx);
  ctx.fillStyle = '#101218';
  ctx.fillRect(box.left, box.bottom - MIN_HIT, box.right - box.left, MIN_HIT);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '28px ' + font;
  ctx.fillText(loadFailed ? '详情加载失败，点此重试' : '正在加载详情…', (box.left + box.right) / 2, box.bottom - MIN_HIT / 2);
}

// 首个场景画出来、点按接好、有地方放按钮时调用 ready，只调一次
function markReady() {
  if (readyCalled || paused || !active || activeName !== wanted || !box || !artReady() || font === 'sans-serif') return;
  readyCalled = true;
  ready();
  setTimeout(function () {
    void cloud.start();
    prefetchDetailIfFeed();
  }, 0);
}

// switchScene 切到 name：加载中又来了切换时，加载完再切到最后要的那个
function switchScene(name) {
  if (name !== wanted) {
    active?.cancelPress?.();
    loadFailed = false;
    invalidate();
  }
  wanted = name;
  if (switching || name === activeName || loadFailed) return;
  if (loaded[name]) {
    if (active) active.unmount();
    active = loaded[name]();
    activeName = name;
    active.mount(app);
    render();
    markReady();
    invalidate();
    return;
  }
  switching = loadDetailModule()
    .then(async function (mod) {
      if (mod.prepareScene) await mod.prepareScene();
      return mod.createScene;
    })
    .then(function (createScene) {
      loaded[name] = createScene;
    })
    .catch(function (err) {
      console.warn('[scene] 加载失败', name, err);
      if (wanted === name) {
        loadFailed = true;
        invalidate();
      }
    })
    .then(function () {
      switching = null;
      switchScene(wanted);
    });
}

function relayout(sizeChanged) {
  const nextBox = layoutBox();
  const sameBox = nextBox === box || (nextBox && box &&
    nextBox.left === box.left && nextBox.top === box.top &&
    nextBox.right === box.right && nextBox.bottom === box.bottom);
  if (!sizeChanged && sameBox) return;
  box = nextBox;
  if (active && typeof active.onLayout === 'function') active.onLayout(sizeChanged);
  render();
  markReady();
}

function resize() {
  const sizeChanged = applyCanvasSize();
  snapshot = dy.getSafeArea();
  relayout(sizeChanged);
}

// ---------------- 输入：只交给当前场景 ----------------
['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (type) {
  canvas.addEventListener(type, function (e) {
    const point = pointerToDesign(e);
    if (paused || !point) return;
    if (loadFailed && wanted === 'detail' && box && type === 'pointerup' &&
        point.x >= box.left && point.x <= box.right && point.y >= box.bottom - MIN_HIT && point.y <= box.bottom) {
      loadFailed = false;
      switchScene(wanted);
      invalidate();
    } else if (active && activeName === wanted) {
      active.onPointer(type, point, e);
    }
  });
});
window.addEventListener('resize', resize);
dy.onSafeAreaChange(function (next) {
  snapshot = next;
  relayout(applyCanvasSize());
});

function invalidate() {
  if (paused || frameId !== null) return;
  last = performance.now();
  frameId = requestAnimationFrame(frame);
}

function frame(now) {
  frameId = null;
  if (paused) return;
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  // update 返回 false 时场景已静止，等下一次输入或状态变化再画。
  const animating = active?.update && active.update(dt) !== false;
  drainEvents();
  render();
  markReady();
  if (animating && frameId === null) frameId = requestAnimationFrame(frame);
}

async function loadFont() {
  const path = 'fonts/NotoSansSC-Subset.ttf';
  let family = dy.loadFont?.(path);
  if (!family && typeof FontFace === 'function' && document.fonts) {
    const face = await new FontFace('GameFont', 'url(' + path + ')').load();
    document.fonts.add(face);
    family = face.family;
  }
  if (family) {
    font = JSON.stringify(family) + ', sans-serif';
    invalidate();
  }
}

// ---------------- 启动 ----------------
if (typeof dy.setPreferredFramesPerSecond === 'function') dy.setPreferredFramesPerSecond(60);
void loadArt(invalidate).then(invalidate).catch((err) => console.warn('[art]', err));
void loadFont().catch((err) => console.warn('[font]', err));
dy.onLifecycleChange(function (state) {
  paused = !state.visible;
  if (paused) store.systemHide();
  sound.allowed(!paused && !audioInterrupted);
  if (paused) {
    active?.cancelPress?.();
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    return;
  }
  if (state.type === 'show') void cloud.start();
  switchScene(state.scene ?? 'feed');
  if (readyCalled && state.type === 'show') setTimeout(prefetchDetailIfFeed, 0);
  invalidate();
});

// Local inspection hook for automated checks: the canvas is a real DOM node, so the
// preview harness can read the duet state even though globals are sandboxed.
canvas.__duet = store;
// 本地调试看状态：当前场景、加载过的场景、是否已调用 ready
window.__gameApp = {
  get scene() {
    return activeName;
  },
  get loadedScenes() {
    return Object.keys(loaded);
  },
  get ready() {
    return readyCalled;
  },
  store: store,
};
