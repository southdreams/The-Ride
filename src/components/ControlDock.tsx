import React, { useState } from 'react';
import {
  Activity,
  Camera,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import { TuningParameters } from '../core/Config';
import { TelemetryOverlay } from '../debug/TelemetryOverlay';
import { TelemetrySnapshot } from '../engine/PhysicsLabEngine';
import { BULL_PROFILES, BullPersonality } from '../physics/BullProfiles';
import { CameraPreset } from '../render/SceneManager';

type DockTab = 'tuners' | 'telemetry' | 'controls';

interface ControlDockProps {
  telemetry: TelemetrySnapshot;
  tuning: TuningParameters;
  profileId: BullPersonality;
  cameraPreset: CameraPreset;
  debugVectorsVisible: boolean;
  calloutsVisible: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onChangeTuning: (partial: Partial<TuningParameters>) => void;
  onChangeProfile: (id: BullPersonality) => void;
  onChangeCamera: (preset: CameraPreset) => void;
  onToggleDebugVectors: () => void;
  onToggleCallouts: () => void;
  onTogglePause: () => void;
  onChangeTimeScale: (scale: number) => void;
  onTriggerRecovery: () => void;
  onTriggerFocus: () => void;
  onTriggerPocketDrop: () => void;
  onReset: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  telemetry,
  tuning,
  profileId,
  cameraPreset,
  debugVectorsVisible,
  calloutsVisible,
  collapsed,
  onToggleCollapse,
  onChangeTuning,
  onChangeProfile,
  onChangeCamera,
  onToggleDebugVectors,
  onToggleCallouts,
  onTogglePause,
  onChangeTimeScale,
  onTriggerRecovery,
  onTriggerFocus,
  onTriggerPocketDrop,
  onReset,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('tuners');

  const stabColor =
    telemetry.stabilityPct < 30
      ? 'bg-red-500'
      : telemetry.stabilityPct < 65
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  const stabLabel =
    telemetry.stabilityPct < 30
      ? 'CRITICAL'
      : telemetry.stabilityPct < 65
        ? 'UNSTABLE'
        : 'CENTERED';

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] transition-transform duration-200 ease-out pointer-events-auto ${
        collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Handle */}
      <div className="flex justify-center mb-1.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-lg bg-[#12161E]/95 border border-b-0 border-white/15 text-xs font-medium text-slate-200 hover:text-white hover:bg-[#191F2B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
              Show Controls (H)
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
              Hide Controls (H)
            </>
          )}
        </button>
      </div>

      {/* Main Dock Panel */}
      <div className="bg-[#11151D]/95 border border-white/12 rounded-xl shadow-2xl p-3.5 text-slate-100">
        {/* Top Row: Live Biomechanical Meters + Quick Transport */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pb-3 border-b border-white/10 items-center">
          {/* Stability */}
          <div className="md:col-span-3 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">360° Balance</span>
              <span className="font-mono tabular-nums text-slate-100">
                {telemetry.stabilityPct}% · {stabLabel}
              </span>
            </div>
            <div className="h-2 w-full bg-black/60 rounded-sm overflow-hidden border border-white/5">
              <div
                className={`h-full transition-all duration-75 ${stabColor}`}
                style={{ width: `${telemetry.stabilityPct}%` }}
              />
            </div>
          </div>

          {/* Rope Grip */}
          <div className="md:col-span-3 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">
                {telemetry.ropeWrapPullPct > 20 ? 'Rope Wrap Pull' : 'Rope Grip'}
              </span>
              <span className="font-mono tabular-nums text-slate-100">
                {telemetry.gripPct}% · {telemetry.tension} N
              </span>
            </div>
            <div className="h-2 w-full bg-black/60 rounded-sm overflow-hidden border border-white/5">
              <div
                className={`h-full transition-all duration-75 ${
                  telemetry.ropeWrapPullPct > 20 ? 'bg-cyan-400' : 'bg-sky-500'
                }`}
                style={{ width: `${telemetry.gripPct}%` }}
              />
            </div>
          </div>

          {/* Knee Squeeze & Core Fatigue */}
          <div className="md:col-span-3 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">
                {telemetry.kneeSqueezePct > 20 ? 'Knee Brace' : 'Core Fatigue'}
              </span>
              <span className="font-mono tabular-nums text-slate-100">
                {telemetry.kneeSqueezePct > 20
                  ? `${telemetry.kneeSqueezePct}% SQUEEZE`
                  : `${telemetry.fatiguePct}% FATIGUE`}
              </span>
            </div>
            <div className="h-2 w-full bg-black/60 rounded-sm overflow-hidden border border-white/5">
              <div
                className={`h-full transition-all duration-75 ${
                  telemetry.kneeSqueezePct > 20 ? 'bg-emerald-500' : 'bg-orange-500'
                }`}
                style={{
                  width: `${
                    telemetry.kneeSqueezePct > 20
                      ? telemetry.kneeSqueezePct
                      : telemetry.fatiguePct
                  }%`,
                }}
              />
            </div>
          </div>

          {/* Quick Transport & Action Buttons */}
          <div className="md:col-span-3 flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={onTogglePause}
              title={telemetry.paused ? 'Resume Simulation' : 'Pause Simulation'}
              className="px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 hover:bg-white/10 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {telemetry.paused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  Play
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-amber-400" />
                  Pause
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                onChangeTimeScale(telemetry.timeScale === 1 ? 0.5 : 1)
              }
              title="Toggle Slow Motion (0.5x)"
              className={`px-2.5 py-1.5 rounded-md border text-xs font-mono tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${
                telemetry.timeScale < 1
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                  : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
              }`}
            >
              {telemetry.timeScale}x
            </button>

            <button
              type="button"
              onClick={onReset}
              className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Chute Reset
            </button>
          </div>
        </div>

        {/* Navigation Tabs + Callouts Toggle + Camera Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
          <div className="flex items-center gap-1 p-1 bg-black/40 rounded-lg border border-white/5">
            <button
              type="button"
              onClick={() => setActiveTab('tuners')}
              className={`px-3 py-1 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'tuners'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Simulation Tuners
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('telemetry')}
              className={`px-3 py-1 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'telemetry'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              120Hz Telemetry
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('controls')}
              className={`px-3 py-1 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'controls'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              Xbox &amp; Keys
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleCallouts}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                calloutsVisible
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  : 'bg-black/40 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              Callouts
            </button>

            <div className="flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-slate-400" />
              <div className="flex items-center gap-1 p-1 bg-black/40 rounded-lg border border-white/5">
                {(
                  [
                    ['broadcast', 'Broadcast'],
                    ['chute', 'Chute'],
                    ['side', 'Profile'],
                    ['overhead', 'Overhead'],
                  ] as [CameraPreset, string][]
                ).map(([preset, label]) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChangeCamera(preset)}
                    className={`px-2.5 py-1 text-xs rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      cameraPreset === preset
                        ? 'bg-white/15 text-white font-medium'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Active Tab Content */}
        {activeTab === 'tuners' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-1">
            <div className="lg:col-span-1 flex flex-col justify-between">
              <label
                htmlFor="bull-profile-select"
                className="text-xs font-medium text-slate-300 mb-1"
              >
                Bull Profile
              </label>
              <select
                id="bull-profile-select"
                value={profileId}
                onChange={(e) => onChangeProfile(e.target.value as BullPersonality)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#181E29] border border-white/15 rounded-md text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                {Object.values(BULL_PROFILES).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <span
                className="text-[11px] text-slate-400 mt-1 truncate"
                title={BULL_PROFILES[profileId].tagline}
              >
                {BULL_PROFILES[profileId].tagline}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Buck Freq</span>
                <span className="font-mono tabular-nums text-amber-400">
                  {tuning.frequency.toFixed(1)} Hz
                </span>
              </div>
              <input
                type="range"
                aria-label="Bull Buck Frequency"
                min={0.5}
                max={3.5}
                step={0.1}
                value={tuning.frequency}
                onChange={(e) =>
                  onChangeTuning({ frequency: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Buck Intensity</span>
                <span className="font-mono tabular-nums text-amber-400">
                  {tuning.intensity.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                aria-label="Bull Buck Intensity"
                min={0.2}
                max={2.5}
                step={0.1}
                value={tuning.intensity}
                onChange={(e) =>
                  onChangeTuning({ intensity: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Spin Rate</span>
                <span className="font-mono tabular-nums text-amber-400">
                  {tuning.spinRate.toFixed(1)} rad/s
                </span>
              </div>
              <input
                type="range"
                aria-label="Bull Spin Rate"
                min={0}
                max={6.0}
                step={0.2}
                value={tuning.spinRate}
                onChange={(e) =>
                  onChangeTuning({ spinRate: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Muscle Torque</span>
                <span className="font-mono tabular-nums text-amber-400">
                  {tuning.muscleStiffnessBase} N·m
                </span>
              </div>
              <input
                type="range"
                aria-label="Rider Restoration Torque"
                min={100}
                max={800}
                step={10}
                value={tuning.muscleStiffnessBase}
                onChange={(e) =>
                  onChangeTuning({
                    muscleStiffnessBase: parseFloat(e.target.value),
                  })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Rope Modulus</span>
                <span className="font-mono tabular-nums text-amber-400">
                  {tuning.ropeStiffness} N/m
                </span>
              </div>
              <input
                type="range"
                aria-label="Rope Elastic Modulus"
                min={500}
                max={5000}
                step={100}
                value={tuning.ropeStiffness}
                onChange={(e) =>
                  onChangeTuning({ ropeStiffness: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>
        )}

        {activeTab === 'telemetry' && (
          <TelemetryOverlay
            telemetry={telemetry}
            debugVectorsVisible={debugVectorsVisible}
            onToggleDebugVectors={onToggleDebugVectors}
          />
        )}

        {activeTab === 'controls' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1 text-[11px]">
            <div className="space-y-1">
              <div className="font-semibold text-amber-400 text-xs">
                Sticks &amp; Triggers
              </div>
              <div className="text-slate-300 space-y-0.5">
                <div>
                  <span className="font-mono text-white">LS / WASD</span> — 360° Torso Lean
                </div>
                <div>
                  <span className="font-mono text-white">RS / J,L</span> — Free Arm Whip
                </div>
                <div>
                  <span className="font-mono text-white">LT / Q</span> — Left Spur Sweep
                </div>
                <div>
                  <span className="font-mono text-white">RT / E</span> — Right Spur Sweep
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="font-semibold text-amber-400 text-xs">
                Bumpers &amp; Face Buttons
              </div>
              <div className="text-slate-300 space-y-0.5">
                <div>
                  <span className="font-mono text-white">LB / Z</span> &amp;{' '}
                  <span className="font-mono text-white">RB / X</span> — Knees Up &amp; Squeeze
                </div>
                <div>
                  <span className="font-mono text-white">A / Enter</span> — Nod Gate / Clamp (<span className="font-mono text-white">V</span>)
                </div>
                <div>
                  <span className="font-mono text-white">B / R</span> — Recovery Snap ·{' '}
                  <span className="font-mono text-white">X / C</span> — Recenter
                </div>
                <div>
                  <span className="font-mono text-white">Y / F</span> — Focus Mode
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="font-semibold text-amber-400 text-xs">
                L3 / R3, D-Pad &amp; Menu
              </div>
              <div className="text-slate-300 space-y-0.5">
                <div>
                  <span className="font-mono text-white">L3 / Shift</span> — Pocket Hip Drop
                </div>
                <div>
                  <span className="font-mono text-white">R3 / T</span> — Camera ·{' '}
                  <span className="font-mono text-white">View / Tab</span> — Lab Overlay
                </div>
                <div>
                  <span className="font-mono text-white">D-Up / 1</span> — Pull Rope ·{' '}
                  <span className="font-mono text-white">D-Dn / 2</span> — 0.5x
                </div>
                <div>
                  <span className="font-mono text-white">D-L/R / [ ]</span> — Bull ·{' '}
                  <span className="font-mono text-white">Menu / P</span> — Pause
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-1.5">
              <div className="text-slate-400">
                {telemetry.gamepadConnected
                  ? 'Xbox Controller Active (Rumble Enabled)'
                  : 'Connect Xbox Pad or use Keyboard'}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={telemetry.pocketDropCooldown > 0}
                  onClick={onTriggerPocketDrop}
                  className="px-2.5 py-1 rounded-md bg-amber-600/85 hover:bg-amber-500 disabled:opacity-40 text-white font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  {telemetry.pocketDropCooldown > 0
                    ? `Pocket (${telemetry.pocketDropCooldown.toFixed(0)}s)`
                    : 'Pocket (L3)'}
                </button>
                <button
                  type="button"
                  disabled={telemetry.recoveryCooldown > 0}
                  onClick={onTriggerRecovery}
                  className="px-2.5 py-1 rounded-md bg-emerald-600/85 hover:bg-emerald-500 disabled:opacity-40 text-white font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  {telemetry.recoveryCooldown > 0
                    ? `Rec (${telemetry.recoveryCooldown.toFixed(0)}s)`
                    : 'Recovery (B)'}
                </button>
                <button
                  type="button"
                  disabled={telemetry.focusCooldown > 0}
                  onClick={onTriggerFocus}
                  className="px-2.5 py-1 rounded-md bg-cyan-600/85 hover:bg-cyan-500 disabled:opacity-40 text-white font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  {telemetry.focusCooldown > 0
                    ? `Focus (${telemetry.focusCooldown.toFixed(0)}s)`
                    : 'Focus (Y)'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
