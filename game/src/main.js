// NUSANTARA DEEP FIELD — boot & loop (satu tugas: state machine + audio + __shotReady).
// State: title -> play <-> pause -> complete. ?seed=N & ?shot=<scene> untuk scene deterministik.
// Loop fixed-step 1/60; suara WebAudio beep sederhana (oscillator, tanpa aset).
import { CFG } from './config.js';
import { Input } from './input.js';
import { createWorld, stepWorld, nearestScannable } from './world.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.viewW;
canvas.height = CFG.viewH;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || CFG.seed) || CFG.seed;
const shotScene = params.get('shot');

const game = {
  world: createWorld(seed),
  state: 'title',
  cam: { x: 0, y: 0, zoom: 0.155 },
  showMap: false,
  thrusting: false,
  t: 0,
  frozenT: null,
  audio: null,
};

const input = new Input();
input.attach(canvas);

// ---- suara: beep oscillator, dibuat saat gestur pertama (autoplay policy) ----
function ensureAudio() {
  if (!game.audio) {
    try { game.audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { game.audio = null; }
  }
  if (game.audio && game.audio.state === 'suspended') game.audio.resume();
}
function beep(freq, dur = 0.12, type = 'sine', gain = 0.05, when = 0) {
  if (!game.audio) return;
  const t0 = game.audio.currentTime + when;
  const o = game.audio.createOscillator();
  const g = game.audio.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(game.audio.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function playEvents(events) {
  for (const e of events) {
    if (e === 'scanTick') beep(880, 0.05, 'square', 0.02);
    else if (e === 'scanDone') { beep(660, 0.1, 'sine', 0.05); beep(990, 0.14, 'sine', 0.05, 0.09); }
    else if (e === 'anomaly') { beep(523, 0.12, 'sine', 0.06); beep(784, 0.12, 'sine', 0.06, 0.1); beep(1046, 0.2, 'sine', 0.06, 0.2); }
    else if (e === 'dock') { beep(440, 0.1, 'triangle', 0.05); beep(660, 0.16, 'triangle', 0.05, 0.1); }
    else if (e === 'hit') beep(140, 0.2, 'sawtooth', 0.07);
    else if (e === 'flareWarn') { beep(220, 0.15, 'square', 0.05); beep(220, 0.15, 'square', 0.05, 0.2); }
    else if (e === 'complete') [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.22, 'sine', 0.06, i * 0.14));
  }
}

function centerCameraOnShip() {
  game.cam.x = game.world.ship.x;
  game.cam.y = game.world.ship.y;
  game.cam.zoom = 0.62;
}

function restart() {
  game.world = createWorld(seed);
  game.state = 'play';
  game.showMap = false;
  centerCameraOnShip();
}

function update(dt) {
  const w = game.world;
  game.t += dt;
  if (game.state === 'title') {
    game.cam.x = 0; game.cam.y = 0; game.cam.zoom = 0.155;
    if (input.start) {
      ensureAudio();
      game.state = 'play';
      centerCameraOnShip();
      beep(660, 0.12, 'sine', 0.05);
    }
    return;
  }
  if (game.state === 'complete') {
    if (input.restart) restart();
    return;
  }
  if (input.pause) {
    game.state = game.state === 'pause' ? 'play' : 'pause';
    input.clearPressed();
    return;
  }
  if (game.state === 'pause') {
    if (input.restart) restart();
    return;
  }
  if (input.restart) { restart(); return; }
  if (input.map) game.showMap = !game.showMap;

  game.thrusting = input.thrust && w.ship.fuel > 0;
  const events = stepWorld(w, {
    thrust: input.thrust, brake: input.brake,
    left: input.turnLeft, right: input.turnRight,
    scan: input.scan, dock: input.dock,
  }, dt);
  playEvents(events);
  centerCameraOnShip();
  if (w.complete) {
    game.state = 'complete';
    game.cam = { x: 0, y: 0, zoom: 0.155 };
  }
  const target = nearestScannable(w);
  statusEl.textContent = target
    ? `Dekat ${target.name || target.label}. Tahan Space untuk scan. Fuel ${Math.ceil(w.ship.fuel)}. Planet ${w.planetsCharted}/12.`
    : `Fuel ${Math.ceil(w.ship.fuel)}. Planet ${w.planetsCharted}/12. Skor ${w.score}.`;
}

// ---- shot mode: stage scene deterministik, render sekali, tandai siap ----
if (shotScene) {
  stageShot(game, shotScene);
  game.t = game.frozenT ?? 0;
  drawGame(ctx, game);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= 1 / 60) { update(1 / 60); acc -= 1 / 60; input.clearPressed(); }
    drawGame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
