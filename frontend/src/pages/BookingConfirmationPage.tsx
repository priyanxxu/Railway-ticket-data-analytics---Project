import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Printer, Download, Share2, Train, MapPin, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { Booking } from '../types';

export const BookingConfirmationPage: React.FC = () => {
  const { pnr } = useParams<{ pnr: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!pnr) return;
    api.get(`/pnr/${pnr}`)
      .then((res) => setBooking(res.data))
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [pnr]);

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-slate-50 py-16 text-center">
        <p className="text-slate-600 font-semibold">Booking not found for PNR: {pnr}</p>
        <Link to="/" className="text-blue-600 font-bold text-xs mt-2 inline-block">Return to Home</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Success Banner (hidden on print) */}
        <div className="no-print bg-emerald-500 text-white rounded-3xl p-6 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3 text-center sm:text-left">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Booking Confirmed Successfully!</h2>
              <p className="text-xs text-emerald-100">
                Your ticket has been booked and seats confirmed. An electronic copy has been dispatched.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-white text-emerald-800 text-xs font-bold rounded-xl shadow-xs hover:bg-emerald-50 transition-colors flex items-center space-x-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print Ticket</span>
            </button>
          </div>
        </div>

        {/* Printable Ticket Container */}
        <div className="bg-white rounded-3xl shadow-md border border-slate-200 overflow-hidden print:shadow-none print:border-slate-400">
          {/* Ticket Header */}
          <div className="bg-[#0B192C] text-white p-6 sm:p-8 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
                <Train className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight">RAILCONNECT E-TICKET</span>
                <p className="text-[10px] text-cyan-300 tracking-wider uppercase font-semibold">Electronic Reservation Slip (ERS)</p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase text-slate-400 block font-semibold">10-Digit PNR Number</span>
              <span className="text-xl sm:text-2xl font-mono font-extrabold text-cyan-400 tracking-wider">
                {booking.pnr_number}
              </span>
            </div>
          </div>

          {/* Journey Section */}
          <div className="p-6 sm:p-8 border-b border-slate-100 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div>
                <span className="text-xs font-mono font-bold text-blue-700">#{booking.train_number}</span>
                <h3 className="text-lg font-bold text-slate-900">{booking.train_name}</h3>
                <p className="text-xs text-slate-500">
                  Class: <strong className="text-slate-800">{booking.travel_class}</strong> • Quota: <strong className="text-slate-800">{booking.quota}</strong>
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-xs font-semibold text-slate-400 block uppercase">Date of Journey</span>
                <span className="text-sm font-bold text-slate-900">{booking.journey_date}</span>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                  {booking.booking_status}
                </span>
              </div>
            </div>

            {/* Boarding and Destination Points */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="p-4 rounded-xl border border-slate-100 bg-white shadow-xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center space-x-1">
                  <MapPin className="w-3 h-3 text-blue-600" />
                  <span>Origin / Boarding Station</span>
                </span>
                <p className="text-base font-bold text-slate-900 mt-1">{booking.from_station_name} ({booking.from_station_code})</p>
                <p className="text-xs text-slate-500 mt-0.5">Scheduled Departure: <strong>{booking.departure_time || '06:00'}</strong></p>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 bg-white shadow-xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center space-x-1">
                  <MapPin className="w-3 h-3 text-cyan-600" />
                  <span>Destination Station</span>
                </span>
                <p className="text-base font-bold text-slate-900 mt-1">{booking.to_station_name} ({booking.to_station_code})</p>
                <p className="text-xs text-slate-500 mt-0.5">Scheduled Arrival: <strong>{booking.arrival_time || '14:00'}</strong></p>
              </div>
            </div>
          </div>

          {/* Passenger Table */}
          <div className="p-6 sm:p-8 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Passenger & Berth Allocation Details
            </h4>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Passenger Name</th>
                    <th className="py-3 px-4">Age / Gender</th>
                    <th className="py-3 px-4">Booking Status</th>
                    <th className="py-3 px-4">Allocated Coach</th>
                    <th className="py-3 px-4">Seat / Berth</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {booking.passengers.map((p, idx) => (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-bold text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{p.full_name}</td>
                      <td className="py-3 px-4">{p.age} / {p.gender}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold">
                          {p.current_status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-blue-700">
                        {p.allocated_coach || 'N/A'}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {p.allocated_seat_number ? (
                          <span>
                            Seat {p.allocated_seat_number} ({p.allocated_berth_type?.replace('_', ' ') || 'BERTH'})
                          </span>
                        ) : (
                          <span className="text-slate-400">Waitlist #{p.rac_or_wl_number}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Fare and Barcode Footer */}
          <div className="p-6 sm:p-8 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-xs text-slate-500">Total Transaction Amount</span>
              <p className="text-2xl font-extrabold text-blue-800">₹{booking.total_fare}</p>
              <p className="text-[10px] text-slate-400">Payment Verified (Simulated Instant Confirmation)</p>
            </div>

            {/* Simulated Digital Security Hash */}
            <div className="text-center sm:text-right">
              <div className="inline-block bg-slate-900 text-white font-mono text-[9px] px-3 py-1.5 rounded tracking-widest">
                VERIFIED-SHA256-{booking.pnr_number}
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Present valid original photo identity during journey</p>
            </div>
          </div>
        </div>

        {/* Bottom Actions (hidden in print) */}
        <div className="no-print flex justify-between items-center pt-4">
          <Link
            to="/my-bookings"
            className="text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
          >
            ← View All My Bookings
          </Link>

          <Link
            to="/"
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all"
          >
            Book Another Journey
          </Link>
        </div>
      </div>
    </div>
  );
};
