import { metrics, touchPoint, rectHit, renderGame, buttonsFor, artReady } from '../cat-art.js';
import { pickZone } from '../petting.js';

// Detail page: the full game. Answer notes are judged on pointerdown, the musical
// moment. Buttons fire on a clean tap that starts and ends on the same control.
export function createScene() {
  let app = null, m = null, press = null;
  const SCENE = 'detail';
  function buttonAt(p) {
    const s = app.store;
    if (s.mode === 'ready' && (touchPoint(p, m) || rectHit(p, m.msg))) return 'start';
    for (const b of buttonsFor(s, m)) if (rectHit(p, b.rect)) return b.id;
    return null;
  }
  function act(id) {
    const s = app.store;
    if (id === 'start') s.start();
    else if (id === 'pause') s.pause();
    else if (id === 'resume') s.resume();
    else if (id === 'restart' || id === 'retry') s.retry();
    else if (id === 'map') s.toMap();
    else if (id === 'next') s.next();
    else if (id === 'replay') s.replay();
    else if (id === 'stop') s.stopReplay();
    else if (id === 'gear') s.openSettings();
    else if (id === 'album') s.openAlbum();
    else if (id === 'albumBack') s.closeAlbum();
    else if (id === 'pagePrev') s.turnPage(-1);
    else if (id === 'pageNext') s.turnPage(1);
    else if (id === 'back') s.closeSettings();
    else if (id === 'tutorial') s.playTutorial();
    else if (id === 'music' || id === 'sfx') s.cycle(id);
    else if (id === 'vib') s.toggleVib();
    else if (id === 'calib') s.startCalib();
    else if (id === 'calibDone') s.closeCalib();
    else if (id.startsWith('play:')) s.play(id.slice(5));
  }
  return {
    mount(a) { app = a; m = metrics(app.box, SCENE); app.store.enterScene(SCENE); },
    unmount() { press = null; app = null; },
    onLayout() { press = null; m = metrics(app.box, SCENE); },
    cancelPress() { press = null; },
    update(dt) { app.store.tick(dt); return true; },
    onPointer(type, p, e) {
      if (!m || !artReady()) return;
      const s = app.store;
      if (type === 'pointerdown') {
        const btn = buttonAt(p);
        if (btn) { press = { id: e.pointerId, t: e.timeStamp, p, btn }; return; }
        if (s.mode === 'playing') {
          const q = touchPoint(p, m);
          if (!q) { press = null; return; }
          s.hit(pickZone(q.x, q.y), q.x); app.invalidate(); press = null;
          return;
        }
        if (s.mode === 'calib') { s.calibTap(s.clockNow()); app.invalidate(); }
        press = null;
        return;
      }
      if (!press || e.pointerId !== press.id) return;
      if (type === 'pointermove') { if (Math.hypot(p.x - press.p.x, p.y - press.p.y) > 34) press = null; return; }
      const a = press;
      press = null;
      if (type !== 'pointerup' || e.timeStamp - a.t > 650) return;
      if (a.note) { s.hit(a.note.zone, a.note.x, a.note.at); app.invalidate(); return; }
      if (buttonAt(p) !== a.btn) return;
      act(a.btn);
      app.invalidate();
    },
    render(ctx) { renderGame(ctx, app, app.store, m); },
  };
}
