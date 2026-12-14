import React, { useEffect, useState } from 'react';

interface RyDenBrandProps {
  compact?: boolean;
}

export const RyDenBrand: React.FC<RyDenBrandProps> = ({ compact = false }) => {
  const [engineOnline, setEngineOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/health');
        if (active) setEngineOnline(res.ok);
      } catch {
        if (active) setEngineOnline(false);
      }
    };
    checkHealth();
    const timer = setInterval(checkHealth, 12000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="flex items-center gap-3 select-none">
      {/* RyDen Custom Waveform Emblem */}
      <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-500 p-[1px] shadow-lg shadow-violet-500/25">
        <div className="flex items-center justify-center w-full h-full rounded-[11px] bg-[#0d0f17]">
          <svg
            viewBox="0 0 32 32"
            className="w-5 h-5"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="rydenGrad" x1="2" y1="4" x2="30" y2="28" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#a78bfa" />
                <stop offset="50%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
            <rect x="4" y="12" width="2.8" height="8" rx="1.4" fill="url(#rydenGrad)" />
            <rect x="9" y="7" width="2.8" height="18" rx="1.4" fill="url(#rydenGrad)" />
            <rect x="14.5" y="4" width="3" height="24" rx="1.5" fill="url(#rydenGrad)" />
            <rect x="20" y="9" width="2.8" height="14" rx="1.4" fill="url(#rydenGrad)" />
            <rect x="25.2" y="13" width="2.8" height="6" rx="1.4" fill="url(#rydenGrad)" />
          </svg>
        </div>
      </div>

      {!compact && (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
              RyDen
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30">
              Studio
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span
              className={`inline-block w-1.5 h-1.5 rounded-full ${
                engineOnline === true
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                  : engineOnline === false
                  ? 'bg-amber-400'
                  : 'bg-slate-500'
              }`}
            />
            <span>
              {engineOnline === true
                ? 'Audio Engine Ready'
                : engineOnline === false
                ? 'API Offline (8001)'
                : 'Checking Engine...'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default RyDenBrand;
