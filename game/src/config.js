// NUSANTARA DEEP FIELD — tuning & content tables (satu tugas: konfigurasi saja).
// Survey Ship Merdeka-1: 12 planets, 48 sites, 6 resources, 9 anomalies, 1 logbook.

export const CFG = {
  seed: 1,
  worldRadius: 4300,
  starRadius: 150,
  starGravity: 120000,
  flareRadius: 1050,
  beltInner: 1980,
  beltOuter: 2260,
  shipThrust: 155,
  shipTurn: 3.6,
  shipMaxSpeed: 430,
  shipFuelMax: 100,
  shipHullMax: 100,
  fuelBurnPerSec: 1.15,
  brakeStrength: 2.8,
  scanRange: 170,
  scanSeconds: 2.6,
  dockRange: 140,
  quotaTotal: 1200,
  viewW: 1280,
  viewH: 800,
};

// 6 resource — nilai jual per unit (skor) dan warna HUD.
export const RESOURCES = [
  { key: 'ORE',   name: 'Bijih ORE',    color: '#c98f4e', value: 1 },
  { key: 'H2O',   name: 'Air H2O',      color: '#4db2ff', value: 2 },
  { key: 'He3',   name: 'Helium-3',     color: '#7ee8d3', value: 5 },
  { key: 'BIO',   name: 'Biomassa',     color: '#7ddc5f', value: 4 },
  { key: 'CRYO',  name: 'Kristal CRYO', color: '#9ecbff', value: 3 },
  { key: 'RELIC', name: 'Relik Kuno',   color: '#e0aaff', value: 10 },
];

// 12 planet — orbit makin jauh = makin kaya. KRAKATAU & SEMERU bercincin.
export const PLANET_DEFS = [
  { name: 'SRIKANDI',   color: '#b5651d', radius: 30, ring: false, orbit: 520 },
  { name: 'GARUDA',     color: '#d97b29', radius: 36, ring: false, orbit: 780 },
  { name: 'KOMODO',     color: '#8a6d3b', radius: 42, ring: false, orbit: 1040 },
  { name: 'BOROBUDUR',  color: '#7a8a99', radius: 34, ring: false, orbit: 1300 },
  { name: 'MAJAPAHIT',  color: '#4f9d69', radius: 48, ring: false, orbit: 1560 },
  { name: 'SRIWIJAYA',  color: '#3f7fb5', radius: 52, ring: false, orbit: 1820 },
  { name: 'KRAKATAU',   color: '#c94f3d', radius: 58, ring: true,  orbit: 2100 },
  { name: 'RINJANI',    color: '#5fb8a6', radius: 44, ring: false, orbit: 2400 },
  { name: 'BROMO',      color: '#e0a13e', radius: 40, ring: false, orbit: 2720 },
  { name: 'SEMERU',     color: '#8e6fc0', radius: 50, ring: true,  orbit: 3060 },
  { name: 'MERAPI',     color: '#d3d3d3', radius: 38, ring: false, orbit: 3420 },
  { name: 'JAYAWIJAYA', color: '#aee6ff', radius: 56, ring: false, orbit: 3800 },
];

// 9 anomaly — tiap penemuan mengubah langkah berikut.
export const ANOMALIES = [
  { id: 'signal',   name: 'SINYAL ASING',    color: '#c77dff', effect: 'Rute pintas terbuka: burn fuel -50% selama 60 dtk' },
  { id: 'artifact', name: 'ARTEFAK KUNO',    color: '#ffd166', effect: 'Artefak menyala: +30 FUEL gratis' },
  { id: 'storm',    name: 'BADAI ION',       color: '#ff5d8f', effect: 'Badai menutup sektor ini 30 dtk — hull terkikis di dalamnya' },
  { id: 'ai',       name: 'AI TUA',          color: '#7ee8d3', effect: 'AI tua membocorkan peta: 2 situs terdekat terungkap' },
  { id: 'comet',    name: 'JEJAK KOMET',     color: '#9ecbff', effect: 'Jejak komet: +40 CRYO, scan berikutnya instan' },
  { id: 'lens',     name: 'LENSA GRAVITASI', color: '#f1fa8c', effect: 'Lensa membelokkan ruang: kapal terlontar ke planet berikut' },
  { id: 'whale',    name: 'PAUS VOID',       color: '#7ddc5f', effect: 'Paus void jinak: +60 BIO, ia mengawalmu sebentar' },
  { id: 'capsule',  name: 'KAPSUL WAKTU',    color: '#e0aaff', effect: 'Kapsul waktu 2145: +25 RELIC, +500 skor' },
  { id: 'crystal',  name: 'GUA KRISTAL',     color: '#4db2ff', effect: 'Gua kristal: +80 ORE, +50 H2O' },
];

export const SITE_TYPES = [
  { key: 'station',  label: 'STASIUN',         color: '#ffd166' },
  { key: 'ruins',    label: 'RERUNTUHAN',      color: '#e0aaff' },
  { key: 'asteroid', label: 'LADANG ASTEROID', color: '#c98f4e' },
  { key: 'moon',     label: 'BULAN',           color: '#d3d3d3' },
];
