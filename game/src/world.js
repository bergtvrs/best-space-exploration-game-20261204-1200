// NUSANTARA DEEP FIELD — rules & state (satu tugas: dunia + fisika + scan + log).
// Tanpa drawing, tanpa browser: createWorld(seed) lalu step(world, input, dt).
// Planet mengorbit bintang di elips; 48 situs menempel di planet; kapal Newtonian;
// scan mengungkap resource + anomaly; dock di Stasiun Merdeka isi fuel & jual muatan.
import { CFG, RESOURCES, PLANET_DEFS, ANOMALIES, SITE_TYPES } from './config.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;
const wrapAngle = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const resValue = (key) => RESOURCES.find((r) => r.key === key).value;

export function createWorld(seed = CFG.seed) {
  const rng = makeRng(seed);
  const w = {
    seed, time: 0, score: 0, planetsCharted: 0, sitesCharted: 0,
    collectedTotal: 0, soldTotal: 0, anomaliesFound: 0, complete: false,
    log: [], banner: null, flareWarn: false, flareActive: false,
    flareNext: 42, flareTimer: 0, invuln: 0, scanTarget: null, scanProgress: 0,
    fuelDiscountUntil: 0, instantScan: false, revealedSites: new Set(),
    storms: [], events: [],
    cargo: {}, collected: {},
    ship: { x: 470, y: 60, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: CFG.shipFuelMax, hull: CFG.shipHullMax },
    home: { name: 'STASIUN MERDEKA', x: 420, y: 0, radius: 26 },
    starfield: [], planets: [], sites: [], asteroids: [],
  };
  for (const r of RESOURCES) { w.cargo[r.key] = 0; w.collected[r.key] = 0; }

  // Langit: 300 bintang latar (tetap, seeded) — render hanya menggambarnya.
  for (let i = 0; i < 300; i++) {
    const a = rng.angle(), r = Math.sqrt(rng.next()) * CFG.worldRadius;
    w.starfield.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, r: rng.range(0.6, 2.2), tw: rng.range(0, TAU) });
  }

  // 12 planet: sudut & kecepatan orbit seeded; makin jauh makin lambat & makin kaya.
  w.planets = PLANET_DEFS.map((d, i) => ({
    ...d, idx: i, angle: rng.angle(),
    speed: TAU / (200 + i * 46 + rng.range(0, 30)),
    a: d.orbit, b: d.orbit * 0.92, x: 0, y: 0,
    richness: 1 + i * 0.55, scanned: false, yield: null,
  }));
  for (const p of w.planets) positionPlanet(p);
  for (const p of w.planets) {
    p.yield = planetYield(rng, p);
  }

  // 48 situs = 4 per planet: stasiun / reruntuhan / ladang asteroid / bulan.
  // 9 anomaly menempel di situs tertentu (SINYAL ASING di Majapahit untuk scene anomaly).
  const anomalySpots = [
    { planet: 4, site: 1, anomaly: 0 }, { planet: 6, site: 2, anomaly: 1 },
    { planet: 1, site: 0, anomaly: 2 }, { planet: 8, site: 3, anomaly: 3 },
    { planet: 2, site: 2, anomaly: 4 }, { planet: 9, site: 1, anomaly: 5 },
    { planet: 5, site: 0, anomaly: 6 }, { planet: 10, site: 2, anomaly: 7 },
    { planet: 3, site: 3, anomaly: 8 },
  ];
  let n = 0;
  for (const p of w.planets) {
    for (let s = 0; s < 4; s++) {
      const type = SITE_TYPES[s];
      const spot = anomalySpots.find((a) => a.planet === p.idx && a.site === s);
      w.sites.push({
        id: n++, planet: p.idx, type: type.key, label: type.label, color: type.color,
        orbitAngle: rng.angle(), orbitSpeed: TAU / rng.range(90, 160), orbitDist: p.radius + rng.range(95, 165),
        x: 0, y: 0, scanned: false, anomaly: spot ? ANOMALIES[spot.anomaly] : null,
        yield: siteYield(rng, p),
      });
    }
  }
  for (const s of w.sites) positionSite(w, s);

  // Sabuk asteroid antara Sriwijaya–Krakatau: 150 batu mengorbit bintang.
  for (let i = 0; i < 150; i++) {
    w.asteroids.push({
      angle: rng.angle(), radius: rng.range(CFG.beltInner, CFG.beltOuter),
      speed: TAU / rng.range(300, 420), size: rng.range(4, 11), x: 0, y: 0,
    });
  }
  for (const a of w.asteroids) { a.x = Math.cos(a.angle) * a.radius; a.y = Math.sin(a.angle) * a.radius * 0.96; }

  addLog(w, 'MERDEKA-1 lepas landas dari STASIUN MERDEKA.');
  addLog(w, 'Misi: chart 12/12 planet + kumpulkan 1200 resource.');
  addLog(w, 'Tahan SPACE dekat planet/situs untuk SCAN.');
  return w;
}

