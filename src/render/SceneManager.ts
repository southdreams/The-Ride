import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SimulationConfig } from '../core/Config';
import { BullPersonality, BULL_PROFILES } from '../physics/BullProfiles';
import { createMaterialLibrary, ProceduralMaterialLibrary } from './Materials';
import {
  ArenaRig,
  BullRig,
  createArenaRig,
  createBullRig,
  createRiderRig,
  RiderRig,
} from './MeshFactory';

export type CameraPreset = 'broadcast' | 'chute' | 'side' | 'overhead';

const PRESET_OFFSETS: Record<CameraPreset, THREE.Vector3> = {
  broadcast: new THREE.Vector3(4.5, 3.1, 5.2),
  chute: new THREE.Vector3(0.4, 2.5, 5.4),
  side: new THREE.Vector3(5.8, 2.1, 0.2),
  overhead: new THREE.Vector3(0.1, 8.2, 3.2),
};

const _lookTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _armDir = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _armQuat = new THREE.Quaternion();
const _localTarget = new THREE.Vector3();
const _invRiderQuat = new THREE.Quaternion();
const _armWorldOrigin = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface ActorVisualState {
  bullPos: THREE.Vector3;
  bullQuat: THREE.Quaternion;
  frontLegPhase: number;
  hindLegPhase: number;
  headWhipPitch: number;
  bullYawRate: number;
  bullRoll: number;
  riderSeatPos: THREE.Vector3;
  riderQuat: THREE.Quaternion;
  ropeGlovePos: THREE.Vector3;
  freeHandPos: THREE.Vector3;
  clampingLegs: boolean;
  leftSpur: number;
  rightSpur: number;
  leftKneeLift: number;
  rightKneeLift: number;
  chuteGateAngle: number;
  inChute: boolean;
}

const _projVec = new THREE.Vector3();
const _dustDummy = new THREE.Object3D();

export interface ScreenProjection {
  x: number;
  y: number;
  visible: boolean;
}

interface DustParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
}

/**
 * Manages the Three.js WebGLRenderer, studio RoomEnvironment, stadium lighting rig,
 * hoof-dust InstancedMesh particles, smooth camera presets, and articulated rigs.
 */
export class SceneManager {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly controls: OrbitControls;
  readonly isSoftwareGl: boolean;

  readonly materials: ProceduralMaterialLibrary;
  readonly arenaRig: ArenaRig;
  readonly bullRig: BullRig;
  readonly riderRig: RiderRig;

  private readonly dustMesh: THREE.InstancedMesh;
  private readonly dustGeo: THREE.BufferGeometry;
  private readonly dustPool: DustParticle[] = [];
  private dustCursor = 0;
  private dustEmitAccum = 0;

  private readonly envTexture: THREE.Texture;
  private cameraPreset: CameraPreset = 'broadcast';
  private userOrbiting = false;
  private transitionToPreset = true;
  contextLost = false;
  onContextLossChange?: (lost: boolean) => void;

