import * as THREE from 'three';
import { createWorld } from './game/World.js';
import { CameraController, POV_ORDER } from './game/CameraController.js';
import { WallSystem, WALL_COST_PER_UNIT } from './game/WallSystem.js';
import { ZombieSystem } from './game/ZombieSystem.js';
import { TurretSystem, TURRET_CONFIGS } from './game/TurretSystem.js';
import { EffectsSystem } from './game/EffectsSystem.js';
import { HeroSystem, HERO_CLASSES } from './game/HeroSystem.js';
import { EventSystem } from './game/EventSystem.js';
import { EconomySystem, ECONOMY_CONFIGS } from './game/EconomySystem.js';
import { sfx } from './game/SoundFX.js';
import { ICONS } from './game/Icons.js';
import { WeatherSystem } from './game/WeatherSystem.js';

// ===== Error boundary: cegah layar putih =====
window.addEventListener('error', (e) => {
  showFatalOverlay(`JavaScript Error: ${e.message}`);
});
window.addEventListener('unhandledrejection', (e) => {
  showFatalOverlay(`Promise Rejection: ${e.reason && e.reason.message ? e.reason.message : e.reason}`);
});
function showFatalOverlay(msg) {
  if (document.getElementById('fatal-overlay')) return;
  const ov = document.createElement('div');
  ov.id = 'fatal-overlay';
  ov.style.cssText = 'position:fixed;inset:0;background:#0b1220;color:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:9999;font-family:system-ui,sans-serif;padding:24px;text-align:center;gap:12px';
  ov.innerHTML = `<div style="font-size:40px">⚠️</div>
    <div style="font-size:18px;font-weight:800">Terjadi kesalahan</div>
    <div style="font-size:13px;color:#94a3b8;max-width:480px;word-break:break-word">${msg}</div>
    <button onclick="location.reload()" style="background:#3b82f6;border:none;color:#fff;padding:10px 20px;border-radius:10px;font-size:14px;font-weight:700;cursor:pointer">Muat Ulang</button>`;
  document.body.appendChild(ov);
}

const container = document.getElementById('game-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14181f);
scene.fog = new THREE.Fog(0x14181f, 45, 85);

// Sky dome gradasi (real 3D: langit dengan horizon)
const skyGeo = new THREE.SphereGeometry(120, 24, 16);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color(0x6f9ed8) },
    bottomColor: { value: new THREE.Color(0xb8cfe0) },
    offset: { value: 60 },
    exponent: { value: 0.6 }
  },
  vertexShader: `
    varying vec3 vWorldPosition;
    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 bottomColor;
    uniform float offset;
    uniform float exponent;
    varying vec3 vWorldPosition;
    void main() {
      float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
      gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
    }`
});
const skyDome = new THREE.Mesh(skyGeo, skyMat);
skyDome.frustumCulled = false;
scene.add(skyDome);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 150);
const camCtrl = new CameraController(camera);

const renderer = (() => {
  try {
    const r = new THREE.WebGLRenderer({ antialias: true });
    return r;
  } catch (err) {
    showFatalOverlay(`WebGL tidak tersedia di perangkat ini. ${err.message}`);
    throw err;
  }
})();
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
container.appendChild(renderer.domElement);

// Lighting — setup lebih sinematik & 'real 3D'
const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
scene.add(ambientLight);
// Hemisphere: langit vs tanah (gradasi alami)
const hemiLight = new THREE.HemisphereLight(0xbfd8ff, 0x3a2a1a, 0.55);
scene.add(hemiLight);
const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
dirLight.position.set(18, 34, 16);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 90;
dirLight.shadow.bias = -0.0005;
const d = 38;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);
// Fill light halus dari sisi berlawanan (kurangi kontras keras)
const fillLight = new THREE.DirectionalLight(0x9ab8e8, 0.35);
fillLight.position.set(-20, 12, -18);
scene.add(fillLight);

let theme = 'forest';
const world = createWorld(scene, theme);
const wallSystem = new WallSystem(scene);
const effectsSystem = new EffectsSystem(scene, camera);
const zombieSystem = new ZombieSystem(scene, wallSystem, effectsSystem);
const turretSystem = new TurretSystem(scene, zombieSystem, effectsSystem);
const heroSystem = new HeroSystem(scene, zombieSystem, effectsSystem, wallSystem);
const eventSystem = new EventSystem();
const economySystem = new EconomySystem(scene);
const weatherSystem = new WeatherSystem(scene, effectsSystem);
// Zombie perlu referensi hero & economy untuk menyerangnya (set setelah semuanya ada)
zombieSystem.heroSystem = heroSystem;
zombieSystem.economySystem = economySystem;
zombieSystem.onBuildingDestroyed = (b) => {
  state.incomePerSec = Math.max(0, state.incomePerSec - b.income);
  eventBanner.textContent = `${b.name} hancur! Income -${b.income}/s`;
  sfx.explosion();
  updateHUD();
};
// Efek percikan saat bangunan kena damage
economySystem.onDamage = (b, amount) => {
  effectsSystem.spawnBurst(b.group.position, 0x94a3b8, 3, 3);
};
economySystem.onDestroyed = (b) => {
  effectsSystem.spawnBurst(b.group.position, 0x94a3b8, 22, 7);
  effectsSystem.spawnRing(b.group.position, 0x94a3b8, 2.5);
  effectsSystem.addShake(0.4);
};

// Difficulty presets — kontrol realisme & kekerasan
const DIFFICULTY = {
  normal: {
    label: 'Normal',
    startGold: 250,
    enemyHpMult: 1.0,
    enemySpeedMult: 1.0,
    enemyDmgMult: 1.0,
    goldMult: 1.0,
    negativeBias: 0.0,
    sky: 0x14181f,
    fog: 0x14181f,
    fogNear: 45,
    fogFar: 85,
    ambient: 0.65,
    twilight: false
  },
  hard: {
    label: 'Hard',
    startGold: 210,
    enemyHpMult: 1.35,
    enemySpeedMult: 1.12,
    enemyDmgMult: 1.3,
    goldMult: 0.85,
    negativeBias: 0.45,
    sky: 0x151a29,
    fog: 0x171c2e,
    fogNear: 38,
    fogFar: 72,
    ambient: 0.55,
    twilight: true
  },
  nightmare: {
    label: 'Nightmare',
    startGold: 180,
    enemyHpMult: 1.8,
    enemySpeedMult: 1.28,
    enemyDmgMult: 1.6,
    goldMult: 0.7,
    negativeBias: 0.9,
    sky: 0x0d0f1a,
    fog: 0x0e111f,
    fogNear: 30,
    fogFar: 60,
    ambient: 0.4,
    twilight: true
  }
};

// Biome bonus per map (N-217)
const BIOME_BONUS = {
  forest: { incomeMult: 1.10, label: 'Hutan: income +10%' },
  desert: { fireDmgMult: 1.25, label: 'Gurun: fire dmg +25%' },
  snow: { slowBonus: 0.2, label: 'Salju: slow +20%' }
};
let biomeBonus = BIOME_BONUS.forest;

// Game State
const state = {
  gold: 250,
  incomePerSec: 2,
  coreLevel: 1,
  coreHp: 500,
  maxCoreHp: 500,
  wave: 1,
  waveActive: false,
  autoWave: false,
  activeTool: 'wall',
  selectedEntity: null,
  isGameOver: false,
  paused: false,
  speed: 1,
  kills: 0,
  goldEarned: 0,
  materials: 0,   // resource kedua (N-207)
  timeOfDay: 0,
  dayNight: true,
  mode: 'campaign',   // 'campaign' | 'survive'
  heroClass: 'rifleman',
  lastSurviveBonus: 0, // cegah bonus survive berulang tiap frame
  choiceActive: false,  // kartu pilihan antar-wave
  choiceBuff: {},       // buff aktif dari pilihan
  metaBonus: { startGold: 0, globalDmg: 0, startHp: 0, armor: 0 },
  // Campaign (N-181)
  campaignMission: null,
  missionProgress: 0,
  missionTarget: 0,
  // Daily challenge (N-182)
  daily: null,
  inLobby: true,  // cegah gameplay UI/overlay muncul saat lobby
};

// DOM Elements
const goldEl = document.getElementById('gold-display');
const incomeEl = document.getElementById('income-display');
const materialEl = document.getElementById('material-display');
const btnConvert = document.getElementById('btn-convert');
const coreHpBar = document.getElementById('core-hp-bar');
const coreHpText = document.getElementById('core-hp-text');
const waveEl = document.getElementById('wave-display');
const killEl = document.getElementById('kill-display');
const btnNextWave = document.getElementById('btn-next-wave');
const btnAutoWave = document.getElementById('btn-auto-wave');
const btnSpeed = document.getElementById('btn-speed');
const btnPause = document.getElementById('btn-pause');
const btnMute = document.getElementById('btn-mute');
const btnUpgCore = document.getElementById('btn-upg-core');
const btnTutorial = document.getElementById('btn-tutorial');
const tutorialModal = document.getElementById('tutorial-modal');
const btnCloseTutorial = document.getElementById('btn-close-tutorial');
const lobbyModal = document.getElementById('lobby-modal');
const eventBanner = document.getElementById('event-banner');
const heroHpWrap = document.getElementById('hero-hp-wrap');
const heroHpBar = document.getElementById('hero-hp-bar');
const heroHpText = document.getElementById('hero-hp-text');
const ultWrap = document.getElementById('ult-wrap');
const ultFill = document.getElementById('ult-fill');
const ultLabel = document.getElementById('ult-label');
const btnUlt = document.getElementById('btn-ult');
const minimapCanvas = document.getElementById('minimap');
const tooltipEl = document.getElementById('tooltip');
const priorityRow = document.getElementById('priority-row');
const priorityBtns = document.querySelectorAll('.priority-btn');
const bankRow = document.getElementById('bank-row');
const bankSavingsEl = document.getElementById('bank-savings');
const btnDeposit = document.getElementById('btn-deposit');
const btnWithdraw = document.getElementById('btn-withdraw');
const skillModal = document.getElementById('skill-modal');
const btnSkill = document.getElementById('btn-skill');
const skillPointsTitle = document.getElementById('skill-points-title');
const btnSkillDmg = document.getElementById('btn-skill-dmg');
const btnSkillSpeed = document.getElementById('btn-skill-speed');
const btnSkillHp = document.getElementById('btn-skill-hp');
const btnCloseSkill = document.getElementById('btn-close-skill');
const skillDmgLabel = document.getElementById('skill-dmg-label');
const skillSpeedLabel = document.getElementById('skill-speed-label');
const skillHpLabel = document.getElementById('skill-hp-label');
const choiceModal = document.getElementById('choice-modal');
const choiceCards = document.getElementById('choice-cards');
const shopModal = document.getElementById('shop-modal');
const shopPurple = document.getElementById('shop-purple');
const shopList = document.getElementById('shop-list');
const btnOpenShop = document.getElementById('btn-open-shop');
const btnCloseShop = document.getElementById('btn-close-shop');
const camWrap = document.getElementById('campaign-select-wrap');
const camList = document.getElementById('campaign-list');
const missionObjEl = document.getElementById('mission-obj');

