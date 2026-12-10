import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { QrCode, CreditCard, Landmark, Wallet, ShieldAlert, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import { Booking } from '../types';

export const PaymentSimulationPage: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState<'UPI' | 'CARD' | 'NETBANKING' | 'WALLET'>('UPI');
  const [upiId, setUpiId] = useState('passenger@upi');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8892');
  const [isProcessing, setIsProcessing] = useState(false);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState(599); // 10 minutes

  useEffect(() => {
    if (!bookingId) {
      navigate('/');
      return;
    }

    api.get(`/bookings/${bookingId}`)
      .then((res) => {
        setBooking(res.data);
      })
      .catch((err) => {
        console.error(err);
        alert('Booking not found or expired');
        navigate('/');
      })
      .finally(() => setIsLoading(false));
  }, [bookingId]);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleConfirmPayment = async (simulateFailure: boolean = false) => {
    if (!booking) return;

    try {
      setIsProcessing(true);
      const payload = {
        booking_id: booking.id,
        transaction_reference: `TXN-${booking.pnr_number}-${Date.now().toString().slice(-6)}`,
        idempotency_key: `IDEMP-${booking.id}-${selectedMethod}`,
        simulate_failure: simulateFailure,
        payment_method: selectedMethod
      };

      const res = await api.post('/payments/confirm', payload);
      const data = res.data;

      if (data.status === 'SUCCESS' || data.status === 'ALREADY_CONFIRMED') {
        navigate(`/booking/confirmation/${booking.pnr_number}`);
      } else {
        alert('Simulated Payment Failed. Held seats have been released.');
        navigate('/my-bookings');
      }
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Payment confirmation error');
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top Header Card */}
        <div className="bg-[#0B192C] text-white rounded-3xl p-6 shadow-md flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-cyan-300 uppercase tracking-wider block">
              Simulated Payment Gateway
            </span>
            <h1 className="text-xl sm:text-2xl font-bold mt-0.5">Complete Ticket Reservation</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              PNR: <span className="font-mono font-bold text-white">{booking?.pnr_number}</span> • Amount: <span className="text-cyan-300 font-bold">₹{booking?.total_fare}</span>
            </p>
          </div>

          <div className="text-right">
            <span className="text-[11px] text-slate-400 block uppercase">Hold Expires In</span>
            <span className="text-lg font-mono font-bold text-amber-400 flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span>{formatTimer(timeLeftSeconds)}</span>
            </span>
          </div>
        </div>

        {/* Academic Simulation Notice */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-center space-x-3 text-xs text-blue-900">
          <ShieldAlert className="w-5 h-5 text-blue-600 flex-shrink-0" />
          <span>
            <strong>Educational Sandbox Notice:</strong> This is a simulated payment gateway. No genuine monetary transactions or real debit/credit card charges occur.
          </span>
        </div>

        {/* Payment Channels Container */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Method Tabs */}
          <div className="grid grid-cols-4 border-b border-slate-200 text-xs font-bold text-slate-600">
            <button
              onClick={() => setSelectedMethod('UPI')}
              className={`py-3.5 px-3 flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-2 transition-all ${
                selectedMethod === 'UPI' ? 'border-b-2 border-blue-600 text-blue-600 bg-blue-50/40' : 'hover:bg-slate-50'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>UPI / QR</span>
            </button>

            <button
              onClick={() => setSelectedMethod('CARD')}
              className={`py-3.5 px-3 flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-2 transition-all ${
                selectedMethod === 'CARD' ? 'border-b-2 border-blue-600 text-blue-600 bg-blue-50/40' : 'hover:bg-slate-50'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Cards</span>
            </button>

            <button
              onClick={() => setSelectedMethod('NETBANKING')}
              className={`py-3.5 px-3 flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-2 transition-all ${
                selectedMethod === 'NETBANKING' ? 'border-b-2 border-blue-600 text-blue-600 bg-blue-50/40' : 'hover:bg-slate-50'
              }`}
            >
              <Landmark className="w-4 h-4" />
              <span>Net Banking</span>
            </button>

            <button
              onClick={() => setSelectedMethod('WALLET')}
              className={`py-3.5 px-3 flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-2 transition-all ${
                selectedMethod === 'WALLET' ? 'border-b-2 border-blue-600 text-blue-600 bg-blue-50/40' : 'hover:bg-slate-50'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>Wallets</span>
            </button>
          </div>

          {/* Form Content by Method */}
          <div className="p-8">
            {selectedMethod === 'UPI' && (
              <div className="max-w-md mx-auto text-center space-y-4">
                <div className="w-44 h-44 mx-auto bg-slate-100 rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center p-3">
                  <div className="w-36 h-36 bg-gradient-to-tr from-slate-900 to-slate-800 rounded-xl flex items-center justify-center text-white">
                    <QrCode className="w-24 h-24 text-white" />
                  </div>
                </div>
                <p className="text-xs text-slate-500">Scan mock QR code with any UPI app to simulate instantaneous payment</p>

                <div className="pt-2">
                  <label className="block text-xs font-semibold text-slate-500 mb-1 text-left">Or enter Virtual Payment Address (VPA)</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            )}

            {selectedMethod === 'CARD' && (
              <div className="max-w-md mx-auto space-y-4 text-left">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Card Number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Expiry Date</label>
                    <input
                      type="text"
                      defaultValue="08/29"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">CVV</label>
                    <input
                      type="password"
                      defaultValue="•••"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedMethod === 'NETBANKING' && (
              <div className="max-w-md mx-auto grid grid-cols-2 gap-3">
                {['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank'].map((bank, i) => (
                  <button
                    key={i}
                    type="button"
                    className="p-3 border rounded-xl text-xs font-semibold hover:border-blue-500 hover:bg-blue-50/50 transition-all text-slate-800"
                  >
                    {bank}
                  </button>
                ))}
              </div>
            )}

            {selectedMethod === 'WALLET' && (
              <div className="max-w-md mx-auto grid grid-cols-2 gap-3">
                {['Paytm Wallet', 'PhonePe', 'Amazon Pay', 'Google Pay'].map((wallet, i) => (
                  <button
                    key={i}
                    type="button"
                    className="p-3 border rounded-xl text-xs font-semibold hover:border-blue-500 hover:bg-blue-50/50 transition-all text-slate-800"
                  >
                    {wallet}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Action CTAs */}
          <div className="p-6 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => handleConfirmPayment(true)}
              disabled={isProcessing}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 transition-colors"
            >
              Test Payment Failure
            </button>

            <button
              type="button"
              onClick={() => handleConfirmPayment(false)}
              disabled={isProcessing}
              className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold text-sm rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50"
            >
              {isProcessing ? 'Confirming Ticket...' : `Pay ₹${booking?.total_fare} & Confirm`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
