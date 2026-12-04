import * as THREE from 'three';

const ZOMBIE_TYPES = {
  normal: { hp: 45, speed: 3.2, dmg: 12, reward: 12, color: 0x4d7c0f, scale: 1.0 },
  runner: { hp: 28, speed: 5.4, dmg: 9, reward: 15, color: 0xa3e635, scale: 0.85 },
  brute: { hp: 160, speed: 1.9, dmg: 28, reward: 35, color: 0x15803d, scale: 1.45, regen: 4, resist: { ice: 0.5 } },
  spitter: { hp: 55, speed: 4.0, dmg: 18, reward: 20, color: 0x9333ea, scale: 0.95, ranged: true, range: 11 },
  exploder: { hp: 70, speed: 4.5, dmg: 45, reward: 26, color: 0xea580c, scale: 1.1, explodes: true, blast: 3.2 },
  boss: { hp: 520, speed: 1.4, dmg: 55, reward: 120, color: 0x991b1b, scale: 2.0, explodes: true, blast: 4.5, armor: 6, regen: 10, resist: { fire: 0.4, ice: 0.4, acid: 0.4 } },
  // ===== NEW TYPES =====
  crawler: { hp: 20, speed: 6.2, dmg: 6, reward: 10, color: 0x7c3aed, scale: 0.6, low: true },
  tank: { hp: 420, speed: 1.15, dmg: 32, reward: 60, color: 0x3f4f5f, scale: 1.8, armor: 10, regen: 8, resist: { fire: 0.6 } },
  leaper: { hp: 45, speed: 4.8, dmg: 16, reward: 22, color: 0xf59e0b, scale: 0.9, leap: true, leapRange: 5 },
  shaman: { hp: 90, speed: 3.0, dmg: 10, reward: 45, color: 0x0ea5e9, scale: 1.1, aura: true, auraRange: 6, resist: { acid: 0.6 } },
  acid: { hp: 50, speed: 3.6, dmg: 15, reward: 24, color: 0x84cc16, scale: 1.0, ranged: true, range: 10, acid: true },
  ghost: { hp: 60, speed: 3.4, dmg: 20, reward: 30, color: 0xa5b4fc, scale: 1.0, phase: true, phaseCd: 3.0 },
  // ===== FLYER (D-066) — terbang, mengabaikan tembok/bangunan =====
  flyer: { hp: 40, speed: 4.4, dmg: 12, reward: 18, color: 0xf472b6, scale: 0.95, fly: true, flyHeight: 2.6 }
};

/**
 * Manages semi-3D low-poly zombies with distinct shapes per type and full animations.
 */
export class ZombieSystem {
  constructor(scene, wallSystem, effectsSystem = null) {
    this.scene = scene;
    this.wallSystem = wallSystem;
    this.effectsSystem = effectsSystem;
    this.zombies = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.currentWaveScale = 1;
    this.currentDmgMult = 1;
  }

  startWave(waveNum, difficulty = 'normal', muls = {}) {
    const w = Math.min(99999, Math.max(1, waveNum));
    const diffMult = difficulty === 'nightmare' ? 1.75 : difficulty === 'hard' ? 1.35 : 1.0;
    const hpMult = muls.hpMult || 1;
    const dmgMult = muls.dmgMult || 1;
    this.currentWaveScale = (1 + (w - 1) * 0.18) * diffMult * hpMult;
    this.currentDmgMult = dmgMult;
    const count = Math.min(110, 8 + w * 4);
    for (let i = 0; i < count; i++) {
      let type = 'normal';
      if (w >= 2 && i % 4 === 0) type = 'runner';
      if (w >= 3 && i % 7 === 0) type = 'brute';
      if (w >= 4 && i % 6 === 0) type = 'spitter';
      if (w >= 5 && i % 9 === 0) type = 'exploder';
      // New types unlock progressively
      if (w >= 2 && i % 11 === 0) type = 'crawler';
      if (w >= 3 && i % 13 === 0) type = 'leaper';
      if (w >= 4 && i % 15 === 0) type = 'acid';
      if (w >= 6 && i % 17 === 0) type = 'ghost';
      if (w >= 7 && i % 14 === 0) type = 'shaman';
      if (w >= 8 && i % 19 === 0) type = 'tank';
      if (w >= 5 && i % 12 === 0) type = 'flyer';
      this.spawnQueue.push(type);
    }
    if (w % 5 === 0) this.spawnQueue.push('boss');
    this.spawnTimer = 0.2;
  }