// ===== Tooltip statistik (hover item sidebar) =====
function bindTooltips() {
  document.querySelectorAll('[data-tooltip]').forEach((el) => {
    el.addEventListener('pointerenter', (e) => {
      tooltipEl.textContent = el.dataset.tooltip;
      tooltipEl.classList.remove('hidden');
      moveTooltip(e.clientX, e.clientY);
    });
    el.addEventListener('pointermove', (e) => moveTooltip(e.clientX, e.clientY));
    el.addEventListener('pointerleave', () => tooltipEl.classList.add('hidden'));
  });
}
function moveTooltip(x, y) {
  const pad = 14;
  const rect = tooltipEl.getBoundingClientRect();
  let tx = x + pad;
  let ty = y + pad;
  if (tx + rect.width > window.innerWidth) tx = x - rect.width - pad;
  if (ty + rect.height > window.innerHeight) ty = y - rect.height - pad;
  tooltipEl.style.left = `${tx}px`;
  tooltipEl.style.top = `${ty}px`;
}
bindTooltips();

// Range indicator ring for inspected turret
const rangeRing = new THREE.Mesh(
  new THREE.RingGeometry(0.95, 1.0, 48),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
);
rangeRing.rotation.x = -Math.PI / 2;
rangeRing.position.y = 0.08;
rangeRing.visible = false;
scene.add(rangeRing);

// Invalid placement red warning ring
const invalidRing = new THREE.Mesh(
  new THREE.RingGeometry(0.9, 1.35, 24),
  new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
);
invalidRing.rotation.x = -Math.PI / 2;
invalidRing.position.y = 0.12;
invalidRing.visible = false;
scene.add(invalidRing);
let invalidRingTimer = 0;

function isPlacementValid(pt) {
  if (pt.length() < 3.4) return false;
  for (const t of turretSystem.turrets) {
    if (t.group.position.distanceTo(pt) < 2.0) return false;
  }
  for (const b of economySystem.buildings) {
    if (b.group.position.distanceTo(pt) < 2.3) return false;
  }
  for (const w of wallSystem.segments) {
    const res = wallSystem.closestPointOnSegment(pt, w.start, w.end);
    if (res.dist < 1.2) return false;
  }
  return true;
}

function showInvalidPlacement(pt) {
  invalidRing.position.set(pt.x, 0.12, pt.z);
  invalidRing.visible = true;
  invalidRingTimer = 0.45;
  sfx.hurt();
  eventBanner.textContent = 'Tidak bisa menumpuk bangunan di area ini!';
}

// ===== Placement ghost preview (bentuk asli, opacity ~50%) =====
// Ghost menampilkan mesh ASLI bangunan/turret (semi-transparan) + ground disc
// sebagai footprint: hijau = aman, merah = nabrak.
const placementGhost = new THREE.Group();
const ghostDisc = new THREE.Mesh(
  new THREE.CircleGeometry(1, 24),
  new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.22, depthWrite: false })
);
ghostDisc.rotation.x = -Math.PI / 2;
ghostDisc.position.y = 0.05;
const ghostRing = new THREE.Mesh(
  new THREE.RingGeometry(0.92, 1.0, 32),
  new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })
);
ghostRing.rotation.x = -Math.PI / 2;
ghostRing.position.y = 0.07;
placementGhost.add(ghostDisc, ghostRing);
placementGhost.visible = false;
scene.add(placementGhost);

// Cache mesh ghost per tool (dibangun sekali, di-clone untuk preview)
const ghostMeshCache = {};
function getGhostMesh(tool) {
  if (ghostMeshCache[tool]) return ghostMeshCache[tool];
  let mesh = null;
  if (ECONOMY_CONFIGS[tool]) {
    mesh = economySystem.buildMesh(tool);
  } else if (TURRET_CONFIGS[tool]) {
    mesh = turretSystem.buildTurretMesh(tool).group;
  }
  if (mesh) {
    // jadikan semi-transparan
    mesh.traverse((c) => {
      if (c.isMesh && c.material) {
        c.material = new THREE.MeshBasicMaterial({
          color: c.material.color ? c.material.color.getHex() : 0xffffff,
          transparent: true,
          opacity: 0.5,
          depthWrite: false
        });
      }
    });
    ghostMeshCache[tool] = mesh;
  }
  return mesh;
}

const GHOST_RADIUS = {
  farm: 1.1, house: 1.1, shop: 1.15, bank: 1.2,
  solar: 1.05, generator: 1.1, battery: 1.15,
  wall: 0.6, mg: 0.85, cannon: 0.95, frost: 0.9,
  laser: 0.9, flame: 0.9, sniper: 0.95, aa: 0.9,
  railgun: 1.0, disruptor: 1.1, mine: 0.7
};

function isBuildTool() {
  return ECONOMY_CONFIGS[state.activeTool] || TURRET_CONFIGS[state.activeTool];
}

function updatePlacementGhost(clientX, clientY) {
  if (!isBuildTool() || state.isGameOver || state.paused) {
    placementGhost.visible = false;
    return;
  }
  const pt = getGroundPoint(clientX, clientY);
  if (!pt) {
    placementGhost.visible = false;
    return;
  }
  const valid = isPlacementValid(pt);
  const radius = GHOST_RADIUS[state.activeTool] || 1;
  const col = valid ? 0x22c55e : 0xef4444;
  ghostDisc.material.color.setHex(col);
  ghostRing.material.color.setHex(col);
  ghostDisc.scale.setScalar(radius);
  ghostRing.scale.setScalar(radius);
  placementGhost.position.set(pt.x, 0, pt.z);
  placementGhost.visible = true;

  // Pakai mesh asli (kalau ada) sebagai bentuk ghost, tint ikut valid
  const shapeMesh = getGhostMesh(state.activeTool);
  if (shapeMesh) {
    if (!placementGhost.children.includes(shapeMesh)) placementGhost.add(shapeMesh);
    shapeMesh.traverse((c) => {
      if (c.isMesh && c.material) c.material.color.setHex(col === 0x22c55e ? 0x22c55e : 0xef4444);
    });
    shapeMesh.visible = true;
  }
}

function hidePlacementGhost() {
  placementGhost.visible = false;
  for (const m of Object.values(ghostMeshCache)) {
    if (m && m.visible) m.visible = false;
  }
}
const inspectorPanel = document.getElementById('inspector-panel');
const inspectorTitle = document.getElementById('inspector-title');
const inspectorStats = document.getElementById('inspector-stats');
const btnUpgrade = document.getElementById('btn-upgrade');
const btnSell = document.getElementById('btn-sell');
const btnCloseInspector = document.getElementById('btn-close-inspector');
const gameoverModal = document.getElementById('gameover-modal');
const gameoverStats = document.getElementById('gameover-stats');
const pauseModal = document.getElementById('pause-modal');
const pauseStats = document.getElementById('pause-stats');
const btnResume = document.getElementById('btn-resume');
const btnRestartPause = document.getElementById('btn-restart-pause');
const btnLobbyPause = document.getElementById('btn-lobby-pause');

// ---- Persistence (best stats) ----
const SAVE_KEY = 'towerdefance_stats_v1';
function loadStats() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY)) || { bestWave: 0, totalKills: 0, bestGold: 0 };
  } catch {
    return { bestWave: 0, totalKills: 0, bestGold: 0 };
  }
}
function saveStats() {
  const s = loadStats();
  s.bestWave = Math.max(s.bestWave, state.wave);
  s.totalKills += state.kills;
  s.bestGold = Math.max(s.bestGold, state.goldEarned);
  localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  return s;
}

// ===== Meta-progresi (N-206): koin ungu persisten antar-run =====
const META_KEY = 'towerdefance_meta_v1';
function loadMeta() {
  try {
    return JSON.parse(localStorage.getItem(META_KEY)) || { purple: 0, upgrades: {} };
  } catch {
    return { purple: 0, upgrades: {} };
  }
}
function saveMeta(m) {
  localStorage.setItem(META_KEY, JSON.stringify(m));
}
// Naikkan koin ungu saat game over (berdasarkan capaian run)
function grantMetaReward() {
  const m = loadMeta();
  const earned = Math.max(0, Math.floor(state.wave / 3)) + Math.floor(state.kills / 50) + (state.wave >= 10 ? 2 : 0);
  if (earned > 0) {
    m.purple += earned;
    saveMeta(m);
  }
  return earned;
}
const META_UPGRADES = {
  startGold: { name: 'Start +100 Gold', cost: 15, max: 5, desc: '+100 gold saat mulai run', apply: (lvl) => {} },
  globalDmg: { name: 'Damage Global +5%', cost: 20, max: 10, desc: '+5% damage semua unit per level', apply: (lvl) => {} },
  startHp: { name: 'Start +100 Core HP', cost: 10, max: 8, desc: '+100 HP inti saat mulai', apply: (lvl) => {} },
  armor: { name: 'Zombie -5% Damage', cost: 25, max: 5, desc: '-5% damage zombie per level', apply: (lvl) => {} }
};
// Terapkan upgrade meta ke run yang baru mulai
function applyMetaToRun() {
  const m = loadMeta();
  const up = m.upgrades || {};
  state.metaBonus = {
    startGold: (up.startGold || 0) * 100,
    globalDmg: (up.globalDmg || 0) * 0.05,
    startHp: (up.startHp || 0) * 100,
    armor: (up.armor || 0) * 0.05,
    fireRate: (up.fireRate || 0) * 0.04,
    incomeStart: (up.incomeStart || 0),
    turretStart: (up.turretStart || 0),
    convRate: (up.convRate || 0) * 10
  };
  state.gold += state.metaBonus.startGold;
  state.incomePerSec += state.metaBonus.incomeStart;
  state.maxCoreHp += state.metaBonus.startHp;
  state.coreHp = Math.min(state.maxCoreHp, state.coreHp + state.metaBonus.startHp);
  // Mulai dengan turret MG extra (research)
  for (let i = 0; i < state.metaBonus.turretStart; i++) {
    const a = (i / Math.max(1, state.metaBonus.turretStart)) * Math.PI * 2;
    turretSystem.addTurret('mg', new THREE.Vector3(Math.cos(a) * 6, 0, Math.sin(a) * 6));
  }
}

// ===== Daily Challenge (N-182) =====
const DAILY_POOL = [
  { id: 'goldrush', name: 'Gold Rush', desc: 'Income +50% run ini', apply: () => { state.daily.income = true; }, target: 8 },
  { id: 'swarm', name: 'Swarm', desc: 'Wave punya +50% zombie, tapi reward +50%', apply: () => { state.daily.swarm = true; }, target: 8 },
  { id: 'frail', name: 'Frail Core', desc: 'Core -200 HP awal, tapi koin ungu double di misi', apply: () => { state.maxCoreHp = Math.max(300, state.maxCoreHp - 200); state.coreHp = Math.min(state.coreHp, state.maxCoreHp); }, target: 8 },
];
function getTodayKey() { return new Date().toISOString().slice(0, 10); }
function getDaily() {
  const m = loadMeta();
  if (m.dailyDate === getTodayKey() && m.daily) return m.daily;
  const d = { ...DAILY_POOL[Math.floor(Math.random() * DAILY_POOL.length)] }; // clone: hindari bocor ke pool
  m.daily = d;
  m.dailyDate = getTodayKey();
  saveMeta(m);
  return d;
}
function applyDaily() {
  state.daily = getDaily();
  if (state.daily.apply) state.daily.apply();
}

