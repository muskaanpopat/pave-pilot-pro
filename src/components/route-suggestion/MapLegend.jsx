import React from 'react';

export default function MapLegend() {
  return (
    <div className="absolute bottom-4 left-4 z-[400] bg-[#101828]/95 border border-cyan-500/30 p-3 rounded-2xl text-[11px] font-mono text-slate-200 backdrop-blur-md space-y-2 shadow-2xl">
      <div className="text-[10px] text-cyan-400 uppercase font-extrabold border-b border-slate-800 pb-1">
        🗺️ INFRASCAN Navigation Legend
      </div>
      
      {/* Route Colors */}
      <div className="grid grid-cols-1 gap-1">
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-1 bg-[#00FF9C] rounded-full shadow-[0_0_8px_#00FF9C]"></span>
          <span className="font-semibold text-emerald-300">🟢 Recommended Route</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-1 bg-[#00D4FF] rounded-full"></span>
          <span className="font-semibold text-cyan-300">🔵 Alternative Route</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-1 bg-[#FF4D4F] rounded-full"></span>
          <span className="font-semibold text-rose-400">🔴 Avoid Route</span>
        </div>
      </div>

      <div className="border-t border-slate-800/80 pt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] text-slate-300">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span> Minor Pothole
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-400"></span> Moderate Pothole
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500"></span> Severe Pothole
        </div>
        <div className="flex items-center gap-1.5">
          <span>🚧</span> Road Repair
        </div>
        <div className="flex items-center gap-1.5">
          <span>🌧</span> Waterlogging
        </div>
        <div className="flex items-center gap-1.5">
          <span>🚦</span> Heavy Traffic
        </div>
      </div>
    </div>
  );
}
