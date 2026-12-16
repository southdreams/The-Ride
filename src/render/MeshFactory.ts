import * as THREE from 'three';
import { SimulationConfig } from '../core/Config';
import { ProceduralMaterialLibrary } from './Materials';

export interface BullLegJoint {
  hipPivot: THREE.Group;
  kneePivot: THREE.Group;
}

export interface BullRig {
  group: THREE.Group;
  headNeckPivot: THREE.Group;
  tailPivot: THREE.Group;
  frontLeftLeg: BullLegJoint;
  frontRightLeg: BullLegJoint;
  hindLeftLeg: BullLegJoint;
  hindRightLeg: BullLegJoint;
  contactShadow: THREE.Mesh;
  dispose: () => void;
}

export interface RiderLegJoint {
  hipPivot: THREE.Group;
  kneePivot: THREE.Group;
}

export interface RiderRig {
  group: THREE.Group;
  torsoPivot: THREE.Group;
  ropeArmPivot: THREE.Group;
  freeArmPivot: THREE.Group;
  leftLeg: RiderLegJoint;
  rightLeg: RiderLegJoint;
  dispose: () => void;
}

export interface ArenaRig {
  group: THREE.Group;
  chuteGatePivot: THREE.Group;
  dispose: () => void;
}

/**
 * Builds an articulated composite 3D bull rig with separate front/hind leg joints,
 * articulated neck/head/horns, tail, rigging pad, braided bull rope, and flank strap.
 */
