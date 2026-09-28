import React from 'react';
import {
  Navigation, ArrowUp, ArrowUpRight, ArrowUpLeft, GitMerge, CheckCircle2,
  Clock, Gauge, ShieldCheck, MapPin
} from 'lucide-react';

const ACTION_ICONS = {
  start: MapPin,
  straight: ArrowUp,
  right: ArrowUpRight,
  left: ArrowUpLeft,
  merge: GitMerge,
  finish: CheckCircle2
};

export default function TurnByTurn({ steps, originName, destName }) {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="glass-panel p-5 rounded-3xl border-cyan-500/20 space-y-4">
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-2">
          <Navigation className="w-5 h-5 text-cyan-400 animate-pulse" />
          <h3 className="text-sm font-mono font-bold uppercase text-cyan-300 tracking-wider">
            Turn-by-Turn Navigation Instructions • <span className="text-white">{originName} ➔ {destName}</span>
          </h3>
        </div>
        <span className="text-xs font-mono text-emerald-400 font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30">
          🟢 100% Verified Safe Corridor
        </span>
      </div>

      {/* Step-by-step Instruction List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {steps.map((stepItem) => {
          const IconComp = ACTION_ICONS[stepItem.action] || ArrowUp;
          const isFinish = stepItem.action === 'finish';
          const isStart = stepItem.action === 'start';

          return (
            <div
              key={stepItem.step}
              className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                isFinish
                  ? 'bg-emerald-950/40 border-emerald-500/40 shadow-[0_0_15px_rgba(0,255,156,0.15)]'
                  : isStart
                  ? 'bg-blue-950/40 border-blue-500/40'
                  : 'bg-slate-950/80 border-slate-800 hover:border-cyan-500/30'
              }`}
            >
              <div
                className={`p-2.5 rounded-xl text-slate-950 font-bold shrink-0 shadow-md ${
                  isFinish
                    ? 'bg-emerald-400 text-slate-950'
                    : isStart
                    ? 'bg-blue-500 text-slate-950'
                    : 'bg-cyan-400 text-slate-950'
                }`}
              >
                <IconComp className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-cyan-400 font-bold">STEP 0{stepItem.step}</span>
                  <span className="text-slate-400">{stepItem.distance}</span>
                </div>
                
                <h4 className="font-bold text-sm text-slate-100 font-sans leading-snug">
                  {stepItem.text}
                </h4>

                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
                  <span className="flex items-center gap-1 text-slate-300">
                    <Clock className="w-3 h-3 text-cyan-400" /> {stepItem.duration}
                  </span>
                  <span className="flex items-center gap-1 text-emerald-400 font-bold">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" /> {stepItem.health}% Health
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
