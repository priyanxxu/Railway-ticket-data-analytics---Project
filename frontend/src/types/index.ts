export type UserRole = 'PASSENGER' | 'ADMIN';

export interface UserProfile {
  id: number;
  full_name: string;
  phone_number?: string;
  id_card_type?: string;
  id_card_number?: string;
  city?: string;
  state?: string;
  address?: string;
}

export interface User {
  id: number;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  profile?: UserProfile;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface Station {
  id: number;
  code: string;
  name: string;
  city: string;
  state: string;
  zone?: string;
  total_platforms: number;
  is_active: boolean;
}

export interface StationSearchItem {
  id: number;
  code: string;
  name: string;
  city: string;
  state: string;
  display_label: string;
}

export type TravelClass = 'SL' | '3A' | '2A' | '1A' | 'CC' | 'EC';
export type TrainType = 'VANDE_BHARAT' | 'RAJDHANI' | 'SHATABDI' | 'SUPERFAST' | 'EXPRESS';
export type QuotaType = 'GN' | 'TQ' | 'LD' | 'SS';

export interface ClassFareAndAvailability {
  travel_class: TravelClass;
  class_name: string;
  base_fare: number;
  total_fare: number;
  status: string;
  available_seats: number;
  rac_count: number;
  wl_count: number;
}

export interface TrainSearchResult {
  train_id: number;
  train_number: string;
  train_name: string;
  train_type: TrainType;
  from_station_code: string;
  from_station_name: string;
  to_station_code: string;
  to_station_name: string;
  departure_time: string;
  arrival_time: string;
  duration_formatted: string;
  duration_minutes: number;
  day_offset: number;
  distance_km: number;
  runs_on_days: string;
  classes: ClassFareAndAvailability[];
}

export interface TrainStop {
  id: number;
  station_id: number;
  stop_sequence: number;
  arrival_time?: string;
  departure_time?: string;
  halt_minutes: number;
  distance_from_source_km: number;
  day_offset: number;
  station?: Station;
}

export interface PassengerInput {
  full_name: string;
  age: number;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  berth_preference?: 'LOWER' | 'MIDDLE' | 'UPPER' | 'SIDE_LOWER' | 'SIDE_UPPER' | 'WINDOW' | 'AISLE';
  special_assistance?: string;
}

export interface PassengerOut {
  id: number;
  full_name: string;
  age: number;
  gender: string;
  berth_preference?: string;
  special_assistance?: string;
  allocated_coach?: string;
  allocated_seat_number?: number;
  allocated_berth_type?: string;
  current_status: 'CNF' | 'RAC' | 'WL' | 'CAN';
  rac_or_wl_number?: number;
}

export interface Booking {
  id: number;
  pnr_number: string;
  user_id: number;
  train_id: number;
  source_station_id: number;
  destination_station_id: number;
  journey_date: string;
  travel_class: TravelClass;
  quota: QuotaType;
  total_fare: number;
  booking_status: 'HELD' | 'CONFIRMED' | 'CANCELLED' | 'PARTIALLY_CANCELLED';
  contact_email?: string;
  contact_phone?: string;
  created_at: string;
  passengers: PassengerOut[];
  train_name?: string;
  train_number?: string;
  from_station_name?: string;
  from_station_code?: string;
  to_station_name?: string;
  to_station_code?: string;
  departure_time?: string;
  arrival_time?: string;
}

export interface AdminStats {
  total_users: number;
  total_trains: number;
  total_bookings: number;
  confirmed_tickets: number;
  cancelled_tickets: number;
  total_revenue: number;
  popular_routes: { route: string; bookings_count: number; revenue: number }[];
  class_distribution: { travel_class: string; count: number; percentage: number }[];
  daily_trends: { date: string; bookings: number; revenue: number }[];
}
