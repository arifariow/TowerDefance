import * as THREE from 'three';
import { sfx } from './SoundFX.js';

export const HERO_WEAPONS = {
  rifle: { name: 'Assault Rifle', dmg: 18, range: 14, fireRate: 0.28, color: 0x38bdf8, pellets: 1, aoe: 0 },
  shotgun: { name: 'Shotgun', dmg: 14, range: 9, fireRate: 0.75, color: 0xf59e0b, pellets: 4, aoe: 0 },
  sniper: { name: 'Sniper', dmg: 65, range: 24, fireRate: 1.35, color: 0x22c55e, pellets: 1, aoe: 0 },
  rocket: { name: 'Rocket', dmg: 55, range: 17, fireRate: 1.5, color: 0xef4444, pellets: 1, aoe: 3.5 }
};

// Kelas hero (N-190): default Rifleman, opsi Tank
export const HERO_CLASSES = {
  rifleman: { name: 'Rifleman', hp: 100, speed: 7.5, color: 0x2563eb, kb: 0 },
  tank: { name: 'Tank', hp: 220, speed: 5.2, color: 0x475569, kb: 3.5 },
  mage: { name: 'Mage', hp: 85, speed: 7.0, color: 0x7c3aed, kb: 0, mage: true }
};

/**
 * Semi-3D Defender Hero that can be clicked-to-move on the 2D map,
 * holds a customizable 3D weapon, and auto-fires at nearby zombies.
 */
