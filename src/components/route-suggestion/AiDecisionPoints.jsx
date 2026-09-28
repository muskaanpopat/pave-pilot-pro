import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, Cpu, ArrowRight } from 'lucide-react';

export default function AiDecisionPoints() {
  return (
    <div className="glass-panel p-5 rounded-3xl border-cyan-500/20 space-y-4">
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-cyan-400 animate-spin" />
          <h3 className="text-sm font-mono font-bold uppercase text-cyan-300 tracking-wider">
            AI Decision Points & Avoided Corridor Matrix
          </h3>
        </div>
        <span className="text-xs font-mono text-cyan-400 font-semibold">
          Real-Time Pothole Telematics Comparison
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* AVOID CORRIDOR CARD */}
        <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/40 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-sm font-heading">
              <AlertTriangle className="w-4 h-4 animate-bounce text-rose-400" />
              <span>⚠️ Avoid LBS Marg / JVLR Shortcut</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
              HIGH RISK
            </span>
          </div>

          <p className="text-xs text-slate-300">
            Shortest distance, but heavy monsoonal degradation with 12 unpatched potholes.
          </p>

          <div className="space-y-1.5 text-xs text-rose-300 font-mono pt-1">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
              <span>12 Total Potholes detected</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
              <span>4 Severe Potholes (14.5cm depth)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
              <span>Active Road Repair Crew Bottleneck</span>
            </div>
          </div>
        </div>

        {/* RECOMMENDED CORRIDOR CARD */}
        <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 space-y-3 shadow-[0_0_20px_rgba(0,255,156,0.15)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm font-heading">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>✅ Recommended: Mahim ➔ BKC ➔ Sion</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              96% HEALTH
            </span>
          </div>

          <p className="text-xs text-slate-300">
            INFRASCAN priority corridor avoiding all major damage zones with minimal time trade-off.
          </p>

          <div className="space-y-1.5 text-xs text-emerald-300 font-mono pt-1">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Only 2 Minor Potholes across 8.6 km</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Zero Severe Potholes on Elevated BKC Connector</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Resurfaced Asphalt • Smooth Traffic Flow</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
