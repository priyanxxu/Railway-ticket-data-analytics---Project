import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield, Users, Train as TrainIcon, Ticket, DollarSign,
  TrendingUp, Plus, Trash2, CheckCircle2, AlertCircle, RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { AdminStats, TrainSearchResult } from '../types';

export const AdminDashboardPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [trains, setTrains] = useState<any[]>([]);
  const [stations, setStations] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'TRAINS' | 'BOOKINGS' | 'STATIONS'>('OVERVIEW');

  // Add Train Modal State
  const [showAddTrain, setShowAddTrain] = useState(false);
  const [newTrainNumber, setNewTrainNumber] = useState('');
  const [newTrainName, setNewTrainName] = useState('');
  const [newTrainType, setNewTrainType] = useState('SUPERFAST');
  const [newSrcId, setNewSrcId] = useState<number>(1);
  const [newDstId, setNewDstId] = useState<number>(2);
  const [newDistance, setNewDistance] = useState(500);

  const fetchAdminData = () => {
    setIsLoading(true);
    Promise.all([
      api.get('/admin/dashboard'),
      api.get('/admin/trains'),
      api.get('/admin/stations'),
      api.get('/admin/bookings')
    ]).then(([statsRes, trainsRes, stationsRes, bookingsRes]) => {
      setStats(statsRes.data);
      setTrains(trainsRes.data);
      setStations(stationsRes.data);
      setBookings(bookingsRes.data);
      if (stationsRes.data.length >= 2) {
        setNewSrcId(stationsRes.data[0].id);
        setNewDstId(stationsRes.data[1].id);
      }
    }).catch((err) => {
      console.error(err);
      if (err.response?.status === 403) {
        alert('Access denied: Administrator privileges required.');
        navigate('/');
      }
    }).finally(() => setIsLoading(false));
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login?returnUrl=/admin');
      return;
    }
    if (user && user.role !== 'ADMIN') {
      alert('Access restricted to Administrators');
      navigate('/');
      return;
    }
    fetchAdminData();
  }, [isAuthenticated, user]);

  const handleDeactivateTrain = async (trainId: number) => {
    if (!confirm('Are you sure you want to deactivate this train?')) return;
    try {
      await api.delete(`/admin/trains/${trainId}`);
      fetchAdminData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to deactivate train');
    }
  };

  const handleAddTrainSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/trains', {
        train_number: newTrainNumber,
        name: newTrainName,
        train_type: newTrainType,
        source_station_id: newSrcId,
        destination_station_id: newDstId,
        runs_on_days: 'MON,TUE,WED,THU,FRI,SAT,SUN',
        total_distance_km: newDistance,
        is_active: true
      });
      setShowAddTrain(false);
      setNewTrainNumber('');
      setNewTrainName('');
      fetchAdminData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create train');
    }
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-semibold">Loading Admin Console...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="bg-[#0B192C] text-white rounded-3xl p-6 sm:p-8 shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Shield className="w-7 h-7" />
            </div>
            <div>
              <span className="text-xs uppercase font-bold text-amber-400 tracking-wider">
                System Administrator Console
              </span>
              <h1 className="text-2xl font-bold">Railway Operations & Fleet Control</h1>
              <p className="text-xs text-slate-400">Real-time revenue, booking analytics, and train inventory management</p>
            </div>
          </div>

          <button
            onClick={fetchAdminData}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-colors"
            title="Refresh metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Quick KPI Metrics Grid */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-400 font-medium block">Total Revenue</span>
              <p className="text-xl font-extrabold text-blue-700 mt-1">₹{stats.total_revenue}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-400 font-medium block">Total Bookings</span>
              <p className="text-xl font-extrabold text-slate-900 mt-1">{stats.total_bookings}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-400 font-medium block">Active Trains</span>
              <p className="text-xl font-extrabold text-slate-900 mt-1">{stats.total_trains}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-400 font-medium block">Registered Users</span>
              <p className="text-xl font-extrabold text-slate-900 mt-1">{stats.total_users}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-400 font-medium block">Confirmed Tickets</span>
              <p className="text-xl font-extrabold text-emerald-600 mt-1">{stats.confirmed_tickets}</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs text-slate-400 font-medium block">Cancellations</span>
              <p className="text-xl font-extrabold text-rose-600 mt-1">{stats.cancelled_tickets}</p>
            </div>
          </div>
        )}

        {/* Tab Controls */}
        <div className="flex space-x-2 border-b border-slate-200 pb-2">
          {(['OVERVIEW', 'TRAINS', 'BOOKINGS', 'STATIONS'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab 1: OVERVIEW ANALYTICS */}
        {activeTab === 'OVERVIEW' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Daily Booking Trends Chart */}
              <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Last 7 Days Revenue & Volume Trend</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.daily_trends}>
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#0056B3" radius={[4, 4, 0, 0]} name="Revenue (₹)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Class Booking Distribution Pie Chart */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Class Booking Share</h3>
                <div className="h-64 flex items-center justify-center">
                  {stats.class_distribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.class_distribution}
                          dataKey="count"
                          nameKey="travel_class"
                          cx="50%"
                          cy="50%"
                          outerRadius={75}
                          label
                        >
                          {stats.class_distribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-xs text-slate-400">No booking distribution data</p>
                  )}
                </div>
              </div>
            </div>

            {/* Popular Routes Table */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Top Corridors by Booking Volume</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Route Corridor</th>
                      <th className="py-2.5 px-3">Total Reservations</th>
                      <th className="py-2.5 px-3">Cumulative Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {stats.popular_routes.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-bold text-slate-900">{r.route}</td>
                        <td className="py-3 px-3">{r.bookings_count} tickets</td>
                        <td className="py-3 px-3 font-bold text-blue-700">₹{r.revenue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: TRAINS FLEET MANAGEMENT */}
        {activeTab === 'TRAINS' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold text-slate-900">Train Fleet Directory</h3>
                <p className="text-xs text-slate-400">Total {trains.length} trains registered in system</p>
              </div>

              <button
                onClick={() => setShowAddTrain(true)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Train</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-3">Train No.</th>
                    <th className="py-3 px-3">Name</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Runs Days</th>
                    <th className="py-3 px-3">Distance</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {trains.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-mono font-bold text-blue-700">{t.train_number}</td>
                      <td className="py-3 px-3 font-bold text-slate-900">{t.name}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-semibold text-[10px]">
                          {t.train_type}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-500">{t.runs_on_days}</td>
                      <td className="py-3 px-3">{t.total_distance_km} km</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${t.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-500'}`}>
                          {t.is_active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {t.is_active && (
                          <button
                            onClick={() => handleDeactivateTrain(t.id)}
                            className="text-rose-600 hover:text-rose-800 font-bold text-[11px]"
                          >
                            Deactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: BOOKINGS OVERVIEW */}
        {activeTab === 'BOOKINGS' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">Recent System Bookings</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-3">PNR</th>
                    <th className="py-3 px-3">Train</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Class</th>
                    <th className="py-3 px-3">Passengers</th>
                    <th className="py-3 px-3">Total Fare</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-mono font-bold text-blue-700">{b.pnr_number}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{b.train_name}</td>
                      <td className="py-3 px-3">{b.journey_date}</td>
                      <td className="py-3 px-3 font-bold">{b.travel_class}</td>
                      <td className="py-3 px-3">{b.passengers?.length || 0} pax</td>
                      <td className="py-3 px-3 font-bold text-slate-900">₹{b.total_fare}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          b.booking_status === 'CONFIRMED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : b.booking_status === 'CANCELLED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {b.booking_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: STATIONS DIRECTORY */}
        {activeTab === 'STATIONS' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">Operational Railway Stations ({stations.length})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {stations.map((s) => (
                <div key={s.id} className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50">
                  <div className="flex justify-between items-center">
                    <span className="text-base font-bold text-slate-900">{s.name}</span>
                    <span className="px-2 py-0.5 font-mono text-xs font-bold bg-blue-100 text-blue-800 rounded">
                      {s.code}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{s.city}, {s.state}</p>
                  <p className="text-[11px] text-slate-400 mt-2">Zone: {s.zone} • {s.total_platforms} Platforms</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add Train Modal */}
        {showAddTrain && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95">
              <h3 className="text-base font-bold text-slate-900">Add New Train Record</h3>

              <form onSubmit={handleAddTrainSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Train Number</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 12955"
                      value={newTrainNumber}
                      onChange={(e) => setNewTrainNumber(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Train Type</label>
                    <select
                      value={newTrainType}
                      onChange={(e) => setNewTrainType(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs font-medium"
                    >
                      <option value="VANDE_BHARAT">Vande Bharat</option>
                      <option value="RAJDHANI">Rajdhani Express</option>
                      <option value="SHATABDI">Shatabdi Express</option>
                      <option value="SUPERFAST">Superfast</option>
                      <option value="EXPRESS">Express</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Train Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mumbai Express"
                    value={newTrainName}
                    onChange={(e) => setNewTrainName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Source Station</label>
                    <select
                      value={newSrcId}
                      onChange={(e) => setNewSrcId(parseInt(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs font-medium"
                    >
                      {stations.map((s) => (
                        <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Destination</label>
                    <select
                      value={newDstId}
                      onChange={(e) => setNewDstId(parseInt(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs font-medium"
                    >
                      {stations.map((s) => (
                        <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Distance (km)</label>
                  <input
                    type="number"
                    required
                    min={25}
                    value={newDistance}
                    onChange={(e) => setNewDistance(parseFloat(e.target.value) || 100)}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs font-medium"
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAddTrain(false)}
                    className="px-4 py-2 border rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
                  >
                    Save Train
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
