import React from 'react';
import { X, AlertTriangle, MapPin, Calendar, Camera, Wrench, ShieldAlert, Cpu, CheckCircle } from 'lucide-react';

export default function PotholeModal({ pothole, onClose }) {
  if (!pothole) return null;

  const severityColors = {
    minor: 'text-emerald-400 bg-emerald-500/20 border-emerald-500/40',
    moderate: 'text-amber-400 bg-amber-500/20 border-amber-500/40',
    severe: 'text-rose-400 bg-rose-500/20 border-rose-500/40'
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-lg glass-panel bg-[#101828]/95 border-cyan-500/40 rounded-3xl p-6 shadow-[0_0_50px_rgba(0,212,255,0.25)] space-y-4 animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full bg-slate-900 border border-slate-800 hover:border-cyan-400 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3">
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
            <AlertTriangle className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full border ${severityColors[pothole.severity]}`}>
                {pothole.severity} Severity
              </span>
              <span className="text-xs font-mono text-slate-400">{pothole.gps}</span>
            </div>
            <h3 className="text-lg font-bold text-white font-heading mt-1">
              {pothole.roadName}
            </h3>
          </div>
        </div>

        {/* AI Camera Vision Snapshot */}
        <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 h-44 group">
          <img
            src={pothole.image}
            alt={pothole.roadName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80"
          />
          {/* AI Vision Bounding Box Overlay */}
          <div className="absolute inset-0 border-2 border-rose-500/60 m-6 rounded-lg flex flex-col justify-between p-2 pointer-events-none">
            <div className="flex items-center justify-between">
              <span className="bg-rose-500 text-black text-[9px] font-mono font-extrabold px-1.5 py-0.5 rounded">
                AI DAMAGE CONFIDENCE 99.4%
              </span>
              <span className="text-[10px] font-mono text-cyan-300 bg-slate-950/80 px-2 py-0.5 rounded">
                DEPTH: {pothole.depthCm}cm
              </span>
            </div>
            <div className="text-[9px] font-mono text-slate-300 bg-slate-950/80 px-2 py-0.5 rounded w-fit">
              {pothole.detectionMethod}
            </div>
          </div>
        </div>

        {/* Telemetry Metrics */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-mono block">Depth</span>
            <span className="text-base font-bold text-rose-400 font-mono">{pothole.depthCm} cm</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-mono block">Width</span>
            <span className="text-base font-bold text-amber-400 font-mono">{pothole.widthCm} cm</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-mono block">Road Health</span>
            <span className="text-base font-bold text-cyan-300 font-mono">{pothole.roadHealthScore}/100</span>
          </div>
        </div>

        {/* AI Deterioration Prediction & Repair Status */}
        <div className="space-y-2 bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800 text-xs">
          <div>
            <span className="text-cyan-400 font-mono font-bold uppercase text-[10px] block mb-0.5">
              AI Deterioration Prediction
            </span>
            <p className="text-slate-300 leading-relaxed font-sans">{pothole.prediction}</p>
          </div>
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            <span className="text-slate-400 font-mono text-[10px] uppercase">Repair Schedule Status</span>
            <span className="font-semibold text-emerald-400 font-mono flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" />
              {pothole.repairStatus}
            </span>
          </div>
        </div>

        {/* Modal Action CTA */}
        <div className="pt-1 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl text-xs font-mono font-bold text-cyan-300 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 transition-all text-center"
          >
            DISPATCH REPAIR CREW
          </button>
          <button
            onClick={onClose}
            className="py-2.5 px-4 rounded-xl text-xs font-mono font-medium text-slate-400 bg-slate-900 hover:text-white border border-slate-800 transition-all"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
