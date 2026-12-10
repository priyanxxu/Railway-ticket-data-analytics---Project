import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Filter, ArrowUpDown, RefreshCw, Train, AlertCircle, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import { TrainSearchResult, TravelClass, QuotaType } from '../types';
import { TrainCard } from '../components/TrainCard';

export const SearchResultsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const source = searchParams.get('source') || 'NDLS';
  const destination = searchParams.get('destination') || 'BSB';
  const journeyDate = searchParams.get('journey_date') || new Date().toISOString().split('T')[0];
  const quota = (searchParams.get('quota') as QuotaType) || 'GN';
  const initialClass = searchParams.get('travel_class') || '';

  const [trains, setTrains] = useState<TrainSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Sorting state
  const [classFilter, setClassFilter] = useState<string>(initialClass);
  const [trainTypeFilter, setTrainTypeFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'departure' | 'arrival' | 'duration' | 'fare'>('departure');

  // Load source and dest stations metadata to pass to SeatMapModal
  const [sourceStationId, setSourceStationId] = useState<number | undefined>(undefined);
  const [destStationId, setDestStationId] = useState<number | undefined>(undefined);

  useEffect(() => {
    // Resolve station IDs
    api.get('/stations').then((res) => {
      const src = res.data.find((s: any) => s.code.toUpperCase() === source.toUpperCase());
      const dst = res.data.find((s: any) => s.code.toUpperCase() === destination.toUpperCase());
      if (src) setSourceStationId(src.id);
      if (dst) setDestStationId(dst.id);
    }).catch(() => {});
  }, [source, destination]);

  const fetchTrains = () => {
    setIsLoading(true);
    setError(null);
    let url = `/trains/search?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}&journey_date=${journeyDate}&quota=${quota}`;
    if (classFilter && classFilter !== 'ALL') {
      url += `&travel_class=${classFilter}`;
    }

    api
      .get(url)
      .then((res) => setTrains(res.data))
      .catch((err) => {
        setError(err.response?.data?.detail || 'Failed to fetch trains');
        setTrains([]);
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchTrains();
  }, [source, destination, journeyDate, quota, classFilter]);

  // Apply sorting and train type filter
  let processedTrains = [...trains];
  if (trainTypeFilter !== 'ALL') {
    processedTrains = processedTrains.filter((t) => t.train_type === trainTypeFilter);
  }

  processedTrains.sort((a, b) => {
    if (sortBy === 'departure') {
      return a.departure_time.localeCompare(b.departure_time);
    } else if (sortBy === 'arrival') {
      return a.arrival_time.localeCompare(b.arrival_time);
    } else if (sortBy === 'duration') {
      return a.duration_minutes - b.duration_minutes;
    } else if (sortBy === 'fare') {
      const minFareA = Math.min(...a.classes.map((c) => c.total_fare), 99999);
      const minFareB = Math.min(...b.classes.map((c) => c.total_fare), 99999);
      return minFareA - minFareB;
    }
    return 0;
  });

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Search Header Banner */}
        <div className="bg-[#0B192C] text-white rounded-3xl p-6 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/')}
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition-colors"
              title="Change search"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center space-x-2 text-xs font-semibold text-cyan-300 uppercase tracking-wider">
                <span>Journey Corridor</span>
                <span>•</span>
                <span>Quota: {quota}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold mt-0.5">
                {source} ➔ {destination}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Date: <span className="text-white font-semibold">{journeyDate}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors"
            >
              Modify Search
            </button>
            <button
              onClick={fetchTrains}
              className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-colors"
              title="Refresh availability"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filters and Sorting Controls */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80 flex flex-wrap items-center justify-between gap-4 text-xs font-semibold text-slate-600">
          {/* Class Filter Pills */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-slate-400">Class:</span>
            {['ALL', 'CC', 'EC', '3A', '2A', '1A', 'SL'].map((c) => (
              <button
                key={c}
                onClick={() => setClassFilter(c === 'ALL' ? '' : c)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  (c === 'ALL' && !classFilter) || classFilter === c
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Sort & Train Type Filters */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={trainTypeFilter}
                onChange={(e) => setTrainTypeFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 font-medium focus:outline-none"
              >
                <option value="ALL">All Train Types</option>
                <option value="VANDE_BHARAT">Vande Bharat</option>
                <option value="RAJDHANI">Rajdhani Express</option>
                <option value="SHATABDI">Shatabdi Express</option>
                <option value="SUPERFAST">Superfast</option>
                <option value="EXPRESS">Express</option>
              </select>
            </div>

            <div className="flex items-center space-x-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 font-medium focus:outline-none"
              >
                <option value="departure">Sort: Departure Time</option>
                <option value="arrival">Sort: Arrival Time</option>
                <option value="duration">Sort: Fastest Duration</option>
                <option value="fare">Sort: Lowest Fare</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results List */}
        {isLoading ? (
          <div className="py-24 text-center">
            <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-base font-semibold text-slate-800">Searching running trains and live seat inventory...</p>
            <p className="text-xs text-slate-400 mt-1">Checking segment overlaps & dynamic reservation rules</p>
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center text-rose-800 max-w-xl mx-auto">
            <AlertCircle className="w-8 h-8 text-rose-600 mx-auto mb-2" />
            <h3 className="text-base font-bold">No Trains Found</h3>
            <p className="text-xs text-rose-600 mt-1">{error}</p>
            <button
              onClick={() => navigate('/')}
              className="mt-4 px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 transition-colors"
            >
              Modify Station Search
            </button>
          </div>
        ) : processedTrains.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-200 max-w-xl mx-auto shadow-sm">
            <Train className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No Operating Trains Found</h3>
            <p className="text-xs text-slate-400 mt-1">
              There are no direct running trains between {source} and {destination} on {journeyDate}.
            </p>
            <button
              onClick={() => navigate('/')}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors"
            >
              Change Stations or Dates
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-slate-500 px-1">
              Found {processedTrains.length} direct trains operating on {journeyDate}
            </p>
            {processedTrains.map((train) => (
              <TrainCard
                key={train.train_id}
                train={train}
                journeyDate={journeyDate}
                sourceStationId={sourceStationId}
                destStationId={destStationId}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
