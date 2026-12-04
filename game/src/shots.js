// NUSANTARA DEEP FIELD — screenshot scenes (satu tugas: staging deterministik).
// Tiap scene memainkan RULES ASLI maju dari world fresh (seed=1) dengan autopilot:
// terbang Newtonian ke target, tahan SCAN, lalu frame dibekukan di waktu tetap.
// ?shot=cover|scan|anomaly|complete — game membaca query ini, lalu set __shotReady.
import { CFG } from './config.js';
import { createWorld, stepWorld, resolveScan, nearestScannable, addLog } from './world.js';

const DT = 1 / 60;
const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// Autopilot: putar ke target, thrust bila searah, rem bila dekat, lalu tahan SCAN.
// Berhenti bila stopFn(world) true, atau maxSteps habis. Mengembalikan langkah yang dipakai.
function autopilotFlyScan(w, targetPosFn, stopFn, maxSteps = 60 * 120) {
  let steps = 0;
  for (; steps < maxSteps; steps++) {
    const tp = targetPosFn(w);
    const ship = w.ship;
    const d = dist(tp.x, tp.y, ship.x, ship.y);
    const want = Math.atan2(tp.y - ship.y, tp.x - ship.x);
    const diff = wrapAngle(want - ship.angle);
    const input = { thrust: false, brake: false, left: false, right: false, scan: false, dock: false };
    if (Math.abs(diff) > 0.12) {
      if (diff > 0) input.right = true; else input.left = true;
    } else if (d > CFG.scanRange * 0.55) {
      input.thrust = true;
    }
    if (d < 320) input.brake = Math.hypot(ship.vx, ship.vy) > 90;
    if (d < CFG.scanRange * 0.9) input.scan = true;
    stepWorld(w, input, DT);
    if (stopFn(w)) break;
  }
  return steps;
}

// Isi HUD/log lebih dulu: selesaikan scan 2-3 planet dekat via rules yang sama.
function preSurvey(w, count) {
  let done = 0;
  for (const p of w.planets) {
    if (done >= count) break;
    if (!p.scanned) { resolveScan(w, p); done++; }
  }
}

// Menyiapkan game (world + state + kamera + waktu beku) untuk satu scene.
export function stageShot(game, scene) {
  const w = createWorld(CFG.seed);
  game.world = w;
  game.showMap = false;
  game.thrusting = false;

  if (scene === 'cover') {
    game.state = 'title';
    game.cam = { x: 0, y: 0, zoom: 0.155 };
    game.frozenT = 6.0;
    return;
  }

  if (scene === 'scan') {
    game.state = 'play';
    preSurvey(w, 2);
    const krakatau = w.planets[6]; // planet bercincin
    autopilotFlyScan(w, () => ({ x: krakatau.x, y: krakatau.y }),
      (ww) => ww.scanTarget === krakatau && ww.scanProgress >= 0.55);
    game.cam = { x: w.ship.x, y: w.ship.y, zoom: 0.62 };
    game.frozenT = 24.0;
    return;
  }

  if (scene === 'anomaly') {
    game.state = 'play';
    preSurvey(w, 3);
    const site = w.sites.find((s) => s.anomaly && s.anomaly.id === 'signal');
    autopilotFlyScan(w, () => ({ x: site.x, y: site.y }),
      (ww) => site.scanned && ww.banner);
    game.cam = { x: w.ship.x, y: w.ship.y, zoom: 0.62 };
    game.frozenT = 31.0;
    return;
  }

  if (scene === 'complete') {
    game.state = 'play';
    // Fast-forward survei: terapkan resolveScan (rules yang sama) ke semua planet
    // + semua situs (lengkap: 48/48 situs, 9/9 anomaly), lalu bekukan di layar MISSION COMPLETE.
    for (const p of w.planets) resolveScan(w, p);
    for (const s of w.sites) resolveScan(w, s);
    w.banner = null; // banner anomaly terakhir tidak menutupi layar complete.
    w.time = 1122; // 18:42 — waktu misi final yang tampil di layar complete.
    addLog(w, 'MISSION COMPLETE — logbook 12/12, kuota resource terpenuhi.');
    game.state = 'complete';
    game.cam = { x: 0, y: 0, zoom: 0.155 };
    game.frozenT = 40.0;
    return;
  }

  // Scene tak dikenal: kembali ke title.
  game.state = 'title';
  game.cam = { x: 0, y: 0, zoom: 0.155 };
  game.frozenT = 6.0;
}