const CAMPAIGN = [
  { id: 1, name: 'Pos Depan', obj: 'survive', target: 5, desc: 'Bertahan 5 wave', reward: 5, gold: 80 },
  { id: 2, name: 'Dinding Baja', obj: 'walls', target: 12, desc: 'Bangun 12 segmen tembok', reward: 6, gold: 100 },
  { id: 3, name: 'Energi Baru', obj: 'energy', target: 4, desc: 'Bangun 4 bangunan energi (solar/generator/battery)', reward: 8, gold: 120 },
  { id: 4, name: 'Pemburu', obj: 'kills', target: 80, desc: 'Bunuh 80 zombie', reward: 8, gold: 120 },
  { id: 5, name: 'Benteng', obj: 'turrets', target: 8, desc: 'Pasang 8 turret', reward: 10, gold: 150 },
  { id: 6, name: 'Badai', obj: 'survive', target: 10, desc: 'Bertahan 10 wave', reward: 12, gold: 180 },
  { id: 7, name: 'Full Metal', obj: 'walls', target: 20, desc: 'Bangun 20 segmen tembok', reward: 14, gold: 200 },
  { id: 8, name: 'Mesin Perang', obj: 'turrets', target: 12, desc: 'Pasang 12 turret', reward: 16, gold: 220 },
  { id: 9, name: 'Pembersih', obj: 'kills', target: 200, desc: 'Bunuh 200 zombie', reward: 18, gold: 250 },
  { id: 10, name: 'Kota Terakhir', obj: 'survive', target: 15, desc: 'Bertahan 15 wave', reward: 25, gold: 350 },
];
function getCamProgress() {
  const m = state.campaignMission;
  if (!m) return 0;
  switch (m.obj) {
    case 'survive': return state.wave - 1;
    case 'kills': return state.kills;
    case 'walls': return wallSystem.segments.length;
    case 'turrets': return turretSystem.turrets.length;
    case 'energy': return economySystem.buildings.filter((b) => ['solar','generator','battery'].includes(b.kind)).length;
    default: return 0;
  }
}
function updateMissionUI() {
  if (!missionObjEl) return;
  const m = state.campaignMission;
  if (!m) { missionObjEl.style.display = 'none'; return; }
  missionObjEl.style.display = '';
  const prog = Math.min(m.target, getCamProgress());
  missionObjEl.textContent = `${m.name}: ${prog}/${m.target}`;
}
function renderCampaignList() {
  const meta = loadMeta();
  const unlocked = meta.campaignUnlocked || 1;
  camList.innerHTML = '';
  CAMPAIGN.forEach((m) => {
    const locked = m.id > unlocked;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-radius:10px;background:rgba(30,41,59,.7);border:1px solid ' + (locked ? 'rgba(148,163,184,.3)' : 'rgba(74,222,128,.4)');
    row.innerHTML = `<div><div style="font-weight:700">${m.id}. ${m.name}</div><div style="font-size:11px;color:#94a3b8">${m.desc}</div></div>` +
      (locked ? '<span style="color:#64748b">🔒</span>'
        : `<button class="priority-btn">Pilih</button>`);
    if (!locked) {
      row.querySelector('button').onclick = () => {
        state.campaignMission = m;
        state.missionProgress = 0;
        state.missionTarget = m.target;
        sfx.uiClick();
        renderCampaignList();
        updateMissionUI();
      };
    }
    camList.appendChild(row);
  });
}


// ---- Achievements ----
const ACHIEVEMENTS = {
  first_wave: { id: 'first_wave', name: 'Langkah Pertama', desc: 'Selesaikan wave 1', icon: 'wave', check: () => state.wave >= 2 },
  wave_10: { id: 'wave_10', name: 'Sepuluh Gelombang', desc: 'Capai wave 10', icon: 'wave', check: () => state.wave >= 10 },
  wave_25: { id: 'wave_25', name: 'Veteran', desc: 'Capai wave 25', icon: 'wave', check: () => state.wave >= 25 },
  kills_50: { id: 'kills_50', name: 'Pembunuh', desc: 'Bunuh 50 zombie', icon: 'gold', check: () => state.kills >= 50 },
  kills_500: { id: 'kills_500', name: 'Mesin Pembunuh', desc: 'Bunuh 500 zombie', icon: 'gold', check: () => state.kills >= 500 },
  gold_1000: { id: 'gold_1000', name: 'Kaya Raya', desc: 'Kumpulkan 1000 gold', icon: 'gold', check: () => state.goldEarned >= 1000 },
  hero_lvl5: { id: 'hero_lvl5', name: 'Pahlawan Sejati', desc: 'Hero capai level 5', icon: 'war', check: () => heroSystem.level >= 5 },
  turrets_10: { id: 'turrets_10', name: 'Benteng', desc: 'Pasang 10 turret', icon: 'laser', check: () => turretSystem.turrets.length >= 10 },
};
const ACH_KEY = 'towerdefance_ach_v1';
let achCache = null;
function loadAch() {
  if (achCache) return achCache;
  try { achCache = JSON.parse(localStorage.getItem(ACH_KEY)) || []; } catch { achCache = []; }
  return achCache;
}
function unlockedAch(id) {
  return loadAch().includes(id);
}
function checkAchievements() {
  const unlocked = loadAch();
  let changed = false;
  for (const a of Object.values(ACHIEVEMENTS)) {
    if (!unlocked.includes(a.id) && a.check()) {
      unlocked.push(a.id);
      changed = true;
      eventBanner.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px">🏆 <b>${a.name}:</b> ${a.desc}</span>`;
      sfx.achievement();
    }
  }
  if (changed) {
    achCache = unlocked;
    localStorage.setItem(ACH_KEY, JSON.stringify(unlocked));
  }
}

// Tema wave (variasi label agar terasa progres)
function waveTheme(w) {
  if (w % 20 === 0) return '👑 BOSS RUSH';
  if (w % 10 === 0) return '💀 SIEGE';
  if (w % 7 === 0) return '⚔ AMBUSH';
  if (w % 5 === 0) return '👿 BOSS';
  if (w % 3 === 0) return '🔥 SWARM';
  return '';
}

function updateHUD() {
  goldEl.textContent = Math.floor(state.gold);
  incomeEl.textContent = `(+${state.incomePerSec}/s)`;
  if (materialEl) materialEl.textContent = state.materials;
  if (btnConvert) btnConvert.disabled = state.materials < 5 || state.isGameOver;
  const pct = Math.max(0, (state.coreHp / state.maxCoreHp) * 100);
  coreHpBar.style.width = `${pct}%`;
  coreHpText.textContent = `${Math.max(0, Math.ceil(state.coreHp))}/${state.maxCoreHp}`;
  const coreCost = Math.round(80 * Math.pow(1.45, state.coreLevel - 1));
  btnUpgCore.textContent = `Core + ($${coreCost})`;
  const wTheme = waveTheme(state.wave);
  waveEl.textContent = `Wave ${state.wave} / 99999` + (state.mode === 'survive' ? ' · Survive' : state.mode === 'bossrush' ? ' · Boss Rush' : '') + (wTheme ? ' ' + wTheme : '');
  if (killEl) killEl.textContent = `☠ ${state.kills}`;
  const dpEl = document.getElementById('dayphase');
  if (dpEl) {
    const t = state.timeOfDay;
    // siang 0..0.25, senja 0.25..0.5, malam 0.5..0.75, subuh 0.75..1
    const phase = t < 0.25 ? '☀' : t < 0.5 ? '🌇' : t < 0.75 ? '☾' : '🌅';
    dpEl.textContent = phase;
  }
  const biomeEl = document.getElementById('biome-tag');
  if (biomeEl) biomeEl.textContent = biomeBonus.label || '';
  updateMissionUI();
  btnNextWave.disabled = state.waveActive || state.isGameOver;
  btnNextWave.textContent = state.waveActive ? 'Fighting...' : 'Start';
  if (btnNextWave && !state.waveActive && !state.isGameOver) {
    // Preview komposisi wave berikutnya di tooltip
    const prev = zombieSystem.getWavePreview(state.wave, difficulty);
    const parts = Object.entries(prev.types).slice(0, 4).map(([t, n]) => `${t} x${n}`);
    if (prev.boss) parts.push('BOSS');
    btnNextWave.title = `Wave ${state.wave}: ${parts.join(', ') || 'Zombie'} (${prev.count})`;
  }

  // Hero HP + level
  if (heroHpWrap && heroSystem) {
    const hp = Math.max(0, Math.ceil(heroSystem.hp));
    heroHpBar.style.width = `${Math.max(0, (heroSystem.hp / heroSystem.maxHp) * 100)}%`;
    heroHpText.textContent = heroSystem.dead ? '⬤' : `Lv${heroSystem.level} ${hp}`;
    heroHpWrap.classList.toggle('dead', heroSystem.dead);
  }

  // Ultimate meter (multi: rage/phalanx/overdrive)
  if (ultFill && btnUlt) {
    const readyKind = heroSystem.nextReadyUlt();
    const pct = readyKind === 'phalanx' ? Math.round(heroSystem.ultMeter2 * 100)
      : readyKind === 'overdrive' ? Math.round(heroSystem.ultMeter3 * 100)
      : Math.round(heroSystem.ultMeter * 100);
    ultFill.style.width = `${pct}%`;
    ultFill.classList.toggle('ready', !!readyKind);
    const ready = !!readyKind;
    btnUlt.disabled = !ready;
    btnUlt.classList.toggle('ready', ready);
    const cd = heroSystem.ultCooldown;
    const kindLabel = readyKind === 'rage' ? 'RAGE' : readyKind === 'phalanx' ? 'PHX' : readyKind === 'overdrive' ? 'OVR' : '';
    ultLabel.textContent = cd > 0 ? `${Math.ceil(cd)}` : ready ? kindLabel : 'ULT';
    // badge skill points
    const skEl = document.getElementById('skill-points');
    if (skEl) skEl.textContent = `⚙${heroSystem.skillPoints}`;
  }
}

function setActivePovUI(pov) {
  document.querySelectorAll('.pov-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.pov === pov);
  });
}

document.querySelectorAll('.pov-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    camCtrl.setPov(btn.dataset.pov);
    setActivePovUI(btn.dataset.pov);
  });
});

document.querySelectorAll('.tool-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.activeTool = btn.dataset.tool;
    document.querySelectorAll('.tool-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    hidePlacementGhost();
    if (state.activeTool !== 'inspect') closeInspector();
  });
});