export function createBullRig(mats: ProceduralMaterialLibrary): BullRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];

  const track = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };

  // 1. Primary sculpted torso barrel via LatheGeometry
  const barrelPoints = [
    new THREE.Vector2(0.01, -1.08),
    new THREE.Vector2(0.46, -0.96),
    new THREE.Vector2(0.58, -0.45),
    new THREE.Vector2(0.62, 0.15),
    new THREE.Vector2(0.66, 0.65),
    new THREE.Vector2(0.54, 0.98),
    new THREE.Vector2(0.01, 1.08),
  ];
  const barrelGeo = track(new THREE.LatheGeometry(barrelPoints, 20));
  barrelGeo.rotateX(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, mats.bullHideMaterial);
  barrel.scale.set(0.92, 1.08, 1.0);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  group.add(barrel);

  // 2. Brahman shoulder hump, sculpted shoulder blades, hindquarters & dewlap fold
  const humpGeo = track(new THREE.SphereGeometry(0.42, 18, 14));
  const hump = new THREE.Mesh(humpGeo, mats.bullHideMaterial);
  hump.scale.set(0.85, 1.05, 1.25);
  hump.position.set(0, 0.52, 0.42);
  hump.castShadow = true;
  group.add(hump);

  const shoulderGeo = track(new THREE.SphereGeometry(0.32, 14, 12));
  for (const sx of [-0.28, 0.28]) {
    const sh = new THREE.Mesh(shoulderGeo, mats.bullHideMaterial);
    sh.scale.set(0.75, 1.12, 1.05);
    sh.position.set(sx, 0.14, 0.56);
    sh.castShadow = true;
    group.add(sh);

    const hip = new THREE.Mesh(shoulderGeo, mats.bullHideMaterial);
    hip.scale.set(0.72, 1.04, 1.15);
    hip.position.set(sx * 0.94, 0.12, -0.66);
    hip.castShadow = true;
    group.add(hip);
  }

  const dewlapGeo = track(new THREE.ConeGeometry(0.22, 0.62, 10));
  const dewlap = new THREE.Mesh(dewlapGeo, mats.bullHideMaterial);
  dewlap.scale.set(0.55, 1.0, 1.35);
  dewlap.rotation.x = Math.PI * 0.88;
  dewlap.position.set(0, -0.34, 0.84);
  group.add(dewlap);

  // 3. Articulated Neck + Head + Glossy Eyes + Curved Horns + Brass Nose Ring
  const headNeckPivot = new THREE.Group();
  headNeckPivot.position.set(0, 0.22, 0.78);

  const neckGeo = track(new THREE.CylinderGeometry(0.34, 0.48, 0.72, 14));
  const neck = new THREE.Mesh(neckGeo, mats.bullHideMaterial);
  neck.position.set(0, 0.08, 0.22);
  neck.rotation.x = Math.PI / 3.1;
  neck.castShadow = true;
  headNeckPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.14, 0.54);
  headGroup.rotation.x = 0.35;

  const skullGeo = track(new THREE.SphereGeometry(0.28, 16, 14));
  const skull = new THREE.Mesh(skullGeo, mats.bullHideMaterial);
  skull.scale.set(0.86, 0.9, 1.12);
  skull.castShadow = true;
  headGroup.add(skull);

  const snoutGeo = track(new THREE.CylinderGeometry(0.15, 0.21, 0.28, 12));
  snoutGeo.rotateX(Math.PI / 2);
  const snout = new THREE.Mesh(snoutGeo, mats.hoofMaterial);
  snout.position.set(0, -0.06, 0.29);
  snout.castShadow = true;
  headGroup.add(snout);

  const eyeGeo = track(new THREE.SphereGeometry(0.032, 8, 8));
  for (const ex of [-0.19, 0.19]) {
    const eye = new THREE.Mesh(eyeGeo, mats.helmetMaterial);
    eye.position.set(ex, 0.07, 0.14);
    headGroup.add(eye);
  }

  const hornCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 0.16, 0.05),
    new THREE.Vector3(0.42, 0.24, 0.12),
    new THREE.Vector3(0.56, 0.42, 0.25),
    new THREE.Vector3(0.52, 0.58, 0.32),
  ]);
  const hornGeoR = track(new THREE.TubeGeometry(hornCurveR, 14, 0.048, 8, false));
  const rightHorn = new THREE.Mesh(hornGeoR, mats.hornMaterial);
  rightHorn.castShadow = true;
  headGroup.add(rightHorn);

  const hornCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 0.16, 0.05),
    new THREE.Vector3(-0.42, 0.24, 0.12),
    new THREE.Vector3(-0.56, 0.42, 0.25),
    new THREE.Vector3(-0.52, 0.58, 0.32),
  ]);
  const hornGeoL = track(new THREE.TubeGeometry(hornCurveL, 14, 0.048, 8, false));
  const leftHorn = new THREE.Mesh(hornGeoL, mats.hornMaterial);
  leftHorn.castShadow = true;
  headGroup.add(leftHorn);

  const noseRingGeo = track(new THREE.TorusGeometry(0.075, 0.015, 8, 18));
  const noseRing = new THREE.Mesh(noseRingGeo, mats.brassMaterial);
  noseRing.position.set(0, -0.14, 0.43);
  headGroup.add(noseRing);

  headNeckPivot.add(headGroup);
  group.add(headNeckPivot);

  // 4. Leather rigging pad, braided bull rope, brass cowbell, and flank strap
  const padGeo = track(new THREE.BoxGeometry(0.72, 0.1, 0.36));
  const pad = new THREE.Mesh(padGeo, mats.leatherMaterial);
  pad.position.set(0, 0.56, 0.35);
  pad.castShadow = true;
  group.add(pad);

  const ropeLoopGeo = track(new THREE.TorusGeometry(0.62, 0.036, 10, 28));
  const ropeLoop = new THREE.Mesh(ropeLoopGeo, mats.ropeMaterial);
  ropeLoop.position.set(0, 0.02, 0.35);
  ropeLoop.scale.set(0.94, 1.08, 1.0);
  group.add(ropeLoop);

  const bellGeo = track(new THREE.ConeGeometry(0.09, 0.14, 6));
  const bell = new THREE.Mesh(bellGeo, mats.brassMaterial);
  bell.position.set(0, -0.68, 0.35);
  group.add(bell);

  const flankGeo = track(new THREE.TorusGeometry(0.55, 0.028, 8, 24));
  const flankStrap = new THREE.Mesh(flankGeo, mats.leatherMaterial);
  flankStrap.position.set(0, 0.0, -0.62);
  flankStrap.scale.set(0.92, 1.04, 1.0);
  group.add(flankStrap);

  // 5. Four Articulated Legs (Hip/Shoulder Pivot + Knee/Hock Pivot)
  const upperLegGeo = track(new THREE.CylinderGeometry(0.14, 0.1, 0.52, 10));
  const lowerLegGeo = track(new THREE.CylinderGeometry(0.09, 0.075, 0.48, 10));
  const hoofGeo = track(new THREE.CylinderGeometry(0.085, 0.105, 0.12, 10));

  const buildBullLeg = (lx: number, lz: number): BullLegJoint => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(lx, -0.2, lz);

    const upper = new THREE.Mesh(upperLegGeo, mats.bullHideMaterial);
    upper.position.y = -0.24;
    upper.castShadow = true;
    hipPivot.add(upper);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.48, 0);

    const lower = new THREE.Mesh(lowerLegGeo, mats.bullHideMaterial);
    lower.position.y = -0.24;
    lower.castShadow = true;
    kneePivot.add(lower);

    const hoof = new THREE.Mesh(hoofGeo, mats.hoofMaterial);
    hoof.position.y = -0.48;
    hoof.castShadow = true;
    kneePivot.add(hoof);

    hipPivot.add(kneePivot);
    group.add(hipPivot);
    return { hipPivot, kneePivot };
  };

  const frontLeftLeg = buildBullLeg(0.36, 0.66);
  const frontRightLeg = buildBullLeg(-0.36, 0.66);
  const hindLeftLeg = buildBullLeg(0.34, -0.74);
  const hindRightLeg = buildBullLeg(-0.34, -0.74);

  // 6. Articulated Tail Pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.3, -1.04);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.25, -0.16),
    new THREE.Vector3(0.05, -0.72, -0.12),
  ]);
  const tailGeo = track(new THREE.TubeGeometry(tailCurve, 10, 0.032, 6, false));
  const tail = new THREE.Mesh(tailGeo, mats.bullHideMaterial);
  tailPivot.add(tail);

  const tuftGeo = track(new THREE.ConeGeometry(0.07, 0.18, 8));
  const tuft = new THREE.Mesh(tuftGeo, mats.hoofMaterial);
  tuft.position.set(0.05, -0.8, -0.12);
  tailPivot.add(tuft);
  group.add(tailPivot);

  // Soft contact shadow disc on dirt floor
  const shadowGeo = track(new THREE.PlaneGeometry(3.2, 3.2));
  shadowGeo.rotateX(-Math.PI / 2);
  const contactShadow = new THREE.Mesh(shadowGeo, mats.contactShadowMaterial);
  contactShadow.position.y = 0.025;

  return {
    group,
    headNeckPivot,
    tailPivot,
    frontLeftLeg,
    frontRightLeg,
    hindLeftLeg,
    hindRightLeg,
    contactShadow,
    dispose() {
      geometries.forEach((g) => g.dispose());
    },
  };
}

