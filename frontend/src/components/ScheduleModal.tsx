import React, { useState, useEffect } from 'react';
import { X, Clock, MapPin, Milestone, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { TrainStop } from '../types';

interface ScheduleModalProps {
  trainId: number;
  trainName: string;
  trainNumber: string;
  onClose: () => void;
}

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  trainId,
  trainName,
  trainNumber,
  onClose,
}) => {
  const [stops, setStops] = useState<TrainStop[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/trains/${trainId}/schedule`)
      .then((res) => setStops(res.data))
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [trainId]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-[#0B192C] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono font-bold bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded">
                #{trainNumber}
              </span>
              <h3 className="text-lg font-bold">{trainName}</h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Route Timeline & Halts</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Schedule List */}
        <div className="p-6 overflow-y-auto divide-y divide-slate-100">
          {isLoading ? (
            <div className="py-12 text-center text-slate-400 text-sm flex flex-col items-center justify-center space-y-2">
              <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              <span>Loading route schedule...</span>
            </div>
          ) : stops.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-sm">
              No stop schedule found for this train.
            </div>
          ) : (
            stops.map((stop, index) => {
              const isFirst = index === 0;
              const isLast = index === stops.length - 1;

              return (
                <div key={stop.id} className="py-3 flex items-center justify-between hover:bg-slate-50/70 px-2 rounded-lg transition-colors">
                  <div className="flex items-center space-x-3.5">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                          isFirst
                            ? 'bg-emerald-500 text-white'
                            : isLast
                            ? 'bg-rose-500 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {stop.stop_sequence}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-slate-900 text-sm">
                          {stop.station?.name || `Station #${stop.station_id}`}
                        </span>
                        <span className="text-xs font-mono px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">
                          {stop.station?.code}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 flex items-center space-x-2 mt-0.5">
                        <span>{stop.distance_from_source_km} km</span>
                        {stop.day_offset > 0 && (
                          <span className="text-amber-600 font-medium">+Day {stop.day_offset}</span>
                        )}
                        {stop.halt_minutes > 0 && (
                          <span>• Halt: {stop.halt_minutes} min</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-medium text-slate-600">
                      Arr: <span className="font-bold text-slate-900">{stop.arrival_time || 'Source'}</span>
                    </div>
                    <div className="text-xs font-medium text-slate-600">
                      Dep: <span className="font-bold text-slate-900">{stop.departure_time || 'Dest'}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 text-white text-xs font-semibold rounded-lg hover:bg-slate-700 transition-colors"
          >
            Close Schedule
          </button>
        </div>
      </div>
    </div>
  );
};