function startNextWave() {
  const df = DIFFICULTY[difficulty];
  zombieSystem.startWave(state.wave, difficulty, { hpMult: df.enemyHpMult, dmgMult: df.enemyDmgMult });
  // Daily swarm: +50% zombie & +50% reward
  if (state.daily && state.daily.swarm) {
    for (let i = 0; i < Math.floor(zombieSystem.spawnQueue.length * 0.5); i++) {
      zombieSystem.spawnQueue.push('normal');
    }
  }
  // Tema wave: modifikasi komposisi
  const w = state.wave;
  if (state.mode === 'bossrush') {
    // Boss Rush: setiap wave = boss + sedikit minion
    zombieSystem.spawnQueue = [];
    zombieSystem.spawnQueue.push('boss');
    for (let i = 0; i < 2 + Math.min(4, w); i++) zombieSystem.spawnQueue.push('runner');
  } else if (w % 20 === 0) { for (let i = 0; i < 2; i++) zombieSystem.spawnQueue.push('boss'); }
  else if (w % 10 === 0) { for (let i = 0; i < 4; i++) zombieSystem.spawnQueue.push('brute'); }
  else if (w % 7 === 0) { for (let i = 0; i < 6; i++) zombieSystem.spawnQueue.push('runner'); }
  else if (w % 5 === 0) { zombieSystem.spawnQueue.push('boss'); }
  else if (w % 3 === 0) { for (let i = 0; i < 8; i++) zombieSystem.spawnQueue.push('normal'); }
  updateHUD();
}

btnNextWave.addEventListener('click', () => {
  if (state.waveActive || state.isGameOver) return;
  state.waveActive = true;
  startNextWave();
});

btnAutoWave.addEventListener('click', () => {
  state.autoWave = !state.autoWave;
  btnAutoWave.textContent = state.autoWave ? 'Auto: ON' : 'Auto: OFF';
  btnAutoWave.style.background = state.autoWave ? '#22c55e' : '#475569';
});

btnMute.addEventListener('click', () => {
  sfx.muted = !sfx.muted;
  btnMute.innerHTML = sfx.muted ? ICONS.soundOff : ICONS.soundOn;
});

// Konversi material → gold (N-207)
btnConvert.addEventListener('click', () => {
  if (state.materials < 5 || state.isGameOver) return;
  state.materials -= 5;
  earnGold(50 + state.metaBonus.convRate);
  eventBanner.textContent = '5 material → $' + (50 + state.metaBonus.convRate);
  sfx.sell();
  updateHUD();
});

btnPause.addEventListener('click', () => {
  state.paused = !state.paused;
  btnPause.style.background = state.paused ? '#f59e0b' : '';
  if (state.paused) {
    hidePlacementGhost();
    const st = loadStats();
    pauseStats.textContent = `Wave ${state.wave} · Kills ${state.kills} · Best ${st.bestWave}`;
    pauseModal.classList.remove('hidden');
  } else {
    pauseModal.classList.add('hidden');
  }
});

btnResume.addEventListener('click', () => btnPause.click());
btnRestartPause.addEventListener('click', () => {
  pauseModal.classList.add('hidden');
  state.paused = false;
  btnPause.style.background = '';
  document.getElementById('btn-restart').click();
});
btnLobbyPause.addEventListener('click', () => {
  pauseModal.classList.add('hidden');
  state.paused = false;
  btnPause.style.background = '';
  gameoverModal.classList.add('hidden');
  goToLobby();
});

// Kembali ke lobby (bersihkan state gameplay + overlay)
function goToLobby() {
  state.inLobby = true;
  document.body.classList.add('lobby-active');
  clearPovLabels();
  hidePlacementGhost();
  closeInspector();
  lobbyModal.classList.remove('hidden');
  camCtrl.setPov('defense');
}

btnSpeed.addEventListener('click', () => {
  state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1;
  btnSpeed.textContent = `x${state.speed}`;
  btnSpeed.style.background = state.speed > 1 ? '#0284c7' : '';
});

btnUpgCore.addEventListener('click', () => {
  const cost = Math.round(80 * Math.pow(1.45, state.coreLevel - 1));
  if (state.gold < cost || state.isGameOver) return;
  spendGold(cost);
  state.coreLevel += 1;
  state.incomePerSec += 4;
  state.maxCoreHp += 150;
  state.coreHp = Math.min(state.maxCoreHp, state.coreHp + 150);
  sfx.build();
  updateHUD();
});

btnTutorial.addEventListener('click', () => tutorialModal.classList.remove('hidden'));
btnCloseTutorial.addEventListener('click', () => tutorialModal.classList.add('hidden'));

let difficulty = 'normal';
// Visual theme + mechanical difficulty multipliers
function applyDifficulty() {
  const cfg = DIFFICULTY[difficulty];
  scene.background = new THREE.Color(cfg.sky);
  scene.fog = new THREE.Fog(cfg.fog, cfg.fogNear, cfg.fogFar);
  ambientLight.intensity = cfg.ambient;
  // Twilight: tint directional light toward cold/red for danger
  dirLight.color.setHex(cfg.twilight ? 0xffd4c2 : 0xfffbeb);
  state.gold = cfg.startGold;
  state.goldEarned = 0;
  updateHUD();
}

// ===== Day / Night (G-099) =====
const DAY_SKY = new THREE.Color(0x87b5e0);
const NIGHT_SKY = new THREE.Color(0x0a0f1c);
const DAY_FOG = new THREE.Color(0xb8cfe0);
const NIGHT_FOG = new THREE.Color(0x0a0f1c);
function applyDayNight() {
  const t = state.timeOfDay;
  // kurva siang-malam: 0&1=siang, 0.5=malam
  const night = Math.sin(t * Math.PI); // 0 di siang, 1 di malam
  const cfg = DIFFICULTY[difficulty];

  // Sky/fog lerp antara siang & malam
  const dayAmount = 1 - night;
  const sky = DAY_SKY.clone().lerp(NIGHT_SKY, night);
  scene.background = sky;
  scene.fog.color.copy(DAY_FOG.clone().lerp(NIGHT_FOG, night));
  // Update warna sky dome
  skyMat.uniforms.topColor.value.copy(DAY_SKY.clone().lerp(NIGHT_SKY, night).multiplyScalar(1.2));
  skyMat.uniforms.bottomColor.value.copy(DAY_FOG.clone().lerp(NIGHT_FOG, night));
  // FOG JANGAN menutupi map: atur near/far berdasarkan jarak kamera ke target,
  // sehingga zoom out tetap melihat map (fog jauh), zoom in tidak kabur dekat.
  const camDist = camera.position.distanceTo(camCtrl.targetLookAt.clone().add(camCtrl.panOffset));
  scene.fog.near = Math.max(18, camDist * 0.7);
  scene.fog.far = Math.max(50, camDist * 1.9);

  // Cahaya
  const minAmbient = cfg.ambient * 0.35;
  ambientLight.intensity = minAmbient + (cfg.ambient - minAmbient) * dayAmount;
  dirLight.intensity = 0.35 + 0.75 * dayAmount;
  dirLight.color.setRGB(
    1.0,
    0.92 + 0.08 * dayAmount,
    0.85 + 0.15 * dayAmount
  );
  // Hemi & fill ikut meredup di malam
  hemiLight.intensity = 0.15 + 0.4 * dayAmount;
  fillLight.intensity = 0.08 + 0.27 * dayAmount;
}

document.querySelectorAll('.weapon-btn[data-diff]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.weapon-btn[data-diff]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    difficulty = btn.dataset.diff;
    applyDifficulty();
  });
});

document.querySelectorAll('.weapon-btn[data-theme]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.weapon-btn[data-theme]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    theme = btn.dataset.theme;
    world.setTheme(theme);
    biomeBonus = BIOME_BONUS[theme] || BIOME_BONUS.forest;
    // Set jumlah jalur spawn zombie sesuai layout map
    const layoutCount = { forest: 5, desert: 4, snow: 6 }[theme] || 5;
    zombieSystem.roadCount = layoutCount;
  });
});

document.querySelectorAll('.weapon-btn[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.weapon-btn[data-mode]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.mode = btn.dataset.mode;
    if (state.mode === 'campaign') {
      camWrap.style.display = '';
      renderCampaignList();
      updateMissionUI();
    } else {
      camWrap.style.display = 'none';
      state.campaignMission = null;
      missionObjEl.style.display = 'none';
    }
  });
});

document.querySelectorAll('.weapon-btn[data-heroclass]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.weapon-btn[data-heroclass]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    heroSystem.setClass(btn.dataset.heroclass);
    state.heroClass = btn.dataset.heroclass;
    updateHUD();
  });
});

document.getElementById('btn-play-lobby').addEventListener('click', () => {
  lobbyModal.classList.add('hidden');
  state.inLobby = false;
  document.body.classList.remove('lobby-active');
  camCtrl.setPov('defense');
  state.gold = DIFFICULTY[difficulty].startGold;
  applyDaily();
  applyMetaToRun();
  zombieSystem.roadCount = { forest: 5, desert: 4, snow: 6 }[theme] || 5;
  sfx.startAmbient();
  sfx.startMusic();
  showTutorialHint();
  updateHUD();
});

// Tampilkan statistik terbaik di lobby
(function initLobbyBest() {
  const st = loadStats();
  const el = document.getElementById('lobby-best');
  if (el) {
    el.textContent = st.bestWave > 0
      ? `🏆 Rekor: Wave ${st.bestWave} · ${st.totalKills} kills · ${st.bestGold} gold`
      : 'Belum ada rekor. Menangkan wave pertamamu!';
  }
  // Daily challenge display
  const dailyEl = document.getElementById('lobby-daily');
  if (dailyEl) {
    const d = getDaily();
    dailyEl.textContent = `Daily: ${d.name} — ${d.desc}`;
  }
})();

document.getElementById('btn-lobby-tutorial').addEventListener('click', () => {
  tutorialModal.classList.remove('hidden');
});

document.getElementById('btn-back-lobby').addEventListener('click', () => {
  gameoverModal.classList.add('hidden');
  goToLobby();
});

document.querySelectorAll('.weapon-btn[data-weapon]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.weapon-btn[data-weapon]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    heroSystem.setWeapon(btn.dataset.weapon);
    eventBanner.textContent = `Hero Weapon: ${btn.textContent}`;
  });
});

document.getElementById('btn-repair-all').addEventListener('click', () => {
  if (state.gold < 50 || state.isGameOver) return;
  spendGold(50);
  for (const seg of wallSystem.segments) {
    seg.hp = seg.maxHp;
    seg.wallMesh.material.color.setHex(0x64748b);
  }
  // Reparasi bangunan economy juga
  for (const b of economySystem.buildings) {
    b.hp = b.maxHp;
  }
  repaintBuildings();
  sfx.build();
  eventBanner.textContent = 'Semua tembok & bangunan diperbaiki!';
  updateHUD();
});

// Inject custom SVG icons
document.querySelectorAll('.svg-slot').forEach((el) => {
  const key = el.dataset.icon;
  if (ICONS[key]) el.innerHTML = ICONS[key];
});

