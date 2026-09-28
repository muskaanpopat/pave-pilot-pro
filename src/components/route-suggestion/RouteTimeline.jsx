import React from 'react';
import { Navigation, Gauge, ShieldCheck, AlertTriangle, Clock } from 'lucide-react';

export default function RouteTimeline({ segments, selectedRouteName }) {
  if (!segments || segments.length === 0) return null;

  return (
    <div className="glass-panel p-5 rounded-3xl border-cyan-500/20 space-y-4">
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-2">
          <Navigation className="w-5 h-5 text-cyan-400" />
          <h3 className="text-sm font-mono font-bold uppercase text-cyan-300 tracking-wider">
            Route Segment Health Timeline • <span className="text-white">{selectedRouteName}</span>
          </h3>
        </div>
        <span className="text-xs font-mono text-slate-400">
          {segments.length} Road Segments Analyzed
        </span>
      </div>

      {/* Grid of Segment Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {segments.map((seg, idx) => {
          const isHighHealth = seg.health >= 85;
          const isLowHealth = seg.health < 65;
          const healthColor = isHighHealth ? 'text-emerald-400' : isLowHealth ? 'text-rose-400' : 'text-amber-400';
          const progressBg = isHighHealth ? 'bg-emerald-500' : isLowHealth ? 'bg-rose-500' : 'bg-amber-500';
          const estTime = Math.round(parseFloat(seg.distance) * 2) + 1;

          return (
            <div
              key={idx}
              className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5 hover:border-cyan-500/40 transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-cyan-400 font-bold">SEGMENT 0{idx + 1}</span>
                <span className="text-xs font-mono text-slate-300 font-semibold">{seg.distance}</span>
              </div>

              <div className="font-bold text-sm text-white truncate font-heading" title={seg.name}>
                {seg.name}
              </div>

              {/* Progress bar for quality */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                  <span className="text-slate-400">Road Quality</span>
                  <span className={`font-bold ${healthColor}`}>{seg.health}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${progressBg} transition-all duration-500`}
                    style={{ width: `${seg.health}%` }}
                  ></div>
                </div>
              </div>

              {/* Metrics grid */}
              <div className="grid grid-cols-3 gap-1 text-center text-[10px] font-mono text-slate-300 pt-2 border-t border-slate-900">
                <div className="p-1 bg-slate-900/80 rounded">
                  <span className="text-[9px] text-slate-500 block">Avg Speed</span>
                  <span className="font-bold text-cyan-300">{seg.speed}</span>
                </div>
                <div className="p-1 bg-slate-900/80 rounded">
                  <span className="text-[9px] text-slate-500 block">Potholes</span>
                  <span className={`font-bold ${seg.potholes > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {seg.potholes}
                  </span>
                </div>
                <div className="p-1 bg-slate-900/80 rounded">
                  <span className="text-[9px] text-slate-500 block">Est Time</span>
                  <span className="font-bold text-slate-200">~{estTime}m</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
