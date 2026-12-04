import * as THREE from 'three';
import { sfx } from './SoundFX.js';

export const TURRET_CONFIGS = {
  mg: {
    name: 'MG Turret',
    cost: 50,
    range: 13,
    fireRate: 0.25,
    dmg: 11,
    aoe: 0,
    slow: false,
    color: 0xf59e0b,
    projColor: 0xfef08a
  },
  cannon: {
    name: 'Cannon Turret',
    cost: 100,
    range: 16,
    fireRate: 1.35,
    dmg: 42,
    aoe: 3.2,
    slow: false,
    color: 0xef4444,
    projColor: 0xf97316
  },
  frost: {
    name: 'Frost Turret',
    cost: 80,
    range: 12,
    fireRate: 0.75,
    dmg: 8,
    aoe: 2.2,
    slow: true,
    color: 0x38bdf8,
    projColor: 0x7dd3fc
  },
  laser: {
    name: 'Laser Turret',
    cost: 130,
    range: 15,
    fireRate: 0.45,
    dmg: 26,
    aoe: 0,
    slow: false,
    color: 0xc084fc,
    projColor: 0xe879f9
  },
  flame: {
    name: 'Flame Turret',
    cost: 115,
    range: 8.5,
    fireRate: 0.14,
    dmg: 9,
    aoe: 2.0,
    slow: false,
    color: 0xf97316,
    projColor: 0xfb923c
  },
  sniper: {
    name: 'Sniper Tower',
    cost: 140,
    range: 24,
    fireRate: 1.5,
    dmg: 85,
    aoe: 0,
    slow: false,
    color: 0x22c55e,
    projColor: 0x4ade80
  },
  aa: {
    name: 'Anti-Air',
    cost: 150,
    range: 20,
    fireRate: 0.5,
    dmg: 22,
    aoe: 0,
    slow: false,
    color: 0xf472b6,
    projColor: 0xec4899,
    antiAir: true
  },
  railgun: {
    name: 'Railgun',
    cost: 170,
    range: 20,
    fireRate: 1.6,
    dmg: 60,
    aoe: 0,
    slow: false,
    color: 0x22d3ee,
    projColor: 0x67e8f9,
    pierce: 4
  },
  disruptor: {
    name: 'Disruptor',
    cost: 140,
    range: 8,
    fireRate: 1.0,
    dmg: 0,
    aoe: 0,
    slow: false,
    color: 0xa78bfa,
    projColor: 0xc4b5fd,
    slowField: true
  },
  mine: {
    name: 'Mine',
    cost: 70,
    range: 1.6,
    fireRate: 0.5,
    dmg: 80,
    aoe: 2.5,
    slow: false,
    color: 0x64748b,
    projColor: 0x94a3b8,
    melee: true
  }
};

/**
 * Manages semi-3D automatic turrets, projectiles, and upgrades.
 */
export class TurretSystem {
  constructor(scene, zombieSystem, effectsSystem) {
    this.scene = scene;
    this.zombieSystem = zombieSystem;
    this.effectsSystem = effectsSystem;
    this.turrets = [];
    this.projectiles = [];
    this.beams = [];
    this._time = 0;
    this._projPool = [];
    this._trailPool = [];
  }