function openInspector(entity) {
  state.selectedEntity = entity;
  inspectorPanel.classList.remove('hidden');
  if (entity.type === 'wall') {
    rangeRing.visible = false;
    if (priorityRow) priorityRow.classList.add('hidden');
    const upgCost = Math.round(25 * entity.level);
    inspectorTitle.textContent = `Wall Lv.${entity.level}`;
    inspectorStats.textContent = `HP: ${Math.ceil(entity.hp)}/${entity.maxHp}`;
    btnUpgrade.textContent = `Repair/Upg ($${upgCost})`;
    btnUpgrade.onclick = () => {
      if (state.gold < upgCost) return;
      spendGold(upgCost);
      wallSystem.upgradeSegment(entity);
      openInspector(entity);
      updateHUD();
    };
    btnSell.onclick = () => {
      wallSystem.removeSegment(entity);
      closeInspector();
    };
  } else if (entity.type === 'building') {
    rangeRing.visible = false;
    if (priorityRow) priorityRow.classList.add('hidden');
    const upgCost = economySystem.getUpgradeCost(entity);
    inspectorTitle.textContent = `${entity.name} Lv.${entity.level}`;
    inspectorStats.textContent = `HP: ${Math.ceil(entity.hp)}/${entity.maxHp} | Income: +${entity.income}/s`;
    // Bank: tampilkan bar simpanan + deposit/withdraw
    if (bankRow && entity.kind === 'bank') {
      bankRow.classList.remove('hidden');
      const refreshBank = () => {
        bankSavingsEl.textContent = `Simpanan ${Math.floor(entity.savings || 0)}`;
      };
      refreshBank();
      btnDeposit.onclick = () => {
        if (state.gold >= 100) {
          state.gold -= 100;
          economySystem.deposit(entity, 100);
          refreshBank(); updateHUD();
        }
      };
      btnWithdraw.onclick = () => {
        const taken = economySystem.withdraw(entity, 100);
        if (taken > 0) {
          state.gold += taken;
          refreshBank(); updateHUD();
        }
      };
    } else if (bankRow) {
      bankRow.classList.add('hidden');
    }
    btnUpgrade.textContent = `Upgrade ($${upgCost})`;
    btnUpgrade.onclick = () => {
      if (state.gold < upgCost) return;
      spendGold(upgCost);
      const prevIncome = entity.income;
      const newIncome = economySystem.upgradeBuilding(entity);
      state.incomePerSec += (newIncome - prevIncome);
      openInspector(entity);
      updateHUD();
    };
    btnSell.onclick = () => {
      state.gold += Math.round(entity.totalSpent * 0.6);
      state.incomePerSec -= entity.income;
      economySystem.removeBuilding(entity);
      closeInspector();
      updateHUD();
    };
  } else {
    rangeRing.position.set(entity.group.position.x, 0.08, entity.group.position.z);
    rangeRing.scale.setScalar(entity.range);
    rangeRing.visible = true;
    // Show target-priority selector for turrets
    if (priorityRow) priorityRow.classList.remove('hidden');
    priorityBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.priority === entity.priority);
      btn.onclick = () => {
        turretSystem.setPriority(entity, btn.dataset.priority);
        priorityBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });
    // Tesla chain: laser otomatis aktif saat level >= 3
    if (entity.type === 'laser' && entity.level >= 3 && entity.chainLevel === 0) {
      turretSystem.enableChain(entity);
    }
    const upgCost = turretSystem.getUpgradeCost(entity);
    inspectorTitle.textContent = `${entity.name} Lv.${entity.level}`;
    inspectorStats.textContent = `HP: ${entity.hp}/${entity.maxHp} | DMG: ${entity.dmg} | Range: ${entity.range.toFixed(1)}`;
    btnUpgrade.textContent = `Upgrade ($${upgCost})`;
    btnUpgrade.onclick = () => {
      if (state.gold < upgCost) return;
      spendGold(upgCost);
      turretSystem.upgradeTurret(entity);
      openInspector(entity);
      updateHUD();
    };
    btnSell.onclick = () => {
      state.gold += Math.round(entity.totalSpent * 0.6);
      turretSystem.removeTurret(entity);
      closeInspector();
      updateHUD();
    };
  }
}

function closeInspector() {
  state.selectedEntity = null;
  rangeRing.visible = false;
  inspectorPanel.classList.add('hidden');
  if (priorityRow) priorityRow.classList.add('hidden');
  if (bankRow) bankRow.classList.add('hidden');
}
btnCloseInspector.addEventListener('click', closeInspector);

// Raycasting & Pointer/Swipe Controls
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let drawStart = null;
let swipeStartX = 0;
let swipeStartY = 0;
let isSwipingPov = false;

function getGroundPoint(clientX, clientY) {
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObject(world.ground);
  return hits.length > 0 ? hits[0].point : null;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (state.isGameOver) return;
  swipeStartX = e.clientX;
  swipeStartY = e.clientY;
  isSwipingPov = false;

  const pt = getGroundPoint(e.clientX, e.clientY);
  if (!pt) return;

  if (state.activeTool === 'wall') {
    drawStart = pt;
  } else if (state.activeTool === 'hero') {
    heroSystem.moveTo(pt);
  } else if (state.activeTool === 'inspect') {
    // Temukan entitas terdekat (turret / bangunan / tembok) — presisi
    let found = null;
    let bestDist = 2.4;
    for (const t of turretSystem.turrets) {
      const d = t.group.position.distanceTo(pt);
      if (d < bestDist) {
        bestDist = d;
        found = t;
      }
    }
    for (const b of economySystem.buildings) {
      const d = b.group.position.distanceTo(pt);
      if (d < bestDist) {
        bestDist = d;
        found = b;
      }
    }
    for (const w of wallSystem.segments) {
      const res = wallSystem.closestPointOnSegment(pt, w.start, w.end);
      if (res.dist < bestDist && res.dist < 1.5) {
        bestDist = res.dist;
        found = w;
      }
    }
    if (found) openInspector(found);
    else closeInspector();
  } else if (ECONOMY_CONFIGS[state.activeTool]) {
    const cfg = ECONOMY_CONFIGS[state.activeTool];
    if (!isPlacementValid(pt)) {
      showInvalidPlacement(pt);
      return;
    }
    if (state.gold >= cfg.cost) {
      spendGold(cfg.cost);
      economySystem.addBuilding(state.activeTool, pt);
      state.incomePerSec += cfg.income;
      sfx.build();
      updateHUD();
    }
  } else if (TURRET_CONFIGS[state.activeTool]) {
    const cfg = TURRET_CONFIGS[state.activeTool];
    if (!isPlacementValid(pt)) {
      showInvalidPlacement(pt);
      return;
    }
    if (state.gold >= cfg.cost) {
      spendGold(cfg.cost);
      turretSystem.addTurret(state.activeTool, pt);
      sfx.build();
      updateHUD();
    }
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  if (state.isGameOver) return;

  // Pelacakan ghost peletakan
  updatePlacementGhost(e.clientX, e.clientY);

  // Detect horizontal swipe when not drawing wall or if using inspect tool
  if (state.activeTool !== 'wall' && e.buttons > 0) {
    const dx = e.clientX - swipeStartX;
    if (Math.abs(dx) > 65 && !isSwipingPov) {
      isSwipingPov = true;
      const newPov = camCtrl.swipe(dx > 0 ? -1 : 1);
      setActivePovUI(newPov);
    }
  }

  if (state.activeTool === 'wall' && drawStart) {
    const pt = getGroundPoint(e.clientX, e.clientY);
    if (!pt) return;
    const len = drawStart.distanceTo(pt);
    const cost = Math.ceil(len * WALL_COST_PER_UNIT);
    wallSystem.updatePreview(drawStart, pt, state.gold >= cost);
  }
});

renderer.domElement.addEventListener('pointerup', (e) => {
  hidePlacementGhost();
  if (state.activeTool === 'wall' && drawStart) {
    const pt = getGroundPoint(e.clientX, e.clientY);
    wallSystem.clearPreview();
    if (pt) {
      const len = drawStart.distanceTo(pt);
      const cost = Math.ceil(len * WALL_COST_PER_UNIT);
      if (len >= 0.8 && state.gold >= cost) {
        spendGold(cost);
        wallSystem.addSegment(drawStart, pt);
        sfx.build();
        updateHUD();
      }
    }
    drawStart = null;
  }
});

// ----- Camera pan/zoom -----
let isPanning = false;
let panStartX = 0;
let panStartY = 0;

renderer.domElement.addEventListener('pointerdown', (e) => {
  // Right / middle button starts panning (left button is reserved for tools/swipe)
  if (e.button === 2 || e.button === 1) {
    isPanning = true;
    panStartX = e.clientX;
    panStartY = e.clientY;
    e.preventDefault();
  }
});
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.domElement.addEventListener('pointermove', (e) => {
  if (isPanning) {
    const dx = e.clientX - panStartX;
    const dy = e.clientY - panStartY;
    camCtrl.panBy(dx, dy);
    panStartX = e.clientX;
    panStartY = e.clientY;
  }
});
window.addEventListener('pointerup', () => { isPanning = false; });
renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  camCtrl.addZoom(e.deltaY > 0 ? 2.5 : -2.5);
}, { passive: false });

