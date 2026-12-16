import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { TelemetrySnapshot } from '../engine/PhysicsLabEngine';

interface OutcomeModalProps {
  telemetry: TelemetrySnapshot;
  onReset: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  telemetry,
  onReset,
}) => {
  if (!telemetry.isDisqualified && !telemetry.isBuckedOff) {
    return null;
  }

  const header = telemetry.isDisqualified ? 'DISQUALIFIED' : 'BUCKED OFF';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-red-950/55 pointer-events-auto">
      <div className="bg-[#12161E] border border-red-500/40 rounded-xl p-7 max-w-md w-[90vw] text-center shadow-2xl space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <div className="space-y-1">
          <h2
            className="text-4xl font-bold tracking-wide text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {header}
          </h2>
          <p className="text-sm font-medium text-amber-300">
            {telemetry.dqReason}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-lg bg-black/40 border border-white/10 text-xs">
          <div>
            <div className="text-red-300 text-[10px] font-semibold">BULL</div>
            <div className="font-mono font-bold text-white tabular-nums text-base">
              {telemetry.bullScore.toFixed(1)}
              <span className="text-[10px] text-slate-400 font-normal">/50</span>
            </div>
          </div>
          <div>
            <div className="text-sky-300 text-[10px] font-semibold">RIDER</div>
            <div className="font-mono font-bold text-white tabular-nums text-base">
              {telemetry.riderScore.toFixed(1)}
              <span className="text-[10px] text-slate-400 font-normal">/50</span>
            </div>
          </div>
          <div>
            <div className="text-amber-300 text-[10px] font-semibold">TOTAL</div>
            <div className="font-mono font-bold text-amber-300 tabular-nums text-base">
              {telemetry.totalScore.toFixed(1)}
              <span className="text-[10px] text-slate-400 font-normal">/100</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-6 py-2 border-y border-white/10 text-xs text-slate-300">
          <div>
            Ride Duration:{' '}
            <span className="font-mono font-semibold text-white tabular-nums">
              {telemetry.timeElapsed.toFixed(2)} s
            </span>
          </div>
          <div>
            Peak AI State:{' '}
            <span className="font-mono font-semibold text-amber-400">
              {telemetry.aiState}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Try Again
        </button>
      </div>
    </div>
  );
};
