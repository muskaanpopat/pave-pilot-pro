import React from 'react';
import {
  Car, Bike, Truck, Ambulance, ShieldCheck, Zap, Navigation,
  Sparkles, ArrowRight, Cpu, Activity, Play, MapPin, Compass
} from 'lucide-react';
import FromToInputs from './FromToInputs';
import WhySaferCard from './WhySaferCard';

export default function ControlPanel({
  origin,
  setOrigin,
  destination,
  setDestination,
  travelMode,
  setTravelMode,
  preference,
  setPreference,
  onAnalyze,
  isAnalyzing,
  scanStepText,
  routeData,
  selectedRouteId,
  setSelectedRouteId,
  onSelectPreset,
  isLiveNav,
  setIsLiveNav
}) {
  const travelModes = [
    { id: 'car', label: 'Car', icon: Car },
    { id: 'bike', label: 'Bike', icon: Bike },
    { id: 'truck', label: 'Truck', icon: Truck },
    { id: 'emergency', label: 'Emergency', icon: Ambulance }
  ];

  const preferences = [
    { id: 'shortest', label: 'Shortest Distance' },
    { id: 'fastest', label: 'Fastest Time' },
    { id: 'safest', label: 'Safest Road ⭐ Recommended' },
    { id: 'balanced', label: 'Balanced' }
  ];

  const handleSwap = () => {
    const temp = origin;
    setOrigin(destination);
    setDestination(temp);
  };

  const selectedRouteObj = routeData.routes.find(r => r.id === selectedRouteId) || routeData.routes[0];

  return (
    <div className="w-full h-full flex flex-col space-y-4 p-4 lg:p-5 overflow-y-auto custom-scrollbar">
      {/* Heading & Subtitle */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xl">🛣</span>
          <h2 className="text-xl font-extrabold tracking-tight text-white font-heading">
            AI Navigation System
          </h2>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed font-sans">
          INFRASCAN analyzes every road segment in Mumbai and recommends the safest path for your trip.
        </p>
      </div>

      {/* Mini Route Overview Card */}
      <div className="p-3 rounded-2xl bg-slate-900/90 border border-cyan-500/30 flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
          <div>
            <span className="text-[10px] text-slate-400 uppercase block">Active Corridor</span>
            <span className="text-slate-100 font-bold text-[11px]">
              {routeData.originName || 'Dadar West'} ➔ {routeData.destName || 'Sion Circle'}
            </span>
          </div>
        </div>
        <span className="text-[10px] font-bold text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30">
          96% Health
        </span>
      </div>

      {/* Google Maps From / To Search */}
      <FromToInputs
        origin={origin}
        setOrigin={setOrigin}
        destination={destination}
        setDestination={setDestination}
        onSelectPreset={onSelectPreset}
        onSwap={handleSwap}
      />

      {/* Travel Mode Selector */}
      <div className="space-y-1.5 relative z-10">
        <label className="text-xs font-mono uppercase text-slate-400 font-semibold flex items-center justify-between">
          <span>Travel Mode</span>
          <span className="text-[10px] text-cyan-400 font-normal">Vehicle Profile</span>
        </label>
        <div className="grid grid-cols-4 gap-2">
          {travelModes.map((mode) => {
            const Icon = mode.icon;
            const active = travelMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => setTravelMode(mode.id)}
                className={`py-2 px-2 rounded-xl text-xs font-medium flex flex-col items-center gap-1 transition-all border ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400 shadow-[0_0_15px_rgba(0,212,255,0.25)]'
                    : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-cyan-300 animate-pulse' : 'text-slate-400'}`} />
                <span className="text-[11px] truncate">{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Route Preference */}
      <div className="space-y-1.5 relative z-10">
        <label className="text-xs font-mono uppercase text-slate-400 font-semibold flex items-center justify-between">
          <span>Route Preference</span>
          <span className="text-[10px] text-emerald-400 font-normal">AI Optimization</span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          {preferences.map((pref) => {
            const active = preference === pref.id;
            return (
              <button
                key={pref.id}
                onClick={() => setPreference(pref.id)}
                className={`py-2 px-3 rounded-xl text-xs font-medium text-left transition-all border ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400 shadow-[0_0_15px_rgba(0,212,255,0.25)]'
                    : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {pref.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-1 space-y-2 relative z-10">
        <button
          onClick={onAnalyze}
          disabled={isAnalyzing}
          className="relative w-full py-3.5 px-6 rounded-2xl font-heading font-extrabold text-sm text-slate-950 bg-gradient-to-r from-cyan-400 via-teal-300 to-cyan-400 hover:from-cyan-300 hover:to-cyan-400 shadow-[0_0_25px_rgba(0,212,255,0.5)] hover:shadow-[0_0_35px_rgba(0,212,255,0.8)] transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-90 flex items-center justify-center gap-2 overflow-hidden group"
        >
          {isAnalyzing ? (
            <div className="flex items-center gap-2 text-slate-950 font-mono text-xs">
              <Cpu className="w-4 h-4 animate-spin text-slate-950" />
              <span className="animate-pulse">{scanStepText}</span>
            </div>
          ) : (
            <>
              <Zap className="w-4 h-4 text-slate-950 fill-current" />
              <span className="tracking-wider">ANALYZE SAFEST ROUTE</span>
              <ArrowRight className="w-4 h-4 text-slate-950 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>

        <button
          onClick={() => setIsLiveNav(!isLiveNav)}
          className={`w-full py-3 px-6 rounded-2xl font-heading font-bold text-xs flex items-center justify-center gap-2 transition-all border ${
            isLiveNav
              ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_20px_rgba(0,255,156,0.5)]'
              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25 shadow-md'
          }`}
        >
          <Play className="w-4 h-4 fill-current animate-pulse" />
          <span>{isLiveNav ? 'EXIT LIVE NAVIGATION' : '🚀 START LIVE NAVIGATION (TESLA / WAZE HUD)'}</span>
        </button>
      </div>

      {/* STANDOUT FEATURE: AI WHY THIS ROUTE IS SAFER CARD */}
      <WhySaferCard activeRoute={selectedRouteObj} />
    </div>
  );
}
