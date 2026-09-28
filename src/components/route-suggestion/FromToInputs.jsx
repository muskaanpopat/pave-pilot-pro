import React, { useState, useRef, useEffect } from 'react';
import {
  MapPin, Navigation, ArrowUpDown, Crosshair, X, Sparkles,
  Utensils, Hospital, GraduationCap, ShoppingBag, Train, Plane, Landmark, Compass, Star
} from 'lucide-react';
import { POPULAR_LOCATIONS, PRESET_ROUTES, CATEGORIES } from '@/data/mumbaiRoutes';

const CATEGORY_ICONS = {
  restaurant: Utensils,
  hospital: Hospital,
  education: GraduationCap,
  shopping: ShoppingBag,
  station: Train,
  airport: Plane,
  landmark: Landmark,
  locality: MapPin,
  highway: Compass
};

export default function FromToInputs({
  origin,
  setOrigin,
  destination,
  setDestination,
  onSelectPreset,
  onSwap
}) {
  const [showOriginDropdown, setShowOriginDropdown] = useState(false);
  const [showDestDropdown, setShowDestDropdown] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  const [originFocusIdx, setOriginFocusIdx] = useState(-1);
  const [destFocusIdx, setDestFocusIdx] = useState(-1);

  const originContainerRef = useRef(null);
  const destContainerRef = useRef(null);

  // Auto-detect GPS simulator
  const handleAutoDetect = () => {
    setIsLocating(true);
    setTimeout(() => {
      setOrigin('Gurukrupa Restaurant');
      setIsLocating(false);
    }, 500);
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (originContainerRef.current && !originContainerRef.current.contains(event.target)) {
        setShowOriginDropdown(false);
      }
      if (destContainerRef.current && !destContainerRef.current.contains(event.target)) {
        setShowDestDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter & Group Places by Query with Smart Alias & Name Matching
  const filterAndGroupLocations = (query) => {
    const q = (query || '').toLowerCase().trim();
    let matches = POPULAR_LOCATIONS;

    if (q) {
      matches = POPULAR_LOCATIONS.filter(loc =>
        loc.name.toLowerCase().includes(q) ||
        loc.sub.toLowerCase().includes(q) ||
        (loc.area && loc.area.toLowerCase().includes(q)) ||
        (loc.aliases && loc.aliases.some(alias => alias.includes(q))) ||
        loc.id.includes(q)
      );
    } else {
      matches = POPULAR_LOCATIONS.slice(0, 16);
    }

    // Group matches by category
    const grouped = {};
    Object.keys(CATEGORIES).forEach(catKey => {
      const catMatches = matches.filter(loc => loc.category === catKey);
      if (catMatches.length > 0) {
        grouped[catKey] = catMatches;
      }
    });

    // Flat list for keyboard index calculations
    const flatList = [];
    Object.values(grouped).forEach(group => {
      flatList.push(...group);
    });

    return { grouped, flatList, total: flatList.length };
  };

  const originResults = filterAndGroupLocations(origin);
  const destResults = filterAndGroupLocations(destination);

  // Keyboard navigation handler for Origin
  const handleOriginKeyDown = (e) => {
    if (!showOriginDropdown) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOriginFocusIdx(prev => (prev < originResults.total - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOriginFocusIdx(prev => (prev > 0 ? prev - 1 : originResults.total - 1));
    } else if (e.key === 'Enter' && originFocusIdx >= 0) {
      e.preventDefault();
      const selected = originResults.flatList[originFocusIdx];
      if (selected) {
        setOrigin(selected.name);
        setShowOriginDropdown(false);
      }
    } else if (e.key === 'Escape') {
      setShowOriginDropdown(false);
    }
  };

  // Keyboard navigation handler for Destination
  const handleDestKeyDown = (e) => {
    if (!showDestDropdown) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDestFocusIdx(prev => (prev < destResults.total - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDestFocusIdx(prev => (prev > 0 ? prev - 1 : destResults.total - 1));
    } else if (e.key === 'Enter' && destFocusIdx >= 0) {
      e.preventDefault();
      const selected = destResults.flatList[destFocusIdx];
      if (selected) {
        setDestination(selected.name);
        setShowDestDropdown(false);
      }
    } else if (e.key === 'Escape') {
      setShowDestDropdown(false);
    }
  };

  return (
    <div className="space-y-3 relative z-30">
      <div className="flex items-center justify-between">
        <label className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold flex items-center gap-1.5">
          <Navigation className="w-3.5 h-3.5" />
          Google Places Navigation Search
        </label>
        <button
          onClick={handleAutoDetect}
          disabled={isLocating}
          className="text-[11px] font-mono text-cyan-300 hover:text-cyan-200 flex items-center gap-1 bg-cyan-500/10 hover:bg-cyan-500/20 px-2.5 py-0.5 rounded border border-cyan-500/30 transition-all"
        >
          <Crosshair className={`w-3 h-3 ${isLocating ? 'animate-spin text-emerald-400' : ''}`} />
          {isLocating ? 'Detecting...' : 'GPS Auto-Detect'}
        </button>
      </div>

      {/* From to To Search Container */}
      <div className="relative bg-slate-950/90 p-3 rounded-2xl border border-cyan-500/20 shadow-inner space-y-3 overflow-visible">
        
        {/* Vertical line indicator */}
        <div className="absolute left-[26px] top-[38px] bottom-[38px] w-0.5 bg-gradient-to-b from-blue-500 via-cyan-400 to-rose-500 border-r border-dashed border-cyan-400/40 pointer-events-none"></div>

        {/* FROM Input (Starting Location) */}
        <div className="relative z-30 overflow-visible" ref={originContainerRef}>
          <div className="flex items-center gap-2 bg-slate-900/95 rounded-xl px-3 py-2.5 border border-slate-800 focus-within:border-cyan-400 focus-within:ring-1 focus-within:ring-cyan-400/30 transition-all">
            <div className="w-3 h-3 rounded-full bg-blue-500 ring-4 ring-blue-500/20 shrink-0"></div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-mono uppercase text-slate-400 block leading-tight">From (Starting Place / Business / Station)</span>
              <input
                type="text"
                value={origin}
                onChange={(e) => {
                  setOrigin(e.target.value);
                  setShowOriginDropdown(true);
                  setOriginFocusIdx(0);
                }}
                onFocus={() => setShowOriginDropdown(true)}
                onKeyDown={handleOriginKeyDown}
                placeholder="Search food outlets, hospitals, colleges, stations (e.g. Gurukrupa, Somaiya, Sion)..."
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none font-medium truncate"
              />
            </div>
            {origin && (
              <button onClick={() => setOrigin('')} className="text-slate-500 hover:text-slate-300 p-1">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown - Origin */}
          {showOriginDropdown && (
            <div className="absolute top-full left-0 right-0 mt-1 z-[9999] bg-[#101828] border border-cyan-500/40 rounded-2xl shadow-[0_15px_40px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-2xl max-h-80 overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3.5 py-2 bg-slate-900/95 border-b border-slate-800 text-[10px] font-mono text-cyan-400 uppercase flex items-center justify-between sticky top-0 z-10 backdrop-blur-md">
                <span>Google Places Autocomplete ({originResults.total} Matches)</span>
                <span className="text-emerald-400 font-bold">⭐ Live Google Ratings</span>
              </div>

              {Object.entries(originResults.grouped).map(([catKey, locList]) => {
                const catMeta = CATEGORIES[catKey];
                const IconComp = CATEGORY_ICONS[catKey] || MapPin;

                return (
                  <div key={`origin-cat-${catKey}`}>
                    {/* Category Header */}
                    <div className="px-3.5 py-1 bg-slate-950/70 border-b border-slate-800/40 text-[10px] font-mono text-slate-400 uppercase font-bold flex items-center gap-1.5">
                      <span>{catMeta.icon}</span>
                      <span>{catMeta.label}</span>
                    </div>

                    {/* Category Location Item Cards */}
                    {locList.map((loc) => {
                      const flatIndex = originResults.flatList.indexOf(loc);
                      const isFocused = flatIndex === originFocusIdx;

                      return (
                        <button
                          key={`origin-item-${loc.id}`}
                          onClick={() => {
                            setOrigin(loc.name);
                            setShowOriginDropdown(false);
                          }}
                          className={`w-full text-left px-3.5 py-2.5 text-xs border-b border-slate-800/40 flex items-center justify-between transition-all ${
                            isFocused
                              ? 'bg-cyan-500/25 text-cyan-200 border-cyan-500/40'
                              : 'hover:bg-cyan-500/15 hover:text-cyan-300 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`p-1.5 rounded-lg bg-slate-900 border border-slate-800 ${catMeta.color} shrink-0`}>
                              <IconComp className="w-4 h-4" />
                            </div>
                            <div className="truncate">
                              <div className="font-extrabold text-slate-100 flex items-center gap-2">
                                <span>{loc.name}</span>
                                {loc.rating && (
                                  <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30 flex items-center gap-0.5">
                                    <Star className="w-2.5 h-2.5 fill-current text-amber-400" />
                                    {loc.rating}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate flex items-center gap-2 mt-0.5 font-sans">
                                <span>{loc.sub}</span>
                                {loc.area && (
                                  <>
                                    <span>•</span>
                                    <span className="text-cyan-300 font-medium">📌 {loc.area}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 shrink-0 ml-2">
                            {catMeta.label.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}

              {originResults.total === 0 && (
                <div className="p-4 text-xs text-slate-400 text-center">
                  No matching Mumbai places or food outlets found
                </div>
              )}
            </div>
          )}
        </div>

        {/* SWAP BUTTON OVERLAY */}
        <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20">
          <button
            onClick={onSwap}
            title="Swap Origin and Destination"
            className="w-8 h-8 rounded-full bg-cyan-950/90 border border-cyan-400/50 text-cyan-300 hover:text-white hover:bg-cyan-500/30 hover:border-cyan-400 flex items-center justify-center shadow-[0_0_12px_rgba(0,212,255,0.3)] transition-all hover:scale-110 active:scale-95"
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
        </div>

        {/* TO Input (Destination) */}
        <div className="relative z-10 overflow-visible" ref={destContainerRef}>
          <div className="flex items-center gap-2 bg-slate-900/95 rounded-xl px-3 py-2.5 border border-slate-800 focus-within:border-cyan-400 focus-within:ring-1 focus-within:ring-cyan-400/30 transition-all">
            <div className="w-3 h-3 rounded-full bg-rose-500 ring-4 ring-rose-500/20 shrink-0"></div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-mono uppercase text-slate-400 block leading-tight">To (Destination Hospital / College / Station / Landmark)</span>
              <input
                type="text"
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value);
                  setShowDestDropdown(true);
                  setDestFocusIdx(0);
                }}
                onFocus={() => setShowDestDropdown(true)}
                onKeyDown={handleDestKeyDown}
                placeholder="Search hospitals, colleges, malls (e.g. K J Somaiya Hospital, VJTI, Phoenix)..."
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none font-medium truncate"
              />
            </div>
            {destination && (
              <button onClick={() => setDestination('')} className="text-slate-500 hover:text-slate-300 p-1">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown - Destination */}
          {showDestDropdown && (
            <div className="absolute top-full left-0 right-0 mt-1 z-[9999] bg-[#101828] border border-rose-500/40 rounded-2xl shadow-[0_15px_40px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-2xl max-h-80 overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3.5 py-2 bg-slate-900/95 border-b border-slate-800 text-[10px] font-mono text-rose-400 uppercase flex items-center justify-between sticky top-0 z-10 backdrop-blur-md">
                <span>Google Places Autocomplete ({destResults.total} Matches)</span>
                <span className="text-amber-300 font-bold">⭐ Live Google Ratings</span>
              </div>

              {Object.entries(destResults.grouped).map(([catKey, locList]) => {
                const catMeta = CATEGORIES[catKey];
                const IconComp = CATEGORY_ICONS[catKey] || MapPin;

                return (
                  <div key={`dest-cat-${catKey}`}>
                    {/* Category Header */}
                    <div className="px-3.5 py-1 bg-slate-950/70 border-b border-slate-800/40 text-[10px] font-mono text-slate-400 uppercase font-bold flex items-center gap-1.5">
                      <span>{catMeta.icon}</span>
                      <span>{catMeta.label}</span>
                    </div>

                    {/* Category Location Item Cards */}
                    {locList.map((loc) => {
                      const flatIndex = destResults.flatList.indexOf(loc);
                      const isFocused = flatIndex === destFocusIdx;

                      return (
                        <button
                          key={`dest-item-${loc.id}`}
                          onClick={() => {
                            setDestination(loc.name);
                            setShowDestDropdown(false);
                          }}
                          className={`w-full text-left px-3.5 py-2.5 text-xs border-b border-slate-800/40 flex items-center justify-between transition-all ${
                            isFocused
                              ? 'bg-rose-500/25 text-rose-200 border-rose-500/40'
                              : 'hover:bg-rose-500/15 hover:text-rose-300 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`p-1.5 rounded-lg bg-slate-900 border border-slate-800 ${catMeta.color} shrink-0`}>
                              <IconComp className="w-4 h-4" />
                            </div>
                            <div className="truncate">
                              <div className="font-extrabold text-slate-100 flex items-center gap-2">
                                <span>{loc.name}</span>
                                {loc.rating && (
                                  <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30 flex items-center gap-0.5">
                                    <Star className="w-2.5 h-2.5 fill-current text-amber-400" />
                                    {loc.rating}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate flex items-center gap-2 mt-0.5 font-sans">
                                <span>{loc.sub}</span>
                                {loc.area && (
                                  <>
                                    <span>•</span>
                                    <span className="text-cyan-300 font-medium">📌 {loc.area}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 shrink-0 ml-2">
                            {catMeta.label.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}

              {destResults.total === 0 && (
                <div className="p-4 text-xs text-slate-400 text-center">
                  No matching Mumbai places or hospitals found
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Popular Commute Shortcuts */}
      <div>
        <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1 mb-1.5">
          <Sparkles className="w-3 h-3 text-cyan-400" />
          Quick Popular Routes
        </span>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_ROUTES.map((preset) => (
            <button
              key={preset.id}
              onClick={() => onSelectPreset(preset)}
              className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-300 border border-slate-800 hover:border-cyan-500/40 transition-all flex items-center gap-1 shadow-sm"
            >
              <span>{preset.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
