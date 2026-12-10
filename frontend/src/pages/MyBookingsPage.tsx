import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Ticket, X, AlertTriangle, ArrowRight, Printer, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Booking } from '../types';

export const MyBookingsPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'UPCOMING' | 'COMPLETED' | 'CANCELLED'>('UPCOMING');
  const [searchPnr, setSearchPnr] = useState('');

  // Cancellation Modal State
  const [selectedBookingForCancel, setSelectedBookingForCancel] = useState<Booking | null>(null);
  const [selectedPaxIds, setSelectedPaxIds] = useState<number[]>([]);
  const [cancelReason, setCancelReason] = useState('Change of travel plan');
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchBookings = () => {
    setIsLoading(true);
    api.get('/bookings/my-bookings')
      .then((res) => setBookings(res.data))
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login?returnUrl=/my-bookings');
      return;
    }
    fetchBookings();
  }, [isAuthenticated]);

  const todayStr = new Date().toISOString().split('T')[0];

  const filteredBookings = bookings.filter((b) => {
    if (searchPnr && !b.pnr_number.includes(searchPnr.trim())) {
      return false;
    }

    if (activeTab === 'CANCELLED') {
      return b.booking_status === 'CANCELLED' || b.booking_status === 'PARTIALLY_CANCELLED';
    } else if (activeTab === 'UPCOMING') {
      return b.booking_status === 'CONFIRMED' && b.journey_date >= todayStr;
    } else if (activeTab === 'COMPLETED') {
      return b.booking_status === 'CONFIRMED' && b.journey_date < todayStr;
    }
    return true;
  });

  const handleOpenCancelModal = (booking: Booking) => {
    setSelectedBookingForCancel(booking);
    // By default, select all active passengers for cancellation
    const activeIds = booking.passengers
      .filter((p) => p.current_status !== 'CAN')
      .map((p) => p.id);
    setSelectedPaxIds(activeIds);
  };

  const handleConfirmCancel = async () => {
    if (!selectedBookingForCancel || selectedPaxIds.length === 0) return;

    try {
      setIsCancelling(true);
      const res = await api.post(`/bookings/${selectedBookingForCancel.id}/cancel`, {
        booking_id: selectedBookingForCancel.id,
        passenger_ids: selectedPaxIds,
        reason: cancelReason,
      });

      alert(res.data.message);
      setSelectedBookingForCancel(null);
      fetchBookings();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to cancel tickets');
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Reservation History
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage your upcoming journeys, download tickets, or request simulated refunds.
            </p>
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto">
            <input
              type="text"
              placeholder="Search by PNR..."
              value={searchPnr}
              onChange={(e) => setSearchPnr(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-medium focus:outline-none"
            />
            <button
              onClick={fetchBookings}
              className="p-2 bg-slate-200 hover:bg-slate-300 rounded-xl text-slate-700"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-2 border-b border-slate-200 pb-2">
          {(['UPCOMING', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Bookings List */}
        {isLoading ? (
          <div className="py-20 text-center">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-400">Loading your reservations...</p>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 max-w-md mx-auto shadow-sm">
            <Ticket className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-800">No {activeTab.toLowerCase()} bookings found</h3>
            <p className="text-xs text-slate-400 mt-1 mb-4">You have no reservations matching this category.</p>
            <Link
              to="/"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl"
            >
              Book a Train Now
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center space-x-3">
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 bg-blue-50 text-blue-800 rounded">
                      PNR: {b.pnr_number}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        b.booking_status === 'CONFIRMED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : b.booking_status === 'CANCELLED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {b.booking_status}
                    </span>
                    <span className="text-xs text-slate-400">• Journey: {b.journey_date}</span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {b.train_name} ({b.train_number})
                    </h3>
                    <p className="text-xs text-slate-500">
                      {b.from_station_name} ➔ {b.to_station_name} • Class: <strong>{b.travel_class}</strong> • Fare: <strong>₹{b.total_fare}</strong>
                    </p>
                  </div>

                  {/* Passengers Pill List */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {b.passengers.map((p) => (
                      <span
                        key={p.id}
                        className="text-[11px] font-medium px-2 py-1 bg-slate-100 rounded-lg text-slate-700"
                      >
                        {p.full_name} ({p.current_status}
                        {p.allocated_seat_number ? ` - ${p.allocated_coach}:${p.allocated_seat_number}` : ''})
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-3 w-full md:w-auto justify-end border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
                  <Link
                    to={`/booking/confirmation/${b.pnr_number}`}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors flex items-center space-x-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>View / Print</span>
                  </Link>

                  {b.booking_status !== 'CANCELLED' && (
                    <button
                      onClick={() => handleOpenCancelModal(b)}
                      className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-colors"
                    >
                      Cancel Ticket
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Cancellation Modal */}
        {selectedBookingForCancel && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-5 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2 text-rose-600 font-bold text-base">
                  <AlertTriangle className="w-5 h-5" />
                  <span>Cancel Reservation</span>
                </div>
                <button
                  onClick={() => setSelectedBookingForCancel(null)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-3">
                  Select passenger(s) to cancel from PNR: <strong>{selectedBookingForCancel.pnr_number}</strong>.
                </p>

                <div className="space-y-2 border border-slate-200 rounded-xl p-3 max-h-48 overflow-y-auto">
                  {selectedBookingForCancel.passengers
                    .filter((p) => p.current_status !== 'CAN')
                    .map((p) => {
                      const isSelected = selectedPaxIds.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 text-xs font-medium cursor-pointer"
                        >
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedPaxIds([...selectedPaxIds, p.id]);
                                } else {
                                  setSelectedPaxIds(selectedPaxIds.filter((id) => id !== p.id));
                                }
                              }}
                              className="rounded text-rose-600 focus:ring-rose-500"
                            />
                            <span>{p.full_name}</span>
                          </div>
                          <span className="text-slate-400 font-mono">
                            {p.allocated_coach ? `${p.allocated_coach}-${p.allocated_seat_number}` : p.current_status}
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Reason for Cancellation</label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                >
                  <option value="Change of travel plan">Change of travel plan</option>
                  <option value="Emergency medical situation">Emergency medical situation</option>
                  <option value="Booked alternate mode of transport">Booked alternate mode</option>
                  <option value="Duplicate booking made by mistake">Duplicate booking</option>
                </select>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 text-[11px] text-amber-800">
                * Simulated refund will be processed immediately according to cancellation fee deduction rules.
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedBookingForCancel(null)}
                  className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Keep Booking
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  disabled={isCancelling || selectedPaxIds.length === 0}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors"
                >
                  {isCancelling ? 'Processing Cancellation...' : `Confirm Cancel (${selectedPaxIds.length})`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
