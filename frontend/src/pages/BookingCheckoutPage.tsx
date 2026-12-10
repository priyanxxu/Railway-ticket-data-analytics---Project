import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { User, Plus, Trash2, ArrowRight, ShieldCheck, Clock, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { TravelClass, PassengerInput } from '../types';

export const BookingCheckoutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const trainId = parseInt(searchParams.get('train_id') || '0', 10);
  const travelClass = (searchParams.get('class') as TravelClass) || 'CC';
  const journeyDate = searchParams.get('date') || '';
  const fromCode = searchParams.get('from') || '';
  const toCode = searchParams.get('to') || '';

  const [trainInfo, setTrainInfo] = useState<any>(null);
  const [sourceStation, setSourceStation] = useState<any>(null);
  const [destStation, setDestStation] = useState<any>(null);
  const [farePerPax, setFarePerPax] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Contact details
  const [contactEmail, setContactEmail] = useState(user?.email || 'passenger@railconnect.com');
  const [contactPhone, setContactPhone] = useState(user?.profile?.phone_number || '+91-9876543210');

  // Multi-passengers list
  const [passengers, setPassengers] = useState<PassengerInput[]>([
    {
      full_name: user?.profile?.full_name || 'Aarav Sharma',
      age: 28,
      gender: 'MALE',
      berth_preference: travelClass.includes('C') ? 'WINDOW' : 'LOWER',
      special_assistance: ''
    }
  ]);

  useEffect(() => {
    if (!isAuthenticated) {
      // If not logged in, redirect to login with return url
      navigate(`/login?returnUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }

    if (!trainId || !fromCode || !toCode) {
      navigate('/');
      return;
    }

    Promise.all([
      api.get(`/trains/${trainId}`),
      api.get('/stations')
    ]).then(([trainRes, stationsRes]) => {
      setTrainInfo(trainRes.data);
      const stations = stationsRes.data;
      const src = stations.find((s: any) => s.code.toUpperCase() === fromCode.toUpperCase());
      const dst = stations.find((s: any) => s.code.toUpperCase() === toCode.toUpperCase());
      setSourceStation(src);
      setDestStation(dst);

      if (src && dst) {
        api.get(`/availability?train_id=${trainId}&source_station_id=${src.id}&destination_station_id=${dst.id}&journey_date=${journeyDate}&travel_class=${travelClass}`)
          .then(availRes => setFarePerPax(availRes.data.total_fare))
          .catch(() => setFarePerPax(650.0));
      }
    }).catch((err) => {
      console.error(err);
      setErrorMsg('Failed to load booking details');
    }).finally(() => {
      setIsLoading(false);
    });
  }, [trainId, fromCode, toCode, isAuthenticated]);

  const addPassenger = () => {
    if (passengers.length >= 6) {
      alert('Maximum 6 passengers allowed per booking');
      return;
    }
    setPassengers([
      ...passengers,
      {
        full_name: '',
        age: 25,
        gender: 'MALE',
        berth_preference: travelClass.includes('C') ? 'WINDOW' : 'LOWER',
        special_assistance: ''
      }
    ]);
  };

  const removePassenger = (index: number) => {
    if (passengers.length === 1) {
      alert('At least one passenger is required');
      return;
    }
    setPassengers(passengers.filter((_, i) => i !== index));
  };

  const updatePassenger = (index: number, field: keyof PassengerInput, value: any) => {
    const updated = [...passengers];
    updated[index] = { ...updated[index], [field]: value };
    setPassengers(updated);
  };

  const totalFare = roundToTwo(farePerPax * passengers.length);

  function roundToTwo(num: number) {
    return Math.round((num + Number.EPSILON) * 100) / 100;
  }

  const handleSubmitHold = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validate passengers
    for (const p of passengers) {
      if (!p.full_name.trim()) {
        setErrorMsg('Please enter valid names for all passengers');
        return;
      }
      if (p.age < 1 || p.age > 120) {
        setErrorMsg('Please enter valid age between 1 and 120');
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const payload = {
        train_id: trainId,
        source_station_id: sourceStation.id,
        destination_station_id: destStation.id,
        journey_date: journeyDate,
        travel_class: travelClass,
        quota: 'GN',
        contact_email: contactEmail,
        contact_phone: contactPhone,
        passengers: passengers
      };

      const res = await api.post('/bookings/hold', payload);
      const bookingData = res.data;

      // Navigate to payment simulation page
      navigate(`/booking/payment/${bookingData.booking_id}`);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to place seat hold. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-700">Preparing booking checkout...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Title */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Review Journey & Passenger Details
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Fill in passenger records to temporarily reserve your berths. Seats are held for 10 minutes upon confirmation.
          </p>
        </div>

        {errorMsg && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-3 text-rose-800 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmitHold} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left 2 Cols: Passenger and Contact info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Train Banner Card */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2 text-xs font-mono font-bold text-blue-700">
                  <span>#{trainInfo?.train_number}</span>
                  <span>•</span>
                  <span>Class {travelClass}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">{trainInfo?.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {fromCode} ({sourceStation?.name}) ➔ {toCode} ({destStation?.name})
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-xs font-semibold text-slate-400 block uppercase">Journey Date</span>
                <span className="text-sm font-bold text-slate-900">{journeyDate}</span>
              </div>
            </div>

            {/* Passengers Box */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Passenger Records</h3>
                  <p className="text-xs text-slate-400">Add up to 6 travelers per booking</p>
                </div>
                <button
                  type="button"
                  onClick={addPassenger}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Passenger</span>
                </button>
              </div>

              <div className="space-y-4">
                {passengers.map((pax, index) => (
                  <div key={index} className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-2xl relative space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Passenger #{index + 1}
                      </span>
                      {passengers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removePassenger(index)}
                          className="text-rose-500 hover:text-rose-700 text-xs flex items-center space-x-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Full Name</label>
                        <input
                          type="text"
                          required
                          value={pax.full_name}
                          onChange={(e) => updatePassenger(index, 'full_name', e.target.value)}
                          placeholder="As on Government Photo ID"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Age</label>
                        <input
                          type="number"
                          required
                          min={1}
                          max={120}
                          value={pax.age}
                          onChange={(e) => updatePassenger(index, 'age', parseInt(e.target.value) || 0)}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Gender</label>
                        <select
                          value={pax.gender}
                          onChange={(e) => updatePassenger(index, 'gender', e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                        >
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Berth Preference</label>
                        <select
                          value={pax.berth_preference || ''}
                          onChange={(e) => updatePassenger(index, 'berth_preference', e.target.value || null)}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                        >
                          <option value="">No Preference</option>
                          {travelClass.includes('C') ? (
                            <>
                              <option value="WINDOW">Window</option>
                              <option value="AISLE">Aisle</option>
                            </>
                          ) : (
                            <>
                              <option value="LOWER">Lower Berth</option>
                              <option value="MIDDLE">Middle Berth</option>
                              <option value="UPPER">Upper Berth</option>
                              <option value="SIDE_LOWER">Side Lower</option>
                              <option value="SIDE_UPPER">Side Upper</option>
                            </>
                          )}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Contact Details Card */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
              <h3 className="text-base font-bold text-slate-900">Ticket Delivery & Contact Info</h3>
              <p className="text-xs text-slate-400">E-tickets and SMS confirmations will be sent here.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Col: Fare Summary Card */}
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4 sticky top-24">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                Fare Summary
              </h3>

              <div className="space-y-2.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Fare per Passenger</span>
                  <span className="font-semibold text-slate-800">₹{farePerPax}</span>
                </div>
                <div className="flex justify-between">
                  <span>Passenger Count</span>
                  <span className="font-semibold text-slate-800">{passengers.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Reservation & SF Charges</span>
                  <span className="font-semibold text-emerald-600">Included</span>
                </div>
                <div className="flex justify-between">
                  <span>Goods & Services Tax (GST)</span>
                  <span className="font-semibold text-emerald-600">Included</span>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-sm">
                  <span className="font-bold text-slate-900">Total Payable Fare</span>
                  <span className="text-xl font-extrabold text-blue-700">₹{totalFare}</span>
                </div>
              </div>

              {/* Hold Warning */}
              <div className="p-3 bg-cyan-50 border border-cyan-200/80 rounded-xl text-[11px] text-cyan-800 flex items-start space-x-2">
                <Clock className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                <span>
                  After clicking proceed, seats will be temporarily held for <strong>10 minutes</strong> while you complete simulated payment.
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 active:scale-95"
              >
                {isSubmitting ? (
                  <span>Reserving Seats...</span>
                ) : (
                  <>
                    <span>Proceed to Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
