import React from 'react';
import { Train, ShieldCheck, Heart, Sparkles, MapPin, Phone, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#0B192C] text-slate-300 border-t border-slate-800 pt-12 pb-8 mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Col */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                <Train className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">RAILCONNECT</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              An educational next-generation railway reservation platform engineered with FastAPI, PostgreSQL, and React. Inspired by modern travel-tech architecture.
            </p>
            <div className="flex items-center space-x-2 text-xs text-cyan-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Simulated Payment Gateway & Sandbox</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Quick Navigation</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/" className="hover:text-cyan-400 transition-colors">Search & Book Trains</Link></li>
              <li><Link to="/pnr" className="hover:text-cyan-400 transition-colors">Check 10-Digit PNR Status</Link></li>
              <li><Link to="/my-bookings" className="hover:text-cyan-400 transition-colors">Booking History & Cancellations</Link></li>
              <li><Link to="/admin" className="hover:text-cyan-400 transition-colors">Admin Operational Console</Link></li>
            </ul>
          </div>

          {/* Popular Hubs */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Featured Express Hubs</h4>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center space-x-1.5"><MapPin className="w-3.5 h-3.5 text-cyan-400" /><span>New Delhi (NDLS)</span></li>
              <li className="flex items-center space-x-1.5"><MapPin className="w-3.5 h-3.5 text-cyan-400" /><span>Varanasi Cantt (BSB)</span></li>
              <li className="flex items-center space-x-1.5"><MapPin className="w-3.5 h-3.5 text-cyan-400" /><span>Mumbai Central (MMCT)</span></li>
              <li className="flex items-center space-x-1.5"><MapPin className="w-3.5 h-3.5 text-cyan-400" /><span>Lucknow Charbagh (LKO)</span></li>
            </ul>
          </div>

          {/* Project Details */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Academic Project Notice</h4>
            <p className="text-xs text-slate-400 leading-relaxed mb-3">
              Independent engineering demonstration project. Not officially affiliated with IRCTC or Indian Railways. All booking transactions and payments are simulated.
            </p>
            <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800 text-[11px] text-slate-400">
              <p className="font-semibold text-cyan-300">FastAPI + React 19 + Tailwind v4</p>
              <p>Designed for Computer Science demonstrations & technical evaluation.</p>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} RAILCONNECT. All rights reserved.</p>
          <p className="flex items-center space-x-1 mt-2 sm:mt-0">
            <span>Engineered with passion for travel-tech</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
          </p>
        </div>
      </div>
    </footer>
  );
};
