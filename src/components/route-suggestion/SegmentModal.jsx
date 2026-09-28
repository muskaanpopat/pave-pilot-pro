import React from 'react';
import { X, Navigation, ShieldCheck, Activity, Calendar, Gauge, Wrench, CheckCircle2 } from 'lucide-react';

export default function SegmentModal({ segment, onClose }) {
  if (!segment) return null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-md glass-panel bg-[#101828]/95 border-cyan-500/40 rounded-3xl p-6 shadow-[0_0_50px_rgba(0,212,255,0.25)] space-y-4 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full bg-slate-900 border border-slate-800 hover:border-cyan-400 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3">
          <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Navigation className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
              INFRASCAN Segment Inspector
            </span>
            <h3 className="text-lg font-extrabold text-white font-heading mt-1">
              {segment.name || 'Mahim Causeway'}
            </h3>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-mono block">Road Health</span>
            <span className="text-base font-extrabold text-emerald-400 font-mono">{segment.health || 96}%</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-mono block">Segment Length</span>
            <span className="text-base font-bold text-slate-200 font-mono">{segment.distance || '1.6 km'}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-mono block">Potholes</span>
            <span className="text-base font-bold text-emerald-400 font-mono">{segment.potholes || 2}</span>
          </div>
        </div>

        {/* Detailed Telemetry Specs */}
        <div className="space-y-2 bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800 text-xs font-sans">
          <div className="flex justify-between items-center py-1 border-b border-slate-800">
            <span className="text-slate-400 font-mono text-[10px] uppercase">Surface Type</span>
            <span className="font-semibold text-slate-200">{segment.status || 'Good Asphalt Surface'}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-slate-800">
            <span className="text-slate-400 font-mono text-[10px] uppercase">Average Speed Limit</span>
            <span className="font-semibold text-cyan-300 font-mono">{segment.speed || '55 km/h'}</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-slate-800">
            <span className="text-slate-400 font-mono text-[10px] uppercase">Last Resurfaced</span>
            <span className="font-semibold text-emerald-400 font-mono">April 2026</span>
          </div>
          <div className="pt-2">
            <span className="text-cyan-400 font-mono font-bold uppercase text-[10px] block mb-0.5">
              AI Deterioration Prediction
            </span>
            <p className="text-slate-300 leading-relaxed">
              "Excellent structural condition for the next 15 days. No sub-base water seepage reported."
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-1 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl text-xs font-mono font-bold text-cyan-300 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 transition-all text-center"
          >
            REPORT ANOMALY TO BMC PORTAL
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
