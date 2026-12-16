import * as THREE from 'three';
import { SimulationConfig } from '../core/Config';

const _desiredWorld = new THREE.Vector3();
const _desiredOffset = new THREE.Vector3();
const _ropeAttrPos = new Float32Array(6);
const _desiredAttrPos = new Float32Array(6);

/**
 * Three.js diagnostic visualizers:
 * - Cyan: Rider Desired COM Vector & Marker
 * - Yellow: Actual Rider COM Sphere
 * - Green/Red Line: Rope Tension Constraint
 * - Orange Wireframe Sphere: Free Hand Proximity Radius
 */
export class PhysicsVisualizer {
  readonly group = new THREE.Group();

  private readonly ropeLine: THREE.Line;
  private readonly ropeMat: THREE.LineBasicMaterial;
  private readonly desiredLine: THREE.Line;
  private readonly comMarker: THREE.Mesh;
  private readonly targetComMarker: THREE.Mesh;
  private readonly freeHandMarker: THREE.Mesh;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor(config: SimulationConfig) {
    // Rope Tension Line
    const ropeGeo = new THREE.BufferGeometry();
    ropeGeo.setAttribute('position', new THREE.BufferAttribute(_ropeAttrPos, 3));
    this.geometries.push(ropeGeo);

    this.ropeMat = new THREE.LineBasicMaterial({ color: 0x2ecc71 });
    this.materials.push(this.ropeMat);
    this.ropeLine = new THREE.Line(ropeGeo, this.ropeMat);
    this.ropeLine.frustumCulled = false;
    this.group.add(this.ropeLine);

    // Desired COM vector line from seat
    const desiredGeo = new THREE.BufferGeometry();
    desiredGeo.setAttribute('position', new THREE.BufferAttribute(_desiredAttrPos, 3));
    this.geometries.push(desiredGeo);

    const desiredLineMat = new THREE.LineBasicMaterial({ color: 0x22d3ee });
    this.materials.push(desiredLineMat);
    this.desiredLine = new THREE.Line(desiredGeo, desiredLineMat);
    this.desiredLine.frustumCulled = false;
    this.group.add(this.desiredLine);

    // Actual Rider COM Sphere (Yellow)
    const comGeo = new THREE.SphereGeometry(0.085, 14, 14);
    const comMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    this.geometries.push(comGeo);
    this.materials.push(comMat);
    this.comMarker = new THREE.Mesh(comGeo, comMat);
    this.group.add(this.comMarker);

    // Target Desired COM Marker (Cyan)
    const targetGeo = new THREE.SphereGeometry(0.065, 14, 14);
    const targetMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    this.geometries.push(targetGeo);
    this.materials.push(targetMat);
    this.targetComMarker = new THREE.Mesh(targetGeo, targetMat);
    this.group.add(this.targetComMarker);

    // Free Hand Proximity Sphere Indicator (Orange)
    const handGeo = new THREE.SphereGeometry(config.freeHandProximityThreshold, 12, 12);
    const handMat = new THREE.MeshBasicMaterial({ color: 0xf97316, wireframe: true });
    this.geometries.push(handGeo);
    this.materials.push(handMat);
    this.freeHandMarker = new THREE.Mesh(handGeo, handMat);
    this.group.add(this.freeHandMarker);
  }

  setVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  update(
    ropeGlovePos: THREE.Vector3,
    centerOfMass: THREE.Vector3,
    seatPosition: THREE.Vector3,
    freeHandPos: THREE.Vector3,
    desiredLean: THREE.Vector2,
    bullOrientation: THREE.Quaternion,
    tension: number,
    maxRopeTension: number,
  ): void {
    if (!this.group.visible) return;

    // Update rope line endpoints in-place (zero GC)
    const ropePos = this.ropeLine.geometry.attributes.position as THREE.BufferAttribute;
    ropePos.setXYZ(0, ropeGlovePos.x, ropeGlovePos.y, ropeGlovePos.z);
    ropePos.setXYZ(1, centerOfMass.x, centerOfMass.y, centerOfMass.z);
    ropePos.needsUpdate = true;

    this.ropeMat.color.setHex(tension > maxRopeTension * 0.7 ? 0xef4444 : 0x22c55e);

    // Update markers
    this.comMarker.position.copy(centerOfMass);
    this.freeHandMarker.position.copy(freeHandPos);

    _desiredOffset
      .set(desiredLean.x * 0.4, 0.6, desiredLean.y * 0.4)
      .applyQuaternion(bullOrientation);
    _desiredWorld.copy(seatPosition).add(_desiredOffset);
    this.targetComMarker.position.copy(_desiredWorld);

    const desiredPos = this.desiredLine.geometry.attributes.position as THREE.BufferAttribute;
    desiredPos.setXYZ(0, seatPosition.x, seatPosition.y, seatPosition.z);
    desiredPos.setXYZ(1, _desiredWorld.x, _desiredWorld.y, _desiredWorld.z);
    desiredPos.needsUpdate = true;
  }

  dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
