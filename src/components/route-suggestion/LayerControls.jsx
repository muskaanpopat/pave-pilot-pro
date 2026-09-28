import React, { useState } from 'react';
import { Layers, Eye, Shield, CloudRain, Sun, Compass, Radio, Wrench, HardHat } from 'lucide-react';

export default function LayerControls({ layers, setLayers }) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleLayer = (key) => {
    setLayers(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const layerOptions = [
    { key: 'potholes', label: 'Pothole Markers', color: 'text-rose-400' },
    { key: 'heatmap', label: 'Road Health Heatmap', color: 'text-emerald-400' },
    { key: 'traffic', label: 'Live Traffic Density', color: 'text-amber-400' },
    { key: 'weather', label: 'Monsoon Weather Radar', color: 'text-cyan-400' },
    { key: 'construction', label: 'Construction Alerts', color: 'text-orange-400' },
    { key: 'satellite', label: 'Satellite View', color: 'text-blue-400' },
    { key: 'prediction', label: 'AI Prediction Layer', color: 'text-purple-400' },
    { key: 'repairWork', label: 'Active Repair Crews', color: 'text-teal-400' }
  ];

  return (
    <div className="absolute top-4 right-4 z-[400]">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#101828]/95 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold shadow-2xl backdrop-blur-xl hover:bg-cyan-500/20 transition-all"
      >
        <Layers className="w-4 h-4 text-cyan-400 animate-pulse" />
        <span>GIS Map Layers ({Object.values(layers).filter(Boolean).length} Active)</span>
      </button>

      {isOpen && (
        <div className="mt-2 w-60 p-3 rounded-2xl bg-[#101828]/95 border border-cyan-500/30 shadow-2xl backdrop-blur-2xl space-y-2.5">
          <div className="text-[10px] font-mono uppercase text-cyan-400 font-bold border-b border-slate-800 pb-1.5 flex justify-between items-center">
            <span>Toggle Map Overlays</span>
            <span className="text-slate-500">GIS Telemetry</span>
          </div>

          {layerOptions.map((layer) => (
            <div key={layer.key} className="flex items-center justify-between text-xs">
              <span className={`font-medium ${layer.color}`}>{layer.label}</span>
              <button
                onClick={() => toggleLayer(layer.key)}
                className={`w-9 h-5 rounded-full p-0.5 transition-colors relative ${
                  layers[layer.key] ? 'bg-cyan-500' : 'bg-slate-800'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    layers[layer.key] ? 'translate-x-4' : 'translate-x-0'
                  }`}
                ></div>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
