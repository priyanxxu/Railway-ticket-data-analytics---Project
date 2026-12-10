import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import api from '../services/api';
import { StationSearchItem } from '../types';

interface StationSelectProps {
  label: string;
  value: string;
  onChange: (code: string, label: string) => void;
  placeholder?: string;
  iconColor?: string;
}

export const StationSelect: React.FC<StationSelectProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Station or City',
  iconColor = 'text-blue-500'
}) => {
  const [searchTerm, setSearchTerm] = useState(value);
  const [suggestions, setSuggestions] = useState<StationSearchItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchTerm(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen || searchTerm.trim().length === 0) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        const res = await api.get(`/stations/search?q=${encodeURIComponent(searchTerm)}`);
        setSuggestions(res.data);
      } catch (err) {
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchTerm, isOpen]);

  return (
    <div className="relative flex-1" ref={wrapperRef}>
      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
        {label}
      </label>
      <div className="relative flex items-center">
        <MapPin className={`absolute left-3 w-4 h-4 ${iconColor}`} />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            setIsOpen(true);
            if (!searchTerm) {
              // Preload top stations
              api.get('/stations/search?q=Delhi').then(res => setSuggestions(res.data)).catch(() => {});
            }
          }}
          placeholder={placeholder}
          className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500 transition-all"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              onChange('', '');
              setSuggestions([]);
            }}
            className="absolute right-3 p-0.5 text-slate-400 hover:text-slate-600 rounded-full"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-slate-100 max-h-64 overflow-y-auto divide-y divide-slate-100 animate-in fade-in slide-in-from-top-2 duration-150">
          {isLoading ? (
            <div className="p-3 text-xs text-slate-400 text-center flex items-center justify-center space-x-2">
              <div className="w-3.5 h-3.5 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              <span>Searching stations...</span>
            </div>
          ) : suggestions.length > 0 ? (
            suggestions.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setSearchTerm(`${st.name} (${st.code})`);
                  onChange(st.code, `${st.name} (${st.code})`);
                  setIsOpen(false);
                }}
                className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 transition-colors flex items-center justify-between group"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-800 group-hover:text-cyan-700">
                    {st.name}
                  </p>
                  <p className="text-xs text-slate-400">{st.city}, {st.state}</p>
                </div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 bg-slate-100 group-hover:bg-cyan-100 text-slate-700 group-hover:text-cyan-800 rounded">
                  {st.code}
                </span>
              </button>
            ))
          ) : searchTerm ? (
            <div className="p-3 text-xs text-slate-400 text-center">
              No matching stations found
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
