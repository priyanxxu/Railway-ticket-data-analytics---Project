import React, { useState, useEffect } from 'react';
import { X, Check, Armchair } from 'lucide-react';
import api from '../services/api';
import { TravelClass } from '../types';

interface SeatMapModalProps {
  trainId: number;
  trainName: string;
  sourceStationId: number;
  destStationId: number;
  journeyDate: string;
  travelClass: TravelClass;
  onClose: () => void;
}

interface SeatMapItem {
  coach_code: string;
  seat_number: number;
  berth_type: string;
  is_available: boolean;
}

export const SeatMapModal: React.FC<SeatMapModalProps> = ({
  trainId,
  trainName,
  sourceStationId,
  destStationId,
  journeyDate,
  travelClass,
  onClose,
}) => {
  const [seats, setSeats] = useState<SeatMapItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCoach, setSelectedCoach] = useState<string>('');

  useEffect(() => {
    api
      .get(
        `/availability?train_id=${trainId}&source_station_id=${sourceStationId}&destination_station_id=${destStationId}&journey_date=${journeyDate}&travel_class=${travelClass}&include_seat_map=true`
      )
      .then((res) => {
        const seatList: SeatMapItem[] = res.data.seat_map || [];
        setSeats(seatList);
        if (seatList.length > 0) {
          setSelectedCoach(seatList[0].coach_code);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [trainId, sourceStationId, destStationId, journeyDate, travelClass]);

  const coaches = Array.from(new Set(seats.map((s) => s.coach_code)));
  const filteredSeats = seats.filter((s) => s.coach_code === selectedCoach);

  const availableCount = filteredSeats.filter((s) => s.is_available).length;
  const bookedCount = filteredSeats.length - availableCount;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-[#0B192C] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Interactive Coach Seat Layout</h3>
            <p className="text-xs text-slate-400">
              {trainName} • Class {travelClass} • Date: {journeyDate}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Coach Selector & Legend */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-slate-600">Select Coach:</span>
            {coaches.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCoach(c)}
                className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                  selectedCoach === c
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-4 text-xs font-medium">
            <div className="flex items-center space-x-1.5">
              <div className="w-3.5 h-3.5 rounded bg-emerald-500 text-white flex items-center justify-center text-[10px]" />
              <span className="text-slate-600">Available ({availableCount})</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <div className="w-3.5 h-3.5 rounded bg-slate-200 text-slate-400 flex items-center justify-center text-[10px]" />
              <span className="text-slate-600">Occupied ({bookedCount})</span>
            </div>
          </div>
        </div>

        {/* Seat Layout Grid */}
        <div className="p-6 overflow-y-auto">
          {isLoading ? (
            <div className="py-12 text-center text-slate-400 text-sm flex flex-col items-center justify-center space-y-2">
              <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              <span>Loading coach layout...</span>
            </div>
          ) : filteredSeats.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              No seat records available for this coach.
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
              {filteredSeats.map((seat) => (
                <div
                  key={seat.seat_number}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center text-center transition-all ${
                    seat.is_available
                      ? 'bg-emerald-50/60 border-emerald-300 text-emerald-900 hover:border-emerald-500 hover:shadow-sm'
                      : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-80'
                  }`}
                >
                  <Armchair className={`w-5 h-5 mb-1 ${seat.is_available ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span className="text-xs font-bold">{seat.coach_code}-{seat.seat_number}</span>
                  <span className="text-[10px] font-medium uppercase tracking-tight opacity-75">
                    {seat.berth_type.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500">
          <span>* Actual seat allocation is executed dynamically based on chosen berth preference.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 text-white text-xs font-semibold rounded-lg hover:bg-slate-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
