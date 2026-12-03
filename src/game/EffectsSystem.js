import * as THREE from 'three';

/**
 * Manages 3D particle bursts for bullet impacts, cannon explosions, and zombie deaths.
 */
export class EffectsSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.rings = [];
  }

  spawnRing(pos, color, maxRadius = 3.2) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.55, 24),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.1, pos.z);
    this.scene.add(mesh);
    this.rings.push({ mesh, life: 0.35, maxLife: 0.35, maxRadius });
  }

  spawnBurst(pos, color, count = 8, speed = 5) {
    const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const mat = new THREE.MeshBasicMaterial({ color });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const up = 1.5 + Math.random() * 3.5;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, up, Math.sin(angle) * spd),
        life: 0.35 + Math.random() * 0.25
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 12 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(Math.max(0.1, p.life * 2));
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        this.rings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      r.mesh.scale.setScalar(1 + prog * r.maxRadius * 1.6);
      r.mesh.material.opacity = (1 - prog) * 0.85;
    }
  }

  clearAll() {
    for (const p of this.particles) this.scene.remove(p.mesh);
    for (const r of this.rings) this.scene.remove(r.mesh);
    this.particles = [];
    this.rings = [];
  }
}
