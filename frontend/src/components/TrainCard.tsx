import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, ArrowRight, Train, Calendar, Info, LayoutGrid } from 'lucide-react';
import { TrainSearchResult, TravelClass } from '../types';
import { ScheduleModal } from './ScheduleModal';
import { SeatMapModal } from './SeatMapModal';

interface TrainCardProps {
  train: TrainSearchResult;
  journeyDate: string;
  sourceStationId?: number;
  destStationId?: number;
  onSelectBooking?: (train: TrainSearchResult, travelClass: TravelClass) => void;
}

export const TrainCard: React.FC<TrainCardProps> = ({
  train,
  journeyDate,
  sourceStationId,
  destStationId,
  onSelectBooking
}) => {
  const navigate = useNavigate();
  const [showSchedule, setShowSchedule] = useState(false);
  const [showSeatMapClass, setShowSeatMapClass] = useState<TravelClass | null>(null);

  const getTrainTypeBadge = (type: string) => {
    switch (type) {
      case 'VANDE_BHARAT':
        return 'bg-gradient-to-r from-orange-500 to-amber-500 text-white';
      case 'RAJDHANI':
        return 'bg-gradient-to-r from-red-600 to-rose-600 text-white';
      case 'SHATABDI':
        return 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white';
      case 'SUPERFAST':
        return 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white';
      default:
        return 'bg-slate-700 text-white';
    }
  };

  const getAvailabilityBadge = (status: string) => {
    if (status.includes('AVAILABLE')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    } else if (status.includes('RAC')) {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    } else if (status.includes('WL')) {
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    }
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  const handleBook = (travelClass: TravelClass) => {
    if (onSelectBooking) {
      onSelectBooking(train, travelClass);
    } else {
      navigate(`/booking/checkout?train_id=${train.train_id}&class=${travelClass}&date=${journeyDate}&from=${train.from_station_code}&to=${train.to_station_code}`);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl shadow-sm hover:shadow-md border border-slate-200/80 transition-all overflow-hidden">
        {/* Top Header Bar */}
        <div className="px-6 py-3.5 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-3">
            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${getTrainTypeBadge(train.train_type)}`}>
              {train.train_type.replace('_', ' ')}
            </span>
            <span className="text-sm font-mono font-bold text-slate-800">
              #{train.train_number}
            </span>
            <h3 className="text-base font-bold text-slate-900">{train.train_name}</h3>
          </div>

          <div className="flex items-center space-x-3 text-xs text-slate-500">
            <span className="hidden sm:inline">Runs: {train.runs_on_days}</span>
            <button
              onClick={() => setShowSchedule(true)}
              className="text-cyan-600 hover:text-cyan-700 font-semibold flex items-center space-x-1"
            >
              <Info className="w-3.5 h-3.5" />
              <span>Route & Halts</span>
            </button>
          </div>
        </div>

        {/* Journey Timeline */}
        <div className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            {/* Departure */}
            <div className="min-w-[120px]">
              <span className="text-2xl font-extrabold text-slate-900">{train.departure_time}</span>
              <p className="text-sm font-semibold text-slate-800">{train.from_station_name}</p>
              <p className="text-xs font-mono font-bold text-slate-500">{train.from_station_code}</p>
            </div>

            {/* Duration Indicator */}
            <div className="flex-1 max-w-xs w-full flex flex-col items-center px-4">
              <span className="text-xs font-semibold text-slate-500 mb-1 flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{train.duration_formatted}</span>
              </span>
              <div className="w-full flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-cyan-500" />
                <div className="flex-1 border-t-2 border-dashed border-slate-300 relative">
                  <ArrowRight className="w-4 h-4 text-slate-400 absolute right-0 -top-2" />
                </div>
                <div className="w-2 h-2 rounded-full bg-blue-600" />
              </div>
              <span className="text-[11px] text-slate-400 mt-1">{train.distance_km} km</span>
            </div>

            {/* Arrival */}
            <div className="min-w-[120px] text-left sm:text-right">
              <div className="flex items-center sm:justify-end space-x-1.5">
                <span className="text-2xl font-extrabold text-slate-900">{train.arrival_time}</span>
                {train.day_offset > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded">
                    +{train.day_offset} Day
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-slate-800">{train.to_station_name}</p>
              <p className="text-xs font-mono font-bold text-slate-500">{train.to_station_code}</p>
            </div>
          </div>

          {/* Classes & Fares Matrix */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Available Travel Classes & Fares
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {train.classes.map((cls) => (
                <div
                  key={cls.travel_class}
                  className="p-3 rounded-xl border border-slate-200 hover:border-cyan-500/80 bg-slate-50/50 hover:bg-cyan-50/20 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold text-slate-900">{cls.travel_class}</span>
                      <span className="text-xs font-extrabold text-blue-700">₹{cls.total_fare}</span>
                    </div>
                    <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded border ${getAvailabilityBadge(cls.status)}`}>
                      {cls.status}
                    </span>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setShowSeatMapClass(cls.travel_class)}
                      className="text-[10px] text-slate-500 hover:text-cyan-700 font-medium flex items-center space-x-0.5"
                      title="View seat layout"
                    >
                      <LayoutGrid className="w-3 h-3" />
                      <span>Layout</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBook(cls.travel_class)}
                      className="px-2.5 py-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white text-[11px] font-bold rounded-lg shadow-xs transition-transform active:scale-95"
                    >
                      Book
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showSchedule && (
        <ScheduleModal
          trainId={train.train_id}
          trainName={train.train_name}
          trainNumber={train.train_number}
          onClose={() => setShowSchedule(false)}
        />
      )}

      {showSeatMapClass && sourceStationId && destStationId && (
        <SeatMapModal
          trainId={train.train_id}
          trainName={train.train_name}
          sourceStationId={sourceStationId}
          destStationId={destStationId}
          journeyDate={journeyDate}
          travelClass={showSeatMapClass}
          onClose={() => setShowSeatMapClass(null)}
        />
      )}
    </>
  );
};
