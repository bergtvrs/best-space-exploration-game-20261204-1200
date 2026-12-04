// NUSANTARA DEEP FIELD — drawing only (satu tugas: gambar angkasa + HUD + layar).
// Masukan: world + state + kamera + waktu beku/berjalan; keluaran: piksel.
// HUD dibuat BESAR agar terbaca saat screenshot diperkecil (contact sheet juri).
import { CFG, RESOURCES, PLANET_DEFS } from './config.js';

const W = CFG.viewW, H = CFG.viewH;
const FONT = (px, weight = 700) => `${weight} ${px}px system-ui, sans-serif`;
const MONO = (px) => `600 ${px}px ui-monospace, monospace`;

function fmtTime(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Rect zona HUD (ruang layar) yang tidak boleh ditabrak label dunia:
// 5 panel HUD + lajur baris hint & banner discovery di tengah-atas.
function hudBlockRects() {
  return [
    { x: 16, y: 14, w: 250, h: 108 },           // FUEL (kiri-atas)
    { x: W / 2 - 210, y: 14, w: 420, h: 108 },  // PLANETS CHARTED (tengah-atas)
    { x: W - 266, y: 14, w: 250, h: 190 },      // CARGO (kanan-atas)
    { x: 16, y: H - 108, w: 560, h: 92 },       // LOGBOOK (kiri-bawah)
    { x: W - 246, y: H - 166, w: 230, h: 150 }, // MINIMAP (kanan-bawah)
    { x: W / 2 - 330, y: 128, w: 660, h: 94 },  // baris hint (y 144) + banner discovery
  ];
}

// true bila kotak teks label dunia (teks berpusat di wx,wy; wy = baseline)
// menabrak zona HUD saat diproyeksikan ke layar lewat kamera. Font harus
// sudah di-set di ctx sebelum memanggil (untuk measureText).
function labelHitsHUD(ctx, text, wx, wy, cam, fontPx) {
  const tw = ctx.measureText(text).width * cam.zoom;
  const th = fontPx * cam.zoom;
  const sx = W / 2 + (wx - cam.x) * cam.zoom;
  const sy = H / 2 + (wy - cam.y) * cam.zoom;
  const box = { x: sx - tw / 2 - 4, y: sy - th - 2, w: tw + 8, h: th + 4 };
  return hudBlockRects().some((r) =>
    box.x < r.x + r.w && box.x + box.w > r.x && box.y < r.y + r.h && box.y + box.h > r.y);
}

export function drawGame(ctx, game) {
  const { world: w, state, cam, t } = game;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawSpace(ctx, w, t, game);
  ctx.restore();

  if (state === 'title') drawTitle(ctx, game);
  else if (state === 'complete') { drawHUD(ctx, game); drawComplete(ctx, game); }
  else {
    drawHUD(ctx, game);
    if (state === 'pause') drawPause(ctx);
    if (game.showMap) drawBigMap(ctx, game);
  }
  if (w.banner && state !== 'title') drawBanner(ctx, w);
}

// ---- dunia: bintang latar, orbit, sabuk, bintang, planet, situs, kapal ----
function drawSpace(ctx, w, t, game) {
  // Bintang latar berkelip pelan (fase dari seed, bukan Math.random).
  for (const s of w.starfield) {
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.7 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  // Orbit elips tipis.
  ctx.strokeStyle = 'rgba(120,160,255,0.16)';
  ctx.lineWidth = 1.5;
  for (const p of w.planets) {
    ctx.beginPath();
    ctx.ellipse(0, 0, p.a, p.b, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sabuk asteroid.
  ctx.strokeStyle = 'rgba(201,143,78,0.20)';
  ctx.lineWidth = CFG.beltOuter - CFG.beltInner;
  ctx.beginPath();
  ctx.arc(0, 0, (CFG.beltInner + CFG.beltOuter) / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#8a6d3b';
  for (const a of w.asteroids) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Badai ion (sektor tertutup).
  for (const st of w.storms) {
    ctx.strokeStyle = 'rgba(255,93,143,0.7)';
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,93,143,0.10)';
    ctx.fill();
    ctx.fillStyle = '#ff5d8f';
    ctx.font = FONT(22);
    ctx.textAlign = 'center';
    ctx.fillText('BADAI ION — SEKTOR TERTUTUP', st.x, st.y - st.radius - 12);
  }

  // Bintang pusat: korona + peringatan flare.
  const flare = w.flareActive ? 1 + 0.12 * Math.sin(t * 18) : 1;
  const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, CFG.starRadius * 2.1 * flare);
  grad.addColorStop(0, '#fff7cc');
  grad.addColorStop(0.35, '#ffb347');
  grad.addColorStop(1, 'rgba(255,80,40,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, CFG.starRadius * 2.1 * flare, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, CFG.starRadius * flare, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2400';
  ctx.font = FONT(20);
  ctx.textAlign = 'center';
  ctx.fillText('BINTANG MERDEKA', 0, 6);
  if (w.flareWarn || w.flareActive) {
    ctx.fillStyle = w.flareActive ? '#ff5d5d' : '#ffd166';
    ctx.font = FONT(26);
    ctx.fillText(w.flareActive ? '⚠ SOLAR FLARE AKTIF ⚠' : '⚠ SOLAR FLARE — 5 DTK ⚠', 0, -CFG.starRadius - 26);
  }

  // Stasiun induk.
  drawHomeStation(ctx, w, t, game.cam);

  // Planet + situs.
  for (const p of w.planets) drawPlanet(ctx, w, p, t, game.cam);
  for (const s of w.sites) drawSite(ctx, w, s, t, game.cam);

  // Kapal Merdeka-1 (kecuali di title — kapal parkir di stasiun tetap digambar).
  drawShip(ctx, w, t, game);
}

function drawHomeStation(ctx, w, t, cam) {
  const { x, y } = w.home;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.15);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, w.home.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-w.home.radius - 16, 0);
  ctx.lineTo(w.home.radius + 16, 0);
  ctx.moveTo(0, -w.home.radius - 16);
  ctx.lineTo(0, w.home.radius + 16);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.font = FONT(16);
  ctx.textAlign = 'center';
  const homeLabel = 'STASIUN MERDEKA [E] DOCK';
  if (!labelHitsHUD(ctx, homeLabel, x, y - w.home.radius - 22, cam, 16)) ctx.fillText(homeLabel, x, y - w.home.radius - 22);
  // Penanda dock bila dekat.
  const d = Math.hypot(w.ship.x - x, w.ship.y - y);
  if (d < CFG.dockRange + w.home.radius) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(x, y, w.home.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawPlanet(ctx, w, p, t, cam) {
  ctx.save();
  ctx.translate(p.x, p.y);
  // Cincin.
  if (p.ring) {
    ctx.strokeStyle = 'rgba(220,200,160,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.9, p.radius * 0.55, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,200,160,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 2.2, p.radius * 0.7, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Badan planet: gradasi + bercak.
  const g = ctx.createRadialGradient(-p.radius * 0.35, -p.radius * 0.35, p.radius * 0.1, 0, 0, p.radius);
  g.addColorStop(0, lighten(p.color));
  g.addColorStop(1, p.color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(p.radius * 0.25, p.radius * 0.3, p.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-p.radius * 0.4, -p.radius * 0.2, p.radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Label + status scan (disembunyikan bila menabrak panel HUD).
  ctx.fillStyle = p.scanned ? '#7ddc5f' : '#ffffff';
  ctx.font = FONT(17);
  ctx.textAlign = 'center';
  const planetLabel = p.scanned ? `✓ ${p.name}` : `? ${p.name}`;
  if (!labelHitsHUD(ctx, planetLabel, p.x, p.y - p.radius - 12, cam, 17)) ctx.fillText(planetLabel, 0, -p.radius - 12);
  if (!p.scanned) {
    ctx.fillStyle = '#ffd166';
    ctx.font = FONT(24);
    ctx.fillText('?', 0, 8);
  }
  // Ring scan progress di planet yang sedang di-scan.
  if (w.scanTarget === p && w.scanProgress > 0) drawScanRing(ctx, w, 0, 0, p.radius + 18);
  ctx.restore();
}

function drawSite(ctx, w, s, t, cam) {
  const p = w.planets[s.planet];
  const revealed = s.scanned || w.revealedSites.has(s.id);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = s.color;
  ctx.strokeStyle = s.scanned ? '#7ddc5f' : s.color;
  ctx.lineWidth = 2;
  if (s.type === 'station') {
    ctx.fillRect(-7, -7, 14, 14);
    ctx.strokeRect(-10, -10, 20, 20);
  } else if (s.type === 'ruins') {
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(9, 8); ctx.lineTo(-9, 8); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (s.type === 'asteroid') {
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(10, 6, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(3, -2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Anomaly: bintang ungu berdenyut di situs yang menyimpan anomaly.
  if (s.anomaly && !s.scanned) {
    const pulse = 0.6 + 0.4 * Math.sin(t * 5);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = s.anomaly.color;
    ctx.font = FONT(22);
    ctx.textAlign = 'center';
    if (!labelHitsHUD(ctx, '✦', s.x, s.y - 18, cam, 22)) ctx.fillText('✦', 0, -18);
    ctx.globalAlpha = 1;
  }
  if (!revealed) {
    ctx.fillStyle = '#ffd166';
    ctx.font = FONT(15);
    ctx.textAlign = 'center';
    if (!labelHitsHUD(ctx, '?', s.x, s.y - 16, cam, 15)) ctx.fillText('?', 0, -16);
  } else if (!s.scanned) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = FONT(11);
    ctx.textAlign = 'center';
    if (!labelHitsHUD(ctx, s.label, s.x, s.y - 16, cam, 11)) ctx.fillText(s.label, 0, -16);
  }
  if (w.scanTarget === s && w.scanProgress > 0) drawScanRing(ctx, w, 0, 0, 30);
  ctx.restore();
}

function drawScanRing(ctx, w, x, y, r) {
  ctx.strokeStyle = 'rgba(126,232,211,0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7ee8d3';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + w.scanProgress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7ee8d3';
  ctx.font = FONT(18);
  ctx.textAlign = 'center';
  ctx.fillText(`SCAN ${Math.floor(w.scanProgress * 100)}%`, x, y + r + 26);
}

function drawShip(ctx, w, t, game) {
  const s = w.ship;
  ctx.save();
  ctx.translate(s.x, s.y);
  // Jejak thrust.
  if (game.thrusting) {
    const flick = 14 + 8 * Math.sin(t * 40);
    ctx.fillStyle = 'rgba(255,170,60,0.85)';
    ctx.beginPath();
    ctx.moveTo(-14, 7);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-14, -7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.rotate(s.angle);
  // Siluet kapal Merdeka-1: badan panah + sayap + kokpit.
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-12, -11); ctx.lineTo(-7, 0); ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(-12, -13, 16, 4);
  ctx.fillRect(-12, 9, 16, 4);
  ctx.fillStyle = '#7ee8d3';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Lingkaran jangkauan scan (tipis) saat ada target dekat.
  if (w.scanTarget) {
    ctx.strokeStyle = 'rgba(126,232,211,0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(s.x, s.y, CFG.scanRange, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 70);
  const g = Math.min(255, ((n >> 8) & 255) + 70);
  const b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}

// ---- HUD: angka BESAR, terbaca saat diperkecil ----
function panel(ctx, x, y, pw, ph) {
  ctx.fillStyle = 'rgba(3,8,20,0.62)';
  ctx.fillRect(x, y, pw, ph);
  ctx.strokeStyle = 'rgba(140,180,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, pw, ph);
}

function drawHUD(ctx, game) {
  const { world: w, state } = game;
  const s = w.ship;

  // Kiri-atas: FUEL angka besar + HULL bar.
  panel(ctx, 16, 14, 250, 108);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(15);
  ctx.fillText('FUEL', 30, 40);
  ctx.fillStyle = s.fuel < 25 ? '#ff5d5d' : '#ffd166';
  ctx.font = FONT(46);
  ctx.fillText(`${Math.ceil(s.fuel)}`, 30, 84);
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(15);
  ctx.fillText('/ 100', 108, 84);
  ctx.fillStyle = '#26324a';
  ctx.fillRect(30, 94, 222, 12);
  ctx.fillStyle = s.fuel < 25 ? '#ff5d5d' : '#ffd166';
  ctx.fillRect(30, 94, 222 * (s.fuel / 100), 12);
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(13);
  ctx.fillText(`HULL ${Math.ceil(s.hull)}`, 30, 116 - 0);
  ctx.fillStyle = '#26324a';
  ctx.fillRect(150, 104, 102, 8);
  ctx.fillStyle = s.hull < 30 ? '#ff5d5d' : '#7ddc5f';
  ctx.fillRect(150, 104, 102 * (s.hull / 100), 8);

  // Tengah-atas: PLANETS CHARTED x/12 besar + kuota + timer + skor.
  panel(ctx, W / 2 - 210, 14, 420, 108);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(15);
  ctx.fillText('PLANETS CHARTED', W / 2, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(44);
  ctx.fillText(`${w.planetsCharted}/12`, W / 2, 82);
  ctx.fillStyle = '#7ee8d3';
  ctx.font = FONT(15);
  ctx.fillText(`RESOURCE ${w.collectedTotal}/${CFG.quotaTotal}   •   SKOR ${w.score}   •   ⏱ ${fmtTime(w.time)}`, W / 2, 108);

  // Kanan-atas: 6 resource + angka.
  panel(ctx, W - 266, 14, 250, 190);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(15);
  ctx.fillText('CARGO — RESOURCE', W - 252, 40);
  RESOURCES.forEach((r, i) => {
    const y = 66 + i * 22;
    ctx.fillStyle = r.color;
    ctx.fillRect(W - 252, y - 11, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(17);
    ctx.fillText(r.key, W - 234, y + 2);
    ctx.textAlign = 'right';
    ctx.fillText(`${w.cargo[r.key]}`, W - 30, y + 2);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(13);
  ctx.fillText(`ANOMALI ${w.anomaliesFound}/9   •   SITUS ${w.sitesCharted}/48`, W - 252, 196);

  // Bawah-kiri: LOG penemuan (3 baris terakhir).
  const lines = w.log.slice(-3);
  panel(ctx, 16, H - 108, 560, 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(13);
  ctx.fillText('LOGBOOK — PENEMUAN TERAKHIR', 30, H - 84);
  ctx.font = MONO(15);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#ffffff' : '#9fb4d8';
    ctx.fillText(`› ${line}`, 30, H - 58 + i * 22);
  });

  // Bawah-kanan: minimap sistem + titik kapal + "?" planet belum di-scan.
  drawMinimap(ctx, game);

  // Petunjuk kontrol (di bawah panel atas — jauh dari log bawah).
  if (state !== 'complete') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(200,215,255,0.75)';
    ctx.font = FONT(13);
    ctx.fillText('W/↑ thrust   A/D putar   S rem   SPACE tahan SCAN   E dock   M peta   P pause   R restart', W / 2, 144);
  }

  // Peringatan fuel rendah (di bawah zona banner).
  if (s.fuel < 25 && !w.complete) {
    ctx.fillStyle = '#ff5d5d';
    ctx.font = FONT(24);
    ctx.textAlign = 'center';
    ctx.fillText('⚠ FUEL RENDAH — KEMBALI KE STASIUN MERDEKA [E] ⚠', W / 2, 250);
  }
  if (w.flareWarn) {
    ctx.fillStyle = '#ffd166';
    ctx.font = FONT(22);
    ctx.textAlign = 'center';
    ctx.fillText('⚠ SOLAR FLARE DALAM 5 DTK — MENJAUH DARI BINTANG ⚠', W / 2, 278);
  }
}

function drawMinimap(ctx, game) {
  const { world: w } = game;
  const mw = 230, mh = 150, mx = W - mw - 16, my = H - mh - 16;
  panel(ctx, mx, my, mw, mh);
  const scale = Math.min((mw - 20) / (CFG.worldRadius * 2), (mh - 28) / (CFG.worldRadius * 2 * 0.96));
  const cx = mx + mw / 2, cy = my + mh / 2 + 8;
  const px = (x) => cx + x * scale, py = (y) => cy + y * scale;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(px(0), py(0), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(px(w.home.x), py(w.home.y), 3, 0, Math.PI * 2);
  ctx.fill();
  for (const p of w.planets) {
    if (p.scanned) {
      ctx.fillStyle = '#7ddc5f';
      ctx.beginPath();
      ctx.arc(px(p.x), py(p.y), 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffd166';
      ctx.font = FONT(13);
      ctx.textAlign = 'center';
      ctx.fillText('?', px(p.x), py(p.y) + 4);
    }
  }
  // Kapal: segitiga putih berdenyut.
  const s = w.ship;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px(s.x), py(s.y), 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px(s.x), py(s.y), 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(11);
  ctx.textAlign = 'left';
  ctx.fillText('MINIMAP — ? = BELUM DI-SCAN', mx + 10, my + 14);
}

// Banner discovery di tengah-atas (di bawah baris hint).
function drawBanner(ctx, w) {
  const b = w.banner;
  const y = 158;
  panel(ctx, W / 2 - 330, y, 660, 64);
  ctx.textAlign = 'center';
  ctx.fillStyle = b.color;
  ctx.font = FONT(26);
  ctx.fillText(`✦ ${b.title} ✦`, W / 2, y + 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(16);
  ctx.fillText(b.text, W / 2, y + 54);
}

// ---- Layar: title / pause / complete / peta besar ----
function drawTitle(ctx, game) {
  const { world: w } = game;
  ctx.fillStyle = 'rgba(2,4,12,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7ee8d3';
  ctx.font = FONT(20);
  ctx.fillText('SURVEY SHIP MERDEKA-1  •  SISTEM BINTANG MERDEKA', W / 2, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(64);
  ctx.fillText('NUSANTARA', W / 2, 168);
  ctx.fillText('DEEP FIELD', W / 2, 238);
  ctx.fillStyle = '#ffd166';
  ctx.font = FONT(26);
  ctx.fillText('12 PLANETS  •  48 SITES  •  6 RESOURCES  •  9 ANOMALIES  •  1 LOGBOOK', W / 2, 288);
  ctx.fillStyle = '#cfe0ff';
  ctx.font = FONT(18);
  ctx.fillText('Terbang ke planet & situs, tahan SPACE untuk SCAN, kumpulkan resource,', W / 2, 348);
  ctx.fillText('isi fuel di STASIUN MERDEKA. Chart 12/12 planet + 1200 resource = MISSION COMPLETE.', W / 2, 376);
  ctx.fillText('Planet luar lebih kaya — tapi lebih jauh. Fuel & waktu adalah keputusanmu.', W / 2, 404);
  ctx.fillStyle = '#8fb4ff';
  ctx.font = MONO(16);
  ctx.fillText('W/↑ thrust    A/D putar    S rem    SPACE scan    E dock    M peta    P pause    R restart', W / 2, 452);
  const blink = 0.6 + 0.4 * Math.sin(game.t * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(26);
  ctx.fillText('— ENTER / KLIK UNTUK MULAI —', W / 2, 520);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(15);
  ctx.fillText('Hati-hati: sabuk asteroid, solar flare, dan gravity well bintang.', W / 2, 566);
  ctx.fillText('9 anomaly tersembunyi mengubah langkahmu berikut.', W / 2, 590);
  ctx.fillStyle = 'rgba(200,215,255,0.6)';
  ctx.font = FONT(13);
  ctx.fillText('NUSANTARA DEEP FIELD — game survei antariksa orisinal • kapal Merdeka-1 • tanpa aset berhak cipta', W / 2, H - 24);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(2,4,12,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(48);
  ctx.fillText('PAUSED — JEDA', W / 2, H / 2 - 10);
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(18);
  ctx.fillText('P / Esc lanjut  •  R restart survei', W / 2, H / 2 + 30);
}

function drawComplete(ctx, game) {
  const { world: w } = game;
  ctx.fillStyle = 'rgba(2,6,14,0.78)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, 90, 720, 600);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7ddc5f';
  ctx.font = FONT(52);
  ctx.fillText('★ MISSION COMPLETE ★', W / 2, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(26);
  ctx.fillText('LOGBOOK 12/12 PLANET — SISTEM MERDEKA TERSURVEI PENUH', W / 2, 212);
  ctx.fillStyle = '#ffd166';
  ctx.font = FONT(22);
  ctx.fillText(`WAKTU MISI  ${fmtTime(w.time)}     •     SKOR AKHIR  ${w.score}`, W / 2, 252);
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(18);
  ctx.fillText('RESOURCE TERKUMPUL', W / 2, 296);
  RESOURCES.forEach((r, i) => {
    const y = 330 + i * 30;
    ctx.fillStyle = r.color;
    ctx.fillRect(W / 2 - 190, y - 13, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(20);
    ctx.textAlign = 'left';
    ctx.fillText(`${r.key} — ${r.name}`, W / 2 - 168, y + 2);
    ctx.textAlign = 'right';
    ctx.fillText(`${w.collected[r.key]}`, W / 2 + 190, y + 2);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#7ee8d3';
  ctx.font = FONT(20);
  ctx.fillText(`TOTAL ${w.collectedTotal} RESOURCE  •  ${w.anomaliesFound}/9 ANOMALI  •  ${w.sitesCharted}/48 SITUS  •  ${w.soldTotal} TERJUAL`, W / 2, 522);
  ctx.fillStyle = '#cfe0ff';
  ctx.font = FONT(17);
  const last = w.log.slice(-2);
  last.forEach((line, i) => ctx.fillText(`› ${line}`, W / 2, 556 + i * 24));
  const blink = 0.6 + 0.4 * Math.sin(game.t * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(22);
  ctx.fillText('— R UNTUK SURVEI LAGI —', W / 2, 648);
  ctx.globalAlpha = 1;
}

function drawBigMap(ctx, game) {
  const { world: w } = game;
  ctx.fillStyle = 'rgba(2,4,12,0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(28);
  ctx.fillText('PETA SISTEM MERDEKA — M UNTUK TUTUP', W / 2, 48);
  const scale = 340 / CFG.worldRadius;
  const cx = W / 2, cy = H / 2 + 20;
  const px = (x) => cx + x * scale, py = (y) => cy + y * scale;
  ctx.strokeStyle = 'rgba(120,160,255,0.25)';
  for (const p of w.planets) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, p.a * scale, p.b * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();
  for (const p of w.planets) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), Math.max(5, p.radius * 0.32), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.scanned ? '#7ddc5f' : '#ffffff';
    ctx.font = FONT(14);
    ctx.textAlign = 'left';
    ctx.fillText(p.scanned ? `✓ ${p.name}` : `? ${p.name}`, px(p.x) + 10, py(p.y) + 5);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px(w.ship.x), py(w.ship.y), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(15);
  ctx.textAlign = 'left';
  ctx.fillText('▲ MERDEKA-1', px(w.ship.x) + 10, py(w.ship.y) + 5);
  ctx.fillStyle = '#8fb4ff';
  ctx.font = FONT(16);
  ctx.textAlign = 'center';
  ctx.fillText('✓ = sudah di-chart   •   ? = belum di-scan   •   ▲ = kapalmu', W / 2, H - 30);
}
