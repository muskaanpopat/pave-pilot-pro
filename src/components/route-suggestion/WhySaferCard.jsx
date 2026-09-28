import React from 'react';
import { Sparkles, CheckCircle2, ShieldCheck, Clock, Navigation, AlertCircle } from 'lucide-react';

export default function WhySaferCard({ activeRoute }) {
  if (!activeRoute) return null;

  return (
    <div className="glass-panel p-4 rounded-2xl border-cyan-400/40 shadow-[0_0_20px_rgba(0,212,255,0.15)] space-y-3 bg-cyan-950/30">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400 animate-spin" />
          <h4 className="text-xs font-mono font-extrabold uppercase text-cyan-300 tracking-wider">
            INFRASCAN AI Decision Engine
          </h4>
        </div>
        <span className="text-[10px] font-mono text-emerald-400 font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30">
          96/100 Safety Score
        </span>
      </div>

      {/* Recommended Route Title */}
      <div>
        <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Recommended Path</span>
        <div className="text-xs font-bold text-white font-sans flex items-center gap-1.5 flex-wrap">
          <span className="text-cyan-300">Dadar West</span>
          <span className="text-slate-500">➔</span>
          <span className="text-cyan-300">Mahim Causeway</span>
          <span className="text-slate-500">➔</span>
          <span className="text-cyan-300">BKC Connector</span>
          <span className="text-slate-500">➔</span>
          <span className="text-emerald-400 font-extrabold">Sion Circle</span>
        </div>
      </div>

      {/* Why This Route Is Safer Checklist */}
      <div className="space-y-1.5 pt-1">
        <span className="text-[10px] font-mono uppercase text-slate-400 font-semibold block">
          Why INFRASCAN Selected This Route:
        </span>
        <div className="grid grid-cols-1 gap-1 text-[11px] font-sans text-slate-200">
          <div className="flex items-center gap-1.5 text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>82% fewer potholes than shortcut routes</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Road surface repaired & resurfaced 3 weeks ago</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Lower traffic congestion & smooth arterial flow</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Zero waterlogging alerts reported during monsoon</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Optimal road friction coefficient for wet conditions</span>
          </div>
        </div>
      </div>

      {/* Trade-off Metrics Summary */}
      <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-800">
        <div className="p-1.5 bg-slate-900/80 rounded-xl border border-slate-800">
          <span className="text-[9px] font-mono text-slate-400 block uppercase">Extra Distance</span>
          <span className="text-xs font-bold text-amber-300 font-mono">+0.8 km</span>
        </div>
        <div className="p-1.5 bg-slate-900/80 rounded-xl border border-slate-800">
          <span className="text-[9px] font-mono text-slate-400 block uppercase">Extra Time</span>
          <span className="text-xs font-bold text-cyan-300 font-mono">+2 min</span>
        </div>
        <div className="p-1.5 bg-slate-900/80 rounded-xl border border-slate-800">
          <span className="text-[9px] font-mono text-slate-400 block uppercase">Road Health</span>
          <span className="text-xs font-extrabold text-emerald-400 font-mono">96 / 100</span>
        </div>
      </div>
    </div>
  );
}
