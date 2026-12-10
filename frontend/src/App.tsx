import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';

import { HomePage } from './pages/HomePage';
import { SearchResultsPage } from './pages/SearchResultsPage';
import { BookingCheckoutPage } from './pages/BookingCheckoutPage';
import { PaymentSimulationPage } from './pages/PaymentSimulationPage';
import { BookingConfirmationPage } from './pages/BookingConfirmationPage';
import { PNREnquiryPage } from './pages/PNREnquiryPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/trains/search" element={<SearchResultsPage />} />
              <Route path="/booking/checkout" element={<BookingCheckoutPage />} />
              <Route path="/booking/payment/:bookingId" element={<PaymentSimulationPage />} />
              <Route path="/booking/confirmation/:pnr" element={<BookingConfirmationPage />} />
              <Route path="/pnr" element={<PNREnquiryPage />} />
              <Route path="/my-bookings" element={<MyBookingsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
};

export default App;
