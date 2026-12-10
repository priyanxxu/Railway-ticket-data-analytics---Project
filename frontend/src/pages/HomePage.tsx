import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Search, ShieldCheck, Zap, Calendar, Award, Train, Sparkles, CheckCircle2, MapPin } from 'lucide-react';
import { StationSelect } from '../components/StationSelect';
import { TravelClass, QuotaType } from '../types';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();

  // Tomorrow's date by default
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const defaultDateStr = tomorrow.toISOString().split('T')[0];

  const [fromCode, setFromCode] = useState('NDLS');
  const [fromLabel, setFromLabel] = useState('New Delhi (NDLS)');
  const [toCode, setToCode] = useState('BSB');
  const [toLabel, setToLabel] = useState('Varanasi Junction (BSB)');
  const [journeyDate, setJourneyDate] = useState(defaultDateStr);
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [quota, setQuota] = useState<QuotaType>('GN');

  const handleSwapStations = () => {
    const tempCode = fromCode;
    const tempLabel = fromLabel;
    setFromCode(toCode);
    setFromLabel(toLabel);
    setToCode(tempCode);
    setToLabel(tempLabel);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromCode || !toCode) {
      alert('Please select both source and destination stations');
      return;
    }
    const classParam = selectedClass !== 'ALL' ? `&travel_class=${selectedClass}` : '';
    navigate(`/trains/search?source=${fromCode}&destination=${toCode}&journey_date=${journeyDate}&quota=${quota}${classParam}`);
  };

  const popularRoutes = [
    { from: 'NDLS', to: 'BSB', label: 'New Delhi ➔ Varanasi', train: 'Vande Bharat Express' },
    { from: 'NDLS', to: 'MMCT', label: 'New Delhi ➔ Mumbai Central', train: 'Mumbai Rajdhani' },
    { from: 'NDLS', to: 'LKO', label: 'New Delhi ➔ Lucknow Charbagh', train: 'Lucknow Shatabdi' },
    { from: 'NDLS', to: 'DDN', label: 'New Delhi ➔ Dehradun', train: 'Dehradun Shatabdi' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-[#0B192C] via-[#1E3E62] to-[#0056B3] text-white pt-16 pb-28 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Abstract Background Accents */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#00C49F_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-cyan-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto relative z-10 text-center mb-10">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-cyan-300 mb-6">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Next-Gen Railway Ticketing Architecture</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Seamless Train Reservations.{' '}
            <span className="block bg-gradient-to-r from-cyan-300 via-sky-200 to-white bg-clip-text text-transparent">
              Engineered for Speed.
            </span>
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
            Real-time availability, transaction-safe booking holds, multi-passenger allocation, and instant PNR tracking with complete refund guarantees.
          </p>
        </div>

        {/* Search Widget Card */}
        <div className="max-w-5xl mx-auto relative z-20">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 text-slate-900 border border-slate-100">
            <form onSubmit={handleSearch} className="space-y-6">
              {/* Top Row: From, Swap, To */}
              <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-end">
                <div className="md:col-span-5">
                  <StationSelect
                    label="From Station"
                    value={fromLabel}
                    onChange={(code, label) => {
                      setFromCode(code);
                      setFromLabel(label);
                    }}
                    placeholder="Enter city or station code"
                    iconColor="text-blue-600"
                  />
                </div>

                {/* Swap Button */}
                <div className="md:col-span-1 flex justify-center pb-1">
                  <button
                    type="button"
                    onClick={handleSwapStations}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-cyan-500 hover:bg-cyan-50 text-slate-500 hover:text-cyan-600 transition-all shadow-xs"
                    title="Swap Source and Destination"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="md:col-span-5">
                  <StationSelect
                    label="To Station"
                    value={toLabel}
                    onChange={(code, label) => {
                      setToCode(code);
                      setToLabel(label);
                    }}
                    placeholder="Enter city or station code"
                    iconColor="text-cyan-600"
                  />
                </div>
              </div>

              {/* Bottom Row: Date, Class, Quota, Search Button */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Journey Date
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={journeyDate}
                      onChange={(e) => setJourneyDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Class
                  </label>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500 transition-all"
                  >
                    <option value="ALL">All Classes</option>
                    <option value="CC">AC Chair Car (CC)</option>
                    <option value="EC">Exec. Chair Car (EC)</option>
                    <option value="3A">AC 3 Tier (3A)</option>
                    <option value="2A">AC 2 Tier (2A)</option>
                    <option value="1A">AC First Class (1A)</option>
                    <option value="SL">Sleeper (SL)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Quota
                  </label>
                  <select
                    value={quota}
                    onChange={(e) => setQuota(e.target.value as QuotaType)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500 transition-all"
                  >
                    <option value="GN">General Quota (GN)</option>
                    <option value="TQ">Tatkal (TQ)</option>
                    <option value="LD">Ladies Quota (LD)</option>
                    <option value="SS">Senior Citizen (SS)</option>
                  </select>
                </div>

                <div>
                  <button
                    type="submit"
                    className="w-full py-2.5 px-6 rounded-xl bg-gradient-to-r from-blue-600 via-blue-700 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold text-sm shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center space-x-2 active:scale-[0.98]"
                  >
                    <Search className="w-4 h-4" />
                    <span>Search Trains</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Demo Credentials Quick-Access Pill Banner */}
      <div className="max-w-5xl mx-auto px-4 -mt-6 z-30 w-full">
        <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between text-xs gap-3">
          <div className="flex items-center space-x-2 text-amber-900 font-medium">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span className="font-bold">Evaluation Sandbox Accounts:</span>
            <span className="hidden md:inline text-amber-700">Passenger: <code className="bg-amber-100 px-1.5 py-0.5 rounded">passenger@railconnect.com</code> / <code className="bg-amber-100 px-1.5 py-0.5 rounded">Passenger@12345</code></span>
            <span className="hidden md:inline text-amber-700">• Admin: <code className="bg-amber-100 px-1.5 py-0.5 rounded">admin@railconnect.com</code> / <code className="bg-amber-100 px-1.5 py-0.5 rounded">Admin@12345</code></span>
          </div>
          <button
            onClick={() => navigate('/login')}
            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition-colors shadow-xs"
          >
            Quick Sign In
          </button>
        </div>
      </div>

      {/* Popular Routes Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Popular Express Routes
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Top booked sectors across Indian railway corridors
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {popularRoutes.map((r, idx) => (
            <button
              key={idx}
              onClick={() => {
                navigate(`/trains/search?source=${r.from}&destination=${r.to}&journey_date=${journeyDate}&quota=GN`);
              }}
              className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-cyan-500 hover:shadow-lg transition-all text-left flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                  <span className="font-mono font-bold text-slate-600">{r.from} ➔ {r.to}</span>
                  <MapPin className="w-3.5 h-3.5 text-cyan-500" />
                </div>
                <h4 className="text-base font-bold text-slate-900 group-hover:text-cyan-700 transition-colors">
                  {r.label}
                </h4>
                <p className="text-xs text-slate-500 mt-1">{r.train}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600 group-hover:text-cyan-600">
                <span>Check Availability</span>
                <span>➔</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Engineering Highlights / Architecture Features */}
      <div className="bg-slate-100/70 py-16 border-y border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Enterprise Railway Architecture
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Designed with stringent concurrency, seat allocation state-machines, and dynamic pricing algorithms.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                <Zap className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900 mb-2">Pessimistic Hold Strategy</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Prevents double-booking race conditions during high-volume checkouts using PostgreSQL row-level locks and 10-minute hold expiration cleanups.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900 mb-2">Automated Refund Engine</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Supports full and partial cancellations, calculated dynamically against journey departure windows with instant seat inventory re-stocking.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center mb-4">
                <Train className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900 mb-2">Segment-Level Routing</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Intermediate station matching verifies route sequence integrity, calculates exact inter-halt distances, and allows overlapping seat reuse.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
