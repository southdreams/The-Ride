import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Award, DoorOpen, Gamepad2, ShieldAlert } from 'lucide-react';
import { BiomechanicalCallouts } from './components/BiomechanicalCallouts';
import { ControlDock } from './components/ControlDock';
import { OutcomeModal } from './components/OutcomeModal';
import { ScoreboardPanel } from './components/ScoreboardPanel';
import { DEFAULT_TUNING, TuningParameters } from './core/Config';
import { PhysicsLabEngine, TelemetrySnapshot } from './engine/PhysicsLabEngine';
import { BULL_PROFILES, BullPersonality } from './physics/BullProfiles';
import { CameraPreset } from './render/SceneManager';

const INITIAL_TELEMETRY: TelemetrySnapshot = {
  ridePhase: 'IN_CHUTE',
  tension: 0,
  bullPitchDeg: 0,
  bullRollDeg: 0,
  bullYawDeg: 0,
  bullYawRate: 0,
  riderPitchDeg: 0,
  relPitchDeg: 0,
  freeHandClearance: 0.85,
  headClearance: 0.9,
  headButtWarning: false,
  headButtImpactActive: false,
  lateralGForce: 0,
  accelForward: 0,
  accelVertical: 0,
  accelLateral: 0,
  desiredLeanX: 0,
  desiredLeanY: 0,
  timeElapsed: 0,
  qualifiedReached: false,
  bullScore: 22.0,
  riderScore: 25.0,
  totalScore: 47.0,
  postureState: 'GOOD',
  aiState: 'CALM',
  activeMove: 'BUCK',
  currentMove: 'BUCK',
  nextMove: 'DOUBLE_BUCK',
  leftSpurPct: 0,
  rightSpurPct: 0,
  leftKneePct: 0,
  rightKneePct: 0,
  kneeSqueezePct: 0,
  ropeWrapPullPct: 0,
  clampingLegs: false,
  recoveryCooldown: 0,
  focusMode: false,
  focusCooldown: 0,
  pocketDropCooldown: 0,
  lastControllerAction: '',
  stabilityPct: 100,
  gripPct: 100,
  fatiguePct: 0,
  dangerActive: false,
  dangerSeverity: 0,
  isDisqualified: false,
  isBuckedOff: false,
  dqReason: '',
  gamepadConnected: false,
  gamepadName: '',
  paused: false,
  timeScale: 1,
  callouts: {
    riderCom: { x: 48, y: 34, visible: true },
    bullCom: { x: 45, y: 50, visible: true },
    ropeHand: { x: 52, y: 42, visible: true },
    bullHead: { x: 39, y: 55, visible: true },
  },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PhysicsLabEngine | null>(null);

  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(INITIAL_TELEMETRY);
  const [tuning, setTuning] = useState<TuningParameters>(DEFAULT_TUNING);
  const [profileId, setProfileId] = useState<BullPersonality>('DustDevil');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('broadcast');
  const [debugVectorsVisible, setDebugVectorsVisible] = useState(true);
  const [calloutsVisible, setCalloutsVisible] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new PhysicsLabEngine(
      container,
      (snapshot) => setTelemetry(snapshot),
      (lost) => setContextLost(lost),
      (sync) => {
        if (sync.profileId) setProfileId(sync.profileId);
        if (sync.cameraPreset) setCameraPreset(sync.cameraPreset);
        if (sync.toggleLabOverlay) {
          setCalloutsVisible((prev) => !prev);
          setDebugVectorsVisible((prev) => {
            const next = !prev;
            engineRef.current?.setDebugVectorsVisible(next);
            return next;
          });
        }
      },
    );
    engineRef.current = engine;
    engine.start();

    const onKeyShortcut = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      }
      if (e.code === 'Tab') {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKeyShortcut);

    return () => {
      window.removeEventListener('keydown', onKeyShortcut);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleChangeTuning = (partial: Partial<TuningParameters>) => {
    setTuning((prev) => {
      const next = { ...prev, ...partial };
      engineRef.current?.updateTuning(partial);
      return next;
    });
  };

  const handleChangeProfile = (id: BullPersonality) => {
    setProfileId(id);
    engineRef.current?.setProfile(id);
  };

  const handleChangeCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    engineRef.current?.setCameraPreset(preset);
  };

  const handleToggleDebugVectors = () => {
    setDebugVectorsVisible((prev) => {
      const next = !prev;
      engineRef.current?.setDebugVectorsVisible(next);
      return next;
    });
  };

  const handleTogglePause = () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setPaused(!engine.timeStep.paused);
  };

  const handleChangeTimeScale = (scale: number) => {
    engineRef.current?.setTimeScale(scale);
  };

  const handleReset = () => {
    engineRef.current?.reset(true);
  };

  const handleNodForGate = () => {
    engineRef.current?.nodForGate();
  };

  const vecX = 28 + telemetry.desiredLeanX * 16;
  const vecY = 28 - telemetry.desiredLeanY * 16;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#080B10]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {/* WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B10]/95 text-center p-6">
          <div className="max-w-sm space-y-2">
            <h2 className="text-lg font-semibold text-white">
              3D Viewport Suspended
            </h2>
            <p className="text-sm text-slate-400">
              WebGL rendering context was interrupted. Waiting for GPU recovery.
            </p>
          </div>
        </div>
      )}

      {/* 3D-Projected Biomechanical Callout Tags */}
      <BiomechanicalCallouts
        telemetry={telemetry}
        visible={calloutsVisible && telemetry.ridePhase !== 'IN_CHUTE'}
      />

      {/* Top-Left Western Broadcast Title + Live 360° Balance Vector Dial */}
      <header className="fixed top-4 left-4 z-20 pointer-events-none flex flex-col gap-2">
        <div className="bg-[#0E131B]/90 border border-white/14 rounded-xl px-4 py-3 pointer-events-auto flex items-center gap-4 shadow-2xl">
          <div>
            <h1
              className="text-2xl sm:text-3xl tracking-wider text-[#EFE7D6] leading-none"
              style={{ fontFamily: 'var(--font-western)' }}
            >
              RODEO
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="h-px w-4 bg-amber-400/70" />
              <span
                className="text-sm font-bold tracking-[0.2em] text-amber-200 leading-none"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                THE RIDE
              </span>
              <span className="h-px w-4 bg-amber-400/70" />
            </div>
            <div className="text-[10px] font-semibold tracking-[0.12em] text-slate-300 mt-1">
              REAL MECHANICS. REAL SKILL. REAL RODEO.
            </div>
            <div className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1.5">
              <span className="text-slate-200 font-medium">
                {BULL_PROFILES[profileId].name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-400 font-semibold">
                {telemetry.ridePhase === 'IN_CHUTE'
                  ? 'IN CHUTE'
                  : telemetry.ridePhase === 'GATE_RELEASE'
                    ? 'GATE OUT!'
                    : telemetry.aiState}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-300">
                {telemetry.ridePhase === 'IN_CHUTE' ? 'READY' : telemetry.currentMove}
              </span>
            </div>
          </div>

          <div className="h-14 w-px bg-white/10" />

          {/* Live 360° Balance Vector Reticle */}
          <div className="flex flex-col items-center gap-0.5 shrink-0">
            <svg width="56" height="56" viewBox="0 0 56 56" aria-label="360 Balance Vector">
              <circle
                cx="28"
                cy="28"
                r="22"
                fill="#070B12"
                stroke="#38BDF8"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <circle
                cx="28"
                cy="28"
                r="11"
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.2"
                strokeWidth="1"
              />
              <line x1="28" y1="4" x2="28" y2="52" stroke="#38BDF8" strokeOpacity="0.25" strokeWidth="1" />
              <line x1="4" y1="28" x2="52" y2="28" stroke="#38BDF8" strokeOpacity="0.25" strokeWidth="1" />
              <line
                x1="28"
                y1="28"
                x2={vecX}
                y2={vecY}
                stroke={telemetry.dangerActive ? '#F87171' : '#38BDF8'}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle
                cx={vecX}
                cy={vecY}
                r="3.5"
                fill={telemetry.dangerActive ? '#EF4444' : '#38BDF8'}
              />
            </svg>
            <span className="text-[9px] font-semibold tracking-wider text-sky-300">
              360° VECTOR
            </span>
          </div>
        </div>

        {/* Gamepad Connected / Last Action Feedback Badge */}
        {(telemetry.gamepadConnected || telemetry.lastControllerAction) && (
          <div className="bg-[#0E131B]/90 border border-white/12 rounded-lg px-3 py-1 text-[11px] text-slate-200 inline-flex items-center gap-2 w-fit">
            <Gamepad2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="font-medium">
              {telemetry.lastControllerAction || 'Xbox Controller Connected'}
            </span>
          </div>
        )}

        {/* 8-Second Qualified Ride Badge */}
        {telemetry.qualifiedReached && !telemetry.isDisqualified && !telemetry.isBuckedOff && (
          <div className="bg-emerald-950/92 border border-emerald-500/45 rounded-lg px-3 py-1.5 text-xs text-emerald-200 inline-flex items-center gap-2 w-fit shadow-lg">
            <Award className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-medium">
              8.00s Qualified Ride Complete — Endurance Scoring
            </span>
          </div>
        )}
      </header>

      {/* Top-Right Scoreboard & 4-Stage Posture Indicator */}
      <ScoreboardPanel telemetry={telemetry} />

      {/* Top-Center Chute Gate Launch Prompt / Danger Zone / Head-Butt Alert Stack */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center gap-2">
        {telemetry.ridePhase === 'IN_CHUTE' && (
          <div className="bg-[#121722]/95 border border-amber-400/60 rounded-xl px-5 py-3 shadow-2xl flex items-center gap-4 pointer-events-auto">
            <div>
              <div
                className="text-lg font-bold tracking-wider text-amber-200 leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                SETTLED IN THE CHUTE
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                Set your pocket lean (LS / WASD), tighten grip (D-Up / 1), and nod to crack the gate
              </div>
            </div>
            <button
              type="button"
              onClick={handleNodForGate}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-lg"
            >
              <DoorOpen className="w-4 h-4" />
              Nod for Gate (A / Enter)
            </button>
          </div>
        )}

        {telemetry.dangerActive && telemetry.ridePhase !== 'IN_CHUTE' && (
          <div className="bg-red-900/95 border border-red-400/70 rounded-xl px-5 py-2.5 shadow-2xl flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <div
                className="text-base font-bold tracking-wide text-white leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                LEAN-BACK DANGER ZONE
              </div>
              <div className="text-xs text-red-100">
                Countering buck-drop backward multiplies centrifugal whip force
              </div>
            </div>
          </div>
        )}

        {(telemetry.headButtWarning || telemetry.headButtImpactActive) && (
          <div className="bg-amber-900/95 border border-amber-400/80 rounded-xl px-5 py-2.5 shadow-2xl flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-200 shrink-0" />
            <div>
              <div
                className="text-base font-bold tracking-wide text-white leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {telemetry.headButtImpactActive
                  ? 'HEAD-BUTT IMPACT!'
                  : 'HEAD-BUTT RISK — BRING KNEES UP'}
              </div>
              <div className="text-xs text-amber-100">
                Hold LB + RB (or Space) to raise knees and brace away from the bull
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Unified Collapsible Bottom Control Dock */}
      <ControlDock
        telemetry={telemetry}
        tuning={tuning}
        profileId={profileId}
        cameraPreset={cameraPreset}
        debugVectorsVisible={debugVectorsVisible}
        calloutsVisible={calloutsVisible}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        onChangeTuning={handleChangeTuning}
        onChangeProfile={handleChangeProfile}
        onChangeCamera={handleChangeCamera}
        onToggleDebugVectors={handleToggleDebugVectors}
        onToggleCallouts={() => setCalloutsVisible((prev) => !prev)}
        onTogglePause={handleTogglePause}
        onChangeTimeScale={handleChangeTimeScale}
        onTriggerRecovery={() => engineRef.current?.controls.triggerRecovery()}
        onTriggerFocus={() => engineRef.current?.controls.triggerFocus()}
        onTriggerPocketDrop={() => engineRef.current?.controls.triggerPocketDrop()}
        onReset={handleReset}
      />

      {/* Disqualification / Buck-Off Outcome Modal */}
      <OutcomeModal telemetry={telemetry} onReset={handleReset} />
    </div>
  );
}