  private readonly onResizeBound = () => this.onResize();
  private readonly onContextLostBound = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLossChange?.(true);
  };
  private readonly onContextRestoredBound = () => {
    this.contextLost = false;
    this.onContextLossChange?.(false);
  };

  constructor(container: HTMLElement, config: SimulationConfig) {
    this.isSoftwareGl = detectSoftwareWebGL();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x080b12);
    this.scene.fog = new THREE.FogExp2(0x080b12, 0.024);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    this.camera.position.copy(PRESET_OFFSETS.broadcast);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environment = this.envTexture;
    roomEnv.dispose();
    pmrem.dispose();

    // Stadium Nighttime Lighting Rig: cool arena sky fill, warm golden key, cool rim
    const hemiLight = new THREE.HemisphereLight(0x7ca2d6, 0x422918, 0.68);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe6bd, 2.35);
    keyLight.position.set(6, 12, 7);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    const d = 8;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const stadiumSpot = new THREE.SpotLight(0xffdfb0, 28, 28, Math.PI / 4.2, 0.55, 1.4);
    stadiumSpot.position.set(-2, 12, 4);
    this.scene.add(stadiumSpot);

    const rimLight = new THREE.DirectionalLight(0x8bb8ff, 1.15);
    rimLight.position.set(-7, 6, -6);
    this.scene.add(rimLight);

    this.materials = createMaterialLibrary(this.renderer);
    this.arenaRig = createArenaRig(this.materials);
    this.bullRig = createBullRig(this.materials);
    this.riderRig = createRiderRig(this.materials, config);

    this.scene.add(this.arenaRig.group);
    this.scene.add(this.bullRig.group);
    this.scene.add(this.bullRig.contactShadow);
    this.scene.add(this.riderRig.group);

    // InstancedMesh Hoof-Dust Pool (32 puffs)
    const dustCount = 32;
    this.dustGeo = new THREE.DodecahedronGeometry(0.18, 1);
    this.dustMesh = new THREE.InstancedMesh(this.dustGeo, this.materials.dustMaterial, dustCount);
    this.dustMesh.frustumCulled = false;
    for (let i = 0; i < dustCount; i++) {
      this.dustPool.push({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, age: 1, life: 1, scale: 0 });
      _dustDummy.position.set(0, -10, 0);
      _dustDummy.scale.setScalar(0.001);
      _dustDummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, _dustDummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.dustMesh);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 14.0;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.target.set(0, 1.6, 0);

    this.controls.addEventListener('start', () => {
      this.userOrbiting = true;
      this.transitionToPreset = false;
    });

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.onResizeBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);
  }

  projectToScreen(worldPos: THREE.Vector3, out: ScreenProjection): void {
    _projVec.copy(worldPos).project(this.camera);
    out.visible = _projVec.z >= -1 && _projVec.z <= 1;
    out.x = (_projVec.x * 0.5 + 0.5) * 100;
    out.y = (-_projVec.y * 0.5 + 0.5) * 100;
  }

  setBullAppearance(personality: BullPersonality): void {
    const profile = BULL_PROFILES[personality];
    this.materials.setBullHideColor(profile.hideColor, profile.hornColor);
  }

  setCameraPreset(preset: CameraPreset): void {
    this.cameraPreset = preset;
    this.userOrbiting = false;
    this.transitionToPreset = true;
  }

  onResize(): void {
    const parent = this.renderer.domElement.parentElement;
    const width = parent?.clientWidth || window.innerWidth;
    const height = parent?.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  syncActors(state: ActorVisualState, dt: number): void {
    const {
      bullPos,
      bullQuat,
      frontLegPhase,
      hindLegPhase,
      headWhipPitch,
      bullYawRate,
      bullRoll,
      riderSeatPos,
      riderQuat,
      ropeGlovePos,
      freeHandPos,
      clampingLegs,
      leftSpur,
      rightSpur,
      leftKneeLift,
      rightKneeLift,
    } = state;

    // 1. Sync Bull Body, Hinged Chute Gate & Contact Shadow
    this.arenaRig.chuteGatePivot.rotation.y = state.chuteGateAngle;
    this.bullRig.group.position.copy(bullPos);
    this.bullRig.group.quaternion.copy(bullQuat);

    // Articulate bull head/neck whip & tail inertia
    this.bullRig.headNeckPivot.rotation.x = THREE.MathUtils.clamp(headWhipPitch, -0.55, 0.45);
    this.bullRig.headNeckPivot.rotation.y = THREE.MathUtils.clamp(-bullYawRate * 0.08, -0.35, 0.35);
    this.bullRig.tailPivot.rotation.x = THREE.MathUtils.clamp(0.25 + hindLegPhase * 0.45, -0.3, 1.1);
    this.bullRig.tailPivot.rotation.z = THREE.MathUtils.clamp(-bullYawRate * 0.14 - bullRoll * 0.6, -0.65, 0.65);

    // Articulate front & hind legs with slight spin inside/outside asymmetry
    const turnBias = THREE.MathUtils.clamp(bullYawRate * 0.14, -0.35, 0.35);
    const frontPhaseL = frontLegPhase - turnBias;
    const frontPhaseR = frontLegPhase + turnBias;
    this.bullRig.frontLeftLeg.hipPivot.rotation.x = frontPhaseL > 0 ? -frontPhaseL * 0.78 : -frontPhaseL * 0.35;
    this.bullRig.frontLeftLeg.kneePivot.rotation.x = frontPhaseL > 0 ? frontPhaseL * 1.15 : 0.14;
    this.bullRig.frontRightLeg.hipPivot.rotation.x = frontPhaseR > 0 ? -frontPhaseR * 0.78 : -frontPhaseR * 0.35;
    this.bullRig.frontRightLeg.kneePivot.rotation.x = frontPhaseR > 0 ? frontPhaseR * 1.15 : 0.14;

    const hindPhaseL = hindLegPhase + turnBias * 0.7;
    const hindPhaseR = hindLegPhase - turnBias * 0.7;
    this.bullRig.hindLeftLeg.hipPivot.rotation.x = hindPhaseL > 0 ? hindPhaseL * 0.96 : hindPhaseL * 0.3;
    this.bullRig.hindLeftLeg.kneePivot.rotation.x = hindPhaseL > 0 ? -hindPhaseL * 0.85 : -0.15;
    this.bullRig.hindRightLeg.hipPivot.rotation.x = hindPhaseR > 0 ? hindPhaseR * 0.96 : hindPhaseR * 0.3;
    this.bullRig.hindRightLeg.kneePivot.rotation.x = hindPhaseR > 0 ? -hindPhaseR * 0.85 : -0.15;

    this.bullRig.contactShadow.position.set(bullPos.x, 0.025, bullPos.z);
    const heightFactor = Math.max(0.55, 1.0 - (bullPos.y - 1.2) * 0.35);
    this.bullRig.contactShadow.scale.setScalar(heightFactor);
    this.materials.contactShadowMaterial.opacity = 0.65 * heightFactor;

    // 2. Sync Rider Pelvis & Articulated Torso
    this.riderRig.group.position.copy(riderSeatPos);
    this.riderRig.group.quaternion.copy(riderQuat);

    // Subtle torso arch when knees are squeezed up (protective crouch/brace)
    const kneeAvg = (leftKneeLift + rightKneeLift) * 0.5;
    this.riderRig.torsoPivot.rotation.x = -kneeAvg * 0.14;

    // 3. Orient Rider Rope Arm directly to the bull rigging glove anchor
    this.riderRig.ropeArmPivot.getWorldPosition(_armWorldOrigin);
    _invRiderQuat.copy(riderQuat).invert();
    _localTarget
      .copy(ropeGlovePos)
      .sub(_armWorldOrigin)
      .applyQuaternion(_invRiderQuat);
    if (_localTarget.lengthSq() > 0.0001) {
      _armDir.copy(_localTarget).normalize();
      _armQuat.setFromUnitVectors(_upAxis, _armDir);
      this.riderRig.ropeArmPivot.quaternion.copy(_armQuat);
    }

    // 4. Orient Rider Free Arm toward counterbalance freeHandPos
    this.riderRig.freeArmPivot.getWorldPosition(_armWorldOrigin);
    _localTarget
      .copy(freeHandPos)
      .sub(_armWorldOrigin)
      .applyQuaternion(_invRiderQuat);
    if (_localTarget.lengthSq() > 0.0001) {
      _armDir.copy(_localTarget).normalize();
      _armQuat.setFromUnitVectors(_upAxis, _armDir);
      this.riderRig.freeArmPivot.quaternion.copy(_armQuat);
    }

    // 5. Articulate Rider Knees (LB/RB raise & squeeze) and Spurs (LT/RT kick sweep)
    const clampInward = clampingLegs ? 0.12 : -0.03;

    // Left leg (+X side): negative Z squeezes inward toward -X; positive Z flares outward for spurring
    this.riderRig.leftLeg.hipPivot.rotation.x = -leftKneeLift * 0.72 - leftSpur * 0.36;
    this.riderRig.leftLeg.hipPivot.rotation.z = -(clampInward + leftKneeLift * 0.28) + leftSpur * 0.18;
    this.riderRig.leftLeg.kneePivot.rotation.x = leftKneeLift * 0.85 + leftSpur * 0.42;

    // Right leg (-X side): positive Z squeezes inward toward +X; negative Z flares outward for spurring
    this.riderRig.rightLeg.hipPivot.rotation.x = -rightKneeLift * 0.72 - rightSpur * 0.36;
    this.riderRig.rightLeg.hipPivot.rotation.z = (clampInward + rightKneeLift * 0.28) - rightSpur * 0.18;
    this.riderRig.rightLeg.kneePivot.rotation.x = rightKneeLift * 0.85 + rightSpur * 0.42;

    // 6. Smooth Camera Tracking (dramatic 3/4 chute framing while inside chute)
    _lookTarget.copy(bullPos).add(_armDir.set(0, 0.55, state.inChute ? 0.65 : 0));
    this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _lookTarget.x, 6, dt);
    this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _lookTarget.y, 6, dt);
    this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _lookTarget.z, 6, dt);

    if ((this.transitionToPreset || state.inChute) && !this.userOrbiting) {
      const offset = PRESET_OFFSETS[this.cameraPreset];
      if (state.inChute && this.cameraPreset === 'broadcast') {
        _desiredCamPos.copy(_lookTarget).add(_armDir.set(3.4, 2.35, 4.4));
      } else {
        _desiredCamPos.copy(_lookTarget).add(offset);
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, 5.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, 5.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, 5.5, dt);

      if (!state.inChute && this.camera.position.distanceTo(_desiredCamPos) < 0.03) {
        this.transitionToPreset = false;
      }
    }

    this.controls.update();
    this.updateDust(bullPos, Math.abs(bullYawRate) + Math.abs(hindLegPhase) + Math.abs(frontLegPhase), dt);
  }

  private updateDust(bullPos: THREE.Vector3, energy: number, dt: number): void {
    const safeDt = Math.min(dt, 0.05);
    this.dustEmitAccum += safeDt * Math.min(18, 4 + energy * 4.5);

    if (this.dustEmitAccum >= 1 && bullPos.y < 1.55) {
      this.dustEmitAccum -= 1;
      const p = this.dustPool[this.dustCursor];
      this.dustCursor = (this.dustCursor + 1) % this.dustPool.length;
      const angle = Math.random() * Math.PI * 2;
      const spread = 0.35 + Math.random() * 0.75;
      p.x = bullPos.x + Math.cos(angle) * spread;
      p.y = 0.08 + Math.random() * 0.12;
      p.z = bullPos.z + Math.sin(angle) * spread;
      p.vx = Math.cos(angle) * (0.6 + Math.random() * 1.1);
      p.vy = 0.45 + Math.random() * 0.65;
      p.vz = Math.sin(angle) * (0.6 + Math.random() * 1.1);
      p.age = 0;
      p.life = 0.55 + Math.random() * 0.35;
      p.scale = 0.7 + Math.random() * 0.9;
    }

    for (let i = 0; i < this.dustPool.length; i++) {
      const p = this.dustPool[i];
      if (p.age < p.life) {
        p.age += safeDt;
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        p.z += p.vz * safeDt;
        p.vx *= 0.95;
        p.vz *= 0.95;
        p.vy *= 0.96;

        const t = p.age / p.life;
        const s = p.scale * Math.sin(Math.PI * t);
        _dustDummy.position.set(p.x, p.y, p.z);
        _dustDummy.rotation.set(t * 2.0, t * 1.3, 0);
        _dustDummy.scale.setScalar(Math.max(0.001, s));
      } else {
        _dustDummy.position.set(0, -10, 0);
        _dustDummy.scale.setScalar(0.001);
      }
      _dustDummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, _dustDummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
  }

  render(): void {
    if (this.contextLost) return;
    this.renderer.render(this.scene, this.camera);
  }

  scheduleNextFrame(
    tick: () => void,
    setHandle: (type: 'raf' | 'timeout', id: number) => void,
  ): void {
    if (!this.isSoftwareGl) {
      setHandle('raf', requestAnimationFrame(tick));
      return;
    }

    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      setHandle('timeout', window.setTimeout(tick, 80));
      return;
    }

    gl.flush();
    const poll = () => {
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        setHandle('timeout', window.setTimeout(poll, 5));
      } else {
        gl.deleteSync(sync);
        setHandle('timeout', window.setTimeout(tick, 80));
      }
    };
    setHandle('timeout', window.setTimeout(poll, 5));
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);
    this.controls.dispose();
    this.arenaRig.dispose();
    this.bullRig.dispose();
    this.riderRig.dispose();
    this.dustGeo.dispose();
    this.materials.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
