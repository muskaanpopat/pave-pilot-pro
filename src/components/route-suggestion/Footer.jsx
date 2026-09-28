import React from 'react';
import { Shield, Navigation, ExternalLink } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="w-full glass-panel border-t border-cyan-500/20 bg-[#080B14] py-6 px-6 text-xs text-slate-400 font-sans mt-6">
      <div className="max-w-[1800px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <span className="font-extrabold text-slate-200 font-heading tracking-wider text-sm">INFRASCAN</span>
            <span className="text-[10px] font-mono text-slate-500 ml-2">Smart City Road Health Intelligence Platform v3.4</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-mono text-slate-400">
          <span>Brihanmumbai Municipal Corporation (BMC) Integrated</span>
          <span>•</span>
          <span>NHAI Smart Transit Protocol</span>
          <span>•</span>
          <span className="text-cyan-400 flex items-center gap-1 cursor-pointer hover:underline">
            API Documentation <ExternalLink className="w-3 h-3" />
          </span>
        </div>

        <div className="text-[11px] font-mono text-slate-500">
          © 2026 INFRASCAN AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
