import React, { useState, useEffect } from 'react';
import { Activity, ShieldCheck, AlertTriangle, CloudRain, Clock, Cpu } from 'lucide-react';

export default function FloatingStats() {
  const [lastUpdated, setLastUpdated] = useState('Just Now');

  useEffect(() => {
    const timer = setInterval(() => {
      const sec = Math.floor(Math.random() * 15) + 1;
      setLastUpdated(`${sec}s ago`);
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="absolute top-4 left-4 z-[400] hidden md:flex flex-wrap items-center gap-2 bg-[#101828]/90 backdrop-blur-xl p-2.5 rounded-2xl border border-cyan-500/30 shadow-2xl">
      <div className="flex items-center gap-2 px-3 py-1 bg-slate-900/90 rounded-xl border border-slate-800">
        <Activity className="w-4 h-4 text-cyan-400 animate-pulse" />
        <div>
          <span className="text-[9px] font-mono text-slate-400 block uppercase">Roads Analyzed</span>
          <span className="text-xs font-bold text-slate-100 font-mono">1,420 km</span>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 py-1 bg-slate-900/90 rounded-xl border border-slate-800">
        <ShieldCheck className="w-4 h-4 text-emerald-400" />
        <div>
          <span className="text-[9px] font-mono text-slate-400 block uppercase">Healthy Roads</span>
          <span className="text-xs font-bold text-emerald-400 font-mono">84%</span>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 py-1 bg-slate-900/90 rounded-xl border border-slate-800">
        <AlertTriangle className="w-4 h-4 text-rose-400" />
        <div>
          <span className="text-[9px] font-mono text-slate-400 block uppercase">Danger Roads</span>
          <span className="text-xs font-bold text-rose-400 font-mono">4.2%</span>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 py-1 bg-slate-900/90 rounded-xl border border-slate-800">
        <Cpu className="w-4 h-4 text-cyan-300" />
        <div>
          <span className="text-[9px] font-mono text-slate-400 block uppercase">Avg Health Score</span>
          <span className="text-xs font-bold text-cyan-300 font-mono">88 / 100</span>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3 py-1 bg-slate-900/90 rounded-xl border border-slate-800">
        <CloudRain className="w-4 h-4 text-amber-400" />
        <div>
          <span className="text-[9px] font-mono text-slate-400 block uppercase">Mumbai Weather</span>
          <span className="text-xs font-bold text-slate-200 font-mono">28°C • Monsoon</span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900/90 rounded-xl border border-cyan-500/20 text-[10px] font-mono text-cyan-400">
        <Clock className="w-3 h-3 text-emerald-400 animate-pulse" />
        <span>Updated {lastUpdated}</span>
      </div>
    </div>
  );
}