  /**
   * Prediksi komposisi wave TANPA spawn (untuk preview HUD).
   * Mengembalikan { count, types: {type: n}, boss }.
   */
  getWavePreview(waveNum, difficulty = 'normal') {
    const w = Math.min(99999, Math.max(1, waveNum));
    const count = Math.min(110, 8 + w * 4);
    const types = {};
    for (let i = 0; i < count; i++) {
      let type = 'normal';
      if (w >= 2 && i % 4 === 0) type = 'runner';
      if (w >= 3 && i % 7 === 0) type = 'brute';
      if (w >= 4 && i % 6 === 0) type = 'spitter';
      if (w >= 5 && i % 9 === 0) type = 'exploder';
      if (w >= 2 && i % 11 === 0) type = 'crawler';
      if (w >= 3 && i % 13 === 0) type = 'leaper';
      if (w >= 4 && i % 15 === 0) type = 'acid';
      if (w >= 6 && i % 17 === 0) type = 'ghost';
      if (w >= 7 && i % 14 === 0) type = 'shaman';
      if (w >= 8 && i % 19 === 0) type = 'tank';
      if (w >= 5 && i % 12 === 0) type = 'flyer';
      types[type] = (types[type] || 0) + 1;
    }
    return { count, types, boss: w % 5 === 0 };
  }

