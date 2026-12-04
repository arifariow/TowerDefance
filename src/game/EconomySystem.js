import * as THREE from 'three';

export const ECONOMY_CONFIGS = {
  farm: { name: 'Farm', cost: 60, income: 2, color: 0x65a30d },
  house: { name: 'Rumah', cost: 100, income: 4, color: 0xd97706 },
  shop: { name: 'Toko', cost: 160, income: 7, color: 0x0284c7 },
  bank: { name: 'Bank', cost: 240, income: 12, color: 0x10b981 }
};

/**
 * Manages semi-3D civilian & economy buildings (Farm, House, Shop) placed behind walls.
 */
export class EconomySystem {
  constructor(scene) {
    this.scene = scene;
    this.buildings = [];
  }

  addBuilding(typeKey, pos) {
    const cfg = ECONOMY_CONFIGS[typeKey];
    if (!cfg) return null;

    const group = new THREE.Group();
    group.position.set(pos.x, 0, pos.z);

    if (typeKey === 'farm') {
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
    } else if (typeKey === 'house') {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 1.1, 1.6),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
      );
      base.position.y = 0.55;
      base.castShadow = true;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.35, 0.9, 4),
        new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.7 })
      );
      roof.position.y = 1.55;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      group.add(base, roof);
    } else {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 1.3, 1.7),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
      );
      base.position.y = 0.65;
      base.castShadow = true;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.25, 0.7),
        new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.6 })
      );
      awning.position.set(0, 1.05, 0.9);
      group.add(base, awning);
    }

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
    return b;
  }

  damageBuilding(b, amount) {
    b.hp -= amount;
    // visual tint: red when damaged
    const ratio = Math.max(0, b.hp / b.maxHp);
    for (const mat of b.mats) {
      const c = mat.color.getHex();
      const r = 0.85 + (1 - ratio) * 0.5;
      mat.color.setRGB(
        Math.min(1, (c >> 16 & 255) / 255) * r,
        Math.min(1, (c >> 8 & 255) / 255) * (0.5 + ratio * 0.5),
        Math.min(1, (c & 255) / 255) * (0.5 + ratio * 0.5)
      );
    }
    if (b.hp <= 0) {
      this.removeBuilding(b);
      return true;
    }
    return false;
  }

  getUpgradeCost(b) {
    return Math.round(40 * Math.pow(1.6, b.level - 1));
  }

  upgradeBuilding(b) {
    const cost = this.getUpgradeCost(b);
    b.level += 1;
    b.maxHp = Math.round(b.maxHp * 1.4);
    b.hp = b.maxHp;
    b.income = Math.round(ECONOMY_CONFIGS[b.kind].income * (1 + (b.level - 1) * 0.5));
    b.totalSpent += cost;
    b.group.scale.setScalar(1 + (b.level - 1) * 0.08);
    return b.income;
  }

  removeBuilding(b) {
    this.scene.remove(b.group);
    this.buildings = this.buildings.filter((x) => x !== b);
  }

  clearAll() {
    for (const b of this.buildings) this.scene.remove(b.group);
    this.buildings = [];
  }
}
