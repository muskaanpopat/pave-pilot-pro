import React, { useState, useEffect } from 'react';
import { Shield, Navigation, Activity, Zap, Cpu, Bell, MapPin, Radio } from 'lucide-react';

export default function Header() {
  const [time, setTime] = useState('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full glass-panel border-b border-cyan-500/20 bg-[#080B14]/90 backdrop-blur-md px-4 lg:px-6 py-3 flex items-center justify-between">
      {/* Brand & System Status */}
      <div className="flex items-center space-x-4">
        <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 shadow-[0_0_15px_rgba(0,212,255,0.3)]">
          <Navigation className="w-6 h-6 animate-pulse-cyan text-cyan-300" />
          <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></div>
        </div>

        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white via-cyan-200 to-cyan-400 font-heading">
              INFRASCAN
            </h1>
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold tracking-widest text-cyan-300 bg-cyan-950/80 border border-cyan-500/30 rounded-md">
              AI ROAD INTEL v3.4
            </span>
          </div>
          <p className="text-xs text-slate-400 font-mono flex items-center gap-2">
            <span>Road Safety Navigation System</span>
            <span className="text-slate-600">•</span>
            <span className="text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse"></span>
              Live Smart City Grid
            </span>
          </p>
        </div>
      </div>

      {/* Navigation Pills */}
      <nav className="hidden xl:flex items-center space-x-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800">
        <button className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-cyan-300 transition-all rounded-lg">
          Home Dashboard
        </button>
        <button className="px-3 py-1.5 text-xs font-semibold text-cyan-300 bg-cyan-500/15 border border-cyan-500/40 rounded-lg shadow-[0_0_12px_rgba(0,212,255,0.2)] flex items-center gap-1.5">
          <Navigation className="w-3.5 h-3.5" />
          AI Route Suggestion
        </button>
        <button className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-cyan-300 transition-all rounded-lg">
          Pothole Heatmap
        </button>
        <button className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-cyan-300 transition-all rounded-lg">
          Repair Dispatch
        </button>
      </nav>

      {/* HUD Quick Info & System Telemetry */}
      <div className="flex items-center space-x-4">
        {/* Mumbai Grid Location Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-slate-300 font-mono">
          <MapPin className="w-3.5 h-3.5 text-cyan-400" />
          <span>MUMBAI METRO REGION</span>
        </div>

        {/* Live Clock & Neural Status */}
        <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-cyan-500/20 text-xs font-mono text-cyan-400">
          <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span className="font-semibold tracking-wider text-slate-200">{time || '10:43:15 AM'}</span>
        </div>

        {/* Emergency Alert Indicator */}
        <div className="relative cursor-pointer p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-300 transition-all">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-cyan-400"></span>
        </div>
      </div>
    </header>
  );
}