// Restart
document.getElementById('btn-restart').addEventListener('click', () => {
  wallSystem.clearAll();
  zombieSystem.clearAll();
  turretSystem.clearAll();
  effectsSystem.clearAll();
  weatherSystem.clearAll();
  economySystem.clearAll();
  eventSystem.activeEvent = null;
  state.inLobby = false;
  document.body.classList.remove('lobby-active');
  heroSystem.moveTo(new THREE.Vector3(0, 0, 4.5));
  state.gold = 250;
  state.incomePerSec = 2;
  state.coreLevel = 1;
  state.coreHp = 500;
  state.maxCoreHp = 500;
  applyMetaToRun();
  state.wave = 1;
  state.waveActive = false;
  state.isGameOver = false;
  state.paused = false;
  state.speed = 1;
  state.kills = 0;
  state.goldEarned = 0;
  state.materials = 0;
  state.lastSurviveBonus = 0;
  state.timeOfDay = 0;
  state.missionProgress = 0;
  state.missionTarget = state.campaignMission ? state.campaignMission.target : 0;
  heroSystem.ultMeter = 0;
  heroSystem.ultActive = false;
  heroSystem.ultTimer = 0;
  heroSystem.ultCooldown = 0;
  heroSystem.ultMeter2 = 0;
  heroSystem.ultMeter3 = 0;
  heroSystem.phalanxT = 0;
  heroSystem.overdriveT = 0;
  heroSystem.setClass(state.heroClass || 'rifleman');
  ultTickAccum = 0;
  state.choiceActive = false;
  state.choiceBuff = {};
  choiceModal.classList.add('hidden');
  btnSpeed.textContent = 'x1';
  btnSpeed.style.background = '';
  btnPause.style.background = '';
  eventSystem.activeBuffs = {};
  clearPovLabels();
  hidePlacementGhost();
  gameoverModal.classList.add('hidden');
  closeInspector();
  updateHUD();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Reward & gold helpers (handle multipliers + stats)
function earnGold(amt) {
  const mult = eventSystem.getBuff('goldMult2') ? 2 : 1;
  const diffMult = DIFFICULTY[difficulty].goldMult;
  const gained = Math.round(amt * mult * diffMult);
  state.gold += gained;
  state.goldEarned += gained;
  updateHUD();
}

// Overdrive (ult #3) terisi dari gold yang dibelanjakan
function spendGold(amt) {
  state.gold -= amt;
  heroSystem.gainUlt3(amt / 500);
  updateHUD();
}

function onReward(r) {
  if (r > 0) {
    state.kills += 1;
    earnGold(r);
    // Materials drop (N-207): peluang dari zombie, lebih banyak dari zombie besar
    const matChance = 0.3 + Math.min(0.3, r / 200);
    if (Math.random() < matChance) {
      state.materials += 1;
    }
    // Hero XP (setiap kill)
    heroSystem.gainXp(Math.max(2, Math.round(r * 0.5)), (lvl, maxHp) => {
      eventBanner.textContent = `Hero naik ke level ${lvl}! Max HP ${maxHp}`;
      sfx.heroLevelUp();
      updateHUD();
    });
    // Ultimate meter terisi dari kill (scale dgn reward)
    heroSystem.gainUlt(Math.min(0.033, 0.004 + r * 0.0006));
    updateHUD();
  }
}

// Keyboard shortcuts
const KEY_TOOL = {
  '1': 'farm', '2': 'house', '3': 'shop', '4': 'bank',
  '5': 'solar', '6': 'generator', '7': 'battery',
  q: 'wall', w: 'mg', e: 'cannon', r: 'frost', t: 'laser',
  y: 'flame', u: 'sniper', i: 'inspect', h: 'hero',
  o: 'railgun', l: 'disruptor', ';': 'mine', a: 'aa'
};
function cyclePov() {
  const next = camCtrl.swipe(1);
  eventBanner.textContent = `POV: ${next === 'war' ? 'War' : next === 'defense' ? 'Defense' : 'Resource'}`;
  updateHUD();
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') {
    e.preventDefault();
    if (btnNextWave && !btnNextWave.disabled) btnNextWave.click();
    return;
  }
  if (k === 'p') { btnPause.click(); return; }
  if (k === 'm') { btnMute.click(); return; }
  if (k === 'u' || k === 'x') { activateUltimate(); return; }
  if (k === 'g') { btnSkill.click(); return; }
  if (k === 'b') { const rb = document.getElementById('btn-repair-all'); if (rb && !rb.disabled) rb.click(); return; }
  if (k === 'c') { camCtrl.resetToPreset(); return; }
  if (k === 'k') { cyclePov(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (KEY_TOOL[k]) {
    const btn = document.querySelector(`.tool-btn[data-tool="${KEY_TOOL[k]}"]`);
    if (btn) btn.click();
  }
});

// ===== Hero Ultimate (Rage/Phalanx/Overdrive) =====
let ultTickAccum = 0;
function activateUltimate() {
  const kind = heroSystem.nextReadyUlt();
  if (!kind) return;
  heroSystem.triggerUlt(kind);
  const hp = heroSystem.group.position;
  if (kind === 'rage') {
    effectsSystem.spawnBurst(hp, 0xfbbf24, 30, 9);
    effectsSystem.spawnRing(hp, 0xfbbf24, 5.5);
    effectsSystem.addShake(0.7);
    sfx.explosion();
    eventBanner.textContent = 'RAGE! Hero melepaskan ultimate 🔥';
  } else if (kind === 'phalanx') {
    effectsSystem.spawnBurst(hp, 0x38bdf8, 24, 8);
    effectsSystem.spawnRing(hp, 0x38bdf8, 4.5);
    sfx.build();
    eventBanner.textContent = 'PHALANX! Hero kebal & memulihkan HP 🛡';
  } else {
    effectsSystem.spawnBurst(hp, 0xf59e0b, 26, 9);
    effectsSystem.spawnRing(hp, 0xf59e0b, 5);
    effectsSystem.addShake(0.5);
    sfx.shootLaser();
    eventBanner.textContent = 'OVERDRIVE! Senjata x3 kecepatan ⚡';
  }
  updateHUD();
}

btnUlt.addEventListener('click', activateUltimate);

// ===== Skill Tree (N-192) =====
function refreshSkillModal() {
  skillPointsTitle.textContent = `Skill Points: ${heroSystem.skillPoints}`;
  skillDmgLabel.textContent = `${heroSystem.skills.dmgUp}/5`;
  skillSpeedLabel.textContent = `${heroSystem.skills.speedUp}/5`;
  skillHpLabel.textContent = `${heroSystem.skills.hpUp}/5`;
  btnSkillDmg.disabled = heroSystem.skillPoints <= 0 || heroSystem.skills.dmgUp >= 5;
  btnSkillSpeed.disabled = heroSystem.skillPoints <= 0 || heroSystem.skills.speedUp >= 5;
  btnSkillHp.disabled = heroSystem.skillPoints <= 0 || heroSystem.skills.hpUp >= 5;
}
btnSkill.addEventListener('click', () => {
  refreshSkillModal();
  skillModal.classList.remove('hidden');
});
btnCloseSkill.addEventListener('click', () => skillModal.classList.add('hidden'));
btnSkillDmg.addEventListener('click', () => { heroSystem.learnSkill('dmgUp'); refreshSkillModal(); updateHUD(); });
btnSkillSpeed.addEventListener('click', () => { heroSystem.learnSkill('speedUp'); refreshSkillModal(); updateHUD(); });
btnSkillHp.addEventListener('click', () => { heroSystem.learnSkill('hpUp'); refreshSkillModal(); updateHUD(); });

// ===== Meta-upgrade Shop (N-206) + Research (N-208) =====
const RESEARCH_UPGRADES = {
  fireRate: { name: 'Turret Fire Rate +4%', cost: 18, max: 10, desc: '+4% kecepatan tembak turret per level', apply: (lvl) => {} },
  turretStart: { name: 'Mulai dengan Turret', cost: 12, max: 3, desc: 'Mulai run dengan turret MG ekstra per level', apply: (lvl) => {} },
  incomeStart: { name: 'Income Awal +1/s', cost: 10, max: 5, desc: '+1 income pasif saat mulai per level', apply: (lvl) => {} },
  convRate: { name: 'Konversi Material lebih baik', cost: 22, max: 4, desc: '+$10 tiap nilaiversi 5 material per level', apply: (lvl) => {} }
};
let shopTab = 'meta';
function renderShop() {
  const m = loadMeta();
  shopPurple.textContent = m.purple;
  shopList.innerHTML = '';
  const cfgSet = shopTab === 'research' ? RESEARCH_UPGRADES : META_UPGRADES;
  document.getElementById('shop-tab-meta').style.background = shopTab === 'meta' ? 'rgba(192,132,252,.25)' : '';
  document.getElementById('shop-tab-research').style.background = shopTab === 'research' ? 'rgba(192,132,252,.25)' : '';
  Object.entries(cfgSet).forEach(([key, cfg]) => {
    const lvl = m.upgrades[key] || 0;
    const maxed = lvl >= cfg.max;
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;background:rgba(30,41,59,.6);padding:8px 10px;border-radius:10px';
    row.innerHTML = `<div><div style="font-weight:700">${cfg.name}</div><div style="font-size:11px;color:#94a3b8">${cfg.desc}</div><div style="font-size:11px;color:#c084fc">Lv ${lvl}/${cfg.max}</div></div>` +
      (maxed ? '<span style="color:#4ade80;font-weight:700">MAX</span>'
        : `<button class="priority-btn" style="white-space:nowrap">${cfg.cost} 🟣</button>`);
    if (!maxed) {
      row.querySelector('button').onclick = () => {
        if (m.purple >= cfg.cost) {
          m.purple -= cfg.cost;
          m.upgrades[key] = lvl + 1;
          saveMeta(m);
          sfx.upgrade();
          renderShop();
        } else {
          eventBanner.textContent = 'Koin ungu belum cukup!';
        }
      };
    }
    shopList.appendChild(row);
  });
}
btnOpenShop.addEventListener('click', () => { renderShop(); shopModal.classList.remove('hidden'); });
btnCloseShop.addEventListener('click', () => shopModal.classList.add('hidden'));
document.getElementById('shop-tab-meta').addEventListener('click', () => { shopTab = 'meta'; renderShop(); });
document.getElementById('shop-tab-research').addEventListener('click', () => { shopTab = 'research'; renderShop(); });

// ===== Choice Card (pilih boost antar-wave) =====
const CHOICE_POOL = [
  { id: 'turretFR', icon: 'laser', title: 'Turret Fire Rate', desc: '+25% kecepatan tembak semua turret', color: '#38bdf8', apply: () => { state.choiceBuff.turretFR = true; } },
  { id: 'turretDMG', icon: 'cannon', title: 'Turret Damage', desc: '+30% damage semua turret', color: '#ef4444', apply: () => { state.choiceBuff.turretDMG = true; } },
  { id: 'income', icon: 'gold', title: 'Income Surge', desc: '+50% income pasif', color: '#fbbf24', apply: () => { state.choiceBuff.income = true; } },
  { id: 'heroDMG', icon: 'war', title: 'Hero Damage', desc: '+40% damage hero', color: '#4ade80', apply: () => { state.choiceBuff.heroDMG = true; } },
  { id: 'heroHP', icon: 'hero', title: 'Hero Vitality', desc: '+60 max HP hero & sembuhkan', color: '#34d399', apply: () => { heroSystem.maxHp += 60; heroSystem.hp = Math.min(heroSystem.maxHp, heroSystem.hp + 60); } },
  { id: 'coreHP', icon: 'core', title: 'Core Shield', desc: '+200 HP inti', color: '#38bdf8', apply: () => { state.maxCoreHp += 200; state.coreHp = Math.min(state.maxCoreHp, state.coreHp + 200); } },
  { id: 'freeze', icon: 'frost', title: 'Freeze Wave', desc: 'Perlambat semua zombie 5s', color: '#7dd3fc', apply: () => { for (const z of zombieSystem.zombies) zombieSystem.applySlow(z, 5); } },
  { id: 'gold', icon: 'gold', title: 'Gold Windfall', desc: '+150 gold sekarang', color: '#fde047', apply: () => { earnGold(150); } },
];
function spawnChoice() {
  // pilih 3 acak berbeda
  const shuffled = [...CHOICE_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
  state.choiceActive = true;
  choiceCards.innerHTML = '';
  shuffled.forEach((c) => {
    const card = document.createElement('div');
    card.style.cssText = 'flex:1;min-width:110px;max-width:130px;cursor:pointer;background:rgba(30,41,59,.8);border:2px solid '+c.color+';border-radius:14px;padding:14px 10px;display:flex;flex-direction:column;align-items:center;gap:8px;transition:transform .15s';
    card.onmouseenter = () => { card.style.transform = 'scale(1.05)'; };
    card.onmouseleave = () => { card.style.transform = 'scale(1)'; };
    card.innerHTML = `<div style="font-size:26px">${ICONS[c.icon] || ''}</div>` +
      `<div style="font-weight:800;font-size:13px;color:${c.color}">${c.title}</div>` +
      `<div style="font-size:11px;color:#cbd5e1">${c.desc}</div>`;
    card.onclick = () => {
      c.apply();
      state.choiceBuff[c.id] = true;
      state.choiceActive = false;
      choiceModal.classList.add('hidden');
      eventBanner.textContent = `Boost: ${c.title}`;
      sfx.eventGood();
      updateHUD();
    };
    choiceCards.appendChild(card);
  });
  choiceModal.classList.remove('hidden');
}

// War: penanda monster (merah). Defense: HP menara/barrier/base (hijau). Resource: income per bangunan (emas).
// Implementasi: sprites 3D (Sprite) dengan teks canvas, di-update sesuai POV aktif.
let povLabels = [];
const povLabelPool = [];

function getPovLabel() {
  const existing = povLabelPool.pop();
  if (existing) {
    existing.visible = true;
    return existing;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, sizeAttenuation: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 0.75, 1);
  scene.add(sprite);
  return { sprite, canvas, ctx, tex, mat };
}

function clearPovLabels() {
  for (const l of povLabels) {
    l.sprite.visible = false;
    povLabelPool.push(l);
  }
  povLabels = [];
}

function drawLabel(l, text, color) {
  const { ctx, canvas, tex, mat } = l;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 4;
  ctx.strokeText(text, 48, 16);
  ctx.fillStyle = color;
  ctx.fillText(text, 48, 16);
  tex.needsUpdate = true;
  mat.opacity = 0.95;
}

function buildPovOverlay() {
  clearPovLabels();
  if (state.inLobby) return; // jangan tampilkan overlay gameplay saat masih lobby
  const pov = camCtrl.currentPov;
  const labelAt = (pos, text, color, yOff = 2.0) => {
    const l = getPovLabel();
    drawLabel(l, text, color);
    l.sprite.position.set(pos.x, yOff, pos.z);
    povLabels.push(l);
  };

  if (pov === 'war') {
    // Penanda monster (merah)
    for (const z of zombieSystem.zombies) {
      labelAt(z.group.position, '☠', '#ef4444', 2.6);
    }
  } else if (pov === 'defense') {
    // HP menara / barrier / base (hijau)
    for (const t of turretSystem.turrets) {
      const pct = Math.round((t.hp / t.maxHp) * 100);
      labelAt(t.group.position, `${t.name} ${pct}%`, '#4ade80', 1.6);
    }
    for (const w of wallSystem.segments) {
      const pct = Math.round((w.hp / w.maxHp) * 100);
      labelAt(w.group.position, `Tembok ${pct}%`, '#86efac', 1.4);
    }
    const corePct = Math.round((state.coreHp / state.maxCoreHp) * 100);
    labelAt(new THREE.Vector3(0, 0, 0), `INTI ${corePct}%`, '#38bdf8', 3.4);
  } else if (pov === 'resource') {
    // Pendapatan per bangunan (emas)
    for (const b of economySystem.buildings) {
      if (b.level > 1) {
        labelAt(b.group.position, `+${b.income}/s Lv${b.level}`, '#fbbf24', 1.7);
      } else {
        labelAt(b.group.position, `+${b.income}/s`, '#fbbf24', 1.7);
      }
    }
  }
}

// Panggil saat POV berubah
function refreshPovOverlay() {
  buildPovOverlay();
}
const _origSetPov = camCtrl.setPov.bind(camCtrl);
camCtrl.setPov = (pov) => {
  _origSetPov(pov);
  refreshPovOverlay();
};

// ===== In-world tutorial hint (I-128) =====
const tutorialHint = document.getElementById('tutorial-hint');
const tutorialHintText = document.getElementById('tutorial-hint-text');
const tutorialHintClose = document.getElementById('tutorial-hint-close');
const TUTORIAL_KEY = 'towerdefance_tutorial_v1';
const TUTORIAL_STEPS = [
  'Bangun Tembok (kiri atas) & seret di tanah untuk menghalangi zombie.',
  'Pasang Turret di balik tembok — senjata ada di sidebar kiri.',
  'Bangunan (kanan) menghasilkan emas per detik, tapi bisa diserang zombie.',
  'Ganti kamera: War (lihat musuh), Defense (lihat HP), Resource (lihat income).',
  'Scroll untuk zoom, klik kanan untuk geser kamera. Semoga bertahan!'
];
let tutorialStep = 0;
function showTutorialHint() {
  if (localStorage.getItem(TUTORIAL_KEY)) return;
  if (tutorialStep >= TUTORIAL_STEPS.length) {
    localStorage.setItem(TUTORIAL_KEY, '1');
    tutorialHint.classList.add('hidden');
    return;
  }
  tutorialHintText.textContent = TUTORIAL_STEPS[tutorialStep];
  tutorialHint.classList.remove('hidden');
}
tutorialHintClose.addEventListener('click', () => {
  tutorialStep += 1;
  tutorialHint.classList.add('hidden');
  setTimeout(showTutorialHint, 1500);
});

// ----- Mini-map -----
const MAP_SIZE = 130;
function drawMiniMap() {
  if (!minimapCanvas) return;
  const ctx = minimapCanvas.getContext('2d');
  const S = minimapCanvas.width;
  ctx.clearRect(0, 0, S, S);
  const px = (wx) => ((wx + MAP_SIZE / 2) / MAP_SIZE) * S;
  const py = (wz) => ((wz + MAP_SIZE / 2) / MAP_SIZE) * S;

  // Core (center)
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(px(0), py(0), 4, 0, Math.PI * 2);
  ctx.fill();

  // Turrets
  ctx.fillStyle = '#f59e0b';
  for (const t of turretSystem.turrets) {
    ctx.fillRect(px(t.group.position.x) - 1.5, py(t.group.position.z) - 1.5, 3, 3);
  }

  // Buildings — penandaan jelas (diamond) + warna meredup jika HP rendah
  for (const b of economySystem.buildings) {
    const bx = px(b.group.position.x);
    const by = py(b.group.position.z);
    const hpRatio = Math.max(0.2, b.hp / b.maxHp);
    ctx.fillStyle = `rgba(74, 222, 128, ${0.5 + hpRatio * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(bx, by - 4);
    ctx.lineTo(bx + 3.5, by);
    ctx.lineTo(bx, by + 4);
    ctx.lineTo(bx - 3.5, by);
    ctx.closePath();
    ctx.fill();
  }

  // Walls (as lines)
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  for (const w of wallSystem.segments) {
    ctx.beginPath();
    ctx.moveTo(px(w.start.x), py(w.start.z));
    ctx.lineTo(px(w.end.x), py(w.end.z));
    ctx.stroke();
  }

  // Zombies
  ctx.fillStyle = '#ef4444';
  for (const z of zombieSystem.zombies) {
    const x = px(z.group.position.x);
    const y = py(z.group.position.z);
    ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  }

  // Hero
  if (heroSystem.group.visible) {
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(px(heroSystem.group.position.x), py(heroSystem.group.position.z), 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Main Loop
let lastTime = performance.now();
let elapsed = 0;
let incomeAccum = 0;
let povOverlayTimer = 0;
let lastPovZombieCount = -1;
let hitStopTimer = 0;
let bankInterestAccum = 0;
let coreHitTimer = null;

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  // Pause halts sim but still renders + camera tween
  // Hit-stop: tahan simulasi sesaat (micro-freeze) lalu lanjut
  let dt = state.paused ? 0 : rawDt * state.speed;
  if (hitStopTimer > 0) {
    hitStopTimer -= rawDt;
    dt = 0;
  }
  elapsed += dt;

  camCtrl.update(rawDt);
  world.update(dt, elapsed);
  effectsSystem.update(dt);
  effectsSystem.computeShake();
  weatherSystem.update(dt);
  drawMiniMap();

  // ===== Day / Night cycle (G-099) =====
  // Satu siklus penuh = 180 detik. state.timeOfDay 0..1 (0=siang, 0.5=malam).
  if (!state.paused && !state.isGameOver) {
    state.timeOfDay = (state.timeOfDay + dt / 180) % 1;
    applyDayNight();
  }
  // Refresh overlay POV (war) tiap ~0.25s — hanya jika jumlah zombie berubah (hemat)
  povOverlayTimer -= rawDt;
  if (povOverlayTimer <= 0 && !state.inLobby) {
    povOverlayTimer = 0.25;
    if (camCtrl.currentPov === 'war') {
      if (zombieSystem.zombies.length !== lastPovZombieCount) {
        lastPovZombieCount = zombieSystem.zombies.length;
        buildPovOverlay();
      }
    } else if (camCtrl.currentPov === 'defense' || camCtrl.currentPov === 'resource') {
      buildPovOverlay();
    }
  }
  if (invalidRingTimer > 0) {
    invalidRingTimer -= rawDt;
    if (invalidRingTimer <= 0) invalidRing.visible = false;
  }

  const buffs = eventSystem.activeBuffs;
  const choiceB = state.choiceBuff;
  const turretOpts = {
    fireRateMult: (eventSystem.getBuff('turretFireRate') ? 1.35 : 1) * (choiceB.turretFR ? 1.25 : 1) * (1 + state.metaBonus.fireRate),
    dmgMult: (eventSystem.getBuff('turretDmg') ? 1.4 : 1) * weatherSystem.getTurretDmgBonus() * (biomeBonus.fireDmgMult || 1) * (choiceB.turretDMG ? 1.3 : 1) * (1 + state.metaBonus.globalDmg)
  };
  const heroOpts = {
    fireRateMult: (eventSystem.getBuff('heroFury') ? 1.4 : 1) * (heroSystem.ultActive ? 1.8 : 1) * (heroSystem.overdriveT > 0 ? 2.2 : 1) * (choiceB.heroDMG ? 1 : 1),
    dmgMult: (eventSystem.getBuff('heroFury') ? 1.3 : 1) * (heroSystem.ultActive ? 1.5 : 1) * heroSystem.getDmgMult() * (heroSystem.overdriveT > 0 ? 1.4 : 1) * (choiceB.heroDMG ? 1.4 : 1) * (1 + state.metaBonus.globalDmg),
    // Ultimate: AoE damage di sekitar hero selama Rage aktif
    onUltTick: (dt) => {
      const ULT_RADIUS = 6.5;
      const ULT_DMG = 28;
      const hp = heroSystem.group.position;
      for (const z of [...zombieSystem.zombies]) {
        if (z.group.position.distanceTo(hp) <= ULT_RADIUS) {
          const r = zombieSystem.damageZombie(z, ULT_DMG);
          if (r > 0) onReward(r);
        }
      }
      // Pulkan visual (asap emas) tiap tick — ringan
      if (Math.random() < 0.6) effectsSystem.spawnBurst(hp.clone().add(new THREE.Vector3((Math.random()-0.5)*2, 0.8, (Math.random()-0.5)*2)), 0xfbbf24, 2, 2.5);
    }
  };
  const zombieOpts = {
    speedMult: (DIFFICULTY[difficulty].enemySpeedMult) * (eventSystem.getBuff('zombieSpeed') ? 1.25 : 1) * weatherSystem.getSpeedPenalty(),
    dmgReduction: state.metaBonus.armor
  };
  // Zombie lebih agresif di malam
  zombieSystem.nightFactor = 1 + Math.sin(state.timeOfDay * Math.PI) * 0.25;
  // Wabah: damage zombie naik
  zombieSystem.extraDmgMult = eventSystem.getBuff('zombieDmg') ? 1.3 : 1;
  // Iron Walls: reduce wall damage taken
  wallSystem.dmgReductionMult = eventSystem.getBuff('wallIron') ? 0.5 : null;

  // Low-core vignette warning (UI overlay)
  const corePct = state.maxCoreHp > 0 ? state.coreHp / state.maxCoreHp : 1;
  document.body.classList.toggle('low-hp', !state.isGameOver && corePct < 0.3);

  if (!state.isGameOver && !state.paused) {
    // Passive income from Resource Core
    incomeAccum += dt;
    if (incomeAccum >= 1.0) {
      // state.incomePerSec = total (core + bangunan). Solar/battery punya perilaku harian.
      const nightFactor = Math.sin(state.timeOfDay * Math.PI); // 0 siang, 1 malam
      let solarIncome = 0;
      let batteryIncome = 0;
      for (const b of economySystem.buildings) {
        if (b.kind === 'solar') solarIncome += b.income;
        else if (b.kind === 'battery') batteryIncome += b.income;
      }
      // Solar: -75% di malam. Battery: hanya -25% di malam (penyangga).
      const solarMult = 1 - nightFactor * 0.75;
      const batteryMult = 1 - nightFactor * 0.25;
      let inc = (state.incomePerSec - (solarIncome + batteryIncome)) + solarIncome * solarMult + batteryIncome * batteryMult;
      inc *= (biomeBonus.incomeMult || 1) * (state.choiceBuff.income ? 1.5 : 1) * (state.daily && state.daily.income ? 1.5 : 1);
      if (buffs.incomeHalf) inc *= 0.5;
      state.gold += inc;
      incomeAccum -= 1.0;
      updateHUD();
    }
    // Bunga bank (N-204): +5% tiap 30s per bank
    bankInterestAccum += dt;
    if (bankInterestAccum >= 30) {
      bankInterestAccum = 0;
      let totalInt = 0;
      for (const b of economySystem.buildings) {
        if (b.kind === 'bank') totalInt += economySystem.applyInterest(b);
      }
      if (totalInt > 0) {
        eventBanner.textContent = `Bank memberi bunga +${totalInt} gold`;
        sfx.eventGood();
      }
    }

    zombieSystem.update(dt, (dmg) => {
      state.coreHp -= dmg;
      // Feedback saat core kena: shake ringan + flash merah
      effectsSystem.addShake(0.25);
      document.body.classList.add('core-hit');
      clearTimeout(coreHitTimer);
      coreHitTimer = setTimeout(() => document.body.classList.remove('core-hit'), 150);
      if (state.coreHp <= 0) {
        state.coreHp = 0;
        state.isGameOver = true;
        const st = saveStats();
        const metaEarned = grantMetaReward();
        const el = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
        el('go-wave', state.wave);
        el('go-kills', state.kills);
        el('go-gold', state.goldEarned);
        el('go-best', st.bestWave);
        gameoverStats.textContent = `Bertahan sampai Wave ${state.wave}` + (metaEarned > 0 ? ` · +${metaEarned} 🟣` : '');
        sfx.gameOver();
        gameoverModal.classList.remove('hidden');
      }
      updateHUD();
    }, zombieOpts);

    turretSystem.update(dt, onReward, { ...turretOpts, onKill: (z) => {
      // Hit-stop: micro-freeze singkat saat kill (juicy), tidak saat pause/slowmo manual
      if (state.speed === 1 && !state.paused) {
        hitStopTimer = Math.max(hitStopTimer, 0.04);
      }
    } });
    heroSystem.update(dt, onReward, heroOpts);
    // Animasi aksesoris upgrade (bob/rotasi kecil)
    const tAcc = elapsed * 2;
    for (const t of turretSystem.turrets) {
      if (t._accAntenna) t._accAntenna.position.y = 1.5 + Math.sin(tAcc) * 0.06;
      if (t._accRing) t._accRing.rotation.y += dt * 1.2;
      if (t._accPlate) t._accPlate.rotation.y += dt * 0.8;
    }
    for (const b of economySystem.buildings) {
      if (b._accGlow) b._accGlow.position.y = 2.5 + Math.sin(tAcc + (b.x || 0)) * 0.12;
      if (b._accPlate) b._accPlate.rotation.y += dt * 0.6;
    }

// Repaint warna bangunan ke asli (setelah damage/repair)
function repaintBuildings() {
  for (const b of economySystem.buildings) {
    for (const mat of b.mats) {
      const hex = mat.userData?.origHex;
      if (hex) mat.color.setHex(hex);
    }
  }
}
function resetBuildingColorOrigins() {
  for (const b of economySystem.buildings) {
    for (const mat of b.mats) {
      if (mat.userData && mat.userData.origHex === undefined) {
        mat.userData.origHex = mat.color.getHex();
      }
    }
  }
}

    eventSystem.update(dt, state.waveActive, {
      negativeBias: DIFFICULTY[difficulty].negativeBias,
      onGold: (amt) => earnGold(amt),
      onTax: (amt) => { state.gold = Math.max(0, state.gold - amt); updateHUD(); },
      onFrostStorm: () => {
        for (const z of zombieSystem.zombies) zombieSystem.applySlow(z, 6.0);
      },
      onHealCore: (amt) => {
        state.coreHp = Math.min(state.maxCoreHp, state.coreHp + amt);
        updateHUD();
      },
      onReinforceWalls: () => {
        for (const seg of wallSystem.segments) {
          seg.hp = Math.min(seg.maxHp, seg.hp + seg.maxHp * 0.4);
          seg.wallMesh.material.color.setHex(0x64748b);
        }
      },
      onLaserSurge: () => {
        for (const z of [...zombieSystem.zombies]) {
          if (z.group.position.length() < 16) {
            effectsSystem.spawnBurst(z.group.position, 0xe879f9, 8, 5);
            onReward(zombieSystem.damageZombie(z, 60));
          }
        }
      },
      onSpawnAmbush: () => zombieSystem.spawnAmbush(),
      onMassAmbush: () => {
        for (let i = 0; i < 10; i++) {
          zombieSystem.spawnQueue.push(i % 3 === 0 ? 'runner' : 'normal');
        }
        zombieSystem.spawnTimer = Math.min(zombieSystem.spawnTimer, 0.12);
        effectsSystem.addShake(0.5);
      },
      onEarthquake: () => {
        for (const seg of wallSystem.segments) {
          seg.hp = Math.max(1, seg.hp - seg.maxHp * 0.3);
          seg.wallMesh.material.color.setHex(0x64748b);
        }
        for (const b of economySystem.buildings) {
          b.hp = Math.max(1, b.hp - b.maxHp * 0.3);
          economySystem.damageBuilding(b, 0); // trigger tint refresh
        }
        effectsSystem.addShake(0.8);
        eventBanner.textContent = 'Gempa! Tembok & bangunan rusak!';
      },
      onFreeRepair: () => {
        for (const seg of wallSystem.segments) {
          seg.hp = seg.maxHp;
          seg.wallMesh.material.color.setHex(0x64748b);
        }
        for (const b of economySystem.buildings) {
          b.hp = b.maxHp;
        }
        repaintBuildings();
      },
      onHealHero: (amt) => {
        if (heroSystem.dead) return;
        heroSystem.hp = Math.min(heroSystem.maxHp, heroSystem.hp + amt);
        updateHUD();
      },
      onStartBuff: (id, dur) => { buffs[id] = dur; },
      onStartDebuff: (id, dur) => { buffs[id] = dur; },
      onEventStart: (ev) => {
        const iconHtml = ICONS[ev.icon] || '';
        // Warna banner sesuai kategori
        let accent = '#38bdf8';
        if (ev.cat === 'good') accent = '#4ade80';
        else if (ev.cat === 'disaster') accent = '#ef4444';
        else if (ev.cat === 'risk') accent = '#fbbf24';
        else if (ev.cat === 'debuff') accent = '#f59e0b';
        eventBanner.style.borderColor = accent;
        eventBanner.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px">${iconHtml} <b style="color:${accent}">${ev.title}:</b> ${ev.desc}</span>`;
        // Suara sesuai kategori (ramah)
        if (ev.cat === 'good') sfx.eventGood();
        else if (ev.cat === 'disaster') sfx.eventBad();
        else if (ev.cat === 'debuff') sfx.eventBad();
      },
      onEventEnd: () => {
        eventBanner.style.borderColor = '';
        eventBanner.textContent = 'Status: Pertahanan Siap';
      }
    });

    if (state.waveActive && zombieSystem.isWaveCleared()) {
      state.waveActive = false;
      state.wave += 1;
      state.incomePerSec += 2;
      state.gold += 40;
      state.goldEarned += 40;
      // Kartu pilihan tiap beberapa wave (anti-bosan): pilih 1 dari 3 boost
      if (state.wave % 3 === 0 && !state.isGameOver) {
        spawnChoice();
        if (state.autoWave) state.autoWave = false; // pause auto selama memilih
      }
      if (state.autoWave) {
        state.waveActive = true;
        startNextWave();
      }
      updateHUD();
    }

    // Mode Survive: bonus emas tiap 5 wave, HANYA sekali per wave (bukan tiap frame)
    if (state.mode === 'survive' && state.wave % 5 === 0 && state.wave > state.lastSurviveBonus && !state.isGameOver) {
      state.lastSurviveBonus = state.wave;
      earnGold(25 + state.wave);
    }

    checkAchievements();

    // Daily challenge reward (N-182): hadiah ungu saat mencapai wave target
    if (state.daily && !state.daily.rewarded && state.wave >= state.daily.target && !state.isGameOver) {
      state.daily.rewarded = true;
      const meta = loadMeta();
      meta.purple += 6;
      saveMeta(meta);
      eventBanner.textContent = 'Daily Challenge selesai! +6 🟣';
      sfx.heroLevelUp();
    }

    // Cek penyelesaian misi campaign
    if (state.campaignMission && !state.isGameOver && getCamProgress() >= state.campaignMission.target) {
      const m = state.campaignMission;
      const meta = loadMeta();
      meta.purple += m.reward;
      meta.campaignUnlocked = Math.max(meta.campaignUnlocked || 1, m.id + 1);
      saveMeta(meta);
      state.gold += m.gold;
      state.goldEarned += m.gold;
      eventBanner.textContent = `MISI ${m.name} SELESAI! +${m.reward} 🟣 & $${m.gold}`;
      sfx.heroLevelUp();
      state.campaignMission = null;
      missionObjEl.style.display = 'none';
      // Setelah misi selesai, lanjut survive bebas
    }
  }

  renderer.render(scene, camera);
}

updateHUD();
requestAnimationFrame(animate);
// Class lobby pada boot awal
document.body.classList.add('lobby-active');
