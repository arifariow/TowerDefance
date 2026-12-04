import * as THREE from 'three';

/**
 * Manages 3D particle bursts for bullet impacts, cannon explosions, and zombie deaths.
 */
export class EffectsSystem {
  constructor(scene, camera = null) {
    this.scene = scene;
    this.camera = camera;
    this.particles = [];
    this.rings = [];
    this.projectiles = [];
    this.floaters = [];
    this.shake = 0;
    this.shakeDecay = 4;
    // Pools (anti-GC)
    this._particlePool = [];
    this._ringPool = [];
    this._floaterPool = [];
  }

  addFloater(pos, text, color = 0xffffff, size = 1) {
    // Gunakan DOM overlay sederhana (paling murah & terbaca) — proyeksi ke layar
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeText(text, 64, 32);
    ctx.fillText(text, 64, 32);
    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    const s = 1.4 * size;
    sprite.scale.set(s, s * 0.4, 1);
    sprite.position.copy(pos).add(new THREE.Vector3(0, 2.2, 0));
    this.scene.add(sprite);
    this.floaters.push({ sprite, life: 1.1, maxLife: 1.1 });
  }

  addShake(amount) {
    this.shake = Math.min(1, this.shake + amount);
  }

  computeShake() {
    if (this.shake > 0 && this.camera) {
      const m = this.shake * 0.4;
      this.camera.position.x += (Math.random() - 0.5) * m;
      this.camera.position.y += (Math.random() - 0.5) * m;
      this.camera.position.z += (Math.random() - 0.5) * m;
    }
  }

  spawnRing(pos, color, maxRadius = 3.2) {
    let mesh = this._ringPool.pop();
    if (!mesh) {
      mesh = new THREE.Mesh(
        new THREE.RingGeometry(0.3, 0.55, 24),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      mesh.rotation.x = -Math.PI / 2;
    } else {
      mesh.material.color.setHex(color);
      mesh.material.opacity = 0.85;
    }
    mesh.visible = true;
    mesh.position.set(pos.x, 0.1, pos.z);
    mesh.scale.setScalar(1);
    this.scene.add(mesh);
    this.rings.push({ mesh, life: 0.35, maxLife: 0.35, maxRadius });
  }

  spawnBurst(pos, color, count = 8, speed = 5) {
    const matKey = 'm' + color.toString(16);
    let mat = this._matCache && this._matCache[matKey];
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color });
      this._matCache = this._matCache || {};
      this._matCache[matKey] = mat;
    }
    const geo = this._burstGeo || (this._burstGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16));

    for (let i = 0; i < count; i++) {
      let mesh = this._particlePool.pop();
      if (!mesh) {
        mesh = new THREE.Mesh(geo, mat);
      }
      mesh.material = mat;
      mesh.position.copy(pos);
      mesh.visible = true;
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

  /**
   * Projectile untuk zombie ranged (spitter/acid) — meluncur ke target lalu
   * memberi damage ke core bila kena.
   */
  spawnProjectile(from, to, color, acid, dmg, zombieSystem, onCoreHit) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(acid ? 0.2 : 0.14, 6, 6),
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.copy(from);
    this.scene.add(mesh);

    // Hash unique agar tidak bentrok dengan projectile lain
    const dir = to.clone().sub(from).normalize();
    const vel = dir.clone().multiplyScalar(acid ? 8 : 10);
    const proj = {
      mesh,
      vel,
      life: 4,
      color,
      acid,
      dmg,
      isZombieProj: true,
      zombieSystem,
      onCoreHit
    };
    this.projectiles.push(proj);
    return proj;
  }

  update(dt) {
    // Decay screen shake
    if (this.shake > 0) this.shake = Math.max(0, this.shake - this.shakeDecay * dt);

    // Floaters
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      if (f.life <= 0) {
        this.scene.remove(f.sprite);
        f.sprite.material.dispose();
        f.sprite.material.map.dispose();
        this.floaters.splice(i, 1);
        continue;
      }
      f.sprite.position.y += dt * 1.6;
      f.sprite.material.opacity = Math.min(1, f.life / f.maxLife);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.visible = false;
        this._particlePool.push(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 12 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(Math.max(0.1, p.life * 2));
    }

    // Zombie ranged projectiles (spitter/acid)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      if (!pr.isZombieProj) continue;
      pr.life -= dt;
      if (pr.life <= 0) {
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }
      pr.mesh.position.addScaledVector(pr.vel, dt);
      // Hit core (origin)?
      if (pr.mesh.position.length() < 1.4) {
        if (pr.onCoreHit) pr.onCoreHit(pr.dmg);
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        r.mesh.visible = false;
        this._ringPool.push(r.mesh);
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
    for (const pr of this.projectiles) this.scene.remove(pr.mesh);
    for (const f of this.floaters) {
      this.scene.remove(f.sprite);
      f.sprite.material.dispose();
    }
    // dispose pooled resources sekali (pencegah memory leak)
    if (this._burstGeo) this._burstGeo.dispose();
    if (this._matCache) {
      for (const m of Object.values(this._matCache)) m.dispose();
      this._matCache = null;
    }
    for (const m of this._particlePool) { m.geometry && m.geometry.dispose(); }
    for (const m of this._ringPool) { m.material.dispose(); }
    this._particlePool = [];
    this._ringPool = [];
    this._floaterPool = [];
    this.particles = [];
    this.rings = [];
    this.projectiles = [];
    this.floaters = [];
    this.shake = 0;
  }
}