  spawnZombie(typeKey, spawnIdx = 0) {
    const cfg = ZOMBIE_TYPES[typeKey] || ZOMBIE_TYPES.normal;
    // Spawn sepanjang jalan sesuai jumlah jalur map (default 5)
    const roadCount = (this.roadCount) || 5;
    const roadIdx = Math.floor(Math.random() * roadCount);
    const angle = (roadIdx / roadCount) * Math.PI * 2 + 0.3 + (Math.random() - 0.5) * 0.45;
    // Variasi posisi dalam kelompok: sebar di radius yang lebih lebar + offset sudut kecil
    const radius = 33 + Math.random() * 5 + (spawnIdx % 4) * 0.8;

    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.75 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.7 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.8 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });

    // Low profile (crawler) vs standard — bentuk ORGANIK (bulat, "blender")
    const torsoY = cfg.low ? 0.5 : 0.85;
    const headY = cfg.low ? 1.0 : 1.55;
    const torso = new THREE.Mesh(
      new THREE.SphereGeometry(cfg.low ? 0.4 : 0.45, 14, 12),
      bodyMat
    );
    torso.scale.set(1, cfg.low ? 0.75 : 1.15, 0.85);
    torso.position.y = torsoY;
    torso.castShadow = true;

    // Kepala
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 10),
      headMat
    );
    head.position.y = headY;
    head.castShadow = true;

    // Mata merah menyala
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
    eyeL.position.set(-0.12, headY + 0.03, 0.26);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12;

    // Rahang / gigi (2 taring kecil)
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), headMat);
    jaw.scale.set(1, 0.7, 0.8);
    jaw.position.set(0, headY - 0.16, 0.18);
    const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 5), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
    fangL.position.set(-0.06, headY - 0.24, 0.25);
    const fangR = fangL.clone();
    fangR.position.x = 0.06;

    // Lengan
    const armL = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 6),
      headMat
    );
    armL.scale.set(1, 1.4, 1);
    armL.position.set(-0.38, torsoY + 0.2, 0.25);
    const armR = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 6),
      headMat
    );
    armR.scale.set(1, 1.4, 1);
    armR.position.set(0.38, torsoY + 0.2, 0.25);
    // Tangan (cakar)
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), darkMat);
    handL.position.set(-0.46, torsoY + 0.12, 0.35);
    const handR = handL.clone();
    handR.position.x = 0.46;

    // Kaki
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 8), darkMat);
    legL.position.set(-0.16, torsoY - 0.45, 0);
    const legR = legL.clone();
    legR.position.x = 0.16;

    group.add(torso, head, eyeL, eyeR, jaw, fangL, fangR, armL, armR, handL, handR, legL, legR);

    // Accessories per type
    if (typeKey === 'brute' || typeKey === 'tank' || typeKey === 'boss') {
      const armorMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 });
      const sL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), armorMat);
      sL.position.set(-0.42, torsoY + 0.4, 0);
      const sR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), armorMat);
      sR.position.set(0.42, torsoY + 0.4, 0);
      group.add(sL, sR);
    } else if (typeKey === 'runner' || typeKey === 'leaper') {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.45, 5), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }));
      spike.position.set(0, torsoY + 0.4, -0.25);
      spike.rotation.x = -0.6;
      group.add(spike);
    } else if (typeKey === 'ghost') {
      const glowMat = new THREE.MeshStandardMaterial({ color: 0xa5b4fc, emissive: 0x6366f1, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 });
      torso.material = glowMat;
      head.material = glowMat;
      headMat.color.setHex(0xa5b4fc);
    } else if (typeKey === 'shaman') {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.5 }));
      staff.position.set(0.55, torsoY + 0.8, 0);
      group.add(staff);
    } else if (typeKey === 'acid') {
      const sac = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), new THREE.MeshStandardMaterial({ color: 0x84cc16, emissive: 0x4d7c0f, emissiveIntensity: 0.4 }));
      sac.position.set(0.35, torsoY + 0.5, 0.25);
      group.add(sac);
    } else if (typeKey === 'flyer') {
      // Sayap membran
      const wingMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6, side: THREE.DoubleSide });
      const wingGeo = new THREE.PlaneGeometry(1.1, 0.5);
      const wingL = new THREE.Mesh(wingGeo, wingMat);
      wingL.position.set(-0.75, torsoY + 0.55, 0);
      wingL.rotation.z = 0.5;
      const wingR = new THREE.Mesh(wingGeo.clone(), wingMat);
      wingR.position.set(0.75, torsoY + 0.55, 0);
      wingR.rotation.z = -0.5;
      group.add(wingL, wingR);
    }

    group.scale.setScalar(cfg.scale);
    group.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);

    // Contact shadow (bayangan kontak)
    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.45 * cfg.scale, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.02;
    group.add(contactShadow);
    if (cfg.fly) contactShadow.visible = false;

    // 3D Health Bar (visible when damaged)
    const hpBg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.12), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
    hpBg.position.y = (cfg.low ? 1.3 : 2.05);
    hpBg.visible = false;

    const hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
    );
    hpFill.position.z = 0.01;
    hpBg.add(hpFill);
    group.add(hpBg);

    this.scene.add(group);

    // Spawn-in effect: burst kecil + animasi scale-up
    if (this.effectsSystem) {
      this.effectsSystem.spawnBurst(group.position, cfg.color, 4, 3);
    }
    group.scale.setScalar(0.3);

    const scaleHp = this.currentWaveScale || 1;
    const maxHp = Math.round(cfg.hp * scaleHp);
    // Elite affix (N-200): unlock gel bertahap, pilih acak
    let affix = null;
    if (this.currentWaveScale >= 15 && Math.random() < 0.18) {
      const pool = ['berserk', 'regen', 'exploder', 'armor', 'bloodlust'];
      affix = pool[Math.floor(Math.random() * pool.length)];
    }
    this.zombies.push({
      type: typeKey,
      hp: maxHp,
      maxHp,
      speed: cfg.speed * (0.9 + Math.random() * 0.25),  // variasi kecepatan per zombie
      dmg: cfg.dmg,
      reward: cfg.reward,
      armor: cfg.armor || 0,
      resist: cfg.resist || null,
      ranged: !!cfg.ranged,
      acid: !!cfg.acid,
      range: cfg.range || 0,
      explodes: !!cfg.explodes,
      blast: cfg.blast || 0,
      phase: !!cfg.phase,
      phaseCd: cfg.phaseCd || 0,
      aura: !!cfg.aura,
      auraRange: cfg.auraRange || 0,
      leap: !!cfg.leap,
      leapRange: cfg.leapRange || 0,
      regen: cfg.regen || 0,
      low: !!cfg.low,
      fly: !!cfg.fly,
      flyHeight: cfg.flyHeight || 0,
      wingL: typeKey === 'flyer' ? group.children.find((c) => c.position && c.position.x < -0.5) : null,
      wingR: typeKey === 'flyer' ? group.children.find((c) => c.position && c.position.x > 0.5) : null,
      slowTimer: 0,
      attackCooldown: 0,
      rangeCooldown: 0,
      bobPhase: Math.random() * Math.PI * 2,
      scale: cfg.scale,
      group,
      bodyMat,
      headMat,
      armL,
      armR,
      hpBg,
      hpFill,
      _contactShadow: contactShadow,
      affix,
      affixRing: null,
      _mutated: false,
      _bloodlustT: 0,
      _affixApplied: false,
      bossSkillCd: 0,   // cooldown skill boss
      bossSummonTimer: 0, // timer summon minion
      bossSlamT: 0,      // telegraph slam
      _bossHad: false,
      _hitFlash: 0,
      _spawnScaleT: 0.3
    });
    this.applyAffixVisual(this.zombies[this.zombies.length - 1]);
  }

  applyAffixVisual(z) {
    if (!z.affix || z._affixApplied) return;
    z._affixApplied = true;
    const colors = {
      berserk: 0xf97316,
      regen: 0x4ade80,
      exploder: 0xef4444,
      armor: 0x94a3b8,
      bloodlust: 0xbe123c
    };
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 0.85, 20),
      new THREE.MeshBasicMaterial({ color: colors[z.affix] || 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    z.group.add(ring);
    z.affixRing = ring;
    if (z.affix === 'armor') z.armor += 8;
  }

  damageZombie(z, amount, dmgType = 'phys') {
    // Resist elemen (N-201): kurangi damage sesuai tipe
    let resisted = 0;
    if (z.resist && z.resist[dmgType]) {
      resisted = Math.round(amount * z.resist[dmgType]);
    }
    const eff = Math.max(1, amount - resisted - z.armor);
    z.hp -= eff;
    // Hit-flash cepat (flash putih) — more juicy
    z._hitFlash = 0.08;
    // Bloodlust affix: setiap damage diterima → speed up 3s
    if (z.affix === 'bloodlust') z._bloodlustT = 3;
    // Damage floater (throttled per zombie)
    if (this.effectsSystem) {
      if (!z._floaterCd || z._floaterCd <= 0) {
        this.effectsSystem.addFloater(z.group.position, `${Math.round(eff)}`, 0xffffff, 0.7);
        z._floaterCd = 0.35;
      } else {
        z._floaterCd -= 0.05;
      }
    }
    if (z.hp <= 0) {
      this.killZombie(z);
      // Gold reward floater
      if (this.effectsSystem) {
        this.effectsSystem.addFloater(z.group.position, `+${z.reward}`, 0xfbbf24, 1.1);
      }
      return z.reward;
    }
    z.hpBg.visible = true;
    const ratio = Math.max(0.01, z.hp / z.maxHp);
    z.hpFill.scale.x = ratio;
    z.hpFill.position.x = -(1 - ratio) * 0.43;
    return 0;
  }

  killZombie(z) {
    this.scene.remove(z.group);
    this.zombies = this.zombies.filter((item) => item !== z);
    // Death burst universal: percikan darah/gore (bukan cuma exploder)
    if (this.effectsSystem) {
      this.effectsSystem.spawnBurst(z.group.position, z.fly ? 0xf472b6 : 0x7f1d1d, 10, 5);
      if (z.type === 'boss') this.effectsSystem.addShake(0.5);
    }
    // Exploder / boss / tank: ledakan AoE
    if (z.explodes && this.effectsSystem) {
      this.effectsSystem.spawnBurst(z.group.position, 0xef4444, 18, 7);
      this.effectsSystem.spawnRing(z.group.position, 0xef4444, z.blast);
      this.effectsSystem.addShake(z.type === 'boss' ? 0.8 : 0.35);
      const blastDmg = z.dmg * 1.4;
      for (const other of [...this.zombies]) {
        if (other.group.position.distanceTo(z.group.position) <= z.blast) {
          other.hp -= blastDmg;
          if (other.hp <= 0) this.killZombie(other);
        }
      }
      if (this.wallSystem) {
        for (const seg of this.wallSystem.segments) {
          const res = this.wallSystem.closestPointOnSegment(z.group.position, seg.start, seg.end);
          if (res.dist < z.blast) this.wallSystem.damageSegment(seg, blastDmg * 0.5);
        }
      }
    }
    // Elite 'exploder' affix: meledak juga (diam-diam)
    if (z.affix === 'exploder' && this.effectsSystem) {
      const blast = 3.0;
      this.effectsSystem.spawnBurst(z.group.position, 0xf97316, 16, 6);
      this.effectsSystem.spawnRing(z.group.position, 0xf97316, blast);
      for (const other of [...this.zombies]) {
        if (other.group.position.distanceTo(z.group.position) <= blast) {
          other.hp -= 30;
          if (other.hp <= 0) this.killZombie(other);
        }
      }
    }
  }

  applySlow(z, duration = 2.0) {
    z.slowTimer = Math.max(z.slowTimer, duration);
  }

  /**
   * Spawn gelombang dadakan (event "Perlu!") dari arah utara.
   */
  spawnAmbush() {
    for (let i = 0; i < 4; i++) {
      this.spawnQueue.push(i % 2 === 0 ? 'runner' : 'normal');
    }
    // Force extra spawn near north for immediacy
    for (let i = 0; i < 2; i++) {
      this.spawnZombie('normal');
    }
  }

  update(dt, onCoreHit, opts = {}) {
    const speedMult = opts.speedMult || 1;
    this._dmgReduction = 1 - (opts.dmgReduction || 0);
    // Agresif di malam: speed zombie naik hingga +25% saat malam (timeOfDay ~0.5)
    const night = this.nightFactor || 1;
    const effSpeedMult = speedMult * night;
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        // Spawn berkelompok (ramai): 3-6 zombie sekaligus dari kelompok yang sama
        const batch = 3 + Math.floor(Math.random() * 4);
        const leadType = this.spawnQueue.length > 0 ? this.spawnQueue[0] : 'normal';
        const groupTypes = [leadType];
        for (let bi = 1; bi < batch; bi++) {
          // jenis lain di sekeliling sk mengikuti lead (70%) atau acak
          if (this.spawnQueue.length > 0) {
            const pick = Math.random() < 0.7 ? leadType : this.spawnQueue[Math.floor(Math.random() * this.spawnQueue.length)];
            groupTypes.push(pick);
          }
        }
        for (let bi = 0; bi < groupTypes.length; bi++) {
          if (this.spawnQueue.length > 0) {
            const target = groupTypes[bi];
            const idx = this.spawnQueue.indexOf(target);
            if (idx >= 0) this.spawnQueue.splice(idx, 1);
            this.spawnZombie(target, bi);
          }
        }
        this.spawnTimer = 0.5;
      }
    }

    const corePos = new THREE.Vector3(0, 0, 0);

    for (const z of this.zombies) {
      // ===== Affix effects (N-200) =====
      let affixSpeedMult = 1;
      let affixDmgMult = 1;
      if (z.affix === 'berserk') { affixSpeedMult *= 1.4; affixDmgMult *= 1.3; }
      if (z.affix === 'regen' && z.hp < z.maxHp) {
        z.hp = Math.min(z.maxHp, z.hp + 6 * dt);
      }
      if (z.affix === 'bloodlust') {
        if (z._bloodlustT > 0) { z._bloodlustT -= dt; affixSpeedMult *= 1.5; }
      }
      // Spin affix ring
      if (z.affixRing) z.affixRing.rotation.z += dt * 2;

      // Hit-flash: material terang sesaat
      if (z._hitFlash > 0) {
        z._hitFlash -= dt;
        z.bodyMat.emissive.setHex(0xffffff);
        if (z._hitFlash <= 0) z.bodyMat.emissive.setHex(0x000000);
      }

      // Spawn-in scale-up
      if (z._spawnScaleT > 0) {
        z._spawnScaleT -= dt;
        const p = 1 - Math.max(0, z._spawnScaleT) / 0.3;
        z.group.scale.setScalar(0.3 + p * 0.7);
        if (z._spawnScaleT <= 0) z.group.scale.setScalar(z.scale || 1);
      }

      // ===== Boss unique skills (A-003) =====
      if (z.type === 'boss') {
        z._bossHad = true;
        z.bossSkillCd -= dt;
        if (z.bossSkillCd <= 0) {
          z.bossSkillCd = 7;
          // Pilih skill acak: summon minion atau slam
          const skill = Math.random() < 0.5 ? 'summon' : 'slam';
          if (skill === 'summon') {
            for (let i = 0; i < 3; i++) {
              const t = this.spawnQueue.length > 0 ? this.spawnQueue[0] : 'normal';
              this.spawnZombie(t);
            }
            if (this.effectsSystem) {
              this.effectsSystem.spawnBurst(z.group.position, 0x991b1b, 14, 5);
              this.effectsSystem.addFloater(z.group.position, 'SUMMON!', 0x991b1b, 1.2);
            }
          } else {
            z.bossSlamT = 0.6; // telegraph lalu ledakan
            if (this.effectsSystem) {
              this.effectsSystem.spawnRing(z.group.position, 0xef4444, 4.5);
              this.effectsSystem.addFloater(z.group.position, 'SLAM!', 0xef4444, 1.2);
            }
          }
        }
        // Eksekusi slam setelah telegraph
        if (z.bossSlamT > 0) {
          z.bossSlamT -= dt;
          if (z.bossSlamT <= 0 && this.effectsSystem) {
            this.effectsSystem.spawnRing(z.group.position, 0xef4444, 4.5);
            this.effectsSystem.addShake(0.7);
            for (const other of [...this.zombies]) {
              if (other !== z && other.group.position.distanceTo(z.group.position) <= 4.5) {
                other.hp -= 25;
                if (other.hp <= 0) this.killZombie(other);
              }
            }
          }
        }
      }

      // ===== Mutasi tengah wave (N-202) =====
      if (!z._mutated && z.type === 'normal' && z.hp < z.maxHp * 0.3 && (this.currentWaveScale >= 10)) {
        z._mutated = true;
        z.speed *= 1.3;
        z.maxHp = Math.round(z.maxHp * 1.25);
        z.hp = z.maxHp;
        z.bodyMat.color.setHex(0xef4444);
        z.headMat.color.setHex(0xef4444);
        if (this.effectsSystem) this.effectsSystem.addFloater(z.group.position, 'MUTASI', 0xef4444, 1.1);
      }
      // Slow visual + regen
      if (z.slowTimer > 0) {
        z.slowTimer -= dt;
        z.bodyMat.emissive.setHex(0x0284c7);
      } else {
        z.bodyMat.emissive.setHex(0x000000);
      }
      if (z.regen > 0 && z.hp < z.maxHp) {
        z.hp = Math.min(z.maxHp, z.hp + z.regen * dt);
      }
      if (z.phase && z.phaseCd > 0) z.phaseCd -= dt;

      if (z.attackCooldown > 0) z.attackCooldown -= dt;
      if (z.rangeCooldown > 0) z.rangeCooldown -= dt;

      const pos = z.group.position;
      const toCore = corePos.clone().sub(pos);
      const distToCore = toCore.length();

      // Shaman aura: percepat zombie di sekitar
      if (z.aura) {
        for (const other of this.zombies) {
          if (other !== z && other.group.position.distanceTo(pos) <= z.auraRange) {
            other._auraSpeed = 1.25;
          }
        }
      }

      // Ranged attacker (spitter/acid): tembak sebelum mendekat
      if (z.ranged && z.range > 0 && distToCore <= z.range && distToCore > 4.5) {
        if (z.rangeCooldown <= 0) {
          this.fireRanged(z, corePos, onCoreHit);
          z.rangeCooldown = z.acid ? 2.2 : 1.8;
        }
      }

      let blockingWall = null;
      let minWallDist = 0.95;
      // Flyer mengabaikan tembok & bangunan (terbang di atas)
      if (!z.fly) {
        let bestWallScore = Infinity;
        for (const seg of this.wallSystem.segments) {
          const res = this.wallSystem.closestPointOnSegment(pos, seg.start, seg.end);
          if (res.dist < minWallDist) {
            // Pilih tembok terdekat yang juga paling lemah (HP rendah = lebih mudah ditembus).
            // Skor = jarak - (proporsi kerusakan * 0.5): dinding rusak lebih menarik.
            const dmgRatio = 1 - (seg.hp / seg.maxHp);
            const score = res.dist - dmgRatio * 0.6;
            if (score < bestWallScore) {
              bestWallScore = score;
              minWallDist = res.dist;
              blockingWall = seg;
            }
          }
        }
      }

      // Target hero jika dekat (dan hero tidak mati)
      let targetPos = corePos;
      let targetDist = distToCore;
      let attackTarget = 'core';
      if (this.heroSystem && !this.heroSystem.dead && this.heroSystem.group.visible) {
        const heroPos = this.heroSystem.group.position;
        const dHero = pos.distanceTo(heroPos);
        if (dHero < 6.0 && dHero < distToCore) {
          targetPos = heroPos;
          targetDist = dHero;
          attackTarget = 'hero';
        }
      }

      // Bangunan economy = BARRIER: zombie menyerang bangunan yang menghalangi
      // jalannya menuju inti sebelum melanjutkan ke core/hero. (flyer mengabaikan)
      let nearbyBuilding = null;
      if (!z.fly && !blockingWall && this.economySystem) {
        let bestBD = 3.4;
        let bestScore = Infinity;
        for (const b of this.economySystem.buildings) {
          const bPos = b.group.position;
          const d = pos.distanceTo(bPos);
          if (d > bestBD) continue;
          // Seberapa "menghalangi": jarak zombie ke bangunan + proyeksi bangunan ke jalur core.
          // Bangunan yang lebih dekat ke garis core lebih diprioritaskan.
          const toCore = corePos.clone().sub(pos).normalize();
          const toB = bPos.clone().sub(pos);
          const along = Math.max(0, toB.dot(toCore)); // seberapa jauh di depan zombie
          const score = d - along * 0.6; // lebih dekat & lebih di depan = skor lebih kecil
          if (score < bestScore) {
            bestScore = score;
            bestBD = d;
            nearbyBuilding = b;
          }
        }
      }

      // Ghost phasing: tembus tembok saat cooldown siap
      if (blockingWall && z.phase && z.phaseCd <= 0) {
        blockingWall = null;
        z.phaseCd = 3.0;
      }

      // FLYER: terbang tinggi, mengabaikan tembok/bangunan, menukik ke inti
      if (z.fly) {
        const wingFlap = Math.sin(z.bobPhase * 2);
        if (z.wingL) z.wingL.rotation.z = 0.5 + wingFlap * 0.5;
        if (z.wingR) z.wingR.rotation.z = -0.5 - wingFlap * 0.5;
        z.bobPhase += dt * 8;

        if (distToCore < 2.2) {
          // Menyerang inti
          z.group.position.y = 0.8 + Math.abs(Math.sin(z.bobPhase)) * 0.4;
          z.group.rotation.y = Math.atan2(-pos.x, -pos.z);
          if (z.attackCooldown <= 0) {
            onCoreHit(z.dmg * this.currentDmgMult * (this.extraDmgMult || 1) * affixDmgMult * this._dmgReduction);
            z.attackCooldown = 1.0;
          }
        } else {
          // Terbang menuju inti di ketinggian
          const dir = corePos.clone().sub(pos);
          let moveSpeed = z.speed * effSpeedMult * affixSpeedMult;
          if (z._auraSpeed) moveSpeed *= z._auraSpeed;
          dir.normalize();
          pos.addScaledVector(dir, moveSpeed * dt);
          z.group.rotation.y = Math.atan2(dir.x, dir.z);
          z.group.position.y = z.flyHeight + Math.abs(Math.sin(z.bobPhase)) * 0.5;
        }
      } else if (blockingWall) {
        z.bobPhase += dt * 8;
        z.armL.rotation.x = Math.sin(z.bobPhase) * 0.6;
        z.armR.rotation.x = -Math.sin(z.bobPhase) * 0.6;
        if (z.attackCooldown <= 0) {
          const atk = (z.dmg * this.currentDmgMult * (this.extraDmgMult || 1) * affixDmgMult * this._dmgReduction);
          this.wallSystem.damageSegment(blockingWall, atk);
          z.attackCooldown = 0.9;
        }
      } else if (nearbyBuilding) {
        const bPos = nearbyBuilding.group.position;
        const dBuilding = pos.distanceTo(bPos);
        if (dBuilding < 2.0) {
          // Serang bangunan (barrier)
          z.bobPhase += dt * 8;
          z.armL.rotation.x = Math.sin(z.bobPhase) * 0.6;
          z.armR.rotation.x = -Math.sin(z.bobPhase) * 0.6;
          z.group.rotation.y = Math.atan2(bPos.x - pos.x, bPos.z - pos.z);
          if (z.attackCooldown <= 0) {
            const atk = (z.dmg * this.currentDmgMult * (this.extraDmgMult || 1) * affixDmgMult * this._dmgReduction);
            const destroyed = this.economySystem.damageBuilding(nearbyBuilding, atk);
            if (destroyed) {
              if (this.effectsSystem) this.effectsSystem.spawnBurst(bPos, 0x94a3b8, 12, 5);
              if (this.onBuildingDestroyed) this.onBuildingDestroyed(nearbyBuilding);
            }
            z.attackCooldown = 0.9;
          }
        } else {
          // Bergerak menuju bangunan (barrier)
          const dir = bPos.clone().sub(pos);
          let moveSpeed = (z.slowTimer > 0 ? z.speed * 0.45 : z.speed) * effSpeedMult * affixSpeedMult;
          if (z._auraSpeed) moveSpeed *= z._auraSpeed;
          dir.normalize();
          pos.addScaledVector(dir, moveSpeed * dt);
          z.group.rotation.y = Math.atan2(dir.x, dir.z);
          z.bobPhase += dt * moveSpeed * 3.4;
          z.group.position.y = Math.abs(Math.sin(z.bobPhase)) * (z.low ? 0.06 : 0.14);
          z.armL.rotation.x = Math.sin(z.bobPhase) * 0.35;
          z.armR.rotation.x = -Math.sin(z.bobPhase) * 0.35;
        }
      } else if (targetDist < (attackTarget === 'hero' ? 1.6 : 2.6)) {
        z.bobPhase += dt * 8;
        z.armL.rotation.x = Math.sin(z.bobPhase) * 0.6;
        z.armR.rotation.x = -Math.sin(z.bobPhase) * 0.6;
        if (z.attackCooldown <= 0) {
          const atk = (z.dmg * this.currentDmgMult * (this.extraDmgMult || 1) * affixDmgMult * this._dmgReduction);
          if (attackTarget === 'hero') {
            if (this.heroSystem && this.heroSystem.takeDamage(atk) === 1) {
              // hero mati — kecilkan reward? tidak perlu
            }
          } else {
            onCoreHit(atk);
          }
          z.attackCooldown = 0.9;
        }
      } else {
        // Leaper: lompat mendekat
        let moveSpeed = (z.slowTimer > 0 ? z.speed * 0.45 : z.speed) * speedMult * affixSpeedMult;
        if (z._auraSpeed) moveSpeed *= z._auraSpeed;
        const toTarget = targetPos.clone().sub(pos);
        if (z.leap && targetDist <= z.leapRange) {
          pos.addScaledVector(toTarget.normalize(), moveSpeed * dt * 3.5);
          z.group.position.y = Math.abs(Math.sin(z.bobPhase)) * 0.4;
        } else {
          toTarget.normalize();
          pos.addScaledVector(toTarget, moveSpeed * dt);
          z.group.rotation.y = Math.atan2(toTarget.x, toTarget.z);
          z.bobPhase += dt * moveSpeed * 3.4;
          const bob = Math.sin(z.bobPhase);
          z.group.position.y = Math.abs(bob) * (z.low ? 0.06 : 0.14);
          // Arm swing penuh + body roll/lean hidup
          z.armL.rotation.x = bob * 0.55;
          z.armR.rotation.x = -bob * 0.55;
          z.armL.rotation.z = Math.sin(z.bobPhase * 0.5) * 0.3;
          z.armR.rotation.z = -Math.sin(z.bobPhase * 0.5) * 0.3;
          z.group.rotation.z = Math.sin(z.bobPhase * 0.5) * 0.06;
        }
        z._auraSpeed = 1;
      }
    }
  }

  fireRanged(z, target, onCoreHit) {
    if (!this.effectsSystem) return;
    const from = z.group.position.clone().add(new THREE.Vector3(0, 1.2, 0));
    this.effectsSystem.spawnProjectile(from, target, z.acid ? 0x84cc16 : 0x9333ea, z.acid, z.dmg, this, onCoreHit);
  }

  isWaveCleared() {
    return this.spawnQueue.length === 0 && this.zombies.length === 0;
  }

  clearAll() {
    for (const z of this.zombies) {
      this.scene.remove(z.group);
      if (z.affixRing) { z.affixRing.geometry.dispose(); z.affixRing.material.dispose(); }
    }
    this.zombies = [];
    this.spawnQueue = [];
  }
}