function positionPlanet(p) {
  p.x = Math.cos(p.angle) * p.a;
  p.y = Math.sin(p.angle) * p.b;
}

function positionSite(w, s) {
  const p = w.planets[s.planet];
  s.x = p.x + Math.cos(s.orbitAngle) * s.orbitDist;
  s.y = p.y + Math.sin(s.orbitAngle) * s.orbitDist;
}

// Hasil scan planet: 3 resource, jumlah naik dengan jarak orbit.
function planetYield(rng, p) {
  const out = {};
  const keys = ['ORE', 'H2O', 'He3', 'BIO', 'CRYO', 'RELIC'];
  const shuffled = [...keys].sort(() => rng.next() - 0.5);
  for (let i = 0; i < 3; i++) {
    const k = shuffled[i];
    out[k] = Math.round((30 + rng.range(0, 40)) * p.richness * (k === 'RELIC' ? 0.35 : 1));
  }
  return out;
}

// Hasil scan situs: 2 resource, lebih kecil dari planet.
function siteYield(rng, p) {
  const out = {};
  const keys = ['ORE', 'H2O', 'He3', 'BIO', 'CRYO', 'RELIC'];
  const shuffled = [...keys].sort(() => rng.next() - 0.5);
  for (let i = 0; i < 2; i++) {
    const k = shuffled[i];
    out[k] = Math.round((12 + rng.range(0, 22)) * (0.7 + p.richness * 0.4) * (k === 'RELIC' ? 0.4 : 1));
  }
  return out;
}

export function addLog(w, text) {
  w.log.push(text);
  if (w.log.length > 40) w.log.shift();
}

function gainResources(w, yieldMap, label) {
  const parts = [];
  for (const [k, v] of Object.entries(yieldMap)) {
    w.cargo[k] += v;
    w.collected[k] += v;
    w.collectedTotal += v;
    w.score += v * resValue(k);
    parts.push(`+${v} ${k}`);
  }
  addLog(w, `${label}: ${parts.join(', ')}`);
}

// Scan selesai: planet/situs terungkap, resource masuk kargo, anomaly (bila ada) aktif.
export function resolveScan(w, target) {
  if (target.scanned) return;
  target.scanned = true;
  if (target.idx !== undefined) {
    w.planetsCharted++;
    gainResources(w, target.yield, `SCAN PLANET ${target.name}`);
  } else {
    w.sitesCharted++;
    const p = w.planets[target.planet];
    gainResources(w, target.yield, `SCAN ${target.label} @ ${p.name}`);
  }
  if (target.anomaly) applyAnomaly(w, target);
  checkWin(w);
}

function applyAnomaly(w, target) {
  const a = target.anomaly;
  w.anomaliesFound++;
  const p = w.planets[target.planet !== undefined ? target.planet : target.idx];
  w.banner = { title: `DISCOVERY — ${a.name}`, text: a.effect, color: a.color, until: w.time + 5 };
  addLog(w, `ANOMALI: ${a.name} @ ${p.name} — ${a.effect}`);
  w.events.push({ type: 'anomaly', id: a.id, at: w.time });
  if (a.id === 'artifact') w.ship.fuel = Math.min(CFG.shipFuelMax, w.ship.fuel + 30);
  if (a.id === 'signal') w.fuelDiscountUntil = w.time + 60;
  if (a.id === 'comet') { w.cargo.CRYO += 40; w.collected.CRYO += 40; w.collectedTotal += 40; w.instantScan = true; }
  if (a.id === 'whale') { w.cargo.BIO += 60; w.collected.BIO += 60; w.collectedTotal += 60; }
  if (a.id === 'capsule') { w.cargo.RELIC += 25; w.collected.RELIC += 25; w.collectedTotal += 25; w.score += 500; }
  if (a.id === 'crystal') { w.cargo.ORE += 80; w.cargo.H2O += 50; w.collected.ORE += 80; w.collected.H2O += 50; w.collectedTotal += 130; }
  if (a.id === 'storm') w.storms.push({ x: p.x, y: p.y, radius: 320, until: w.time + 30 });
  if (a.id === 'ai') {
    const near = w.sites.filter((s) => !s.scanned)
      .sort((s1, s2) => dist(s1.x, s1.y, w.ship.x, w.ship.y) - dist(s2.x, s2.y, w.ship.x, w.ship.y)).slice(0, 2);
    for (const s of near) w.revealedSites.add(s.id);
  }
  if (a.id === 'lens') {
    const next = w.planets.find((pl) => !pl.scanned);
    if (next) {
      const d = Math.max(1, dist(next.x, next.y, w.ship.x, w.ship.y));
      w.ship.vx = ((next.x - w.ship.x) / d) * 380;
      w.ship.vy = ((next.y - w.ship.y) / d) * 380;
    }
  }
}

