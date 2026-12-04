import * as THREE from 'three';
import { createWorld } from './game/World.js';
import { CameraController, POV_ORDER } from './game/CameraController.js';
import { WallSystem, WALL_COST_PER_UNIT } from './game/WallSystem.js';
import { ZombieSystem } from './game/ZombieSystem.js';
import { TurretSystem, TURRET_CONFIGS } from './game/TurretSystem.js';
import { EffectsSystem } from './game/EffectsSystem.js';
import { HeroSystem } from './game/HeroSystem.js';
import { EventSystem } from './game/EventSystem.js';
import { EconomySystem, ECONOMY_CONFIGS } from './game/EconomySystem.js';
import { sfx } from './game/SoundFX.js';
import { ICONS } from './game/Icons.js';

const container = document.getElementById('game-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x14181f);
scene.fog = new THREE.Fog(0x14181f, 45, 85);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 150);
const camCtrl = new CameraController(camera);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.1);
dirLight.position.set(18, 32, 16);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 5;
dirLight.shadow.camera.far = 80;
const d = 32;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);

let theme = 'forest';
const world = createWorld(scene, theme);
const wallSystem = new WallSystem(scene);
const effectsSystem = new EffectsSystem(scene, camera);
const zombieSystem = new ZombieSystem(scene, wallSystem, effectsSystem);
const turretSystem = new TurretSystem(scene, zombieSystem, effectsSystem);
const heroSystem = new HeroSystem(scene, zombieSystem, effectsSystem, wallSystem);
const eventSystem = new EventSystem();
const economySystem = new EconomySystem(scene);
// Zombie perlu referensi hero & economy untuk menyerangnya (set setelah semuanya ada)
zombieSystem.heroSystem = heroSystem;
zombieSystem.economySystem = economySystem;
zombieSystem.onBuildingDestroyed = (b) => {
  state.incomePerSec = Math.max(0, state.incomePerSec - b.income);
  eventBanner.textContent = `${b.name} hancur! Income -${b.income}/s`;
  sfx.explosion();
  updateHUD();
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
  timeOfDay: 0,
  dayNight: true
};

// DOM Elements
const goldEl = document.getElementById('gold-display');
const incomeEl = document.getElementById('income-display');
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
const minimapCanvas = document.getElementById('minimap');
const tooltipEl = document.getElementById('tooltip');
const priorityRow = document.getElementById('priority-row');
const priorityBtns = document.querySelectorAll('.priority-btn');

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

// ===== Placement ghost preview (opacity ~50%) =====
// Disc + ring footprint untuk memberi visual peletakan: hijau = aman, merah = nabrak.
const placementGhost = new THREE.Group();
const ghostDisc = new THREE.Mesh(
  new THREE.CircleGeometry(1, 24),
  new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.28, depthWrite: false })
);
ghostDisc.rotation.x = -Math.PI / 2;
ghostDisc.position.y = 0.06;
const ghostRing = new THREE.Mesh(
  new THREE.RingGeometry(0.92, 1.0, 32),
  new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
);
ghostRing.rotation.x = -Math.PI / 2;
ghostRing.position.y = 0.08;
placementGhost.add(ghostDisc, ghostRing);
placementGhost.visible = false;
scene.add(placementGhost);

const GHOST_RADIUS = {
  farm: 1.1, house: 1.1, shop: 1.15, bank: 1.2,
  wall: 0.6, mg: 0.85, cannon: 0.95, frost: 0.9,
  laser: 0.9, flame: 0.9, sniper: 0.95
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
  ghostDisc.material.color.setHex(valid ? 0x22c55e : 0xef4444);
  ghostRing.material.color.setHex(valid ? 0x22c55e : 0xef4444);
  ghostDisc.scale.setScalar(radius);
  ghostRing.scale.setScalar(radius);
  placementGhost.position.set(pt.x, 0, pt.z);
  placementGhost.visible = true;
}

