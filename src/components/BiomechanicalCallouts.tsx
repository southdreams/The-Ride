import React from 'react';
import { TelemetrySnapshot } from '../engine/PhysicsLabEngine';
import { MathUtils } from '../core/MathUtils';

interface BiomechanicalCalloutsProps {
  telemetry: TelemetrySnapshot;
  visible: boolean;
}

interface AnchorPos {
  ax: number;
  ay: number;
  cx: number;
  cy: number;
  alignRight?: boolean;
}

function clampAnchor(
  rawX: number,
  rawY: number,
  offsetX: number,
  offsetY: number,
): AnchorPos {
  const ax = MathUtils.clamp(rawX, 18, 82);
  const ay = MathUtils.clamp(rawY, 18, 70);
  const cx = MathUtils.clamp(ax + offsetX, 16, 74);
  const cy = MathUtils.clamp(ay + offsetY, 18, 66);
  return { ax, ay, cx, cy, alignRight: offsetX < 0 };
}

export const BiomechanicalCallouts: React.FC<BiomechanicalCalloutsProps> = ({
  telemetry,
  visible,
}) => {
  if (!visible) return null;

  const { riderCom, bullCom, ropeHand, bullHead } = telemetry.callouts;

  const riderPos = clampAnchor(
    riderCom.visible ? riderCom.x : 48,
    riderCom.visible ? riderCom.y : 34,
    -15,
    -12,
  );
  const ropePos = clampAnchor(
    ropeHand.visible ? ropeHand.x : 53,
    ropeHand.visible ? ropeHand.y : 42,
    13,
    -7,
  );
  const bullOriPos = clampAnchor(
    bullCom.visible ? bullCom.x : 44,
    bullCom.visible ? bullCom.y : 49,
    -19,
    -6,
  );
  const bullAccPos = clampAnchor(
    bullHead.visible ? bullHead.x : 38,
    bullHead.visible ? bullHead.y : 54,
    -17,
    11,
  );

  return (
    <div className="fixed inset-0 z-10 pointer-events-none hidden md:block">
      {/* SVG Leader Lines & Anchor Nodes */}
      <svg
        className="w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {/* Rider COM Leader */}
        <polyline
          points={`${riderPos.ax},${riderPos.ay} ${riderPos.ax - 4},${riderPos.cy + 2} ${riderPos.cx + 5},${riderPos.cy + 2}`}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="0.16"
          strokeOpacity="0.85"
        />
        <circle
          cx={riderPos.ax}
          cy={riderPos.ay}
          r="0.55"
          fill="#38BDF8"
          fillOpacity="0.95"
        />
        <circle
          cx={riderPos.ax}
          cy={riderPos.ay}
          r="1.1"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="0.14"
          strokeOpacity="0.6"
        />

        {/* Rope Hand Leader */}
        <polyline
          points={`${ropePos.ax},${ropePos.ay} ${ropePos.ax + 3.5},${ropePos.cy + 2} ${ropePos.cx},${ropePos.cy + 2}`}
          fill="none"
          stroke="#A855F7"
          strokeWidth="0.16"
          strokeOpacity="0.85"
        />
        <circle
          cx={ropePos.ax}
          cy={ropePos.ay}
          r="0.55"
          fill="#A855F7"
          fillOpacity="0.95"
        />

        {/* Bull Pitch/Roll/Yaw Leader */}
        <polyline
          points={`${bullOriPos.ax},${bullOriPos.ay} ${bullOriPos.ax - 3.5},${bullOriPos.cy + 2} ${bullOriPos.cx + 6},${bullOriPos.cy + 2}`}
          fill="none"
          stroke="#3B82F6"
          strokeWidth="0.16"
          strokeOpacity="0.85"
        />
        <circle
          cx={bullOriPos.ax}
          cy={bullOriPos.ay}
          r="0.55"
          fill="#EF4444"
          fillOpacity="0.95"
        />

        {/* Bull Acceleration Leader */}
        <polyline
          points={`${bullAccPos.ax},${bullAccPos.ay} ${bullAccPos.ax - 3.5},${bullAccPos.cy + 2} ${bullAccPos.cx + 6},${bullAccPos.cy + 2}`}
          fill="none"
          stroke="#FB923C"
          strokeWidth="0.16"
          strokeOpacity="0.85"
        />
        <circle
          cx={bullAccPos.ax}
          cy={bullAccPos.ay}
          r="0.55"
          fill="#FB923C"
          fillOpacity="0.95"
        />
      </svg>

      {/* Callout Card: Rider Center of Mass */}
      <div
        className="absolute bg-[#0C1119]/88 border border-sky-400/50 rounded-md px-2.5 py-1.5 text-[11px] shadow-lg min-w-[168px]"
        style={{
          left: `${riderPos.cx}%`,
          top: `${riderPos.cy}%`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="font-bold tracking-wider text-sky-300 text-[10px] border-b border-sky-400/25 pb-0.5 mb-1"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          RIDER CENTER OF MASS
        </div>
        <div className="space-y-0.5 text-slate-200 font-mono tabular-nums">
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Stability</span>
            <span>{telemetry.stabilityPct}%</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Body Angle</span>
            <span>{telemetry.riderPitchDeg.toFixed(1)}°</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Head Clear</span>
            <span
              className={
                telemetry.headButtWarning ? 'text-amber-400 font-semibold' : ''
              }
            >
              {telemetry.headClearance.toFixed(2)} m
            </span>
          </div>
        </div>
      </div>

      {/* Callout Card: Rope Hand */}
      <div
        className="absolute bg-[#0C1119]/88 border border-purple-400/50 rounded-md px-2.5 py-1.5 text-[11px] shadow-lg min-w-[144px]"
        style={{
          left: `${ropePos.cx}%`,
          top: `${ropePos.cy}%`,
          transform: 'translate(-20%, -50%)',
        }}
      >
        <div
          className="font-bold tracking-wider text-purple-300 text-[10px] border-b border-purple-400/25 pb-0.5 mb-1"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          ROPE HAND
        </div>
        <div className="space-y-0.5 text-slate-200 font-mono tabular-nums">
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Tension</span>
            <span className={telemetry.tension > 2240 ? 'text-red-400' : ''}>
              {telemetry.tension} N
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Grip</span>
            <span>{telemetry.gripPct}%</span>
          </div>
        </div>
      </div>

      {/* Callout Card: Bull Pitch / Roll / Yaw */}
      <div
        className="absolute bg-[#0C1119]/88 border border-blue-400/45 rounded-md px-2.5 py-1.5 text-[11px] shadow-lg min-w-[148px]"
        style={{
          left: `${bullOriPos.cx}%`,
          top: `${bullOriPos.cy}%`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="font-bold tracking-wider text-blue-300 text-[10px] border-b border-blue-400/25 pb-0.5 mb-1"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          BULL PITCH / ROLL / YAW
        </div>
        <div className="space-y-0.5 text-slate-200 font-mono tabular-nums">
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Pitch</span>
            <span>{telemetry.bullPitchDeg.toFixed(1)}°</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Roll</span>
            <span>{telemetry.bullRollDeg.toFixed(1)}°</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Yaw</span>
            <span>{telemetry.bullYawDeg.toFixed(0)}°</span>
          </div>
        </div>
      </div>

      {/* Callout Card: Bull Acceleration */}
      <div
        className="absolute bg-[#0C1119]/88 border border-orange-400/45 rounded-md px-2.5 py-1.5 text-[11px] shadow-lg min-w-[158px]"
        style={{
          left: `${bullAccPos.cx}%`,
          top: `${bullAccPos.cy}%`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className="font-bold tracking-wider text-orange-300 text-[10px] border-b border-orange-400/25 pb-0.5 mb-1"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          BULL ACCELERATION
        </div>
        <div className="space-y-0.5 text-slate-200 font-mono tabular-nums">
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Forward</span>
            <span>{telemetry.accelForward.toFixed(1)} m/s²</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Vertical</span>
            <span>{telemetry.accelVertical.toFixed(1)} m/s²</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-400 font-sans">Lateral</span>
            <span>{telemetry.accelLateral.toFixed(1)} m/s²</span>
          </div>
        </div>
      </div>
    </div>
  );
};
