import * as THREE from 'three';
import { createWorld } from './game/World.js';
import { CameraController, POV_ORDER } from './game/CameraController.js';
import { WallSystem, WALL_COST_PER_UNIT } from './game/WallSystem.js';
import { ZombieSystem } from './game/ZombieSystem.js';
import { TurretSystem, TURRET_CONFIGS } from './game/TurretSystem.js';
import { EffectsSystem } from './game/EffectsSystem.js';
import { sfx } from './game/SoundFX.js';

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
scene.add(new THREE.AmbientLight(0xffffff, 0.65));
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

const world = createWorld(scene);
const wallSystem = new WallSystem(scene);
const zombieSystem = new ZombieSystem(scene, wallSystem);
const effectsSystem = new EffectsSystem(scene);
const turretSystem = new TurretSystem(scene, zombieSystem, effectsSystem);

// Game State
const state = {
  gold: 250,
  incomePerSec: 5,
  coreHp: 500,
  maxCoreHp: 500,
  wave: 1,
  waveActive: false,
  autoWave: false,
  activeTool: 'wall',
  selectedEntity: null,
  isGameOver: false
};

// DOM Elements
const goldEl = document.getElementById('gold-display');
const incomeEl = document.getElementById('income-display');
const coreHpBar = document.getElementById('core-hp-bar');
const coreHpText = document.getElementById('core-hp-text');
const waveEl = document.getElementById('wave-display');
const btnNextWave = document.getElementById('btn-next-wave');
const btnAutoWave = document.getElementById('btn-auto-wave');
const btnMute = document.getElementById('btn-mute');

// Range indicator ring for inspected turret
const rangeRing = new THREE.Mesh(
  new THREE.RingGeometry(0.95, 1.0, 48),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
);
rangeRing.rotation.x = -Math.PI / 2;
rangeRing.position.y = 0.08;
rangeRing.visible = false;
scene.add(rangeRing);
const inspectorPanel = document.getElementById('inspector-panel');
const inspectorTitle = document.getElementById('inspector-title');
const inspectorStats = document.getElementById('inspector-stats');
const btnUpgrade = document.getElementById('btn-upgrade');
const btnSell = document.getElementById('btn-sell');
const btnCloseInspector = document.getElementById('btn-close-inspector');
const gameoverModal = document.getElementById('gameover-modal');
const gameoverStats = document.getElementById('gameover-stats');

function updateHUD() {
  goldEl.textContent = Math.floor(state.gold);
  incomeEl.textContent = `(+${state.incomePerSec}/s)`;
  const pct = Math.max(0, (state.coreHp / state.maxCoreHp) * 100);
  coreHpBar.style.width = `${pct}%`;
  coreHpText.textContent = `${Math.max(0, Math.ceil(state.coreHp))}/${state.maxCoreHp}`;
  waveEl.textContent = `Wave ${state.wave}`;
  btnNextWave.disabled = state.waveActive || state.isGameOver;
  btnNextWave.textContent = state.waveActive ? 'Fighting...' : 'Start';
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
    if (state.activeTool !== 'inspect') closeInspector();
  });
});

btnNextWave.addEventListener('click', () => {
  if (state.waveActive || state.isGameOver) return;
  state.waveActive = true;
  zombieSystem.startWave(state.wave);
  updateHUD();
});

btnAutoWave.addEventListener('click', () => {
  state.autoWave = !state.autoWave;
  btnAutoWave.textContent = state.autoWave ? 'Auto: ON' : 'Auto: OFF';
  btnAutoWave.style.background = state.autoWave ? '#22c55e' : '#475569';
});

btnMute.addEventListener('click', () => {
  sfx.muted = !sfx.muted;
  btnMute.textContent = sfx.muted ? '🔇' : '🔊';
});

function openInspector(entity) {
  state.selectedEntity = entity;
  inspectorPanel.classList.remove('hidden');
  if (entity.type === 'wall') {
    rangeRing.visible = false;
    const upgCost = Math.round(25 * entity.level);
    inspectorTitle.textContent = `Wall Lv.${entity.level}`;
    inspectorStats.textContent = `HP: ${Math.ceil(entity.hp)}/${entity.maxHp}`;
    btnUpgrade.textContent = `⬆️ Repair/Upg ($${upgCost})`;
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
  } else {
    rangeRing.position.set(entity.group.position.x, 0.08, entity.group.position.z);
    rangeRing.scale.setScalar(entity.range);
    rangeRing.visible = true;
    const upgCost = turretSystem.getUpgradeCost(entity);
    inspectorTitle.textContent = `${entity.name} Lv.${entity.level}`;
    inspectorStats.textContent = `DMG: ${entity.dmg} | Range: ${entity.range.toFixed(1)}`;
    btnUpgrade.textContent = `⬆️ Upgrade ($${upgCost})`;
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
  } else if (state.activeTool === 'inspect') {
    // Find nearest turret or wall
    let found = null;
    let bestDist = 2.0;
    for (const t of turretSystem.turrets) {
      const d = t.group.position.distanceTo(pt);
      if (d < bestDist) {
        bestDist = d;
        found = t;
      }
    }
    if (!found) {
      for (const w of wallSystem.segments) {
        const res = wallSystem.closestPointOnSegment(pt, w.start, w.end);
        if (res.dist < 1.5) {
          found = w;
          break;
        }
      }
    }
    if (found) openInspector(found);
    else closeInspector();
  } else if (TURRET_CONFIGS[state.activeTool]) {
    const cfg = TURRET_CONFIGS[state.activeTool];
    if (pt.length() < 3.0) return; // Don't place directly on core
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

// Restart
document.getElementById('btn-restart').addEventListener('click', () => {
  wallSystem.clearAll();
  zombieSystem.clearAll();
  turretSystem.clearAll();
  effectsSystem.clearAll();
  state.gold = 250;
  state.coreHp = 500;
  state.wave = 1;
  state.waveActive = false;
  state.isGameOver = false;
  gameoverModal.classList.add('hidden');
  closeInspector();
  updateHUD();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Main Loop
let lastTime = performance.now();
let elapsed = 0;
let incomeAccum = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  camCtrl.update(dt);
  world.update(dt, elapsed);
  effectsSystem.update(dt);

  if (!state.isGameOver) {
    // Passive income from Resource Core
    incomeAccum += dt;
    if (incomeAccum >= 1.0) {
      state.gold += state.incomePerSec;
      incomeAccum -= 1.0;
      updateHUD();
    }

    zombieSystem.update(dt, (dmg) => {
      state.coreHp -= dmg;
      if (state.coreHp <= 0) {
        state.coreHp = 0;
        state.isGameOver = true;
        gameoverStats.textContent = `Bertahan sampai Wave ${state.wave}`;
        gameoverModal.classList.remove('hidden');
      }
      updateHUD();
    });

    turretSystem.update(dt, (reward) => {
      state.gold += reward;
      updateHUD();
    });

    if (state.waveActive && zombieSystem.isWaveCleared()) {
      state.waveActive = false;
      state.wave += 1;
      state.incomePerSec += 2;
      state.gold += 40;
      if (state.autoWave) {
        state.waveActive = true;
        zombieSystem.startWave(state.wave);
      }
      updateHUD();
    }
  }

  renderer.render(scene, camera);
}

updateHUD();
requestAnimationFrame(animate);
