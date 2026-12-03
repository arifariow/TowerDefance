import * as THREE from 'three';

/**
 * Manages 3D particle bursts for bullet impacts, cannon explosions, and zombie deaths.
 */
export class EffectsSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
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
  }

  clearAll() {
    for (const p of this.particles) this.scene.remove(p.mesh);
    this.particles = [];
  }
}
