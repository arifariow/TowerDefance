import * as THREE from 'three';

const ZOMBIE_TYPES = {
  normal: { hp: 45, speed: 3.2, dmg: 12, reward: 12, color: 0x4d7c0f, scale: 1.0 },
  runner: { hp: 28, speed: 5.4, dmg: 9, reward: 15, color: 0xa3e635, scale: 0.85 },
  brute: { hp: 160, speed: 1.9, dmg: 28, reward: 35, color: 0x15803d, scale: 1.45 },
  spitter: { hp: 55, speed: 4.0, dmg: 18, reward: 20, color: 0x9333ea, scale: 0.95 },
  exploder: { hp: 70, speed: 4.5, dmg: 45, reward: 26, color: 0xea580c, scale: 1.1 },
  boss: { hp: 520, speed: 1.4, dmg: 55, reward: 120, color: 0x991b1b, scale: 2.0 }
};

/**
 * Manages semi-3D low-poly zombies with distinct shapes per type and full animations.
 */
export class ZombieSystem {
  constructor(scene, wallSystem) {
    this.scene = scene;
    this.wallSystem = wallSystem;
    this.zombies = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
  }

  startWave(waveNum, difficulty = 'normal') {
    const w = Math.min(99999, Math.max(1, waveNum));
    const diffMult = difficulty === 'nightmare' ? 1.75 : difficulty === 'hard' ? 1.35 : 1.0;
    this.currentWaveScale = (1 + (w - 1) * 0.18) * diffMult;
    const count = Math.min(85, 8 + w * 4);
    for (let i = 0; i < count; i++) {
      let type = 'normal';
      if (w >= 2 && i % 4 === 0) type = 'runner';
      if (w >= 3 && i % 7 === 0) type = 'brute';
      if (w >= 4 && i % 6 === 0) type = 'spitter';
      if (w >= 5 && i % 9 === 0) type = 'exploder';
      this.spawnQueue.push(type);
    }
    if (w % 5 === 0) {
      this.spawnQueue.push('boss');
    }
    this.spawnTimer = 0.2;
  }

  spawnZombie(typeKey) {
    const cfg = ZOMBIE_TYPES[typeKey] || ZOMBIE_TYPES.normal;
    // Spawn along or near the 5 road angles for structured waves
    const roadIdx = Math.floor(Math.random() * 5);
    const angle = (roadIdx / 5) * Math.PI * 2 + 0.3 + (Math.random() - 0.5) * 0.45;
    const radius = 33 + Math.random() * 5;

    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.75 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.7 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.4), bodyMat);
    torso.position.y = 0.85;
    torso.castShadow = true;

    const head = new THREE.Mesh(
      typeKey === 'runner' ? new THREE.OctahedronGeometry(0.28, 0) : new THREE.BoxGeometry(0.45, 0.45, 0.45),
      headMat
    );
    head.position.y = 1.55;
    head.castShadow = true;

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.55), headMat);
    armL.position.set(-0.38, 1.05, 0.25);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.55), headMat);
    armR.position.set(0.38, 1.05, 0.25);

    group.add(torso, head, armL, armR);

    // Distinct visual accessories per type
    if (typeKey === 'brute') {
      const armorMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 });
      const shoulderL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), armorMat);
      shoulderL.position.set(-0.42, 1.25, 0);
      const shoulderR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), armorMat);
      shoulderR.position.set(0.42, 1.25, 0);
      group.add(shoulderL, shoulderR);
    } else if (typeKey === 'runner') {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 0.45, 5),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
      );
      spike.position.set(0, 1.2, -0.25);
      spike.rotation.x = -0.6;
      group.add(spike);
    }

    group.scale.setScalar(cfg.scale);
    group.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);

    // 3D Health Bar (visible when damaged)
    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    hpBg.position.y = 2.05;
    hpBg.visible = false;

    const hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
    );
    hpFill.position.z = 0.01;
    hpBg.add(hpFill);
    group.add(hpBg);

    this.scene.add(group);

    const scaleHp = this.currentWaveScale || 1;
    const maxHp = Math.round(cfg.hp * scaleHp);
    this.zombies.push({
      type: typeKey,
      hp: maxHp,
      maxHp,
      speed: cfg.speed,
      dmg: cfg.dmg,
      reward: cfg.reward,
      slowTimer: 0,
      attackCooldown: 0,
      bobPhase: Math.random() * Math.PI * 2,
      group,
      bodyMat,
      armL,
      armR,
      hpBg,
      hpFill
    });
  }

  damageZombie(z, amount) {
    z.hp -= amount;
    if (z.hp <= 0) {
      this.scene.remove(z.group);
      this.zombies = this.zombies.filter((item) => item !== z);
      return z.reward;
    }
    z.hpBg.visible = true;
    const ratio = Math.max(0.01, z.hp / z.maxHp);
    z.hpFill.scale.x = ratio;
    z.hpFill.position.x = -(1 - ratio) * 0.43;
    return 0;
  }

  applySlow(z, duration = 2.0) {
    z.slowTimer = Math.max(z.slowTimer, duration);
  }

  update(dt, onCoreHit) {
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnZombie(this.spawnQueue.shift());
        this.spawnTimer = 0.45;
      }
    }

    const corePos = new THREE.Vector3(0, 0, 0);

    for (const z of this.zombies) {
      if (z.slowTimer > 0) {
        z.slowTimer -= dt;
        z.bodyMat.emissive.setHex(0x0284c7);
      } else {
        z.bodyMat.emissive.setHex(0x000000);
      }

      if (z.attackCooldown > 0) z.attackCooldown -= dt;

      const pos = z.group.position;
      const toCore = corePos.clone().sub(pos);
      const distToCore = toCore.length();

      let blockingWall = null;
      let minWallDist = 0.95;
      for (const seg of this.wallSystem.segments) {
        const res = this.wallSystem.closestPointOnSegment(pos, seg.start, seg.end);
        if (res.dist < minWallDist) {
          minWallDist = res.dist;
          blockingWall = seg;
        }
      }

      if (blockingWall) {
        z.bobPhase += dt * 8;
        z.armL.rotation.x = Math.sin(z.bobPhase) * 0.6;
        z.armR.rotation.x = -Math.sin(z.bobPhase) * 0.6;
        if (z.attackCooldown <= 0) {
          this.wallSystem.damageSegment(blockingWall, z.dmg);
          z.attackCooldown = 0.9;
        }
      } else if (distToCore < 2.6) {
        z.bobPhase += dt * 8;
        z.armL.rotation.x = Math.sin(z.bobPhase) * 0.6;
        z.armR.rotation.x = -Math.sin(z.bobPhase) * 0.6;
        if (z.attackCooldown <= 0) {
          onCoreHit(z.dmg);
          z.attackCooldown = 0.9;
        }
      } else {
        const moveSpeed = z.slowTimer > 0 ? z.speed * 0.45 : z.speed;
        toCore.normalize();
        pos.addScaledVector(toCore, moveSpeed * dt);
        z.group.rotation.y = Math.atan2(toCore.x, toCore.z);
        z.bobPhase += dt * moveSpeed * 3.4;
        z.group.position.y = Math.abs(Math.sin(z.bobPhase)) * 0.14;
        z.armL.rotation.x = Math.sin(z.bobPhase) * 0.35;
        z.armR.rotation.x = -Math.sin(z.bobPhase) * 0.35;
      }
    }
  }

  isWaveCleared() {
    return this.spawnQueue.length === 0 && this.zombies.length === 0;
  }

  clearAll() {
    for (const z of this.zombies) this.scene.remove(z.group);
    this.zombies = [];
    this.spawnQueue = [];
  }
}
