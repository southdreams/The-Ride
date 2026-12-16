import React from 'react';
import { TelemetrySnapshot } from '../engine/PhysicsLabEngine';

interface TelemetryOverlayProps {
  telemetry: TelemetrySnapshot;
  debugVectorsVisible: boolean;
  onToggleDebugVectors: () => void;
}

export const TelemetryOverlay: React.FC<TelemetryOverlayProps> = ({
  telemetry,
  debugVectorsVisible,
  onToggleDebugVectors,
}) => {
  const rows: { label: string; value: string; tone?: string }[] = [
    {
      label: 'Rope Tension',
      value: `${telemetry.tension} N`,
      tone: telemetry.tension > 2240 ? 'text-red-400' : 'text-slate-100',
    },
    { label: 'Bull Pitch', value: `${telemetry.bullPitchDeg.toFixed(1)}°` },
    { label: 'Bull Roll', value: `${telemetry.bullRollDeg.toFixed(1)}°` },
    { label: 'Bull Yaw', value: `${telemetry.bullYawDeg.toFixed(0)}°` },
    { label: 'Bull Yaw Speed', value: `${telemetry.bullYawRate.toFixed(2)} rad/s` },
    { label: 'Fwd / Vert Accel', value: `${telemetry.accelForward.toFixed(1)} / ${telemetry.accelVertical.toFixed(1)} m/s²` },
    { label: 'Lateral Accel', value: `${telemetry.accelLateral.toFixed(1)} m/s²` },
    { label: 'Rider Pitch', value: `${telemetry.riderPitchDeg.toFixed(1)}°` },
    { label: 'Relative Pitch', value: `${telemetry.relPitchDeg.toFixed(1)}°` },
    {
      label: 'Free Hand Clear',
      value: `${telemetry.freeHandClearance.toFixed(2)} m`,
      tone: telemetry.freeHandClearance < 0.9 ? 'text-amber-400' : 'text-slate-100',
    },
    {
      label: 'Head Clear',
      value: `${telemetry.headClearance.toFixed(2)} m`,
      tone: telemetry.headButtWarning ? 'text-red-400' : 'text-slate-100',
    },
    { label: 'G-Force (Lat)', value: `${telemetry.lateralGForce.toFixed(2)} G` },
    { label: 'Bull AI State', value: telemetry.aiState, tone: 'text-amber-400' },
    { label: 'Current Move', value: telemetry.currentMove },
    { label: 'Next Move', value: telemetry.nextMove },
    { label: 'Left Spur (LT)', value: `${telemetry.leftSpurPct}%` },
    { label: 'Right Spur (RT)', value: `${telemetry.rightSpurPct}%` },
    {
      label: 'Knees LB / RB',
      value: `${telemetry.leftKneePct}% / ${telemetry.rightKneePct}%`,
      tone: telemetry.kneeSqueezePct > 40 ? 'text-emerald-400' : 'text-slate-100',
    },
    {
      label: 'Recovery CD',
      value:
        telemetry.recoveryCooldown > 0
          ? `${telemetry.recoveryCooldown.toFixed(1)} s`
          : 'READY',
      tone: telemetry.recoveryCooldown > 0 ? 'text-slate-400' : 'text-emerald-400',
    },
    {
      label: 'Focus Mode',
      value: telemetry.focusMode ? 'ACTIVE' : 'OFF',
      tone: telemetry.focusMode ? 'text-cyan-400' : 'text-slate-300',
    },
    {
      label: 'Focus CD',
      value:
        telemetry.focusCooldown > 0
          ? `${telemetry.focusCooldown.toFixed(1)} s`
          : 'READY',
      tone: telemetry.focusCooldown > 0 ? 'text-slate-400' : 'text-emerald-400',
    },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-x-4 gap-y-1.5 text-xs">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-2 border-b border-white/5 pb-1"
          >
            <span className="text-slate-400 truncate">{row.label}</span>
            <span
              className={`font-mono font-medium tabular-nums whitespace-nowrap ${
                row.tone ?? 'text-slate-100'
              }`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-white/10 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-cyan-400 inline-block" />
            Desired COM Vector
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-yellow-400 inline-block" />
            Actual Rider COM
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-400 inline-block" />
            Rope Constraint (Green/Red)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-orange-400 inline-block" />
            Free Hand Proximity Sphere
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleDebugVectors}
          className="px-3 py-1.5 text-xs font-medium rounded-md border border-white/15 bg-white/5 text-slate-100 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {debugVectorsVisible ? 'Hide 3D Vectors' : 'Show 3D Vectors'}
        </button>
      </div>
    </div>
  );
};
