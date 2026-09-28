import React from 'react';
import { Radio, AlertCircle, Wrench, ShieldCheck, Cpu, Clock } from 'lucide-react';

export default function RecentAlerts() {
  const alerts = [
    { time: '10:48 AM', type: 'repair', text: 'BMC Smart Jetpatcher Crew #04 deployed to SCLR Flyover ramp for patch work.', status: 'In Progress' },
    { time: '10:42 AM', type: 'drone', text: 'INFRASCAN AI Vision Drone #12 completed 45km scan over Western Express Highway.', status: 'Completed' },
    { time: '10:35 AM', type: 'pothole', text: 'Severe pothole (14.5cm depth) detected on JVLR underpass. Alert sent to traffic control.', status: 'Critical' },
    { time: '10:20 AM', type: 'weather', text: 'Monsoon rain alert activated for Central Mumbai corridor. Speed limit reduced to 45km/h.', status: 'Active' }
  ];

  return (
    <div className="glass-panel p-5 rounded-3xl border-cyan-500/20 space-y-4">
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-2">
          <Radio className="w-5 h-5 text-emerald-400 animate-pulse" />
          <h3 className="text-sm font-mono font-bold uppercase text-cyan-300 tracking-wider">
            Live Municipal Infrastructure Telemetry & Activity Feed
          </h3>
        </div>
        <span className="text-xs font-mono text-emerald-400 font-semibold flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block"></span>
          REAL-TIME TELEMETRY STREAM
        </span>
      </div>

      <div className="space-y-2">
        {alerts.map((alt, idx) => (
          <div
            key={idx}
            className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3 text-xs hover:border-cyan-500/30 transition-all"
          >
            <div className="flex items-center gap-3">
              <span className="font-mono text-cyan-400 text-[11px] font-bold bg-cyan-950/80 border border-cyan-500/30 px-2 py-0.5 rounded-md">
                {alt.time}
              </span>
              <span className="text-slate-200 font-sans">{alt.text}</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-cyan-300 shrink-0">
              {alt.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
