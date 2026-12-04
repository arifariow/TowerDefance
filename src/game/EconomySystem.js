import * as THREE from 'three';

export const ECONOMY_CONFIGS = {
  farm: { name: 'Farm', cost: 60, income: 2, color: 0x65a30d },
  house: { name: 'Rumah', cost: 100, income: 4, color: 0xd97706 },
  shop: { name: 'Toko', cost: 160, income: 7, color: 0x0284c7 },
  bank: { name: 'Bank', cost: 240, income: 12, color: 0x10b981 },
  // Bangunan energi & penyimpanan (N-207 / baru)
  solar: { name: 'Panel Surya', cost: 80, income: 3, color: 0xfacc15 },
  generator: { name: 'Generator', cost: 150, income: 7, color: 0xfb923c },
  battery: { name: 'Battery', cost: 200, income: 10, color: 0x2dd4bf }
};

/**
 * Manages semi-3D civilian & economy buildings (Farm, House, Shop) placed behind walls.
 */
export class EconomySystem {
  constructor(scene) {
    this.scene = scene;
    this.buildings = [];
  }

  /**
   * Bangun mesh visual bangunan (tanpa logika) — dipakai untuk penempatan asli
   * DAN untuk ghost preview yang sesuai bentuk asli.
   * Mengembalikan THREE.Group baru.
   */
  buildMesh(kind) {
    const cfg = ECONOMY_CONFIGS[kind];
    const group = new THREE.Group();
    if (kind === 'farm') {
      const plot = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.2, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
      );
      plot.position.y = 0.1;
      group.add(plot);
      for (let i = -0.6; i <= 0.6; i += 0.6) {
        const crop = new THREE.Mesh(
          new THREE.ConeGeometry(0.25, 0.6, 5),
          new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.8 })
        );
        crop.position.set(i, 0.45, i * 0.5);
        group.add(crop);
      }
    } else if (kind === 'house') {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.0, 1.2, 16),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
      );
      base.position.y = 0.6;
      base.castShadow = true;
      const roof = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 14, 10),
        new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.7 })
      );
      roof.scale.set(1, 0.7, 1);
      roof.position.y = 1.5;
      roof.castShadow = true;
      group.add(base, roof);
      // Jendela (cahaya hangat) + pintu
      const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.4 });
      const winL = new THREE.Mesh(new THREE.CircleGeometry(0.16, 10), winMat);
      winL.position.set(-0.42, 0.75, 0.9);
      const winR = winL.clone();
      winR.position.x = 0.42;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.5, 0.04), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.8 }));
      door.position.set(0, 0.35, 0.98);
      group.add(winL, winR, door);
    } else {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.15, 1.4, 16),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
      );
      base.position.y = 0.7;
      base.castShadow = true;
      const awning = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 0.9, 0.35, 16),
        new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.6 })
      );
      awning.position.y = 1.25;
      group.add(base, awning);
      // Pintu + detail fasad (shop: etalase; bank: tiang)
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 0.05), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
      door.position.set(0, 0.4, 1.12);
      group.add(door);
      if (kind === 'shop') {
        const vitrine = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.04), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 0.3 }));
        vitrine.position.set(0.5, 0.7, 1.12);
        group.add(vitrine);
      } else {
        // Bank: 2 kolom
        const colMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 });
        const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 8), colMat);
        colL.position.set(-0.5, 0.7, 1.0);
        const colR = colL.clone();
        colR.position.x = 0.5;
        group.add(colL, colR);
      }
    }
    // ===== Bangunan energi & penyimpanan =====
    if (kind === 'solar') {
      // Panel surya: tiang + panel miring
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 1.0, 8),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.4, roughness: 0.6 })
      );
      pole.position.y = 0.5;
      group.add(pole);
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.08, 1.0),
        new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.4, metalness: 0.3 })
      );
      panel.position.y = 1.05;
      panel.rotation.x = -0.4;
      group.add(panel);
      // garis sel
      for (let i = -0.6; i <= 0.6; i += 0.4) {
        const line = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.12, 0.9),
          new THREE.MeshBasicMaterial({ color: 0x1e293b })
        );
        line.position.set(i, 1.06, 0);
        line.rotation.x = -0.4;
        group.add(line);
      }
    } else if (kind === 'generator') {
      // Generator: kotak + cerobong
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.9, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 })
      );
      body.position.y = 0.55;
      group.add(body);
      const vent = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.3, 0.8, 10),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.5 })
      );
      vent.position.y = 1.4;
      group.add(vent);
      const knob = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 6),
        new THREE.MeshBasicMaterial({ color: cfg.color })
      );
      knob.position.set(0.4, 0.55, 0.6);
      group.add(knob);
    } else if (kind === 'battery') {
      // Battery: silinder besar + indikator
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.85, 1.5, 14),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4, metalness: 0.4 })
      );
      body.position.y = 0.85;
      group.add(body);
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.35, 0.3, 12),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 })
      );
      top.position.y = 1.75;
      group.add(top);
      // strip indikator cahaya
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.12, 0.06),
          new THREE.MeshBasicMaterial({ color: i < 3 ? 0x34d399 : 0x4ade80 })
        );
        seg.position.set(0, 0.5 + i * 0.28, 0.82);
        group.add(seg);
      }
    }
    return group;
  }

  addBuilding(typeKey, pos) {
    const cfg = ECONOMY_CONFIGS[typeKey];
    if (!cfg) return null;

    const group = this.buildMesh(typeKey);
    group.position.set(pos.x, 0, pos.z);

    this.scene.add(group);
    const b = {
      type: 'building',
      kind: typeKey,
      name: cfg.name,
      income: cfg.income,
      level: 1,
      hp: 120,
      maxHp: 120,
      totalSpent: cfg.cost,
      group,
      // store materials for damage tinting
      mats: []
    };
    group.traverse((child) => {
      if (child.isMesh && child.material && child.material.color) {
        b.mats.push(child.material);
      }
    });
    this.buildings.push(b);
    // Bank: tabungan (dipisah dari income pasif)
    if (typeKey === 'bank') b.savings = 0;
    return b;
  }

  damageBuilding(b, amount) {
    b.hp -= amount;
    // visual tint: red when damaged (simpan warna asli saat pertama kali)
    const ratio = Math.max(0, b.hp / b.maxHp);
    for (const mat of b.mats) {
      if (!mat.userData) mat.userData = {};
      if (mat.userData.origHex === undefined) mat.userData.origHex = mat.color.getHex();
      const c = mat.userData.origHex;
      const r = 0.85 + (1 - ratio) * 0.5;
      mat.color.setRGB(
        Math.min(1, (c >> 16 & 255) / 255) * r,
        Math.min(1, (c >> 8 & 255) / 255) * (0.5 + ratio * 0.5),
        Math.min(1, (c & 255) / 255) * (0.5 + ratio * 0.5)
      );
    }
    // Efek percikan/kerusakan visual (callback di-set dari main.js)
    if (this.onDamage) this.onDamage(b, amount);
    if (b.hp <= 0) {
      if (this.onDestroyed) this.onDestroyed(b);
      this.removeBuilding(b);
      return true;
    }
    return false;
  }

  getUpgradeCost(b) {
    return Math.round(40 * Math.pow(1.6, b.level - 1));
  }

  // ===== Bank: tabungan & bunga (N-204) =====
  deposit(b, amount) {
    b.savings = (b.savings || 0) + amount;
    return b.savings;
  }
  withdraw(b, amount) {
    const avail = b.savings || 0;
    const taken = Math.min(avail, amount);
    b.savings = avail - taken;
    return taken;
  }
  // Bunga +5% tiap pemanggilan (dipanggil ~tiap 30s dari main)
  applyInterest(b) {
    if (!b.savings) return 0;
    const interest = Math.floor(b.savings * 0.05);
    b.savings += interest;
    return interest;
  }
  // Penjarahan bank (event bencana): hilang 30% tabungan
  robBank(b) {
    if (!b.savings) return 0;
    const stolen = Math.floor(b.savings * 0.3);
    b.savings -= stolen;
    return stolen;
  }

  upgradeBuilding(b) {
    const cost = this.getUpgradeCost(b);
    b.level += 1;
    b.maxHp = Math.round(b.maxHp * 1.4);
    b.hp = b.maxHp;
    b.income = Math.round(ECONOMY_CONFIGS[b.kind].income * (1 + (b.level - 1) * 0.5));
    b.totalSpent += cost;
    // Upgrade = NAMBAH AKSESORIS (bukan membesar)
    this.addBuildingAccessory(b);
    return b.income;
  }

  /**
   * Tambah aksesoris per level. Level 2: ornamen atap. Level 3: piringan emas.
   * Level >=4: aura titik cahaya mengambang di atas.
   */
  addBuildingAccessory(b) {
    const lvl = b.level;
    if (lvl === 2 && !b._accOrnament) {
      const mat = new THREE.MeshStandardMaterial({ color: ECONOMY_CONFIGS[b.kind].color, roughness: 0.6 });
      const ornament = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), mat);
      ornament.position.y = b.kind === 'house' ? 2.0 : 1.9;
      b.group.add(ornament);
      b._accOrnament = ornament;
    }
    if (lvl === 3 && !b._accPlate) {
      const plate = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.07, 6, 18),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.4 })
      );
      plate.rotation.x = Math.PI / 2;
      plate.position.y = 2.1;
      b.group.add(plate);
      b._accPlate = plate;
    }
    if (lvl >= 4 && !b._accGlow) {
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.85 })
      );
      glow.position.y = 2.5;
      b.group.add(glow);
      b._accGlow = glow;
    }
  }

  removeBuilding(b) {
    this.scene.remove(b.group);
    // dispose aksesoris
    for (const k of ['_accOrnament', '_accPlate', '_accGlow']) {
      const m = b[k];
      if (m) { m.geometry && m.geometry.dispose(); m.material && m.material.dispose(); }
    }
    this.buildings = this.buildings.filter((x) => x !== b);
  }

  clearAll() {
    for (const b of this.buildings) {
      this.scene.remove(b.group);
      for (const k of ['_accOrnament', '_accPlate', '_accGlow']) {
        const m = b[k];
        if (m) { m.geometry && m.geometry.dispose(); m.material && m.material.dispose(); }
      }
    }
    this.buildings = [];
  }
}