export class HeroSystem {
  constructor(scene, zombieSystem, effectsSystem, wallSystem) {
    this.scene = scene;
    this.zombieSystem = zombieSystem;
    this.effectsSystem = effectsSystem;
    this.wallSystem = wallSystem;
    this.weaponKey = 'rifle';
    this.heroClass = 'rifleman';
    this.cooldown = 0;
    this.speed = 7.5;
    this.targetPos = new THREE.Vector3(0, 0, 4.5);
    this.projectiles = [];
    this.bobPhase = 0;
    // HP & karma
    this.hp = 100;
    this.maxHp = 100;
    this.dead = false;
    this.respawnTimer = 0;
    this.respawnDelay = 4;
    this.iFrames = 0;
    // XP & level
    this.xp = 0;
    this.xpNext = 50;
    this.level = 1;
    // Ultimate (Rage): meter terisi dari kill, aktifkan untuk serangan AoE + damage besar
    this.ultMeter = 0;      // 0..1
    this.ultActive = false;
    this.ultTimer = 0;       // durasi aktif tersisa
    this.ultCooldown = 0;    // cooldown global setelah dipakai
    this.ultDuration = 6;
    this.ultCooldownMax = 20;
    this._ultWasOn = false;
    // Ultimate #2 Phalanx (perisai) & #3 Overdrive (senjata)
    this.ultMeter2 = 0;
    this.ultMeter3 = 0;
    this.phalanxT = 0;
    this.overdriveT = 0;
    this.ultKind = 'rage';
    // Skill tree (N-192)
    this.skillPoints = 0;
    this.skills = { dmgUp: 0, speedUp: 0, hpUp: 0 };
    // Lompat pagar
    this.jumpT = 0;        // waktu lompat (0 = tidak lompat)
    this.jumpDuration = 0.6;
    this.jumpHeight = 2.6;
    this.jumpDir = new THREE.Vector3(0, 0, 0);

    this.group = new THREE.Group();
    this.group.position.copy(this.targetPos);

    // Body — versi detail
    const matBody = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 });
    const matDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 });
    const matArmor = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.6 });
    const matSkin = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 });

    // Torso
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), matBody);
    torso.scale.set(1, 1.25, 0.8);
    torso.position.y = 0.9;
    torso.castShadow = true;

    // Tali bahu / armor pad
    const padL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), matArmor);
    padL.scale.set(1, 0.7, 1.3);
    padL.position.set(-0.42, 1.15, 0);
    const padR = padL.clone();
    padR.position.x = 0.42;

    // Lengan
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.55, 8), matDark);
    armL.position.set(-0.5, 0.85, 0);
    armL.rotation.z = 0.2;
    const armR = armL.clone();
    armR.position.x = 0.5;
    armR.rotation.z = -0.2;

    // Kaki
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.6, 8), matDark);
    legL.position.set(-0.2, 0.35, 0);
    const legR = legL.clone();
    legR.position.x = 0.2;

    // Kepala + wajah
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), matSkin);
    head.position.y = 1.68;
    head.castShadow = true;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    eyeL.position.set(-0.11, 1.72, 0.27);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: 0x78350f }));
    brow.position.set(0, 1.78, 0.28);

    // Helmet
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), matDark);
    helmet.scale.set(1, 0.6, 1);
    helmet.position.y = 1.9;
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 6), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    crest.position.set(0, 2.1, -0.1);

    // Kantong / sabuk
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.12, 12), matDark);
    belt.position.y = 0.6;

    this.weaponMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 1.0, 8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6 })
    );
    this.weaponMesh.rotation.x = Math.PI / 2;
    this.weaponMesh.position.set(0.42, 1.12, 0.35);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 6), matDark);
    muzzle.position.set(0.42, 1.12, 0.88);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.06), matDark);
    grip.position.set(0.42, 1.02, 0.3);

    this.group.add(torso, padL, padR, armL, armR, legL, legR, head, eyeL, eyeR, brow, helmet, crest, belt, this.weaponMesh, muzzle, grip);
    // referensi untuk animasi jalan
    this.legL = legL;
    this.legR = legR;
    this.armL = armL;
    this.armR = armR;

    // Hero Vision & Auto-Aim Range Ring (Dota-style)
    this.visionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1.0, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
    );
    this.visionRing.rotation.x = -Math.PI / 2;
    this.visionRing.position.y = 0.06;
    this.visionRing.scale.setScalar(HERO_WEAPONS.rifle.range);
    this.group.add(this.visionRing);

    // Ultimate aura (tampil saat Rage aktif)
    this.ultAura = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.35, 40),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    this.ultAura.rotation.x = -Math.PI / 2;
    this.ultAura.position.y = 0.05;
    this.ultAura.visible = false;
    this.group.add(this.ultAura);

    // Contact shadow (bayangan kontak) agar hero "menempel" ke tanah
    this.contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.4, 18),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.02;
    this.group.add(this.contactShadow);

    this.scene.add(this.group);

    // Move target marker
    this.marker = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.5, 20),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.position.y = 0.08;
    this.marker.visible = false;
    this.scene.add(this.marker);
  }

  setWeapon(key) {
    if (!HERO_WEAPONS[key]) return;
    this.weaponKey = key;
    const cfg = HERO_WEAPONS[key];
    this.weaponMesh.material.color.setHex(cfg.color);
    this.visionRing.scale.setScalar(cfg.range);
    this.weaponMesh.scale.set(
      key === 'rocket' ? 1.6 : 1.0,
      key === 'rocket' ? 1.5 : 1.0,
      key === 'sniper' ? 1.5 : key === 'shotgun' ? 0.8 : 1.0
    );
  }

  setClass(key) {
    if (!HERO_CLASSES[key]) return;
    this.heroClass = key;
    const cfg = HERO_CLASSES[key];
    this.maxHp = cfg.hp;
    this.hp = cfg.hp;
    this.speed = cfg.speed;
    // Warna torso sesuai kelas
    this.group.children[0].material.color.setHex(cfg.color);
  }

  moveTo(pos) {
    this.targetPos.set(pos.x, 0, pos.z);
    this.marker.position.set(pos.x, 0.08, pos.z);
    this.marker.visible = true;
  }

  takeDamage(amount) {
    if (this.dead || this.iFrames > 0) return 0;
    // Phalanx meter terisi dari damage yang diterima
    this.gainUlt2(amount / 100);
    this.hp -= amount;
    this.iFrames = 0.5;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.respawnTimer = this.respawnDelay;
      this.group.visible = false;
      this.marker.visible = false;
      return 1; // died
    }
    return 0;
  }

  gainXp(amount, onLevelUp) {
    this.xp += amount;
    let leveled = false;
    while (this.xp >= this.xpNext) {
      this.xp -= this.xpNext;
      this.level += 1;
      this.xpNext = Math.round(this.xpNext * 1.5);
      this.skillPoints += 1;
      this.maxHp = Math.round(this.maxHp * 1.15);
      this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.3);
      leveled = true;
    }
    if (leveled && onLevelUp) onLevelUp(this.level, this.maxHp);
    return leveled;
  }

  // ===== ULTIMATE (Rage/Phalanx/Overdrive) =====
  gainUlt(amt) {
    this.ultMeter = Math.min(1, this.ultMeter + amt);
    return this.ultMeter >= 1;
  }
  gainUlt2(amt) {
    this.ultMeter2 = Math.min(1, this.ultMeter2 + amt);
    return this.ultMeter2 >= 1;
  }
  gainUlt3(amt) {
    this.ultMeter3 = Math.min(1, this.ultMeter3 + amt);
    return this.ultMeter3 >= 1;
  }

  canUlt() {
    return this.ultMeter >= 1 && this.ultCooldown <= 0 && !this.dead && !this.ultActive;
  }
  canUlt2() {
    return this.ultMeter2 >= 1 && this.ultCooldown <= 0 && !this.dead && !this.ultActive;
  }
  canUlt3() {
    return this.ultMeter3 >= 1 && this.ultCooldown <= 0 && !this.dead && !this.ultActive;
  }

  // Dapatkan ultimate yang siap (prioritas: rage, phalanx, overdrive)
  nextReadyUlt() {
    if (this.canUlt()) return 'rage';
    if (this.canUlt2()) return 'phalanx';
    if (this.canUlt3()) return 'overdrive';
    return null;
  }

  /**
   * Aktifkan ultimate. kind: 'rage' | 'phalanx' | 'overdrive'.
   */
  triggerUlt(kind = 'rage') {
    let ready = false;
    if (kind === 'phalanx') ready = this.canUlt2();
    else if (kind === 'overdrive') ready = this.canUlt3();
    else ready = this.canUlt();
    if (!ready) return false;
    if (kind === 'phalanx') { this.ultMeter2 = 0; this.phalanxT = 3; }
    else if (kind === 'overdrive') { this.ultMeter3 = 0; this.overdriveT = 5; }
    else { this.ultMeter = 0; this.ultActive = true; this.ultTimer = this.ultDuration + 1; }
    this.ultKind = kind;
    this.ultCooldown = this.ultCooldownMax;
    return true;
  }

  // ===== SKILL TREE (N-192) =====
  learnSkill(branch) {
    if (this.skillPoints <= 0) return false;
    if (this.skills[branch] === undefined) return false;
    if (this.skills[branch] >= 5) return false;
    this.skills[branch] += 1;
    this.skillPoints -= 1;
    if (branch === 'hpUp') {
      this.maxHp = Math.round(this.maxHp * 1.1);
      this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.2);
    }
    return true;
  }
  getDmgMult() {
    return 1 + this.skills.dmgUp * 0.05;
  }
  getSpeedMult() {
    return 1 + this.skills.speedUp * 0.04;
  }

  update(dt, onGoldEarned, opts = {}) {
    const fireRateMult = opts.fireRateMult || 1;
    const dmgMult = opts.dmgMult || 1;
    const effSpeed = this.speed * this.getSpeedMult();
    this._effSpeed = effSpeed;
    if (this.cooldown > 0) this.cooldown -= dt;
    if (this.iFrames > 0) this.iFrames -= dt;
    if (this.ultCooldown > 0) this.ultCooldown = Math.max(0, this.ultCooldown - dt);
    // Ultimate timer + AoE damage saat aktif
    if (this.ultActive) {
      this.ultTimer -= dt;
      if (this.ultTimer <= 0) this.ultActive = false;
      else if (opts.onUltTick && this.ultTimer <= this.ultDuration) {
        opts.onUltTick(dt);
      }
    }
    // Phalanx (perisai): i-frames + regen, 3s
    if (this.phalanxT > 0) {
      this.phalanxT -= dt;
      this.iFrames = Math.max(this.iFrames, 0.1);
      this.hp = Math.min(this.maxHp, this.hp + 25 * dt);
      if (this.phalanxT <= 0) this.phalanxT = 0;
    }
    // Overdrive (senjata): timer ditangani di main via heroOpts
    if (this.overdriveT > 0) this.overdriveT = Math.max(0, this.overdriveT - dt);
    this._ultWasOn = this.ultActive || this.phalanxT > 0 || this.overdriveT > 0;

    // Respawn
    if (this.dead) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this.dead = false;
        this.hp = this.maxHp;
        this.targetPos.set(0, 0, 4.5);
        this.group.position.set(0, 0, 4.5);
        this.group.visible = true;
        this.iFrames = 2;
      }
      if (this.ultAura) this.ultAura.visible = false;
      return;
    }
    if (this.ultAura) this.ultAura.visible = this.ultActive;

    // Move toward targetPos with obstacle avoidance around walls (or jump over)
    const toTarget = this.targetPos.clone().sub(this.group.position);
    toTarget.y = 0;
    const dist = toTarget.length();

    if (this.jumpT > 0) {
      // Sedang melompat: gerak horizontal mengikuti arah lompat, vertikal parabola
      this.jumpT += dt;
      const prog = Math.min(1, this.jumpT / this.jumpDuration);
      const forward = this.jumpDir.clone();
      forward.y = 0;
      this.group.position.addScaledVector(forward, effSpeed * 1.35 * dt);
      // Parabola
      this.group.position.y = Math.sin(prog * Math.PI) * this.jumpHeight;
      this.group.rotation.y = Math.atan2(forward.x, forward.z);
      if (prog >= 1) {
        this.jumpT = 0;
        this.group.position.y = 0;
      }
    } else if (dist > 0.25) {
      toTarget.normalize();
      // Cek apakah ada tembok di depan yang "menghalangi" (dekat & di jalur)
      let wallInWay = false;
      if (this.wallSystem) {
        const ahead = this.group.position.clone().addScaledVector(toTarget, 1.4);
        for (const seg of this.wallSystem.segments) {
          const res = this.wallSystem.closestPointOnSegment(ahead, seg.start, seg.end);
          if (res.dist < 0.9) {
            wallInWay = true;
            break;
          }
        }
      }
      if (wallInWay) {
        // Lompati pagar
        this.jumpT = 0.001;
        this.jumpDir.copy(toTarget);
        this.group.position.addScaledVector(toTarget, effSpeed * 0.4 * dt); // sedikit dorongan awal
        if (sfx.jump) sfx.jump();
      } else {
        if (this.wallSystem) {
          for (const seg of this.wallSystem.segments) {
            const res = this.wallSystem.closestPointOnSegment(this.group.position, seg.start, seg.end);
            if (res.dist < 1.25) {
              const away = this.group.position.clone().sub(res.point);
              away.y = 0;
              if (away.lengthSq() > 0.001) {
                away.normalize();
                toTarget.addScaledVector(away, 1.4).normalize();
              }
            }
          }
        }
        this.group.position.addScaledVector(toTarget, effSpeed * dt);
        this.group.rotation.y = Math.atan2(toTarget.x, toTarget.z);
        this.bobPhase += dt * 14;
        this.group.position.y = Math.abs(Math.sin(this.bobPhase)) * 0.15;
        // Animasi jalan: kaki & lengan mengayun
        const swing = Math.sin(this.bobPhase);
        if (this.legL) { this.legL.rotation.x = swing * 0.5; this.legR.rotation.x = -swing * 0.5; }
        if (this.armL) { this.armL.rotation.x = -swing * 0.4; this.armR.rotation.x = swing * 0.4; }
      }
    } else {
      this.group.position.y = 0;
      this.marker.visible = false;
    }

    // Auto-target nearest zombie
    const cfg = HERO_WEAPONS[this.weaponKey];
    let nearest = null;
    let minDist = cfg.range;
    for (const z of this.zombieSystem.zombies) {
      const d = this.group.position.distanceTo(z.group.position);
      if (d <= minDist) {
        minDist = d;
        nearest = z;
      }
    }

    if (nearest) {
      const dx = nearest.group.position.x - this.group.position.x;
      const dz = nearest.group.position.z - this.group.position.z;
      this.group.rotation.y = Math.atan2(dx, dz);

      if (this.cooldown <= 0) {
        for (let p = 0; p < cfg.pellets; p++) {
          const isMage = HERO_CLASSES[this.heroClass].mage;
          const effAoe = isMage ? 2.6 : cfg.aoe;
          const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(effAoe > 0 ? 0.22 : 0.12, 6, 6),
            new THREE.MeshBasicMaterial({ color: isMage ? 0x7c3aed : cfg.color })
          );
          mesh.position.copy(this.group.position).add(new THREE.Vector3(0, 1.1, 0));
          this.scene.add(mesh);
          this.projectiles.push({
            mesh,
            target: nearest,
            speed: 26,
            dmg: Math.round(cfg.dmg * dmgMult * (isMage ? 0.8 : 1)),
            aoe: effAoe,
            color: isMage ? 0x7c3aed : cfg.color,
            kb: HERO_CLASSES[this.heroClass].kb || 0
          });
        }
        if (this.weaponKey === 'rocket') sfx.shootCannon();
        else sfx.shootMG();
        this.cooldown = cfg.fireRate / Math.max(0.1, fireRateMult);
      }
    }

    // Update hero projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!this.zombieSystem.zombies.includes(p.target)) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }
      const targetPos = p.target.group.position.clone().add(new THREE.Vector3(0, 0.9, 0));
      const dir = targetPos.clone().sub(p.mesh.position);
      if (dir.length() < 0.65) {
        if (this.effectsSystem) this.effectsSystem.spawnBurst(p.mesh.position, p.color, p.aoe > 0 ? 12 : 5, 5);
        if (p.aoe > 0) {
          for (const z of [...this.zombieSystem.zombies]) {
            if (z.group.position.distanceTo(p.target.group.position) <= p.aoe) {
              const r = this.zombieSystem.damageZombie(z, p.dmg);
              if (r > 0) onGoldEarned(r);
            }
          }
        } else {
          const r = this.zombieSystem.damageZombie(p.target, p.dmg);
          if (r > 0) onGoldEarned(r);
          if (p.kb > 0) {
            const away = p.target.group.position.clone().sub(this.group.position).normalize();
            p.target.group.position.addScaledVector(away, p.kb);
          }
        }
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      } else {
        dir.normalize();
        p.mesh.position.addScaledVector(dir, p.speed * dt);
      }
    }
  }
}