function hidePlacementGhost() {
  placementGhost.visible = false;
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
function loadAch() {
  try { return JSON.parse(localStorage.getItem(ACH_KEY)) || []; } catch { return []; }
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
  if (changed) localStorage.setItem(ACH_KEY, JSON.stringify(unlocked));
}

function updateHUD() {
  goldEl.textContent = Math.floor(state.gold);
  incomeEl.textContent = `(+${state.incomePerSec}/s)`;
  const pct = Math.max(0, (state.coreHp / state.maxCoreHp) * 100);
  coreHpBar.style.width = `${pct}%`;
  coreHpText.textContent = `${Math.max(0, Math.ceil(state.coreHp))}/${state.maxCoreHp}`;
  const coreCost = Math.round(80 * Math.pow(1.45, state.coreLevel - 1));
  btnUpgCore.textContent = `Core + ($${coreCost})`;
  waveEl.textContent = `Wave ${state.wave} / 99999`;
  if (killEl) killEl.textContent = `☠ ${state.kills}`;
  btnNextWave.disabled = state.waveActive || state.isGameOver;
  btnNextWave.textContent = state.waveActive ? 'Fighting...' : 'Start';

  // Hero HP + level
  if (heroHpWrap && heroSystem) {
    const hp = Math.max(0, Math.ceil(heroSystem.hp));
    heroHpBar.style.width = `${Math.max(0, (heroSystem.hp / heroSystem.maxHp) * 100)}%`;
    heroHpText.textContent = heroSystem.dead ? '⬤' : `Lv${heroSystem.level} ${hp}`;
    heroHpWrap.classList.toggle('dead', heroSystem.dead);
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

btnNextWave.addEventListener('click', () => {
  if (state.waveActive || state.isGameOver) return;
  state.waveActive = true;
  const df = DIFFICULTY[difficulty];
  zombieSystem.startWave(state.wave, difficulty, { hpMult: df.enemyHpMult, dmgMult: df.enemyDmgMult });
  updateHUD();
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
  lobbyModal.classList.remove('hidden');
});

btnSpeed.addEventListener('click', () => {
  state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1;
  btnSpeed.textContent = `x${state.speed}`;
  btnSpeed.style.background = state.speed > 1 ? '#0284c7' : '';
});

btnUpgCore.addEventListener('click', () => {
  const cost = Math.round(80 * Math.pow(1.45, state.coreLevel - 1));
  if (state.gold < cost || state.isGameOver) return;
  state.gold -= cost;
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
// Apply visual theme + mechanical difficulty multipliers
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
  });
});

document.getElementById('btn-play-lobby').addEventListener('click', () => {
  lobbyModal.classList.add('hidden');
  state.gold = DIFFICULTY[difficulty].startGold;
  sfx.startAmbient();
  sfx.startMusic();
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
})();

document.getElementById('btn-lobby-tutorial').addEventListener('click', () => {
  tutorialModal.classList.remove('hidden');
});

document.getElementById('btn-back-lobby').addEventListener('click', () => {
  gameoverModal.classList.add('hidden');
  lobbyModal.classList.remove('hidden');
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
  state.gold -= 50;
  for (const seg of wallSystem.segments) {
    seg.hp = seg.maxHp;
    seg.wallMesh.material.color.setHex(0x64748b);
  }
  // Reparasi bangunan economy juga
  for (const b of economySystem.buildings) {
    b.hp = b.maxHp;
    for (const mat of b.mats) {
      const c = mat.color.getHex();
      mat.color.setRGB(
        (c >> 16 & 255) / 255,
        (c >> 8 & 255) / 255,
        (c & 255) / 255
      );
    }
  }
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
      state.gold -= upgCost;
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
    btnUpgrade.textContent = `Upgrade ($${upgCost})`;
    btnUpgrade.onclick = () => {
      if (state.gold < upgCost) return;
      state.gold -= upgCost;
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
      state.gold -= upgCost;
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
      state.gold -= cfg.cost;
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
      state.gold -= cfg.cost;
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
        state.gold -= cost;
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
  economySystem.clearAll();
  eventSystem.activeEvent = null;
  heroSystem.moveTo(new THREE.Vector3(0, 0, 4.5));
  state.gold = 250;
  state.incomePerSec = 2;
  state.coreLevel = 1;
  state.coreHp = 500;
  state.maxCoreHp = 500;
  state.wave = 1;
  state.waveActive = false;
  state.isGameOver = false;
  state.paused = false;
  state.speed = 1;
  state.kills = 0;
  state.goldEarned = 0;
  btnSpeed.textContent = 'x1';
  btnSpeed.style.background = '';
  btnPause.style.background = '';
  eventSystem.activeBuffs = {};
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

function onReward(r) {
  if (r > 0) {
    state.kills += 1;
    earnGold(r);
    // Hero XP (setiap kill)
    heroSystem.gainXp(Math.max(2, Math.round(r * 0.5)), (lvl, maxHp) => {
      eventBanner.textContent = `Hero naik ke level ${lvl}! Max HP ${maxHp}`;
      sfx.heroLevelUp();
      updateHUD();
    });
  }
}

// Keyboard shortcuts
const KEY_TOOL = {
  '1': 'farm', '2': 'house', '3': 'shop', '4': 'bank',
  q: 'wall', w: 'mg', e: 'cannon', r: 'frost', t: 'laser',
  y: 'flame', u: 'sniper', i: 'inspect', h: 'hero'
};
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
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (KEY_TOOL[k]) {
    const btn = document.querySelector(`.tool-btn[data-tool="${KEY_TOOL[k]}"]`);
    if (btn) btn.click();
  }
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

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  // Pause halts sim but still renders + camera tween
  const dt = state.paused ? 0 : rawDt * state.speed;
  elapsed += dt;

  camCtrl.update(rawDt);
  world.update(dt, elapsed);
  effectsSystem.update(dt);
  effectsSystem.computeShake();
  drawMiniMap();
  if (invalidRingTimer > 0) {
    invalidRingTimer -= rawDt;
    if (invalidRingTimer <= 0) invalidRing.visible = false;
  }

  const buffs = eventSystem.activeBuffs;
  const turretOpts = {
    fireRateMult: eventSystem.getBuff('turretFireRate') ? 1.35 : 1,
    dmgMult: eventSystem.getBuff('turretDmg') ? 1.4 : 1
  };
  const heroOpts = {
    fireRateMult: eventSystem.getBuff('heroFury') ? 1.4 : 1,
    dmgMult: eventSystem.getBuff('heroFury') ? 1.3 : 1
  };
  const zombieOpts = {
    speedMult: (DIFFICULTY[difficulty].enemySpeedMult) * (eventSystem.getBuff('zombieSpeed') ? 1.25 : 1)
  };
  // Iron Walls: reduce wall damage taken
  wallSystem.dmgReductionMult = eventSystem.getBuff('wallIron') ? 0.5 : null;

  // Low-core vignette warning (UI overlay)
  const corePct = state.maxCoreHp > 0 ? state.coreHp / state.maxCoreHp : 1;
  document.body.classList.toggle('low-hp', !state.isGameOver && corePct < 0.3);

  if (!state.isGameOver && !state.paused) {
    // Passive income from Resource Core
    incomeAccum += dt;
    if (incomeAccum >= 1.0) {
      let inc = state.incomePerSec;
      if (buffs.incomeHalf) inc *= 0.5;
      state.gold += inc;
      incomeAccum -= 1.0;
      updateHUD();
    }

    zombieSystem.update(dt, (dmg) => {
      state.coreHp -= dmg;
      if (state.coreHp <= 0) {
        state.coreHp = 0;
        state.isGameOver = true;
        const st = saveStats();
        const el = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
        el('go-wave', state.wave);
        el('go-kills', state.kills);
        el('go-gold', state.goldEarned);
        el('go-best', st.bestWave);
        gameoverStats.textContent = `Bertahan sampai Wave ${state.wave}`;
        sfx.gameOver();
        gameoverModal.classList.remove('hidden');
      }
      updateHUD();
    }, zombieOpts);

    turretSystem.update(dt, onReward, turretOpts);
    heroSystem.update(dt, onReward, heroOpts);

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
      onStartBuff: (id, dur) => { buffs[id] = dur; },
      onStartDebuff: (id, dur) => { buffs[id] = dur; },
      onEventStart: (ev) => {
        const iconHtml = ICONS[ev.icon] || '';
        eventBanner.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px">${iconHtml} <b>${ev.title}:</b> ${ev.desc}</span>`;
      },
      onEventEnd: () => { eventBanner.textContent = 'Status: Pertahanan Siap'; }
    });

    if (state.waveActive && zombieSystem.isWaveCleared()) {
      state.waveActive = false;
      state.wave += 1;
      state.incomePerSec += 2;
      state.gold += 40;
      state.goldEarned += 40;
      if (state.autoWave) {
        state.waveActive = true;
        const df = DIFFICULTY[difficulty];
        zombieSystem.startWave(state.wave, difficulty, { hpMult: df.enemyHpMult, dmgMult: df.enemyDmgMult });
      }
      updateHUD();
    }

    checkAchievements();
  }

  renderer.render(scene, camera);
}

updateHUD();
requestAnimationFrame(animate);