function checkWin(w) {
  if (!w.complete && w.planetsCharted >= 12 && w.collectedTotal >= CFG.quotaTotal) {
    w.complete = true;
    w.score += Math.max(0, Math.round(3600 - w.time)) * 2;
    addLog(w, 'MISSION COMPLETE — logbook 12/12, kuota resource terpenuhi.');
    w.events.push({ type: 'complete', at: w.time });
  }
}

// Target scan terdekat dalam jangkauan (planet didahulukan bila sama dekat).
export function nearestScannable(w) {
  let best = null, bestD = CFG.scanRange;
  for (const p of w.planets) {
    if (p.scanned) continue;
    const d = dist(p.x, p.y, w.ship.x, w.ship.y) - p.radius;
    if (d < bestD) { best = p; bestD = d; }
  }
  for (const s of w.sites) {
    if (s.scanned) continue;
    const d = dist(s.x, s.y, w.ship.x, w.ship.y) - 14;
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

export function targetPos(w, t) {
  return { x: t.x, y: t.y };
}

// Satu langkah tetap dt (1/60). input: {thrust,brake,left,right,scan,dock}.
// Mengembalikan event string untuk bunyi: 'scan','scanDone','dock','hit','flare','complete'.
export function stepWorld(w, input, dt) {
  w.time += dt;
  const ship = w.ship;
  const events = [];

  // Orbit planet & situs & asteroid bergerak pelan.
  for (const p of w.planets) { p.angle += p.speed * dt; positionPlanet(p); }
  for (const s of w.sites) { s.orbitAngle += s.orbitSpeed * dt; positionSite(w, s); }
  for (const a of w.asteroids) {
    a.angle += a.speed * dt;
    a.x = Math.cos(a.angle) * a.radius;
    a.y = Math.sin(a.angle) * a.radius * 0.96;
  }
  w.storms = w.storms.filter((st) => st.until > w.time);
  if (w.banner && w.time > w.banner.until) w.banner = null;
  if (w.invuln > 0) w.invuln -= dt;

  // Solar flare: peringatan 5 dtk, lalu aktif 4 dtk; dekat bintang = hull terkikis.
  if (w.flareActive) {
    w.flareTimer -= dt;
    if (w.flareTimer <= 0) { w.flareActive = false; w.flareNext = w.time + 55; }
    else if (dist(0, 0, ship.x, ship.y) < CFG.flareRadius) {
      ship.hull -= 6 * dt;
      if (Math.floor(w.time * 2) !== Math.floor((w.time - dt) * 2)) addLog(w, 'SOLAR FLARE! Hull terkikis — menjauh dari bintang!');
    }
  } else if (w.flareWarn) {
    w.flareTimer -= dt;
    if (w.flareTimer <= 0) { w.flareWarn = false; w.flareActive = true; w.flareTimer = 4; events.push('flare'); }
  } else if (w.time >= w.flareNext) {
    w.flareWarn = true; w.flareTimer = 5;
    addLog(w, 'PERINGATAN: solar flare dalam 5 dtk — menjauh dari bintang!');
    events.push('flareWarn');
  }

  // Kemudi + thrust Newtonian (inersia terlihat: tidak ada drag besar).
  if (input.left) ship.angle -= CFG.shipTurn * dt;
  if (input.right) ship.angle += CFG.shipTurn * dt;
  const discount = w.time < w.fuelDiscountUntil ? 0.5 : 1;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * CFG.shipThrust * dt;
    ship.vy += Math.sin(ship.angle) * CFG.shipThrust * dt;
    ship.fuel = Math.max(0, ship.fuel - CFG.fuelBurnPerSec * discount * dt);
  }
  if (input.brake) {
    const f = Math.max(0, 1 - CFG.brakeStrength * dt);
    ship.vx *= f; ship.vy *= f;
    ship.fuel = Math.max(0, ship.fuel - 0.2 * dt);
  }

  // Gravitasi bintang (+ sedikit dari planet besar) membelokkan lintasan.
  const dStar = Math.max(60, dist(0, 0, ship.x, ship.y));
  const gStar = CFG.starGravity / (dStar * dStar);
  ship.vx += (-ship.x / dStar) * gStar * dt;
  ship.vy += (-ship.y / dStar) * gStar * dt;
  for (const p of w.planets) {
    const d = Math.max(40, dist(p.x, p.y, ship.x, ship.y));
    const g = (p.radius * 22) / (d * d);
    ship.vx += ((p.x - ship.x) / d) * g * dt;
    ship.vy += ((p.y - ship.y) / d) * g * dt;
  }

  // Batas kecepatan + integrasi + tepi dunia (pantul lembut).
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > CFG.shipMaxSpeed) { ship.vx *= CFG.shipMaxSpeed / sp; ship.vy *= CFG.shipMaxSpeed / sp; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const rWorld = Math.hypot(ship.x, ship.y);
  if (rWorld > CFG.worldRadius) {
    ship.x *= CFG.worldRadius / rWorld; ship.y *= CFG.worldRadius / rWorld;
    ship.vx *= -0.4; ship.vy *= -0.4;
  }

  // Gravity well bintang: terlalu dekat = hull terkikis.
  if (dStar < CFG.starRadius + 60) {
    ship.hull -= 9 * dt;
    if (Math.floor(w.time) !== Math.floor(w.time - dt)) addLog(w, 'GRAVITY WELL! Terlalu dekat dengan bintang!');
  }

  // Badai ion menutup sektor: hull terkikis di dalamnya.
  for (const st of w.storms) {
    if (dist(st.x, st.y, ship.x, ship.y) < st.radius) ship.hull -= 4 * dt;
  }

  // Tabrakan sabuk asteroid: hull -8 + pantul.
  if (w.invuln <= 0) {
    for (const a of w.asteroids) {
      if (Math.abs(a.x - ship.x) < 24 && Math.abs(a.y - ship.y) < 24 && dist(a.x, a.y, ship.x, ship.y) < a.size + 12) {
        ship.hull -= 8;
        ship.vx = -ship.vx * 0.5; ship.vy = -ship.vy * 0.5;
        w.invuln = 1;
        addLog(w, 'TABRAKAN ASTEROID! Hull -8.');
        events.push('hit');
        break;
      }
    }
  }

  // SCAN: tahan Space dekat target; progress ring terisi, lalu target terungkap.
  const target = nearestScannable(w);
  if (target && input.scan) {
    if (w.scanTarget !== target) { w.scanTarget = target; w.scanProgress = 0; }
    if (w.instantScan) { w.scanProgress = 1; w.instantScan = false; }
    else w.scanProgress += dt / CFG.scanSeconds;
    if (Math.floor(w.scanProgress * 8) !== Math.floor((w.scanProgress - dt / CFG.scanSeconds) * 8)) events.push('scanTick');
    if (w.scanProgress >= 1) {
      resolveScan(w, target);
      w.scanTarget = null; w.scanProgress = 0;
      events.push(target.anomaly ? 'anomaly' : 'scanDone');
      if (w.complete) events.push('complete');
    }
  } else {
    if (w.scanTarget && w.scanProgress > 0) w.scanProgress = Math.max(0, w.scanProgress - dt * 0.5);
    if (!target) { w.scanTarget = null; w.scanProgress = 0; }
  }

  // DOCK di Stasiun Merdeka: isi fuel penuh + jual semua kargo jadi skor.
  if (input.dock && dist(w.home.x, w.home.y, ship.x, ship.y) < CFG.dockRange + w.home.radius) {
    const value = Object.entries(w.cargo).reduce((s, [k, v]) => s + v * resValue(k), 0);
    const units = Object.values(w.cargo).reduce((s, v) => s + v, 0);
    if (units > 0 || ship.fuel < CFG.shipFuelMax) {
      ship.fuel = CFG.shipFuelMax;
      w.soldTotal += units;
      w.score += value;
      for (const k of Object.keys(w.cargo)) w.cargo[k] = 0;
      addLog(w, `DOCK STASIUN MERDEKA: jual ${units} resource (+${value} skor), FUEL 100.`);
      events.push('dock');
      checkWin(w);
    }
  }

  if (ship.hull <= 0) {
    ship.hull = 0;
    if (!w.complete) {
      addLog(w, 'HULL 0 — MERDEKA-1 hancur. Tekan R untuk survei ulang.');
      w.events.push({ type: 'destroyed', at: w.time });
    }
  }
  return events;
}
