import React from 'react';
import { Activity, Sparkles, ShieldCheck, Gauge, Clock, CloudSun, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function RouteSummaryCard({ activeRoute }) {
  if (!activeRoute) return null;

  return (
    <div className="glass-panel p-5 rounded-3xl border-cyan-500/30 space-y-4 shadow-2xl">
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-white font-heading tracking-wide">
              {activeRoute.name} Summary
            </h3>
            <span className="text-[10px] font-mono text-cyan-400 uppercase font-semibold">
              INFRASCAN Optimal Safety Corridor
            </span>
          </div>
        </div>

        <span className="px-3 py-1 text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full">
          {activeRoute.confidence} Prediction Confidence
        </span>
      </div>

      {/* Primary Metrics Grid (Exact fields requested by user) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-center">
        <div className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 font-mono block">Distance</span>
          <span className="text-base font-extrabold text-slate-100 font-mono">{activeRoute.distance}</span>
        </div>

        <div className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 font-mono block">ETA</span>
          <span className="text-base font-extrabold text-cyan-300 font-mono">{activeRoute.eta}</span>
        </div>

        <div className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 font-mono block">Avg Speed</span>
          <span className="text-base font-extrabold text-slate-100 font-mono">{activeRoute.avgSpeed}</span>
        </div>

        <div className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 font-mono block">Road Health</span>
          <span className="text-base font-extrabold text-emerald-400 font-mono">{activeRoute.healthScore}%</span>
        </div>

        <div className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 font-mono block">Potholes Avoided</span>
          <span className="text-base font-extrabold text-emerald-400 font-mono">+{activeRoute.potholesAvoided}</span>
        </div>

        <div className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 font-mono block">Traffic</span>
          <span className="text-xs font-bold text-cyan-300 mt-1 block truncate">{activeRoute.traffic}</span>
        </div>

        <div className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 font-mono block">Weather</span>
          <span className="text-xs font-bold text-slate-200 mt-1 block truncate">{activeRoute.weather}</span>
        </div>

        <div className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800">
          <span className="text-[10px] text-slate-400 font-mono block">AI Score</span>
          <span className="text-base font-extrabold text-purple-400 font-mono">{activeRoute.confidence}</span>
        </div>
      </div>

      {/* Glowing AI Explanation Card */}
      <div className="p-4 rounded-2xl bg-cyan-950/40 border border-cyan-400/50 shadow-[0_0_20px_rgba(0,212,255,0.15)] flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-cyan-400 animate-spin shrink-0 mt-0.5" />
        <div>
          <span className="text-xs font-bold font-mono text-cyan-300 uppercase tracking-wider block mb-1">
            AI Explanation Insight
          </span>
          <p className="text-xs text-slate-200 leading-relaxed font-sans italic">
            "{activeRoute.explanation}"
          </p>
        </div>
      </div>
    </div>
  );
}
