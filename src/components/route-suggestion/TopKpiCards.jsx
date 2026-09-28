import React, { useState, useEffect } from 'react';
import { Navigation, Clock, ShieldCheck, Gauge, Activity, AlertCircle } from 'lucide-react';

export default function TopKpiCards({ activeRoute }) {
  const [lastUpdated, setLastUpdated] = useState('Just Now');

  useEffect(() => {
    const timer = setInterval(() => {
      const sec = Math.floor(Math.random() * 12) + 1;
      setLastUpdated(`${sec}s ago`);
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const dist = activeRoute ? activeRoute.distance : '8.6 km';
  const eta = activeRoute ? activeRoute.eta : '18 mins';
  const health = activeRoute ? activeRoute.healthScore : 96;
  const potholesAvoided = activeRoute ? activeRoute.potholesAvoided : 17;
  const avgSpeed = activeRoute ? activeRoute.avgSpeed : '34 km/h';

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-3">
      {/* Distance */}
      <div className="glass-panel p-3 rounded-2xl border-cyan-500/20 flex items-center gap-3">
        <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
          <Navigation className="w-4 h-4" />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-400 block uppercase">Distance</span>
          <span className="text-sm font-extrabold text-slate-100 font-mono">{dist}</span>
        </div>
      </div>

      {/* ETA */}
      <div className="glass-panel p-3 rounded-2xl border-cyan-500/20 flex items-center gap-3">
        <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
          <Clock className="w-4 h-4" />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-400 block uppercase">ETA</span>
          <span className="text-sm font-extrabold text-cyan-300 font-mono">{eta}</span>
        </div>
      </div>

      {/* Potholes Avoided */}
      <div className="glass-panel p-3 rounded-2xl border-emerald-500/20 flex items-center gap-3">
        <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-400 block uppercase">Potholes Avoided</span>
          <span className="text-sm font-extrabold text-emerald-400 font-mono">+{potholesAvoided}</span>
        </div>
      </div>

      {/* Road Health Score */}
      <div className="glass-panel p-3 rounded-2xl border-emerald-500/20 flex items-center gap-3">
        <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
          <Activity className="w-4 h-4 animate-pulse" />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-400 block uppercase">Road Health</span>
          <span className="text-sm font-extrabold text-emerald-400 font-mono">{health}%</span>
        </div>
      </div>

      {/* Average Speed */}
      <div className="glass-panel p-3 rounded-2xl border-cyan-500/20 flex items-center gap-3">
        <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
          <Gauge className="w-4 h-4" />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-400 block uppercase">Average Speed</span>
          <span className="text-sm font-extrabold text-slate-100 font-mono">{avgSpeed}</span>
        </div>
      </div>

      {/* Telemetry Status */}
      <div className="glass-panel p-3 rounded-2xl border-cyan-500/20 flex items-center gap-3">
        <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-emerald-400">
          <Clock className="w-4 h-4 animate-pulse" />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-400 block uppercase">Telemetry Status</span>
          <span className="text-[11px] font-bold text-emerald-400 font-mono">{lastUpdated}</span>
        </div>
      </div>
    </div>
  );
}
