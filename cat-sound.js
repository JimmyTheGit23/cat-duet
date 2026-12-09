// Audio: one backing track at a time (the cat's sung calls are baked in, so they are
// always on the beat), the player's answer tones per key, plus short stings.
import { TONESETS, FANFARES, MISS } from './songs.js';

export function createSound() {
  let audible = false, music = 1, sfx = 1;
  let track = null, trackSrc = '', trackOn = false, trackPaused = false;
  const voices = {}, cursor = {}, singles = {};

  function safe(fn) { try { fn(); } catch (_) { /* Audio is supplementary. */ } }
  function make(src, vol) {
    const a = dy.createInnerAudioContext();
    a.loop = false;
    a.src = src;
    a.volume = vol;
    return a;
  }
  // Two voices per tone so a repeated zone can ring without cutting itself off.
  function voice(src) {
    if (!voices[src]) { voices[src] = [make(src, .8), make(src, .8)]; cursor[src] = 0; }
    return voices[src][cursor[src]++ % 2];
  }
  function single(src) { return singles[src] ??= make(src, .6); }

  function startTrack(src) {
    if (trackSrc !== src || !track) {
      if (track) safe(() => track.destroy());
      track = make(src, .9 * music);
      trackSrc = src;
    }
    trackPaused = false;
    if (!audible) { trackOn = false; return; }
    safe(() => { track.volume = .9 * music; track.stop(); track.play(); });
    trackOn = true;
  }
  function stopTrack() {
    if (track) safe(() => track.stop());
    trackOn = false;
    trackPaused = false;
  }
  function pauseTrack() {
    if (track && trackOn) safe(() => track.pause());
    trackOn = false;
    trackPaused = true;
  }
  function resumeTrack() {
    if (!track || !trackPaused || !audible) return;
    safe(() => track.play());
    trackOn = true;
    trackPaused = false;
  }
  function trackTimeMs() {
    if (!track || !trackOn) return null;
    let t = null;
    safe(() => { t = track.currentTime; });
    return Number.isFinite(t) && t > 0 ? t * 1000 : null;
  }
  function playTone(key, zone, strength = 1) {
    const set = TONESETS[key];
    if (!audible || !set || zone < 0 || zone > 3 || sfx <= 0) return;
    const a = voice(set[zone]);
    safe(() => { a.volume = sfx * Math.min(1, .6 + strength * .3); a.stop(); a.play(); });
  }
  function sting(src, vol) {
    if (!audible || !src || sfx <= 0) return;
    const a = single(src);
    safe(() => { a.volume = sfx * vol; a.stop(); a.play(); });
  }
  function playMiss() { sting(MISS, .5); }
  function playFanfare(key) { sting(FANFARES[key], .7); }
  function setVolumes(m, s) {
    music = m; sfx = s;
    if (track) safe(() => { track.volume = .9 * music; });
  }
  // Hiding the app or an incoming call pauses the track here; the game decides
  // later whether to resume (detail pause screen) or restart (Feed).
  function allowed(on) {
    audible = on;
    if (!on && track && trackOn) { safe(() => track.pause()); trackOn = false; trackPaused = true; }
  }
  return { allowed, startTrack, stopTrack, pauseTrack, resumeTrack, trackTimeMs, playTone, playMiss, playFanfare, setVolumes };
}