  /**
   * Bangun mesh visual turret (tanpa logika) — dipakai untuk penempatan asli
   * DAN untuk ghost preview yang sesuai bentuk asli.
   * Mengembalikan { group, head, spinner, mineBlink }.
   */
  buildTurretMesh(typeKey) {
    const cfg = TURRET_CONFIGS[typeKey];
    const group = new THREE.Group();

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.9, 0.6, 12),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
    );
    base.position.y = 0.3;
    base.castShadow = true;
    group.add(base);
    // Detail base: plat dasar + indikator lampu
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.0, 0.12, 14),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    plinth.position.y = 0.06;
    group.add(plinth);
    const indicator = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0x4ade80 })
    );
    indicator.position.set(0.4, 0.34, 0.4);
    group.add(indicator);

    const head = new THREE.Group();
    head.position.y = 0.85;

    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 14, 12),
      new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.5 })
    );
    body.scale.set(1, 0.75, 1);
    body.castShadow = true;
    head.add(body);
    // Kubah atas (detail)
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.5 })
    );
    cap.position.y = 0.42;
    head.add(cap);

    let spinner = null;
    let mineBlink = null;
    if (typeKey === 'mg') {
      const bMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 });
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.95, 8), bMat);
      b1.rotation.x = Math.PI / 2;
      b1.position.set(-0.16, 0.05, 0.65);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.95, 8), bMat);
      b2.rotation.x = Math.PI / 2;
      b2.position.set(0.16, 0.05, 0.65);
      head.add(b1, b2);
    } else if (typeKey === 'cannon') {
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.28, 1.15, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 })
      );
      barrel.rotation.x = Math.PI / 2 - 0.18;
      barrel.position.set(0, 0.18, 0.68);
      head.add(barrel);
    } else if (typeKey === 'laser') {
      spinner = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.08, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xa855f7, emissiveIntensity: 0.9 })
      );
      spinner.position.set(0, 0.52, 0.25);
      head.add(spinner);
    } else if (typeKey === 'railgun') {
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 1.6, 10),
        new THREE.MeshStandardMaterial({ color: 0x155e75, metalness: 0.7, roughness: 0.3 })
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.2, 0.8);
      head.add(barrel);
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.05, 6, 14),
        new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 0.8 })
      );
      coil.position.set(0, 0.2, 0.55);
      head.add(coil);
    } else if (typeKey === 'disruptor') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x7c3aed, emissive: 0x6d28d9, emissiveIntensity: 0.5, roughness: 0.5 })
      );
      dome.position.y = 0.4;
      head.add(dome);
      spinner = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.05, 6, 20),
        new THREE.MeshStandardMaterial({ color: 0xc4b5fd, emissive: 0xa78bfa, emissiveIntensity: 0.6 })
      );
      spinner.rotation.x = Math.PI / 2;
      spinner.position.y = 0.55;
      head.add(spinner);
    } else if (typeKey === 'mine') {
      const disk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.62, 0.25, 14),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.5 })
      );
      disk.position.y = 0.12;
      group.add(disk);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 12, 9, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.45, roughness: 0.5 })
      );
      dome.position.y = 0.35;
      group.add(dome);
      const blink = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xfca5a5 })
      );
      blink.position.y = 0.42;
      group.add(blink);
      mineBlink = blink;
    } else {
      spinner = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.7 })
      );
      spinner.position.set(0, 0.55, 0);
      head.add(spinner);
    }

    group.add(head);
    return { group, head, spinner, mineBlink };
  }

  addTurret(typeKey, pos) {
    const cfg = TURRET_CONFIGS[typeKey];
    if (!cfg) return null;

    const { group, head, spinner, mineBlink } = this.buildTurretMesh(typeKey);
    group.position.set(pos.x, 0, pos.z);
    this.scene.add(group);

    const turret = {
      id: Math.random().toString(36).slice(2),
      type: typeKey,
      name: cfg.name,
      level: 1,
      hp: 120,
      maxHp: 120,
      dmg: cfg.dmg,
      range: cfg.range,
      fireRate: cfg.fireRate,
      aoe: cfg.aoe,
      slow: cfg.slow,
      projColor: cfg.projColor,
      cooldown: 0,
      recoil: 0,
      totalSpent: cfg.cost,
      priority: 'closest',   // 'closest' | 'strongest' | 'first'
      chainLevel: 0,          // Tesla chain (laser special)
      antiAir: !!cfg.antiAir,
      pierce: cfg.pierce || 0,
      slowField: !!cfg.slowField,
      melee: !!cfg.melee,
      blink: mineBlink,
      group,
      head,
      spinner
    };
    this.turrets.push(turret);
    return turret;
  }

  setPriority(turret, priority) {
    if (['closest', 'strongest', 'first'].includes(priority)) turret.priority = priority;
  }

  enableChain(turret) {
    turret.chainLevel = 2; // jump up to 2 extra targets
  }

  getUpgradeCost(turret) {
    return Math.round(45 * Math.pow(1.5, turret.level - 1));
  }

  upgradeTurret(turret) {
    const cost = this.getUpgradeCost(turret);
    turret.level += 1;
    turret.dmg = Math.round(turret.dmg * 1.35);
    turret.range += 1.0;
    turret.fireRate = Math.max(0.12, turret.fireRate * 0.92);
    turret.totalSpent += cost;
    // Upgrade = NAMBAH AKSESORIS visual (bukan membesar)
    this.addTurretAccessory(turret);
    // Variasi skin: warna body sedikit lebih terang per level
    const body = turret.head.children[0];
    if (body && body.material) {
      const c = TURRET_CONFIGS[turret.type].color;
      const r = (c >> 16 & 255) / 255;
      const g = (c >> 8 & 255) / 255;
      const b = (c & 255) / 255;
      const boost = 0.12 * (turret.level - 1);
      body.material.color.setRGB(
        Math.min(1, r + boost),
        Math.min(1, g + boost * 0.6),
        Math.min(1, b + boost * 0.4)
      );
    }
  }

  /**
   * Tambah aksesoris organik per level (tidak mengubah ukuran).
   * Level 2: cincin dasar. Level 3: piringan + stud. Level >=4: antena/sirip.
   */
  addTurretAccessory(turret) {
    const lvl = turret.level;
    let added = false;
    if (lvl === 2 && !turret._accRing) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.06, 6, 20),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.4 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.25;
      turret.group.add(ring);
      turret._accRing = ring;
      added = true;
    }
    if (lvl === 3 && !turret._accPlate) {
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.7, 0.14, 14),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5, roughness: 0.4 })
      );
      plate.position.y = 1.05;
      turret.head.add(plate);
      turret._accPlate = plate;
      added = true;
    }
    if (lvl >= 4 && !turret._accAntenna) {
      const antenna = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6),
        new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.5, roughness: 0.4 })
      );
      antenna.position.y = 1.5;
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      );
      tip.position.y = 1.88;
      turret.head.add(antenna, tip);
      turret._accAntenna = antenna;
      added = true;
    }
    // level di atas 4: tambah stud kecil di badan
    if (lvl >= 5 && !turret._accStud) {
      const studMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5 });
      const studs = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), studMat);
        stud.position.set(Math.cos(a) * 0.6, 0.5, Math.sin(a) * 0.6);
        turret.group.add(stud);
        studs.push(stud);
      }
      turret._accStud = studs;
      added = true;
    }
    return added;
  }

  removeTurret(turret) {
    this.scene.remove(turret.group);
    // dispose aksesoris
    for (const k of ['_accRing', '_accPlate', '_accAntenna']) {
      const m = turret[k];
      if (m) {
        if (Array.isArray(m)) m.forEach((s) => s.geometry.dispose());
        else { m.geometry && m.geometry.dispose(); m.material && m.material.dispose(); }
      }
    }
    this.turrets = this.turrets.filter((t) => t !== turret);
  }

  spawnProjectile(turret, target, dmgMult = 1) {
    let mesh = this._projPool.pop();
    if (!mesh) {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(turret.aoe > 0 ? 0.24 : 0.14, 8, 8),
        new THREE.MeshBasicMaterial({ color: turret.projColor })
      );
    } else {
      mesh.material.color.setHex(turret.projColor);
      mesh.scale.setScalar(1);
    }
    mesh.visible = true;
    mesh.position.copy(turret.group.position).add(new THREE.Vector3(0, 0.95, 0));
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      target,
      speed: 24,
      dmg: Math.round(turret.dmg * dmgMult),
      aoe: turret.aoe,
      slow: turret.slow,
      dmgType: turret.type === 'flame' ? 'fire' : turret.type === 'frost' ? 'ice' : 'phys',
      trail: null,
      trailTimer: 0
    });
  }

  // Tambah trail garis tipis untuk projectile (juicy)
  updateProjectileTrail(p, dt) {
    p.trailTimer -= dt;
    if (p.trailTimer <= 0) {
      p.trailTimer = 0.03;
      if (!p.trail) {
        let trail = this._trailPool.pop();
        if (!trail) {
          trail = new THREE.Mesh(
            new THREE.CylinderGeometry(0.035, 0.035, 1, 5),
            new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.75 })
          );
          trail.rotation.x = Math.PI / 2;
        }
        trail.visible = true;
        this.scene.add(trail);
        p.trail = trail;
      }
      p.trail.position.copy(p.mesh.position);
      p.trail.rotation.z = Math.atan2(p.mesh.position.x - (p.prevX || p.mesh.position.x), p.mesh.position.z - (p.prevZ || p.mesh.position.z));
      p.prevX = p.mesh.position.x;
      p.prevZ = p.mesh.position.z;
    }
  }

  _releaseProjectile(p) {
    this.scene.remove(p.mesh);
    p.mesh.visible = false;
    p.mesh.scale.setScalar(1);
    this._projPool.push(p.mesh);
    this._releaseTrail(p);
  }

  _releaseTrail(p) {
    if (p.trail) {
      this.scene.remove(p.trail);
      p.trail.visible = false;
      this._trailPool.push(p.trail);
      p.trail = null;
    }
  }

  update(dt, onGoldEarned, opts = {}) {
    const fireRateMult = opts.fireRateMult || 1;
    const dmgMult = opts.dmgMult || 1;
    const onKill = opts.onKill || null;
    this._lastOnKill = onKill;
    this._time += dt;
    for (const t of this.turrets) {
      if (t.cooldown > 0) t.cooldown -= dt;
      if (t.spinner) t.spinner.rotation.y += dt * 2.5;
      if (t.recoil > 0) {
        t.recoil = Math.max(0, t.recoil - dt * 5);
        t.head.position.z = -t.recoil * 0.18;
      }
      // Mine blink animation
      if (t.blink) t.blink.position.y = 0.42 + Math.sin(this._time * 6) * 0.06;

      // Disruptor: slow-field aura (independent of firing)
      if (t.slowField) {
        for (const z of this.zombieSystem.zombies) {
          if (z.group.position.distanceTo(t.group.position) <= t.range) {
            this.zombieSystem.applySlow(z, 0.15);
          }
        }
      }

      // Select target per priority
      let nearest = null;
      let bestScore = Infinity;
      for (const z of this.zombieSystem.zombies) {
        const d = t.group.position.distanceTo(z.group.position);
        if (d > t.range) continue;
        let score = d;
        if (t.priority === 'strongest') score = -z.maxHp;   // highest hp first
        else if (t.priority === 'first') score = d - z.reward * 0.5; // reward-weighted
        // Anti-Air: targetkan flyer dulu
        if (t.antiAir) {
          if (z.fly) score -= 1000;   // kuat preferensi ke flyer
          else score += 1000;         // hindari ground jika ada flyer
        }
        if (score < bestScore) {
          bestScore = score;
          nearest = z;
        }
      }

      if (nearest) {
        const dx = nearest.group.position.x - t.group.position.x;
        const dz = nearest.group.position.z - t.group.position.z;
        t.head.rotation.y = Math.atan2(dx, dz);

        if (t.cooldown <= 0) {
          if (t.type === 'laser') {
            this.fireLaserBeam(t, nearest, onGoldEarned, dmgMult);
            // Tesla chain: arc to additional targets
            if (t.chainLevel > 0) {
              let chained = [nearest];
              for (let c = 0; c < t.chainLevel; c++) {
                let best = null;
                let bestD = 6.5;
                for (const z of this.zombieSystem.zombies) {
                  if (chained.includes(z)) continue;
                  const d = chained[chained.length - 1].group.position.distanceTo(z.group.position);
                  if (d < bestD) { bestD = d; best = z; }
                }
                if (best) {
                  chained.push(best);
                  this.fireLaserBeam(t, best, onGoldEarned, dmgMult * 0.6);
                } else break;
              }
            }
            sfx.shootLaser();
          } else if (t.type === 'railgun') {
            this.fireRailgun(t, nearest, onGoldEarned, dmgMult);
            sfx.shootCannon();
          } else if (t.type === 'mine') {
            // Melee: meledak saat zombie masuk radius
            this.explodeMine(t, onGoldEarned, dmgMult);
          } else {
            this.spawnProjectile(t, nearest, dmgMult);
            if (t.type === 'mg') sfx.shootMG();
            else if (t.type === 'cannon') sfx.shootCannon();
            else sfx.shootFrost();
          }
          t.cooldown = t.fireRate / Math.max(0.1, fireRateMult);
          t.recoil = 1.0;
          // Muzzle flash kecil (turret menembak)
          if (this.effectsSystem) {
            this.effectsSystem.spawnBurst(
              t.group.position.clone().add(new THREE.Vector3(0, 0.85, 0)),
              t.type === 'frost' ? 0x7dd3fc : t.type === 'laser' ? 0xe879f9 : 0xfef08a,
              3, 4
            );
          }
        }
      }
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!this.zombieSystem.zombies.includes(p.target)) {
        this._releaseProjectile(p);
        this.projectiles.splice(i, 1);
        continue;
      }

      const targetPos = p.target.group.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      const dir = targetPos.clone().sub(p.mesh.position);
      const dist = dir.length();

      if (dist < 0.6) {
        // Hit!
        if (this.effectsSystem) {
          this.effectsSystem.spawnBurst(
            p.mesh.position,
            p.aoe > 0 ? (p.slow ? 0x38bdf8 : 0xf97316) : 0xfef08a,
            p.aoe > 0 ? 12 : 5,
            p.aoe > 0 ? 6 : 3.5
          );
          if (p.aoe > 0) {
            this.effectsSystem.spawnRing(p.mesh.position, p.slow ? 0x38bdf8 : 0xf97316, p.aoe);
          }
        }
        if (p.aoe > 0) {
          for (const z of [...this.zombieSystem.zombies]) {
            if (z.group.position.distanceTo(p.target.group.position) <= p.aoe) {
              if (p.slow) this.zombieSystem.applySlow(z, 2.5);
              const reward = this.zombieSystem.damageZombie(z, p.dmg, p.dmgType);
              if (reward > 0) {
                onGoldEarned(reward);
                if (onKill) onKill(z);
              }
            }
          }
        } else {
          if (p.slow) this.zombieSystem.applySlow(p.target, 2.5);
          const reward = this.zombieSystem.damageZombie(p.target, p.dmg, p.dmgType);
          if (reward > 0) {
            onGoldEarned(reward);
            if (onKill) onKill(p.target);
          }
        }
        if (p.trail) { this._releaseTrail(p); }
        this._releaseProjectile(p);
        this.projectiles.splice(i, 1);
      } else {
        dir.normalize();
        p.mesh.position.addScaledVector(dir, p.speed * dt);
        this.updateProjectileTrail(p, dt);
      }
    }

    // Update laser beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        this.beams.splice(i, 1);
      } else {
        b.mesh.material.opacity = b.life / 0.14;
      }
    }
  }

  explodeMine(turret, onGoldEarned, dmgMult = 1) {
    const pos = turret.group.position;
    if (this.effectsSystem) {
      this.effectsSystem.spawnBurst(pos, 0x94a3b8, 18, 7);
      this.effectsSystem.spawnRing(pos, 0xef4444, turret.aoe);
      this.effectsSystem.addShake(0.4);
    }
    sfx.explosion();
    for (const z of [...this.zombieSystem.zombies]) {
      if (z.group.position.distanceTo(pos) <= turret.aoe) {
        const reward = this.zombieSystem.damageZombie(z, Math.round(turret.dmg * dmgMult));
        if (reward > 0) {
          if (onGoldEarned) onGoldEarned(reward);
          if (this._lastOnKill) this._lastOnKill(z);
        }
      }
    }
    this.removeTurret(turret); // self-destruct
  }

  fireRailgun(turret, target, onGoldEarned, dmgMult = 1) {
    const start = turret.group.position.clone().add(new THREE.Vector3(0, 0.95, 0));
    const end = target.group.position.clone().add(new THREE.Vector3(0, 0.9, 0));
    const dir = end.clone().sub(start).normalize();
    const dist = start.distanceTo(end);
    // Beam visual
    const beamGeo = new THREE.CylinderGeometry(0.05, 0.05, dist, 6);
    beamGeo.rotateX(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.9 });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(start).lerp(end, 0.5);
    beam.lookAt(end);
    this.scene.add(beam);
    this.beams.push({ mesh: beam, life: 0.12 });
    // Pierce: damage semua zombie yang dekat dengan garis
    const hits = [];
    for (const z of this.zombieSystem.zombies) {
      const zp = z.group.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      // jarak titik ke segmen garis
      const t = Math.max(0, Math.min(1, zp.clone().sub(start).dot(dir) / (dist || 1)));
      const proj = start.clone().addScaledVector(dir, t * dist);
      if (proj.distanceTo(zp) < 0.9) hits.push(z);
    }
    hits.sort((a, b) => a.group.position.distanceTo(start) - b.group.position.distanceTo(start));
    const pierce = turret.pierce || 1;
    for (let i = 0; i < hits.length && i < pierce; i++) {
      const z = hits[i];
      const reward = this.zombieSystem.damageZombie(z, Math.round(turret.dmg * dmgMult));
      if (reward > 0) {
        if (onGoldEarned) onGoldEarned(reward);
        if (this._lastOnKill) this._lastOnKill(z);
      }
    }
    if (this.effectsSystem) this.effectsSystem.spawnBurst(end, 0x67e8f9, 6, 5);
  }

  fireLaserBeam(turret, target, onGoldEarned, dmgMult = 1) {
    const start = turret.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
    const end = target.group.position.clone().add(new THREE.Vector3(0, 0.9, 0));
    const dist = start.distanceTo(end);

    const beamGeo = new THREE.CylinderGeometry(0.06, 0.06, dist, 6);
    beamGeo.rotateX(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 1.0
    });
    const mesh = new THREE.Mesh(beamGeo, beamMat);
    mesh.position.copy(start).lerp(end, 0.5);
    mesh.lookAt(end);
    this.scene.add(mesh);
    this.beams.push({ mesh, life: 0.14 });

    if (this.effectsSystem) {
      this.effectsSystem.spawnBurst(end, 0xe879f9, 5, 3);
    }
    const reward = this.zombieSystem.damageZombie(target, Math.round(turret.dmg * dmgMult));
    if (reward > 0) {
      onGoldEarned(reward);
      if (this._lastOnKill) this._lastOnKill(target);
    }
  }

  clearAll() {
    for (const t of this.turrets) this.scene.remove(t.group);
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const b of this.beams) this.scene.remove(b.mesh);
    for (const m of this._projPool) { m.geometry && m.geometry.dispose(); m.material && m.material.dispose(); }
    for (const m of this._trailPool) { m.geometry && m.geometry.dispose(); m.material && m.material.dispose(); }
    this._projPool = [];
    this._trailPool = [];
    this.turrets = [];
    this.projectiles = [];
    this.beams = [];
  }
}