/**
 * Builds an articulated multi-part bull rider rig pivoted at the seat, with
 * hinged upper torso, rope arm, free counterbalance arm, and 2-segment legs
 * (thigh + knee/shin + boot + spur) so knees visibly lift & squeeze.
 */
export function createRiderRig(
  mats: ProceduralMaterialLibrary,
  config: SimulationConfig,
): RiderRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };

  // 1. Pelvis / seat
  const pelvisGeo = track(new THREE.CylinderGeometry(0.19, 0.2, 0.24, 12));
  const pelvis = new THREE.Mesh(pelvisGeo, mats.denimMaterial);
  pelvis.position.set(0, 0.06, 0);
  pelvis.castShadow = true;
  group.add(pelvis);

  // 2. Articulated Torso Pivot (chest, vest, neck/head, hat, arms)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.12, 0);
  group.add(torsoPivot);

  const torsoLen = config.riderTorsoLength;
  const torsoGeo = track(new THREE.CylinderGeometry(0.22, 0.17, torsoLen * 0.65, 12));
  const torso = new THREE.Mesh(torsoGeo, mats.shirtMaterial);
  torso.position.set(0, torsoLen * 0.34, 0);
  torso.castShadow = true;
  torsoPivot.add(torso);

  const vestGeo = track(new THREE.BoxGeometry(0.42, torsoLen * 0.48, 0.3));
  const vest = new THREE.Mesh(vestGeo, mats.vestMaterial);
  vest.position.set(0, torsoLen * 0.38, 0.02);
  vest.castShadow = true;
  torsoPivot.add(vest);

  // Protective vest shoulder pads + gold brass emblem trim
  const padShoulderGeo = track(new THREE.BoxGeometry(0.14, 0.09, 0.24));
  for (const sx of [-0.18, 0.18]) {
    const shPad = new THREE.Mesh(padShoulderGeo, mats.vestMaterial);
    shPad.position.set(sx, torsoLen * 0.62, 0.01);
    shPad.rotation.z = sx > 0 ? -0.18 : 0.18;
    torsoPivot.add(shPad);
  }
  const trimGeo = track(new THREE.BoxGeometry(0.43, 0.04, 0.31));
  const vestTrim = new THREE.Mesh(trimGeo, mats.brassMaterial);
  vestTrim.position.set(0, torsoLen * 0.58, 0.02);
  torsoPivot.add(vestTrim);

  // 3. Head + Protective PBR Bull-Riding Helmet & Steel Face Cage
  const headY = torsoLen * 0.74 + 0.14;
  const headGeo = track(new THREE.SphereGeometry(0.145, 16, 14));
  const head = new THREE.Mesh(headGeo, mats.skinMaterial);
  head.position.set(0, headY, 0.04);
  head.castShadow = true;
  torsoPivot.add(head);

  const helmetShellGeo = track(
    new THREE.SphereGeometry(0.175, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
  );
  const helmetShell = new THREE.Mesh(helmetShellGeo, mats.helmetMaterial);
  helmetShell.position.set(0, headY + 0.015, 0.03);
  helmetShell.rotation.x = -0.18;
  helmetShell.castShadow = true;
  torsoPivot.add(helmetShell);

  const visorGeo = track(new THREE.BoxGeometry(0.24, 0.035, 0.12));
  const visor = new THREE.Mesh(visorGeo, mats.helmetMaterial);
  visor.position.set(0, headY + 0.08, 0.17);
  visor.rotation.x = 0.22;
  torsoPivot.add(visor);

  // Steel face-mask bars
  const cageArcGeo = track(new THREE.TorusGeometry(0.11, 0.008, 6, 14, Math.PI));
  const cageBar1 = new THREE.Mesh(cageArcGeo, mats.faceMaskMaterial);
  cageBar1.position.set(0, headY - 0.02, 0.13);
  cageBar1.rotation.x = Math.PI * 0.5;
  torsoPivot.add(cageBar1);

  const cageBar2 = new THREE.Mesh(cageArcGeo, mats.faceMaskMaterial);
  cageBar2.position.set(0, headY - 0.07, 0.12);
  cageBar2.rotation.x = Math.PI * 0.5;
  torsoPivot.add(cageBar2);

  const cageVertGeo = track(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 6));
  for (const cx of [-0.055, 0, 0.055]) {
    const vBar = new THREE.Mesh(cageVertGeo, mats.faceMaskMaterial);
    vBar.position.set(cx, headY - 0.035, 0.21);
    vBar.rotation.x = -0.15;
    torsoPivot.add(vBar);
  }

  // 4. Articulated Rope-Holding Arm (Right hand on -X side reaching to center rigging)
  const ropeArmPivot = new THREE.Group();
  ropeArmPivot.position.set(-0.21, torsoLen * 0.58, 0.04);

  const ropeArmGeo = track(new THREE.CylinderGeometry(0.062, 0.05, 0.56, 10));
  ropeArmGeo.translate(0, 0.28, 0);
  const ropeArmMesh = new THREE.Mesh(ropeArmGeo, mats.shirtMaterial);
  ropeArmMesh.castShadow = true;
  ropeArmPivot.add(ropeArmMesh);

  const gloveGeo = track(new THREE.SphereGeometry(0.068, 10, 10));
  const glove = new THREE.Mesh(gloveGeo, mats.leatherMaterial);
  glove.position.set(0, 0.56, 0);
  ropeArmPivot.add(glove);
  torsoPivot.add(ropeArmPivot);

  // 5. Articulated Free Arm Pivot (Left free arm on +X side)
  const freeArmPivot = new THREE.Group();
  freeArmPivot.position.set(0.23, torsoLen * 0.6, 0);

  const freeArmMeshGeo = track(new THREE.CylinderGeometry(0.062, 0.05, 0.52, 10));
  freeArmMeshGeo.translate(0, 0.26, 0);
  const freeArmMesh = new THREE.Mesh(freeArmMeshGeo, mats.shirtMaterial);
  freeArmMesh.castShadow = true;
  freeArmPivot.add(freeArmMesh);

  const freeHandMesh = new THREE.Mesh(gloveGeo, mats.skinMaterial);
  freeHandMesh.position.set(0, 0.54, 0);
  freeArmPivot.add(freeHandMesh);
  torsoPivot.add(freeArmPivot);

  // 6. Articulated Two-Segment Legs (Hip -> Thigh -> Knee -> Shin/Boot/Spur)
  // Facing +Z with +Y up: +X is rider's LEFT (+1), -X is rider's RIGHT (-1)
  const thighGeo = track(new THREE.CylinderGeometry(0.095, 0.075, 0.4, 10));
  const shinGeo = track(new THREE.CylinderGeometry(0.072, 0.056, 0.38, 10));
  const bootGeo = track(new THREE.BoxGeometry(0.1, 0.12, 0.22));
  const spurGeo = track(new THREE.TorusGeometry(0.035, 0.008, 6, 12));

  const buildRiderLeg = (side: -1 | 1): RiderLegJoint => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.2, 0.06, 0.04);

    // Thigh extends down-out-forward from hip
    const thigh = new THREE.Mesh(thighGeo, mats.chapsMaterial);
    thigh.position.set(side * 0.12, -0.15, 0.11);
    thigh.rotation.set(-0.55, 0, side * 0.48);
    thigh.castShadow = true;
    hipPivot.add(thigh);

    // Knee joint positioned at end of thigh
    const kneePivot = new THREE.Group();
    kneePivot.position.set(side * 0.23, -0.3, 0.21);

    const shin = new THREE.Mesh(shinGeo, mats.chapsMaterial);
    shin.position.set(0, -0.18, -0.02);
    shin.rotation.set(0.16, 0, 0);
    shin.castShadow = true;
    kneePivot.add(shin);

    // Fringed outer leather chaps flap
    const fringeGeo = track(new THREE.BoxGeometry(0.025, 0.34, 0.09));
    const fringe = new THREE.Mesh(fringeGeo, mats.leatherMaterial);
    fringe.position.set(side * 0.07, -0.19, -0.05);
    fringe.rotation.set(0.16, 0, side * -0.08);
    kneePivot.add(fringe);

    const boot = new THREE.Mesh(bootGeo, mats.leatherMaterial);
    boot.position.set(0, -0.37, 0.03);
    boot.castShadow = true;
    kneePivot.add(boot);

    const spur = new THREE.Mesh(spurGeo, mats.steelMaterial);
    spur.position.set(0, -0.37, -0.1);
    spur.rotation.y = Math.PI / 2;
    kneePivot.add(spur);

    hipPivot.add(kneePivot);
    group.add(hipPivot);

    return { hipPivot, kneePivot };
  };

  const leftLeg = buildRiderLeg(1);
  const rightLeg = buildRiderLeg(-1);

  return {
    group,
    torsoPivot,
    ropeArmPivot,
    freeArmPivot,
    leftLeg,
    rightLeg,
    dispose() {
      geometries.forEach((g) => g.dispose());
    },
  };
}

