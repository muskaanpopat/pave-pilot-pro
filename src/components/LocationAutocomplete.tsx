import React, { useState, useEffect, useRef, useCallback } from "react";
import { MapPin, Loader2, X } from "lucide-react";

export interface GeocodedLocation {
  displayName: string;
  latitude: number;
  longitude: number;
}

interface LocationSuggestion extends GeocodedLocation {
  id: string;
}

interface LocationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (location: GeocodedLocation) => void;
  onClear?: () => void;
  placeholder?: string;
  icon?: React.ReactNode;
  onKeyDownEnter?: () => void;
  className?: string;
}

function cleanDisplayName(item: any): string {
  const raw = item.display_name || "";
  const parts = raw.split(",").map((p: string) => p.trim());
  const filtered = parts.filter(
    (p: string) =>
      !/^\d{5,6}$/.test(p) &&
      p !== "India" &&
      !p.includes("Zone") &&
      !p.includes("Ward") &&
      !p.includes("District")
  );
  return filtered.slice(0, 4).join(", ") || raw;
}

export default function LocationAutocomplete({
  value,
  onChange,
  onSelect,
  onClear,
  placeholder = "Enter location...",
  icon = <MapPin className="w-4 h-4 text-primary" />,
  onKeyDownEnter,
  className = "",
}: LocationAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch suggestions from Nominatim API
  const fetchSuggestions = useCallback(async (query: string) => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      // Prioritize Mumbai & Maharashtra region in search query
      const searchUrl = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({
        q: trimmed,
        format: "json",
        addressdetails: "1",
        limit: "6",
        countrycodes: "in",
        viewbox: "72.75,19.35,73.15,18.85",
      }).toString()}`;

      const response = await fetch(searchUrl, {
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch location suggestions");
      }

      const results = await response.json();

      if (Array.isArray(results)) {
        const formatted: LocationSuggestion[] = results.map((item: any, idx: number) => ({
          id: `${item.place_id || idx}-${item.lat}-${item.lon}`,
          displayName: cleanDisplayName(item),
          latitude: Number(item.lat),
          longitude: Number(item.lon),
        }));

        setSuggestions(formatted);
        setIsOpen(true);
        setHighlightedIndex(-1);
      } else {
        setSuggestions([]);
        setIsOpen(false);
      }
    } catch (err) {
      console.warn("Location autocomplete error:", err);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Handle text input changes with debounce
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    onChange(val);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (val.trim().length >= 2) {
      setLoading(true);
      debounceRef.current = setTimeout(() => {
        fetchSuggestions(val);
      }, 300);
    } else {
      setSuggestions([]);
      setIsOpen(false);
      setLoading(false);
    }
  };

  // Select a suggestion item
  const handleSelectSuggestion = (suggestion: LocationSuggestion) => {
    onChange(suggestion.displayName);
    onSelect({
      displayName: suggestion.displayName,
      latitude: suggestion.latitude,
      longitude: suggestion.longitude,
    });
    setIsOpen(false);
    setSuggestions([]);
    setHighlightedIndex(-1);
  };

  // Handle clearing input
  const handleClear = () => {
    onChange("");
    if (onClear) onClear();
    setSuggestions([]);
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isOpen && suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
        return;
      }
      if (e.key === "Enter") {
        if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
          e.preventDefault();
          handleSelectSuggestion(suggestions[highlightedIndex]);
          return;
        }
      }
      if (e.key === "Escape") {
        setIsOpen(false);
        setHighlightedIndex(-1);
        return;
      }
    }

    if (e.key === "Enter") {
      setIsOpen(false);
      if (onKeyDownEnter) {
        onKeyDownEnter();
      }
    }
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      <div className="relative flex items-center w-full">
        {/* Left Icon */}
        <div className="absolute left-3 pointer-events-none flex items-center justify-center">
          {icon}
        </div>

        {/* Input */}
        <input
          type="text"
          value={value}
          onChange={handleInputChange}
          onFocus={() => {
            if (value.trim().length >= 2 && suggestions.length > 0) {
              setIsOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full h-10 rounded-lg border border-border bg-background pl-9 pr-9 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary transition-colors"
        />

        {/* Right Status / Action Icons */}
        <div className="absolute right-3 flex items-center gap-1">
          {loading ? (
            <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />
          ) : value ? (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title="Clear location"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Autocomplete Dropdown List */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 z-[9999] bg-card border border-border rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-border/40">
          {loading && suggestions.length === 0 ? (
            <div className="px-4 py-3 text-xs text-muted-foreground flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
              Searching locations...
            </div>
          ) : suggestions.length > 0 ? (
            suggestions.map((item, idx) => {
              const isHighlighted = idx === highlightedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelectSuggestion(item)}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  className={`px-3.5 py-2.5 text-xs sm:text-sm cursor-pointer flex items-start gap-2.5 transition-colors ${
                    isHighlighted
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-foreground hover:bg-muted/60"
                  }`}
                >
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-primary/70" />
                  <span className="line-clamp-2">{item.displayName}</span>
                </div>
              );
            })
          ) : !loading && value.trim().length >= 2 ? (
            <div className="px-4 py-3 text-xs text-muted-foreground text-center">
              No matching locations found
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
