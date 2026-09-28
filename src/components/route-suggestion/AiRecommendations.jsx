import React from 'react';
import { Sparkles, AlertTriangle, CloudRain, Wrench, ShieldCheck, Clock } from 'lucide-react';
import { AI_RECOMMENDATIONS } from '@/data/mumbaiRoutes';

export default function AiRecommendations() {
  const iconMap = {
    AlertTriangle: AlertTriangle,
    CloudRain: CloudRain,
    Wrench: Wrench,
    ShieldCheck: ShieldCheck
  };

  const typeStyles = {
    danger: 'bg-rose-500/10 border-rose-500/30 text-rose-300',
    warning: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
    info: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300',
    success: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
  };

  return (
    <div className="glass-panel p-4 rounded-2xl border-cyan-500/20 space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-cyan-400 animate-spin" />
        <h4 className="text-xs font-mono font-bold uppercase text-cyan-300 tracking-wider">
          AI Smart Road Safety & Infrastructure Advisories
        </h4>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {AI_RECOMMENDATIONS.map((rec) => {
          const Icon = iconMap[rec.icon] || AlertTriangle;
          const style = typeStyles[rec.type] || typeStyles.info;

          return (
            <div
              key={rec.id}
              className={`p-3 rounded-xl border ${style} backdrop-blur-md space-y-1.5 flex flex-col justify-between hover:scale-[1.02] transition-transform`}
            >
              <div className="flex items-center gap-2 font-bold text-xs font-heading">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{rec.title}</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug font-sans">
                {rec.desc}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
