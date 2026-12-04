import * as THREE from 'three';

/**
 * Palet per tema map. Setiap tema mengubah warna tanah, jalan, dan aksesoris.
 */
const THEMES = {
  forest: {
    ground: '#365930',
    groundBlobA: 'rgba(74, 118, 60, 0.22)',
    groundBlobB: 'rgba(38, 62, 32, 0.25)',
    road: 'rgba(132, 106, 74, 0.72)',
    roadInner: 'rgba(162, 134, 96, 0.45)',
    clearing: 'rgba(148, 120, 86, 0.85)',
    trunk: 0x5c3a21,
    leaf: 0x2d6a32,
    rock: 0x64748b,
    name: 'Forest'
  },
  desert: {
    ground: '#d8b57a',
    groundBlobA: 'rgba(196, 160, 110, 0.22)',
    groundBlobB: 'rgba(170, 130, 85, 0.25)',
    road: 'rgba(200, 170, 120, 0.6)',
    roadInner: 'rgba(230, 205, 160, 0.35)',
    clearing: 'rgba(210, 180, 130, 0.8)',
    trunk: 0x9a7b4f,
    leaf: 0x8a9a3a,
    rock: 0xc2a878,
    name: 'Desert'
  },
  snow: {
    ground: '#cfd6df',
    groundBlobA: 'rgba(200, 210, 225, 0.22)',
    groundBlobB: 'rgba(170, 185, 205, 0.25)',
    road: 'rgba(120, 135, 155, 0.55)',
    roadInner: 'rgba(150, 165, 185, 0.35)',
    clearing: 'rgba(150, 165, 185, 0.8)',
    trunk: 0x4a3a2a,
    leaf: 0x2f4f3a,
    rock: 0xaebccb,
    name: 'Snow'
  }
};

export const THEME_KEYS = Object.keys(THEMES);

// Layout jalan berbeda per map: 0=radial 5 jalur, 1=cross+diagonal, 2=ring+radial
const ROAD_LAYOUTS = {
  forest: {
    count: 5,
    curve: 0.18,
    ring: false
  },
  desert: {
    count: 4,
    curve: 0.05,
    ring: true
  },
  snow: {
    count: 6,
    curve: 0.3,
    ring: false
  }
};

export function createWorld(scene, theme = 'forest') {
  const themes = THEMES[theme] || THEMES.forest;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const paintGround = () => {
    // Base
    ctx.fillStyle = themes.ground;
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 900; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const r = 8 + Math.random() * 34;
      ctx.fillStyle = Math.random() > 0.5 ? themes.groundBlobA : themes.groundBlobB;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Roads — mengikuti layout tiap map
    const layout = ROAD_LAYOUTS[theme] || ROAD_LAYOUTS.forest;
    const roadCount = layout.count;
    for (let r = 0; r < roadCount; r++) {
      const baseAngle = (r / roadCount) * Math.PI * 2 + 0.3;
      ctx.save();
      ctx.strokeStyle = themes.road;
      ctx.lineWidth = 42;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(512, 512);
      if (layout.ring) {
        // Ring: jalan melingkar di sekitar inti
        const ringR = 200 + (r % 2) * 70;
        const a0 = baseAngle;
        ctx.arc(512, 512, ringR, a0, a0 + 1.6);
      } else {
        const curvature = layout.curve;
        const midX = 512 + Math.cos(baseAngle + curvature) * 240;
        const midY = 512 + Math.sin(baseAngle + curvature) * 240;
        const endX = 512 + Math.cos(baseAngle) * 520;
        const endY = 512 + Math.sin(baseAngle) * 520;
        ctx.quadraticCurveTo(midX, midY, endX, endY);
      }
      ctx.stroke();
      ctx.strokeStyle = themes.roadInner;
      ctx.lineWidth = 18;
      ctx.stroke();
      ctx.restore();
    }

    // Central clearing
    const grad = ctx.createRadialGradient(512, 512, 30, 512, 512, 180);
    grad.addColorStop(0, themes.clearing);
    grad.addColorStop(1, themes.clearing.replace('0.85', '0').replace('0.8', '0'));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);
  };

  paintGround();

  const groundTex = new THREE.CanvasTexture(canvas);
  // Bump map: noise halus agar tanah tampak berbukit (real 3D tanpa ubah geometri)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext('2d');
  const bImg = bctx.createImageData(256, 256);
  for (let i = 0; i < bImg.data.length; i += 4) {
    const n = 60 + Math.floor(Math.random() * 60);
    bImg.data[i] = n; bImg.data[i+1] = n; bImg.data[i+2] = n; bImg.data[i+3] = 255;
  }
  bctx.putImageData(bImg, 0, 0);
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 130),
    new THREE.MeshStandardMaterial({ map: groundTex, bumpMap: bumpTex, bumpScale: 0.6, roughness: 0.95 })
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
  const trunkMat = new THREE.MeshStandardMaterial({ color: themes.trunk, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: themes.leaf, roughness: 0.85 });
  const rockMat = new THREE.MeshStandardMaterial({ color: themes.rock, roughness: 0.9 });

  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2 + Math.random() * 0.2;
    const dist = 42 + Math.random() * 14;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    if (i % 3 === 0) {
      // Rock cluster
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + Math.random() * 0.7, 0), rockMat);
      rock.position.set(x, 0.4 + Math.random() * 0.5, z);
      rock.rotation.set(Math.random(), Math.random(), 0);
      rock.scale.set(1, 0.6 + Math.random() * 0.6, 1);
      rock.castShadow = true;
      scene.add(rock);
    } else {
      // Swaying tree (dengan variasi tinggi & skala)
      const tree = new THREE.Group();
      const treeScale = 0.75 + Math.random() * 0.6;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.4, 6), trunkMat);
      trunk.position.y = 0.7;
      trunk.castShadow = true;
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.6, 7), leafMat);
      leaves.position.y = 2.25;
      leaves.castShadow = true;
      tree.add(trunk, leaves);
      tree.scale.setScalar(treeScale);
      tree.position.set(x, 0, z);
      scene.add(tree);
      swayObjects.push({ obj: tree, phase: Math.random() * Math.PI * 2 });
    }
  }

  // Ground detail: rumpun rumput kecil tersebar (kedalaman & tekstur)
  for (let i = 0; i < 120; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 4 + Math.random() * 55;
    const tuft = new THREE.Group();
    const bladeN = 3 + Math.floor(Math.random() * 3);
    for (let b = 0; b < bladeN; b++) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3 + Math.random() * 0.2, 4), leafMat);
      blade.position.set((Math.random() - 0.5) * 0.3, 0.15, (Math.random() - 0.5) * 0.3);
      blade.rotation.z = (Math.random() - 0.5) * 0.6;
      tuft.add(blade);
    }
    tuft.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    scene.add(tuft);
  }

  return {
    ground,
    setTheme(newTheme) {
      const t = THEMES[newTheme];
      if (!t) return;
      themes.ground = t.ground;
      themes.groundBlobA = t.groundBlobA;
      themes.groundBlobB = t.groundBlobB;
      themes.road = t.road;
      themes.roadInner = t.roadInner;
      themes.clearing = t.clearing;
      trunkMat.color.setHex(t.trunk);
      leafMat.color.setHex(t.leaf);
      rockMat.color.setHex(t.rock);
      paintGround();
      groundTex.needsUpdate = true;
    },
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
