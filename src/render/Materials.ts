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
  contactShadowMaterial: THREE.MeshBasicMaterial;
  setBullHideColor: (hex: string, hornHex: string) => void;
  dispose: () => void;
}

function createDirtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#533826';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 7500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 0.7 + Math.random() * 2.4;
    const shade =
      Math.random() > 0.5 ? 'rgba(116, 82, 54, 0.30)' : 'rgba(34, 21, 13, 0.28)';
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(28, 17, 10, 0.18)';
  ctx.lineWidth = 2;
  for (let r = 36; r < size * 0.48; r += 20) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createHideTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ded4ca';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 3 + Math.random() * 14;
    const h = 2 + Math.random() * 6;
    ctx.fillStyle =
      Math.random() > 0.45 ? 'rgba(0,0,0,0.16)' : 'rgba(255,245,230,0.09)';
    ctx.fillRect(x, y, w, h);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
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
  grad.addColorStop(0, 'rgba(6, 5, 4, 0.78)');
  grad.addColorStop(0.55, 'rgba(6, 5, 4, 0.35)');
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

  const dirtMaterial = new THREE.MeshStandardMaterial({
    map: dirtTex,
    roughness: 0.92,
    metalness: 0.02,
  });

  const outerGroundMaterial = new THREE.MeshStandardMaterial({
    color: 0x1b1410,
    roughness: 0.98,
    metalness: 0.0,
  });

  const bullHideMaterial = new THREE.MeshStandardMaterial({
    color: 0x241c17,
    map: hideTex,
    roughness: 0.74,
    metalness: 0.04,
  });

  const hornMaterial = new THREE.MeshStandardMaterial({
    color: 0xede6d8,
    roughness: 0.22,
    metalness: 0.08,
  });

  const hoofMaterial = new THREE.MeshStandardMaterial({
    color: 0x12100e,
    roughness: 0.36,
    metalness: 0.1,
  });

  const brassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xd9a83c,
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.4,
  });

  const leatherMaterial = new THREE.MeshStandardMaterial({
    color: 0x612618,
    roughness: 0.5,
    metalness: 0.05,
  });

  const ropeMaterial = new THREE.MeshStandardMaterial({
    color: 0xd9cab0,
    roughness: 0.86,
    metalness: 0.0,
  });

  const denimMaterial = new THREE.MeshStandardMaterial({
    color: 0x224669,
    roughness: 0.84,
    metalness: 0.02,
  });

  const chapsMaterial = new THREE.MeshStandardMaterial({
    color: 0x452819,
    roughness: 0.54,
    metalness: 0.05,
  });

  const vestMaterial = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.42,
    metalness: 0.16,
  });

  const shirtMaterial = new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    roughness: 0.72,
    metalness: 0.04,
  });

  const skinMaterial = new THREE.MeshStandardMaterial({
    color: 0xd49c79,
    roughness: 0.65,
    metalness: 0.02,
  });

  const helmetMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x15181e,
    roughness: 0.24,
    metalness: 0.15,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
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
    color: 0x9c2820,
    roughness: 0.42,
    metalness: 0.55,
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
    opacity: 0.52,
    depthWrite: false,
  });

  const contactShadowMaterial = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.7,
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
    contactShadowMaterial,
  ];

  const allTextures: THREE.Texture[] = [dirtTex, hideTex, shadowTex];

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
