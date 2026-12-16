import React from 'react';
import { Award, Shield, Star, UserCheck } from 'lucide-react';
import { TelemetrySnapshot } from '../engine/PhysicsLabEngine';
import { RiderPostureState } from '../physics/ScoringSystem';

interface ScoreboardPanelProps {
  telemetry: TelemetrySnapshot;
}

const POSTURE_STAGES: {
  id: RiderPostureState;
  label: string;
  sub: string;
  activeClass: string;
}[] = [
  {
    id: 'GOOD',
    label: 'GOOD',
    sub: 'Stable',
    activeClass: 'bg-emerald-500/20 border-emerald-400 text-emerald-300',
  },
  {
    id: 'STRETCHED',
    label: 'STRETCHED',
    sub: 'High Risk',
    activeClass: 'bg-amber-500/20 border-amber-400 text-amber-300',
  },
  {
    id: 'OFF_BALANCE',
    label: 'OFF BALANCE',
    sub: 'Recovering',
    activeClass: 'bg-orange-500/20 border-orange-400 text-orange-300',
  },
  {
    id: 'FALLING',
    label: 'FALLING',
    sub: 'End Ride',
    activeClass: 'bg-red-500/20 border-red-400 text-red-300',
  },
];

export const ScoreboardPanel: React.FC<ScoreboardPanelProps> = ({
  telemetry,
}) => {
  const rideProgressPct = Math.min(100, (telemetry.timeElapsed / 8.0) * 100);
  const bullBarPct = Math.min(100, (telemetry.bullScore / 50) * 100);
  const riderBarPct = Math.min(100, (telemetry.riderScore / 50) * 100);
  const totalBarPct = Math.min(100, telemetry.totalScore);

  return (
    <aside className="fixed top-4 right-4 z-20 pointer-events-none flex flex-col gap-2 w-[min(320px,calc(100vw-2rem))]">
      {/* THE RIDE 50/50 Scoreboard */}
      <div className="bg-[#0E131B]/92 border border-white/15 rounded-xl p-3 shadow-2xl pointer-events-auto space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span
              className="text-sm font-bold tracking-wider text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              THE RIDE
            </span>
            {telemetry.qualifiedReached && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                <Award className="w-3 h-3" />
                QUALIFIED
              </span>
            )}
          </div>
          <span className="font-mono font-bold tabular-nums text-sm text-white">
            {telemetry.timeElapsed.toFixed(1)}s
            <span className="text-xs text-slate-400 font-normal"> / 8.0s</span>
          </span>
        </div>

        {/* 8-Second Progress Bar */}
        <div className="h-1.5 w-full bg-black/70 rounded-full overflow-hidden border border-white/5">
          <div
            className={`h-full transition-all duration-75 ${
              telemetry.qualifiedReached ? 'bg-emerald-400' : 'bg-emerald-500'
            }`}
            style={{ width: `${rideProgressPct}%` }}
          />
        </div>

        {/* Bull Score / 50 */}
        <div className="space-y-1 pt-0.5 border-t border-white/10">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-red-300">
              <Shield className="w-3.5 h-3.5 text-red-400" />
              BULL SCORE
            </span>
            <span className="font-mono font-bold tabular-nums text-white">
              {telemetry.bullScore.toFixed(1)}
              <span className="text-slate-400 font-normal text-[11px]"> / 50</span>
            </span>
          </div>
          <div className="h-1.5 w-full bg-black/70 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-red-600 to-orange-400 transition-all duration-100"
              style={{ width: `${bullBarPct}%` }}
            />
          </div>
        </div>

        {/* Rider Score / 50 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
              <UserCheck className="w-3.5 h-3.5 text-sky-400" />
              RIDER SCORE
            </span>
            <span className="font-mono font-bold tabular-nums text-white">
              {telemetry.riderScore.toFixed(1)}
              <span className="text-slate-400 font-normal text-[11px]"> / 50</span>
            </span>
          </div>
          <div className="h-1.5 w-full bg-black/70 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-600 to-cyan-400 transition-all duration-100"
              style={{ width: `${riderBarPct}%` }}
            />
          </div>
        </div>

        {/* Total Score / 100 */}
        <div className="pt-1 border-t border-white/10 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
              <Star className="w-3.5 h-3.5 text-amber-400" />
              TOTAL SCORE
            </span>
            <span className="font-mono font-bold tabular-nums text-base text-white">
              {telemetry.totalScore.toFixed(1)}
              <span className="text-slate-400 font-normal text-xs"> / 100</span>
            </span>
          </div>
          <div className="h-1.5 w-full bg-black/70 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-100"
              style={{ width: `${totalBarPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* RIDER POSITION & RECOVERY 4-Stage Strip */}
      <div className="bg-[#0E131B]/92 border border-white/15 rounded-xl p-2.5 shadow-xl pointer-events-auto">
        <div
          className="text-[11px] font-bold tracking-wider text-slate-300 mb-1.5"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          RIDER POSITION &amp; RECOVERY
        </div>
        <div className="grid grid-cols-4 gap-1">
          {POSTURE_STAGES.map((stage) => {
            const active = telemetry.postureState === stage.id;
            return (
              <div
                key={stage.id}
                className={`rounded-md border px-1 py-1.5 text-center transition-colors ${
                  active
                    ? stage.activeClass
                    : 'bg-black/35 border-white/5 text-slate-500'
                }`}
              >
                <div
                  className="text-[10px] font-bold leading-tight tracking-wide truncate"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {stage.label}
                </div>
                <div className="text-[9px] opacity-80 leading-tight mt-0.5 truncate">
                  {stage.sub}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
