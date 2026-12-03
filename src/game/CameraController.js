import * as THREE from 'three';

const POV_PRESETS = {
  war: {
    pos: new THREE.Vector3(0, 28, 32),
    lookAt: new THREE.Vector3(0, 0, -2)
  },
  defense: {
    pos: new THREE.Vector3(0, 22, 18),
    lookAt: new THREE.Vector3(0, 0, 0)
  },
  resource: {
    pos: new THREE.Vector3(0, 11, 10),
    lookAt: new THREE.Vector3(0, 1.2, 0)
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
  }

  setPov(pov) {
    if (!POV_PRESETS[pov]) return;
    this.currentPov = pov;
    this.targetPos.copy(POV_PRESETS[pov].pos);
    this.targetLookAt.copy(POV_PRESETS[pov].lookAt);
  }

  swipe(direction) {
    const idx = POV_ORDER.indexOf(this.currentPov);
    const nextIdx = (idx + direction + POV_ORDER.length) % POV_ORDER.length;
    this.setPov(POV_ORDER[nextIdx]);
    return POV_ORDER[nextIdx];
  }

  update(dt) {
    const t = Math.min(1, dt * 6);
    this.camera.position.lerp(this.targetPos, t);
    this.currentLookAt.lerp(this.targetLookAt, t);
    this.camera.lookAt(this.currentLookAt);
  }
}
