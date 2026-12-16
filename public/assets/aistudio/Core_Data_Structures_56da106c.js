/**
 * Rigorous 6-DOF Physical State
 * TODO UE5: Maps directly to FBodyInstance / FRigidBodyState
 */
export class RigidBodyState {
  constructor() {
    this.position = new THREE.Vector3();
    this.linearVelocity = new THREE.Vector3();
    this.linearAcceleration = new THREE.Vector3();

    this.orientation = new THREE.Quaternion();
    this.angularVelocity = new THREE.Vector3(); // rad/s in world space
    this.angularAcceleration = new THREE.Vector3();

    this.mass = 80.0; // kg
    this.centerOfMassOffset = new THREE.Vector3(0, 0.5, 0); // Relative to pivot
    this.inertiaTensor = new THREE.Vector3(12.0, 15.0, 8.0); // Principal moments (Ix, Iy, Iz)
  }
}

/**
 * Rider Biomechanical State
 * TODO UE5: Maps to URiderPhysicalAnimationComponent
 */
export class RiderState {
  constructor() {
    this.body = new RigidBodyState();
    this.targetLean = new THREE.Vector2(0, 0); // X: roll (-1 left, +1 right), Y: pitch (-1 back, +1 forward)
    this.balanceStability = 1.0;               // 1.0 = centered, 0.0 = completely lost
    this.fatigue = 0.0;                        // 0.0 to 1.0 (reduces muscle stiffness)
    this.gripIntegrity = 1.0;                  // 1.0 to 0.0 (drops when tension > max strength)
    this.isDisqualified = false;
    this.disqualificationReason = "";
    this.isBuckedOff = false;

    // Contact points
    this.ropeHandWorldPos = new THREE.Vector3();
    this.freeHandWorldPos = new THREE.Vector3();
    this.insideFootPos = new THREE.Vector3();
    this.outsideFootPos = new THREE.Vector3();

    // Danger zone status
    this.inDangerZone = false;
    this.dangerSeverity = 0.0; // 0.0 to 1.0
  }
}
