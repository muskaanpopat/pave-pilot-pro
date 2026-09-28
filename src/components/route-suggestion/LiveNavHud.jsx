import React, { useState, useEffect } from 'react';
import { Navigation, ArrowUpRight, Gauge, Clock, ShieldCheck, AlertTriangle, X, Radio, Volume2 } from 'lucide-react';

export default function LiveNavHud({ activeRoute, onClose }) {
  const [speed, setSpeed] = useState(34);
  const [progress, setProgress] = useState(24);

  useEffect(() => {
    const interval = setInterval(() => {
      setSpeed(Math.floor(Math.random() * 8) + 32);
      setProgress(prev => (prev < 95 ? prev + 1 : 10));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] w-full max-w-xl px-4 pointer-events-auto">
      <div className="glass-panel p-4 rounded-3xl bg-[#080B14]/95 border-emerald-500/50 shadow-[0_0_40px_rgba(0,255,156,0.3)] space-y-3 backdrop-blur-2xl animate-in slide-in-from-top-6 duration-300">
        
        {/* Top Direction Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-emerald-400 text-slate-950 font-extrabold shadow-lg animate-pulse">
              <ArrowUpRight className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest block">
                NEXT TURN IN 800 METERS
              </span>
              <h3 className="text-base font-extrabold text-white font-heading">
                Turn Right towards Mahim Causeway
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-rose-500 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live HUD Progress & Speed Gauge */}
        <div className="grid grid-cols-3 gap-2 text-center pt-1">
          <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-mono block">Current Speed</span>
            <span className="text-lg font-extrabold text-cyan-300 font-mono">{speed} km/h</span>
          </div>
          <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-mono block">Remaining</span>
            <span className="text-lg font-extrabold text-slate-100 font-mono">{activeRoute.distance}</span>
          </div>
          <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-mono block">ETA</span>
            <span className="text-lg font-extrabold text-emerald-400 font-mono">{activeRoute.eta}</span>
          </div>
        </div>

        {/* Live Upcoming Alert & Audio Guidance */}
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 font-sans">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Upcoming road quality: 96% Excellent. Minor pothole in 400m.</span>
          </div>
          <Volume2 className="w-4 h-4 text-cyan-400 animate-pulse shrink-0" />
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-1000" style={{ width: `${progress}%` }}></div>
        </div>
      </div>
    </div>
  );
}