/**
 * Builds an outdoor nighttime rodeo stadium arena: packed dirt circle,
 * timber-and-steel arena ring, tiered grandstand silhouettes, red bucking chute,
 * and 4 stadium floodlight towers.
 */
export function createArenaRig(mats: ProceduralMaterialLibrary): ArenaRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };

  const outerGeo = track(new THREE.CircleGeometry(75, 48));
  outerGeo.rotateX(-Math.PI / 2);
  const outerGround = new THREE.Mesh(outerGeo, mats.outerGroundMaterial);
  outerGround.position.y = -0.02;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  const floorGeo = track(new THREE.CylinderGeometry(9.5, 9.8, 0.3, 48));
  const floor = new THREE.Mesh(floorGeo, mats.dirtMaterial);
  floor.position.y = -0.15;
  floor.receiveShadow = true;
  group.add(floor);

  const postCount = 24;
  const radius = 9.6;
  const postGeo = track(new THREE.CylinderGeometry(0.09, 0.1, 1.55, 8));
  const posts = new THREE.InstancedMesh(postGeo, mats.woodPostMaterial, postCount);
  posts.castShadow = true;
  posts.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < postCount; i++) {
    const angle = (i / postCount) * Math.PI * 2;
    dummy.position.set(Math.sin(angle) * radius, 0.77, Math.cos(angle) * radius);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
  }
  posts.instanceMatrix.needsUpdate = true;
  posts.computeBoundingSphere();
  group.add(posts);

  const railHeights = [0.65, 1.25];
  for (const ry of railHeights) {
    const railGeo = track(new THREE.TorusGeometry(radius, 0.045, 8, 48));
    railGeo.rotateX(Math.PI / 2);
    const rail = new THREE.Mesh(railGeo, mats.steelMaterial);
    rail.position.y = ry;
    rail.castShadow = true;
    group.add(rail);
  }

  // Tiered stadium grandstand bowl beyond the arena fence
  const tierRadii = [12.5, 15.2, 18.0];
  const tierHeights = [1.4, 2.8, 4.3];
  tierRadii.forEach((tr, idx) => {
    const tierGeo = track(new THREE.CylinderGeometry(tr + 1.8, tr, 1.2, 36, 1, true));
    const tier = new THREE.Mesh(tierGeo, mats.stadiumBleacherMaterial);
    tier.position.y = tierHeights[idx];
    group.add(tier);
  });

  // Subtle lit stadium crowd dots on the bleachers (InstancedMesh)
  const crowdCount = 96;
  const crowdGeo = track(new THREE.BoxGeometry(0.28, 0.34, 0.22));
  const crowdMat = new THREE.MeshStandardMaterial({ color: 0x2b3242, roughness: 0.9 });
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdCount);
  const crowdColor = new THREE.Color();
  for (let i = 0; i < crowdCount; i++) {
    const angle = (i / crowdCount) * Math.PI * 2 + (i % 3) * 0.04;
    const tierIdx = i % 3;
    const cr = tierRadii[tierIdx] + 0.6;
    dummy.position.set(Math.sin(angle) * cr, tierHeights[tierIdx] + 0.6, Math.cos(angle) * cr);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(0.9 + (i % 4) * 0.08, 0.9 + (i % 3) * 0.12, 1);
    dummy.updateMatrix();
    crowdMesh.setMatrixAt(i, dummy.matrix);
    crowdColor.setHSL(0.58 + (i % 5) * 0.06, 0.25, 0.16 + (i % 4) * 0.05);
    crowdMesh.setColorAt(i, crowdColor);
  }
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  crowdMesh.computeBoundingSphere();
  group.add(crowdMesh);

  // Full 3D Bucking Chute Box at the north-west edge of the arena (z = -6.0 to -8.6)
  const chuteGroup = new THREE.Group();
  chuteGroup.position.set(0, 0, -6.0);

  const chutePostGeo = track(new THREE.BoxGeometry(0.14, 2.05, 0.14));
  const chuteSideRailGeo = track(new THREE.BoxGeometry(0.08, 0.11, 2.65));
  const chuteBackBarGeo = track(new THREE.BoxGeometry(2.1, 0.11, 0.08));
  const chutePlankGeo = track(new THREE.BoxGeometry(0.32, 0.08, 2.5));

  // Corner & mid structural posts
  for (const sx of [-1.05, 1.05]) {
    for (const sz of [0, -1.3, -2.55]) {
      const p = new THREE.Mesh(chutePostGeo, mats.chuteRedMaterial);
      p.position.set(sx, 1.02, sz);
      p.castShadow = true;
      chuteGroup.add(p);
    }

    // Horizontal side steel rails
    for (const ry of [0.42, 0.85, 1.28, 1.72]) {
      const rail = new THREE.Mesh(chuteSideRailGeo, mats.chuteRedMaterial);
      rail.position.set(sx, ry, -1.28);
      rail.castShadow = true;
      chuteGroup.add(rail);
    }

    // Outer chute-boss foot planks along side rails
    const plank = new THREE.Mesh(chutePlankGeo, mats.woodPostMaterial);
    plank.position.set(sx + (sx > 0 ? 0.24 : -0.24), 1.38, -1.28);
    plank.castShadow = true;
    chuteGroup.add(plank);
  }

  // Rear chute enclosure gate
  for (const ry of [0.45, 0.95, 1.45, 1.85]) {
    const backBar = new THREE.Mesh(chuteBackBarGeo, mats.chuteRedMaterial);
    backBar.position.set(0, ry, -2.55);
    backBar.castShadow = true;
    chuteGroup.add(backBar);
  }

  // Overhead chute arch beam connecting left & right front posts
  const archBar = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.24, 0.12, 0.14)),
    mats.chuteRedMaterial,
  );
  archBar.position.set(0, 2.04, 0);
  archBar.castShadow = true;
  chuteGroup.add(archBar);

  // Hinged swinging front Chute Gate (hinged at +1.05 left post so it swings outward into arena)
  const chuteGatePivot = new THREE.Group();
  chuteGatePivot.position.set(1.05, 0, 0);

  const gateFrameVertGeo = track(new THREE.BoxGeometry(0.1, 1.65, 0.1));
  const gateBarGeo = track(new THREE.BoxGeometry(2.05, 0.09, 0.08));
  const latchGeo = track(new THREE.BoxGeometry(0.16, 0.18, 0.14));

  const gateOuterPost = new THREE.Mesh(gateFrameVertGeo, mats.chuteRedMaterial);
  gateOuterPost.position.set(-2.02, 0.86, 0);
  gateOuterPost.castShadow = true;
  chuteGatePivot.add(gateOuterPost);

  for (const ry of [0.38, 0.78, 1.18, 1.58]) {
    const gBar = new THREE.Mesh(gateBarGeo, mats.chuteRedMaterial);
    gBar.position.set(-1.02, ry, 0);
    gBar.castShadow = true;
    chuteGatePivot.add(gBar);
  }

  const latch = new THREE.Mesh(latchGeo, mats.brassMaterial);
  latch.position.set(-2.02, 1.32, 0.06);
  chuteGatePivot.add(latch);

  chuteGroup.add(chuteGatePivot);
  group.add(chuteGroup);

  const towerGeo = track(new THREE.CylinderGeometry(0.12, 0.18, 8.2, 8));
  const lampHeadGeo = track(new THREE.BoxGeometry(1.4, 0.45, 0.28));
  const lampLensGeo = track(new THREE.PlaneGeometry(1.22, 0.34));
  const lampLensMat = new THREE.MeshBasicMaterial({ color: 0xfff0d1 });

  const towerAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  for (const angle of towerAngles) {
    const tx = Math.sin(angle) * 11.4;
    const tz = Math.cos(angle) * 11.4;
    const tower = new THREE.Mesh(towerGeo, mats.steelMaterial);
    tower.position.set(tx, 4.1, tz);
    group.add(tower);

    const head = new THREE.Mesh(lampHeadGeo, mats.vestMaterial);
    head.position.set(tx, 8.2, tz);
    head.lookAt(0, 1.5, 0);
    group.add(head);

    const lens = new THREE.Mesh(lampLensGeo, lampLensMat);
    lens.position.set(0, 0, 0.15);
    head.add(lens);

    const halo = new THREE.Sprite(mats.floodHaloMaterial);
    halo.position.set(tx, 8.2, tz);
    halo.scale.set(5.4, 5.4, 1);
    group.add(halo);
  }

  return {
    group,
    chuteGatePivot,
    dispose() {
      geometries.forEach((g) => g.dispose());
      lampLensMat.dispose();
      crowdMat.dispose();
    },
  };
}
