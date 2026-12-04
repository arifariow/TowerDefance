import * as THREE from 'three';

const POV_PRESETS = {
  war: {
    pos: new THREE.Vector3(0, 24, 38),
    lookAt: new THREE.Vector3(0, 0, -3)
  },
  defense: {
    pos: new THREE.Vector3(0, 12, 16),
    lookAt: new THREE.Vector3(0, 0.5, 0)
  },
  resource: {
    pos: new THREE.Vector3(0, 8, 9),
    lookAt: new THREE.Vector3(0, 1.4, 0)
  }
};

export const POV_ORDER = ['war', 'defense', 'resource'];

/**
 * Handles smooth camera transitions between War, Defense, and Resource POVs.
 */
export class CameraController {
  constructor(camera) {
    this.camera = camera;
    this.currentPov = 'defense';
    this.targetPos = POV_PRESETS.defense.pos.clone();
    this.targetLookAt = POV_PRESETS.defense.lookAt.clone();
    this.currentLookAt = POV_PRESETS.defense.lookAt.clone();
    this.camera.position.copy(this.targetPos);
    this.camera.lookAt(this.currentLookAt);

    // Pan/zoom offsets applied on top of the preset
    this.zoomOffset = 0;        // + = pull back (farther), - = push in
    this.panOffset = new THREE.Vector3(0, 0, 0);
    this.minZoom = -18;
    this.maxZoom = 30;
  }

  setPov(pov) {
    if (!POV_PRESETS[pov]) return;
    this.currentPov = pov;
    this.zoomOffset = 0;
    this.panOffset.set(0, 0, 0);
    this.targetPos.copy(POV_PRESETS[pov].pos);
    this.targetLookAt.copy(POV_PRESETS[pov].lookAt);
  }

  resetToPreset() {
    this.zoomOffset = 0;
    this.panOffset.set(0, 0, 0);
    this.targetPos.copy(POV_PRESETS[this.currentPov].pos);
    this.targetLookAt.copy(POV_PRESETS[this.currentPov].lookAt);
  }

  swipe(direction) {
    const idx = POV_ORDER.indexOf(this.currentPov);
    const nextIdx = (idx + direction + POV_ORDER.length) % POV_ORDER.length;
    this.setPov(POV_ORDER[nextIdx]);
    return POV_ORDER[nextIdx];
  }

  addZoom(delta) {
    this.zoomOffset = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoomOffset + delta));
  }

  panBy(dx, dy) {
    const scale = 0.02 * (1 + this.zoomOffset / 20);
    this.panOffset.x -= dx * scale;
    this.panOffset.z -= dy * scale;
  }

  computeTargetPos() {
    const base = POV_PRESETS[this.currentPov];
    const dir = base.pos.clone().sub(base.lookAt).normalize();
    return base.pos.clone().addScaledVector(dir, this.zoomOffset).add(this.panOffset);
  }

  update(dt) {
    const t = Math.min(1, dt * 6);
    const target = this.computeTargetPos();
    const targetLook = this.targetLookAt.clone().add(this.panOffset);
    this.camera.position.lerp(target, t);
    this.currentLookAt.lerp(targetLook, t);
    this.camera.lookAt(this.currentLookAt);
  }
}
