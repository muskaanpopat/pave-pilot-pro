import React from 'react';
import { Navigation, Activity, Fuel, CloudSun, Gauge, Sparkles, CheckCircle2, ShieldCheck, AlertTriangle } from 'lucide-react';

export default function RouteComparison({ routeData, selectedRouteId, setSelectedRouteId }) {
  if (!routeData || !routeData.routes) return null;

  return (
    <div className="glass-panel p-5 rounded-3xl border-cyan-500/20 space-y-4">
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
          <h3 className="text-sm font-mono font-bold uppercase text-cyan-300 tracking-wider">
            AI Multi-Route Analytical Comparison & Telemetry Matrix
          </h3>
        </div>
        <span className="text-xs font-mono text-slate-400">
          Click any corridor card below to focus map visualization
        </span>
      </div>

      {/* Grid of Route Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {routeData.routes.map((rt) => {
          const isSelected = selectedRouteId === rt.id;
          return (
            <div
              key={rt.id}
              onClick={() => setSelectedRouteId(rt.id)}
              className={`p-4 rounded-2xl cursor-pointer transition-all border space-y-3 relative overflow-hidden ${
                isSelected
                  ? 'bg-slate-900/95 border-cyan-400 shadow-[0_0_25px_rgba(0,212,255,0.3)] ring-2 ring-cyan-400/50 scale-[1.01]'
                  : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
              }`}
            >
              {/* Header Title & Badge */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3.5 h-3.5 rounded-full shadow-lg"
                    style={{ backgroundColor: rt.color }}
                  ></span>
                  <h4 className="text-base font-extrabold text-white font-heading">{rt.name}</h4>
                </div>
                <span
                  className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md"
                  style={{
                    backgroundColor: `${rt.color}20`,
                    color: rt.color,
                    border: `1px solid ${rt.color}40`
                  }}
                >
                  {rt.badge}
                </span>
              </div>

              {/* Primary Stats Grid */}
              <div className="grid grid-cols-3 gap-2 text-center p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-500 font-mono block">Health Score</span>
                  <span className="text-base font-extrabold text-emerald-400 font-mono">{rt.healthScore}%</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-mono block">Distance</span>
                  <span className="text-base font-bold text-slate-200 font-sans">{rt.distance}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-mono block">Travel Time</span>
                  <span className="text-base font-bold text-cyan-300 font-sans">{rt.eta}</span>
                </div>
              </div>

              {/* Secondary Telemetry Details */}
              <div className="space-y-1.5 text-xs text-slate-300 pt-1 font-sans">
                <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Fuel className="w-3.5 h-3.5 text-amber-400" /> Fuel Estimate:
                  </span>
                  <span className="font-mono font-semibold text-amber-300">{rt.fuelEstimate}</span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                  <span className="text-slate-400 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Potholes Detected:
                  </span>
                  <span className={`font-mono font-bold ${rt.potholeCount > 10 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {rt.potholeCount} Potholes
                  </span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-800/60">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-cyan-400" /> Traffic Flow:
                  </span>
                  <span className="font-semibold text-cyan-300">{rt.traffic}</span>
                </div>

                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" /> AI Confidence:
                  </span>
                  <span className="font-mono font-bold text-purple-300">{rt.confidence}</span>
                </div>
              </div>

              {/* Action indicator */}
              <div className="pt-2 text-center text-[11px] font-mono text-cyan-400 bg-slate-900/60 rounded-xl py-1 border border-cyan-500/20">
                {isSelected ? '✓ ACTIVE MAP CORRIDOR' : 'CLICK TO VIEW ON MAP ➔'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
