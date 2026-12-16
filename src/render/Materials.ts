import * as THREE from 'three';

export interface ProceduralMaterialLibrary {
  dirtMaterial: THREE.MeshStandardMaterial;
  outerGroundMaterial: THREE.MeshStandardMaterial;
  bullHideMaterial: THREE.MeshStandardMaterial;
  hornMaterial: THREE.MeshStandardMaterial;
  hoofMaterial: THREE.MeshStandardMaterial;
  brassMaterial: THREE.MeshPhysicalMaterial;
  leatherMaterial: THREE.MeshStandardMaterial;
  ropeMaterial: THREE.MeshStandardMaterial;
  denimMaterial: THREE.MeshStandardMaterial;
  chapsMaterial: THREE.MeshStandardMaterial;
  vestMaterial: THREE.MeshStandardMaterial;
  shirtMaterial: THREE.MeshStandardMaterial;
  skinMaterial: THREE.MeshStandardMaterial;
  helmetMaterial: THREE.MeshPhysicalMaterial;
  faceMaskMaterial: THREE.MeshStandardMaterial;
  steelMaterial: THREE.MeshStandardMaterial;
  woodPostMaterial: THREE.MeshStandardMaterial;
  chuteRedMaterial: THREE.MeshStandardMaterial;
  stadiumBleacherMaterial: THREE.MeshStandardMaterial;
  dustMaterial: THREE.MeshStandardMaterial;
  floodHaloMaterial: THREE.SpriteMaterial;
  contactShadowMaterial: THREE.MeshBasicMaterial;
  setBullHideColor: (hex: string, hornHex: string) => void;
  dispose: () => void;
}

function createDirtTexture(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  actx.fillStyle = '#4e3322';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 9500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 0.6 + Math.random() * 2.5;
    const bright = Math.random() > 0.48;
    actx.fillStyle = bright
      ? 'rgba(130, 92, 60, 0.34)'
      : 'rgba(28, 17, 10, 0.34)';
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();

    bctx.fillStyle = bright
      ? 'rgba(235, 235, 235, 0.25)'
      : 'rgba(30, 30, 30, 0.25)';
    bctx.beginPath();
    bctx.arc(x, y, r * 1.15, 0, Math.PI * 2);
    bctx.fill();
  }

  // Tractor drag furrows across arena loam
  actx.strokeStyle = 'rgba(26, 15, 9, 0.22)';
  bctx.strokeStyle = 'rgba(40, 40, 40, 0.32)';
  actx.lineWidth = 2;
  bctx.lineWidth = 2.5;
  for (let r = 28; r < size * 0.5; r += 16) {
    actx.beginPath();
    actx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    actx.stroke();
    bctx.beginPath();
    bctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    bctx.stroke();
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(3, 3);
  albedo.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 3);
  bump.anisotropy = maxAnisotropy;

  return { albedo, bump };
}

function createHideTexture(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  actx.fillStyle = '#ddd3c8';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Coarse directional bull coat hair & hide mottling
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 4 + Math.random() * 12;
    const h = 1 + Math.random() * 2.2;
    const dark = Math.random() > 0.42;
    actx.fillStyle = dark ? 'rgba(0,0,0,0.20)' : 'rgba(255,244,228,0.11)';
    actx.fillRect(x, y, len, h);

    bctx.fillStyle = dark ? 'rgba(45,45,45,0.22)' : 'rgba(210,210,210,0.18)';
    bctx.fillRect(x, y, len, h);
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAnisotropy;

  return { albedo, bump };
}

function createFloodHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    2,
    size / 2,
    size / 2,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(255, 246, 224, 0.95)');
  grad.addColorStop(0.22, 'rgba(255, 226, 175, 0.52)');
  grad.addColorStop(0.55, 'rgba(180, 210, 255, 0.16)');
  grad.addColorStop(1, 'rgba(120, 165, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(6, 5, 4, 0.82)');
  grad.addColorStop(0.55, 'rgba(6, 5, 4, 0.36)');
  grad.addColorStop(1, 'rgba(6, 5, 4, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createMaterialLibrary(renderer: THREE.WebGLRenderer): ProceduralMaterialLibrary {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const dirtTex = createDirtTexture(maxAniso);
  const hideTex = createHideTexture(maxAniso);
  const shadowTex = createContactShadowTexture();
  const floodHaloTex = createFloodHaloTexture();

  const dirtMaterial = new THREE.MeshStandardMaterial({
    map: dirtTex.albedo,
    bumpMap: dirtTex.bump,
    bumpScale: 0.045,
    roughness: 0.9,
    metalness: 0.02,
  });

  const outerGroundMaterial = new THREE.MeshStandardMaterial({
    color: 0x17120e,
    roughness: 0.98,
    metalness: 0.0,
  });

  const bullHideMaterial = new THREE.MeshStandardMaterial({
    color: 0x241c17,
    map: hideTex.albedo,
    bumpMap: hideTex.bump,
    bumpScale: 0.022,
    roughness: 0.68,
    metalness: 0.05,
  });

  const hornMaterial = new THREE.MeshStandardMaterial({
    color: 0xede6d8,
    roughness: 0.22,
    metalness: 0.08,
  });

  const hoofMaterial = new THREE.MeshStandardMaterial({
    color: 0x12100e,
    roughness: 0.34,
    metalness: 0.12,
  });

  const brassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xd9a83c,
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.4,
  });

  const leatherMaterial = new THREE.MeshStandardMaterial({
    color: 0x612618,
    bumpMap: hideTex.bump,
    bumpScale: 0.012,
    roughness: 0.46,
    metalness: 0.06,
  });

  const ropeMaterial = new THREE.MeshStandardMaterial({
    color: 0xd9cab0,
    bumpMap: hideTex.bump,
    bumpScale: 0.015,
    roughness: 0.85,
    metalness: 0.0,
  });

  const denimMaterial = new THREE.MeshStandardMaterial({
    color: 0x224669,
    roughness: 0.84,
    metalness: 0.02,
  });

  const chapsMaterial = new THREE.MeshStandardMaterial({
    color: 0x452819,
    bumpMap: hideTex.bump,
    bumpScale: 0.014,
    roughness: 0.5,
    metalness: 0.06,
  });

  const vestMaterial = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.4,
    metalness: 0.18,
  });

  const shirtMaterial = new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    roughness: 0.72,
    metalness: 0.04,
  });

  const skinMaterial = new THREE.MeshStandardMaterial({
    color: 0xd49c79,
    roughness: 0.62,
    metalness: 0.02,
  });

  const helmetMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x15181e,
    roughness: 0.22,
    metalness: 0.16,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
  });

  const faceMaskMaterial = new THREE.MeshStandardMaterial({
    color: 0x9aa4b2,
    roughness: 0.28,
    metalness: 0.9,
  });

  const steelMaterial = new THREE.MeshStandardMaterial({
    color: 0x8f9aa6,
    roughness: 0.28,
    metalness: 0.88,
  });

  const woodPostMaterial = new THREE.MeshStandardMaterial({
    color: 0x4a3423,
    roughness: 0.88,
    metalness: 0.02,
  });

  const chuteRedMaterial = new THREE.MeshStandardMaterial({
    color: 0xa22920,
    roughness: 0.38,
    metalness: 0.58,
  });

  const stadiumBleacherMaterial = new THREE.MeshStandardMaterial({
    color: 0x141821,
    roughness: 0.85,
    metalness: 0.15,
  });

  const dustMaterial = new THREE.MeshStandardMaterial({
    color: 0xb68d65,
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });

  const floodHaloMaterial = new THREE.SpriteMaterial({
    map: floodHaloTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.88,
  });

  const contactShadowMaterial = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.75,
  });

  const allMaterials: THREE.Material[] = [
    dirtMaterial,
    outerGroundMaterial,
    bullHideMaterial,
    hornMaterial,
    hoofMaterial,
    brassMaterial,
    leatherMaterial,
    ropeMaterial,
    denimMaterial,
    chapsMaterial,
    vestMaterial,
    shirtMaterial,
    skinMaterial,
    helmetMaterial,
    faceMaskMaterial,
    steelMaterial,
    woodPostMaterial,
    chuteRedMaterial,
    stadiumBleacherMaterial,
    dustMaterial,
    floodHaloMaterial,
    contactShadowMaterial,
  ];

  const allTextures: THREE.Texture[] = [
    dirtTex.albedo,
    dirtTex.bump,
    hideTex.albedo,
    hideTex.bump,
    shadowTex,
    floodHaloTex,
  ];

  return {
    dirtMaterial,
    outerGroundMaterial,
    bullHideMaterial,
    hornMaterial,
    hoofMaterial,
    brassMaterial,
    leatherMaterial,
    ropeMaterial,
    denimMaterial,
    chapsMaterial,
    vestMaterial,
    shirtMaterial,
    skinMaterial,
    helmetMaterial,
    faceMaskMaterial,
    steelMaterial,
    woodPostMaterial,
    chuteRedMaterial,
    stadiumBleacherMaterial,
    dustMaterial,
    floodHaloMaterial,
    contactShadowMaterial,
    setBullHideColor(hex: string, hornHex: string) {
      bullHideMaterial.color.set(hex);
      hornMaterial.color.set(hornHex);
    },
    dispose() {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
