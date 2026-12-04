import * as THREE from 'three';

/**
 * Sistem cuaca (N-216) terpisah dari event system.
 * Lapisan visual (partikel ambience) + efek mekanik per tipe.
 * Tipe: none | rain | snow | storm
 */
export class WeatherSystem {
  constructor(scene, effectsSystem) {
    this.scene = scene;
    this.effectsSystem = effectsSystem;
    this.kind = 'none';
    this.timer = 0;
    this.nextChange = 8 + Math.random() * 12; // ganti tiap ~8-20s
    this.particles = [];
    this._pool = [];
  }

  setKind(kind) {
    if (kind === this.kind) return;
    this.kind = kind;
    this.clearParticles();
    if (kind !== 'none') this.spawnParticles();
  }

  spawnParticles() {
    const count = this.kind === 'storm' ? 40 : this.kind === 'rain' ? 30 : 20;
    const geo = new THREE.BoxGeometry(0.08, 0.5, 0.08);
    const mat = new THREE.MeshBasicMaterial({
      color: this.kind === 'rain' ? 0x7dd3fc : this.kind === 'snow' ? 0xffffff : 0x94a3b8,
      transparent: true,
      opacity: 0.7
    });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 80,
        Math.random() * 20,
        (Math.random() - 0.5) * 80
      );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * (this.kind === 'storm' ? 6 : 1.5),
          -(8 + Math.random() * 6),
          (Math.random() - 0.5) * (this.kind === 'storm' ? 6 : 1.5)
        )
      });
    }
  }

  clearParticles() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
    }
    this.particles = [];
  }

  update(dt) {
    if (this.kind === 'none') return;
    // Gerakkan partikel & loop
    for (const p of this.particles) {
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < -2) {
        p.mesh.position.y = 20;
        p.mesh.position.x = (Math.random() - 0.5) * 80;
        p.mesh.position.z = (Math.random() - 0.5) * 80;
      }
    }
    // Ganti cuaca berperiode
    this.timer += dt;
    if (this.timer >= this.nextChange) {
      this.timer = 0;
      this.nextChange = 10 + Math.random() * 12;
      const kinds = ['none', 'none', 'none', 'rain', 'rain', 'snow', 'storm'];
      const k = kinds[Math.floor(Math.random() * kinds.length)];
      this.setKind(k);
    }
  }

  // Efek mekanik multiplier
  getSpeedPenalty() {
    return this.kind === 'rain' ? 0.9 : this.kind === 'snow' ? 0.8 : this.kind === 'storm' ? 0.85 : 1;
  }
  getTurretDmgBonus() {
    return this.kind === 'storm' ? 1.15 : 1;
  }

  clearAll() {
    this.clearParticles();
    this.kind = 'none';
    this.timer = 0;
  }
}
