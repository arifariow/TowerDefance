import * as THREE from 'three';

/**
 * Builds the flat 2D organic ground map with multiple structured dirt roads (no grid/boxes),
 * varied environment props, and an animated semi-3D Resource Core.
 */
export function createWorld(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Base organic grass
  ctx.fillStyle = '#365930';
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const r = 8 + Math.random() * 34;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(74, 118, 60, 0.22)' : 'rgba(38, 62, 32, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Multiple structured organic roads leading to the center (5 radial/curved paths)
  const roadCount = 5;
  for (let r = 0; r < roadCount; r++) {
    const baseAngle = (r / roadCount) * Math.PI * 2 + 0.3;
    ctx.save();
    ctx.strokeStyle = 'rgba(132, 106, 74, 0.72)';
    ctx.lineWidth = 42;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(512, 512);
    const midX = 512 + Math.cos(baseAngle + 0.18) * 240;
    const midY = 512 + Math.sin(baseAngle + 0.18) * 240;
    const endX = 512 + Math.cos(baseAngle) * 520;
    const endY = 512 + Math.sin(baseAngle) * 520;
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.stroke();

    // Inner lighter dirt track
    ctx.strokeStyle = 'rgba(162, 134, 96, 0.45)';
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.restore();
  }

  // Central dirt clearing
  const grad = ctx.createRadialGradient(512, 512, 30, 512, 512, 180);
  grad.addColorStop(0, 'rgba(148, 120, 86, 0.85)');
  grad.addColorStop(1, 'rgba(148, 120, 86, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  const groundTex = new THREE.CanvasTexture(canvas);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 130),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'ground';
  scene.add(ground);

  // Resource Core (semi-3D generator + crystal + pulsing ring + crates)
  const coreGroup = new THREE.Group();
  const baseMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.5, 0.8, 16),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.3 })
  );
  baseMesh.position.y = 0.4;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  coreGroup.add(baseMesh);

  const crystalMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.1, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.8,
      roughness: 0.2
    })
  );
  crystalMesh.position.y = 2.1;
  crystalMesh.castShadow = true;
  coreGroup.add(crystalMesh);

  const ringMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.8, 0.08, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.75 })
  );
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = 0.95;
  coreGroup.add(ringMesh);

  const crateMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
  for (const [cx, cy, cz] of [[-2.6, 0.45, 1.2], [2.4, 0.45, -1.0], [-2.2, 0.45, -1.8]]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
    crate.position.set(cx, cy, cz);
    crate.rotation.y = Math.random() * Math.PI;
    crate.castShadow = true;
    coreGroup.add(crate);
  }

  // Defense perimeter beacons & sandbag bunkers around the base
  const beacons = [];
  const bunkerMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
  for (let b = 0; b < 6; b++) {
    const ang = (b / 6) * Math.PI * 2;
    const bx = Math.cos(ang) * 5.8;
    const bz = Math.sin(ang) * 5.8;
    const sandbag = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.7), bunkerMat);
    sandbag.position.set(bx, 0.27, bz);
    sandbag.rotation.y = -ang + Math.PI / 2;
    sandbag.castShadow = true;
    scene.add(sandbag);

    const beaconLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    beaconLight.position.set(bx, 0.72, bz);
    scene.add(beaconLight);
    beacons.push({ mesh: beaconLight, phase: b * 1.1 });
  }
  scene.add(coreGroup);

  // Varied perimeter props: swaying trees, rocks, bushes
  const swayObjects = [];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a32, roughness: 0.85 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });

  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2 + Math.random() * 0.2;
    const dist = 42 + Math.random() * 14;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    if (i % 3 === 0) {
      // Rock cluster
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + Math.random() * 0.7, 0), rockMat);
      rock.position.set(x, 0.5, z);
      rock.rotation.set(Math.random(), Math.random(), 0);
      rock.castShadow = true;
      scene.add(rock);
    } else {
      // Swaying tree
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.4, 6), trunkMat);
      trunk.position.y = 0.7;
      trunk.castShadow = true;
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.6, 7), leafMat);
      leaves.position.y = 2.25;
      leaves.castShadow = true;
      tree.add(trunk, leaves);
      tree.position.set(x, 0, z);
      scene.add(tree);
      swayObjects.push({ obj: tree, phase: Math.random() * Math.PI * 2 });
    }
  }

  return {
    ground,
    update(dt, elapsed) {
      crystalMesh.rotation.y += dt * 1.2;
      crystalMesh.position.y = 2.1 + Math.sin(elapsed * 2.5) * 0.16;
      const pulse = 1 + Math.sin(elapsed * 3.5) * 0.08;
      ringMesh.scale.set(pulse, pulse, 1);
      ringMesh.rotation.z += dt * 0.6;

      for (const item of swayObjects) {
        item.obj.rotation.z = Math.sin(elapsed * 1.6 + item.phase) * 0.04;
      }

      for (const b of beacons) {
        const glow = 0.5 + 0.5 * Math.sin(elapsed * 4 + b.phase);
        b.mesh.scale.setScalar(0.8 + glow * 0.45);
      }
    }
  };
}
