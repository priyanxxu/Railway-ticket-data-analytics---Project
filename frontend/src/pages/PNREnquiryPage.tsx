import React, { useState } from 'react';
import { Search, Ticket, AlertCircle, Train, CheckCircle2, MapPin, Printer } from 'lucide-react';
import api from '../services/api';
import { Booking } from '../types';

export const PNREnquiryPage: React.FC = () => {
  const [pnrInput, setPnrInput] = useState('');
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pnrInput.trim()) return;

    setErrorMsg(null);
    setIsLoading(true);

    try {
      const cleanPnr = pnrInput.replace('-', '').trim();
      const res = await api.get(`/pnr/${cleanPnr}`);
      setBooking(res.data);
    } catch (err: any) {
      setBooking(null);
      setErrorMsg(err.response?.data?.detail || 'PNR not found or invalid 10-digit number.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto shadow-md">
            <Ticket className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Passenger Name Record (PNR) Status
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Check live confirmation status, allocated coach, and seat numbers for your booking.
          </p>
        </div>

        {/* PNR Search Box */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
          <form onSubmit={handleSearch} className="space-y-4">
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
              Enter 10-Digit PNR Number
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                required
                maxLength={10}
                value={pnrInput}
                onChange={(e) => setPnrInput(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 2458910243"
                className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-base font-mono font-bold tracking-wider text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 active:scale-95"
              >
                <Search className="w-4 h-4" />
                <span>{isLoading ? 'Checking...' : 'Check Status'}</span>
              </button>
            </div>

            {/* Quick Demo Pill */}
            <div className="pt-2 flex items-center space-x-2 text-xs text-slate-500">
              <span>Quick Sample:</span>
              <button
                type="button"
                onClick={() => setPnrInput('2458910243')}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-md font-mono text-blue-700 font-semibold"
              >
                2458910243
              </button>
            </div>
          </form>
        </div>

        {errorMsg && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-800 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Status Card Results */}
        {booking && (
          <div className="bg-white rounded-3xl shadow-md border border-slate-200 overflow-hidden space-y-6 p-6 sm:p-8 animate-in fade-in duration-200">
            {/* Top Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-slate-100">
              <div>
                <span className="text-xs font-mono font-bold text-blue-700">#{booking.train_number}</span>
                <h3 className="text-xl font-bold text-slate-900">{booking.train_name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Class: <strong>{booking.travel_class}</strong> • Quota: <strong>{booking.quota}</strong> • Date: <strong>{booking.journey_date}</strong>
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-xs font-semibold text-slate-400 block uppercase">Booking Status</span>
                <span className="inline-block mt-0.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  {booking.booking_status}
                </span>
              </div>
            </div>

            {/* Passenger List */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Passenger Status & Allocation
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Name</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Coach</th>
                      <th className="py-2.5 px-3">Berth / Seat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {booking.passengers.map((p, i) => (
                      <tr key={p.id}>
                        <td className="py-2.5 px-3 font-bold text-slate-400">{i + 1}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{p.full_name}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-bold">
                            {p.current_status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                          {p.allocated_coach || 'N/A'}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-800">
                          {p.allocated_seat_number ? (
                            <span>{p.allocated_seat_number} ({p.allocated_berth_type?.replace('_', ' ')})</span>
                          ) : (
                            <span>Waitlist #{p.rac_or_wl_number}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Print or View CTA */}
            <div className="pt-4 flex justify-end">
              <a
                href={`/booking/confirmation/${booking.pnr_number}`}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>View Full E-Ticket</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
