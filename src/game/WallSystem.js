import * as THREE from 'three';

export const WALL_COST_PER_UNIT = 15;
const WALL_HEIGHT = 1.7;
const WALL_THICKNESS = 0.65;

/**
 * Manages freeform (non-grid) wall segments drawn on the 2D map.
 */
export class WallSystem {
  constructor(scene) {
    this.scene = scene;
    this.segments = [];
    this.previewMesh = null;
  }

  updatePreview(start, end, canAfford) {
    if (!start || !end) {
      this.clearPreview();
      return;
    }
    const len = start.distanceTo(end);
    if (len < 0.4) {
      this.clearPreview();
      return;
    }
    if (!this.previewMesh) {
      this.previewMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1, WALL_HEIGHT, WALL_THICKNESS),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.5
        })
      );
      this.scene.add(this.previewMesh);
    }
    this.previewMesh.material.color.setHex(canAfford ? 0x38bdf8 : 0xef4444);
    this.previewMesh.scale.set(len, 1, 1);
    this.previewMesh.position.set(
      (start.x + end.x) / 2,
      WALL_HEIGHT / 2,
      (start.z + end.z) / 2
    );
    this.previewMesh.rotation.y = -Math.atan2(end.z - start.z, end.x - start.x);
  }

  clearPreview() {
    if (this.previewMesh) {
      this.scene.remove(this.previewMesh);
      this.previewMesh.geometry.dispose();
      this.previewMesh.material.dispose();
      this.previewMesh = null;
    }
  }

  addSegment(start, end) {
    const len = start.distanceTo(end);
    if (len < 0.6) return null;

    const group = new THREE.Group();
    const angle = -Math.atan2(end.z - start.z, end.x - start.x);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    // Tembok organik: silinder membulat (seperti kayu gelondong / batu licin)
    const wallMesh = new THREE.Mesh(new THREE.CylinderGeometry(WALL_THICKNESS / 2, WALL_THICKNESS / 2, len, 10), wallMat);
    wallMesh.rotation.z = Math.PI / 2;
    wallMesh.position.y = WALL_HEIGHT / 2;
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    group.add(wallMesh);

    // End caps bulat (kubah)
    const capMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
    const capGeo = new THREE.SphereGeometry(WALL_THICKNESS / 2, 8, 6);
    const c1 = new THREE.Mesh(capGeo, capMat);
    c1.position.set(-len / 2, WALL_HEIGHT / 2, 0);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(capGeo, capMat);
    c2.position.set(len / 2, WALL_HEIGHT / 2, 0);
    c2.castShadow = true;
    group.add(c1, c2);

    group.position.set((start.x + end.x) / 2, 0, (start.z + end.z) / 2);
    group.rotation.y = angle;
    this.scene.add(group);

    const maxHp = Math.round(120 + len * 35);
    const seg = {
      id: Math.random().toString(36).slice(2),
      type: 'wall',
      start: start.clone(),
      end: end.clone(),
      length: len,
      level: 1,
      hp: maxHp,
      maxHp,
      group,
      wallMesh
    };
    this.segments.push(seg);
    return seg;
  }

  damageSegment(seg, amount) {
    const effective = this.dmgReductionMult ? amount * this.dmgReductionMult : amount;
    seg.hp -= effective;
    const ratio = Math.max(0, seg.hp / seg.maxHp);
    seg.wallMesh.material.color.setRGB(
      0.39 + (1 - ratio) * 0.45,
      0.45 * ratio + 0.1,
      0.55 * ratio + 0.1
    );
    if (seg.hp <= 0) {
      this.removeSegment(seg);
    }
  }

  upgradeSegment(seg) {
    seg.level += 1;
    seg.maxHp = Math.round(seg.maxHp * 1.45);
    seg.hp = seg.maxHp;
    seg.wallMesh.material.color.setHex(0x94a3b8);
  }

  removeSegment(seg) {
    this.scene.remove(seg.group);
    this.segments = this.segments.filter((s) => s !== seg);
  }

  clearAll() {
    for (const seg of this.segments) {
      this.scene.remove(seg.group);
    }
    this.segments = [];
    this.clearPreview();
  }

  /**
   * Returns the closest point on segment AB to point P, and the distance.
   */
  closestPointOnSegment(p, a, b) {
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    if (lenSq === 0) return { point: a.clone(), dist: p.distanceTo(a) };
    let t = ((p.x - a.x) * abx + (p.z - a.z) * abz) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = a.x + t * abx;
    const cz = a.z + t * abz;
    const dx = p.x - cx;
    const dz = p.z - cz;
    return { point: new THREE.Vector3(cx, 0, cz), dist: Math.hypot(dx, dz) };
  }
}
