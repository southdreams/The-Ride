import * as THREE from 'three';

/**
 * Rigorous 6-DOF Physical State
 * TODO UE5: Maps directly to FBodyInstance / FRigidBodyState
 */
export class RigidBodyState {
  position = new THREE.Vector3();
  linearVelocity = new THREE.Vector3();
  linearAcceleration = new THREE.Vector3();

  orientation = new THREE.Quaternion();
  angularVelocity = new THREE.Vector3(); // rad/s in world space
  angularAcceleration = new THREE.Vector3();

  mass = 80.0; // kg
  centerOfMassOffset = new THREE.Vector3(0, 0.5, 0); // Relative to pivot
  inertiaTensor = new THREE.Vector3(12.0, 15.0, 8.0); // Principal moments (Ix, Iy, Iz)

  reset(): void {
    this.position.set(0, 0, 0);
    this.linearVelocity.set(0, 0, 0);
    this.linearAcceleration.set(0, 0, 0);
    this.orientation.identity();
    this.angularVelocity.set(0, 0, 0);
    this.angularAcceleration.set(0, 0, 0);
  }
}

/**
 * Rider Biomechanical State
 * TODO UE5: Maps to URiderPhysicalAnimationComponent
 */
export class RiderState {
  body = new RigidBodyState();
  targetLean = new THREE.Vector2(0, 0); // X: roll (-1 left, +1 right), Y: pitch (-1 back, +1 forward)
  balanceStability = 1.0; // 1.0 = centered, 0.0 = completely lost
  fatigue = 0.0; // 0.0 to 1.0 (reduces muscle stiffness)
  gripIntegrity = 1.0; // 1.0 to 0.0 (drops when tension > max strength)
  isDisqualified = false;
  disqualificationReason = '';
  isBuckedOff = false;

  // Contact points
  ropeHandWorldPos = new THREE.Vector3();
  freeHandWorldPos = new THREE.Vector3();
  insideFootPos = new THREE.Vector3();
  outsideFootPos = new THREE.Vector3();

  // Danger zone status
  inDangerZone = false;
  dangerSeverity = 0.0; // 0.0 to 1.0

  reset(): void {
    this.body.reset();
    this.targetLean.set(0, 0);
    this.balanceStability = 1.0;
    this.fatigue = 0.0;
    this.gripIntegrity = 1.0;
    this.isDisqualified = false;
    this.disqualificationReason = '';
    this.isBuckedOff = false;
    this.ropeHandWorldPos.set(0, 0, 0);
    this.freeHandWorldPos.set(0, 0, 0);
    this.insideFootPos.set(0, 0, 0);
    this.outsideFootPos.set(0, 0, 0);
    this.inDangerZone = false;
    this.dangerSeverity = 0.0;
  }
}
