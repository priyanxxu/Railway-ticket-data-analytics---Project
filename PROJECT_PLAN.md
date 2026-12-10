# RAILCONNECT — Railway Reservation & Train Booking System
## Comprehensive Project Architecture & Technical Specification

**Tagline:** *Your Journey, Simplified.*  
**Project Standard:** Educational & Realistic Production Architecture Inspired by Modern Railway Travel-Tech  

---

## 1. Executive Summary & Domain Workflow Analysis

The **RAILCONNECT** platform provides an end-to-end railway reservation and ticketing experience simulating the intricate operational mechanics of modern railway management (such as IRCTC, Trainline, MakeMyTrip). 

### Railway Operational Workflow
1. **Route & Station Graph:** Trains traverse ordered station sequences ($S_1 \rightarrow S_2 \rightarrow \dots \rightarrow S_n$) with distinct arrival, departure, stop order, distance (km), and day offset values.
2. **Segment-Level Availability Search:** A train running between $S_1$ and $S_n$ allows seat reservations between any source $S_i$ and destination $S_j$ where $i < j$.
3. **Multi-Class Coach Inventory:** Each train is composed of dedicated coaches representing travel classes:
   - **SL:** Sleeper Class
   - **3A:** AC 3 Tier
   - **2A:** AC 2 Tier
   - **1A:** AC First Class
   - **CC:** AC Chair Car
   - **EC:** Executive Chair Car
4. **Seat Allocation & Quota System:**
   - **General Quota (GN), Tatkal (TQ), Ladies (LD), Senior Citizen (SS)**.
   - **Status Transitions:** Available $\rightarrow$ RAC (Reservation Against Cancellation) $\rightarrow$ WL (Waitlist).
5. **Temporary Holds & Concurrency Management:** During ticket booking checkout, a transient hold (TTL: 10 minutes) locks the allocated seat or queue slot to prevent double-booking under race conditions, backed by database row-level locking (`SELECT ... FOR UPDATE`).
6. **Simulated Payment Gateway:** Multi-channel simulated payment processing (UPI QR/VPA, Credit/Debit Cards, Net Banking, Digital Wallets) with transactional state machines (Pending $\rightarrow$ Successful $\rightarrow$ Failed / Refunded).
7. **Ticket & PNR Lifecycle:** Generation of a unique 10-digit Passenger Name Record (PNR), complete with downloadable e-ticket, QR verification hash, boarding pass view, and cancellation/refund calculation engine.

---

## 2. User Roles & Access Control (RBAC)

| Role | Access Level | Responsibilities |
|---|---|---|
| **Guest / Anonymous** | Public | Browse landing page, search stations, search train schedules, check seat availability, PNR lookup, view fare tables. |
| **Registered Passenger** | Authenticated (JWT) | Book tickets, manage passenger master list, initiate payments, view "My Bookings", download tickets, cancel tickets (full/partial), claim simulated refunds, edit profile. |
| **Administrator** | Admin Scope (JWT + RBAC) | Train fleet management (CRUD), Station & Stop management, Schedule & Route configuration, Coach/Fare rule creation, Global booking inspection, Revenue & Operational analytics, Audit logs. |

---

## 3. Functional & Non-Functional Requirements

### Functional Requirements
- **Station Search & Autocomplete:** Search by station code or city name with intermediate lookup.
- **Train Route Engine:** Dynamic segment matching ensuring $stop\_order(source) < stop\_order(destination)$ with duration and day-crossing calculation.
- **Dynamic Fare Engine:** Distance-based base fare combined with class multiplier, reservation fees, superfast surcharges, and GST calculation.
- **Seat Availability Engine:** Computes confirmed, RAC, and waitlist counts per class and journey date.
- **Concurrency-Safe Booking:** Database transactions preventing double booking on overlapping journey legs.
- **10-Digit PNR System:** Deterministic yet unique PNR generation with tracking and passenger status history.
- **Simulated Payment Gateway:** Idempotent callback processing with mock failure scenarios, timeout recovery, and wallet simulation.
- **Cancellation & Refund Matrix:** Automatic seat inventory replenishment, waitlist progression simulation, and graded refund fee deduction according to cancellation hours prior to departure.
- **Admin Management Console:** Real-time metrics (Revenue, Active Bookings, Occupancy rate, Train status) and administrative CRUD tools.

### Non-Functional Requirements
- **Data Integrity & Consistency:** ACID compliance with relational constraints, cascading deletes where appropriate, and foreign key validations.
- **Performance:** Sub-100ms response times for route and availability queries with indexed searches on station codes and train numbers.
- **Security:** Argon2/Bcrypt password hashing, short-lived JWT access tokens + rotating refresh tokens, strict Pydantic input sanitization, CORS restrictions.
- **Portability:** Cross-platform execution (Windows, Linux, macOS) supporting PostgreSQL and SQLite for zero-friction evaluation.

---

## 4. Application Architecture

```
+-----------------------------------------------------------------------+
|                         RAILCONNECT FRONTEND                          |
|         (React 18 + TypeScript + Vite + Tailwind CSS + Framer)         |
|                                                                       |
|  +--------------------+  +--------------------+  +------------------+ |
|  | Modern Travel Hero |  | Station Search &   |  | Train Results &  | |
|  | & Quick Booking    |  | Autocomplete       |  | Class Filters    | |
|  +--------------------+  +--------------------+  +------------------+ |
|  +--------------------+  +--------------------+  +------------------+ |
|  | Passenger Details  |  | Simulated Payment  |  | PNR Enquiry &    | |
|  | Multi-Pax Form     |  | Gateway Modal      |  | E-Ticket Print   | |
|  +--------------------+  +--------------------+  +------------------+ |
|  +--------------------+  +--------------------+  +------------------+ |
|  | User Dashboard &   |  | Admin Console &    |  | Interactive Seat | |
|  | My Bookings        |  | Analytics Charts   |  | Selection Layout | |
|  +--------------------+  +--------------------+  +------------------+ |
+-----------------------------------------------------------------------+
                                  |
                                  | REST / JSON APIs (OpenAPI v3)
                                  v
+-----------------------------------------------------------------------+
|                          FASTAPI BACKEND CORE                         |
|                                                                       |
|  +------------------+   +-------------------+   +-------------------+ |
|  | Auth & Security  |   | Train & Routing   |   | Seat Availability | |
|  | (JWT + RBAC)     |   | Engine (Segments) |   | & Hold Service    | |
|  +------------------+   +-------------------+   +-------------------+ |
|  +------------------+   +-------------------+   +-------------------+ |
|  | Booking & PNR    |   | Payment State     |   | Cancellation &    | |
|  | Transaction Svc  |   | Machine Engine    |   | Refund Calculator | |
|  +------------------+   +-------------------+   +-------------------+ |
|  +------------------+   +-------------------+   +-------------------+ |
|  | Admin & Analytics|   | Audit Log &       |   | Background Task   | |
|  | Aggregate Engine |   | Event Dispatcher  |   | Hold Cleaner      | |
|  +------------------+   +-------------------+   +-------------------+ |
+-----------------------------------------------------------------------+
                                  |
                                  | SQLAlchemy 2.0 ORM + Connection Pool
                                  v
+-----------------------------------------------------------------------+
|                          RELATIONAL DATABASE                          |
|                (PostgreSQL Primary / SQLite Dev Fallback)             |
|                                                                       |
|  - users & user_profiles               - coaches & seats              |
|  - stations & train_stops              - bookings & passengers        |
|  - trains & train_schedules            - seat_allocations & holds     |
|  - fare_rules & class_rates            - payments & refunds           |
|  - audit_logs & refresh_tokens         - cancellation_records         |
+-----------------------------------------------------------------------+
```

---

## 5. Detailed Database Entity-Relationship Model

1. **`users`**: `id`, `email`, `hashed_password`, `role` (PASSENGER, ADMIN), `is_active`, `created_at`.
2. **`user_profiles`**: `id`, `user_id`, `full_name`, `phone_number`, `id_card_type`, `id_card_number`, `state`, `created_at`.
3. **`stations`**: `id`, `code` (e.g. NDLS, BSB, MMCT), `name`, `city`, `state`, `zone`, `total_platforms`, `is_active`.
4. **`trains`**: `id`, `train_number` (e.g. 12424, 22691), `name`, `train_type` (RAJDHANI, SHATABDI, VANDE_BHARAT, EXPRESS, SUPERFAST), `source_station_id`, `destination_station_id`, `runs_on_days` (JSON/bitmask), `total_coaches`, `is_active`.
5. **`train_stops`**: `id`, `train_id`, `station_id`, `stop_sequence`, `arrival_time`, `departure_time`, `halt_duration_minutes`, `distance_from_source_km`, `day_offset`.
6. **`coaches`**: `id`, `train_id`, `coach_number` (e.g. B1, B2, A1, S1), `travel_class` (SL, 3A, 2A, 1A, CC, EC), `total_berths`.
7. **`seats`**: `id`, `coach_id`, `seat_number` (1-72), `berth_type` (LOWER, MIDDLE, UPPER, SIDE_LOWER, SIDE_UPPER, WINDOW, AISLE).
8. **`fare_rules`**: `id`, `train_type`, `travel_class`, `base_fare_per_km`, `reservation_charge`, `superfast_charge`, `gst_percent`.
9. **`bookings`**: `id`, `pnr_number`, `user_id`, `train_id`, `source_station_id`, `destination_station_id`, `journey_date`, `travel_class`, `quota`, `total_fare`, `booking_status` (HOLD, CONFIRMED, CANCELLED, PARTIALLY_CANCELLED), `created_at`.
10. **`passengers`**: `id`, `booking_id`, `full_name`, `age`, `gender`, `berth_preference`, `allocated_coach`, `allocated_seat`, `allocated_berth`, `status` (CNF, RAC, WL, CAN).
11. **`seat_allocations`**: `id`, `seat_id`, `train_id`, `journey_date`, `booking_id`, `passenger_id`, `start_stop_sequence`, `end_stop_sequence`, `status` (HELD, CONFIRMED, RELEASED), `hold_expires_at`.
12. **`payments`**: `id`, `booking_id`, `transaction_reference`, `amount`, `payment_method` (UPI, CARD, NETBANKING, WALLET), `payment_status` (PENDING, SUCCESS, FAILED, REFUNDED), `idempotency_key`, `created_at`.
13. **`cancellations`**: `id`, `booking_id`, `passenger_id`, `cancellation_time`, `refund_amount`, `deduction_amount`, `reason`, `status`.
14. **`audit_logs`**: `id`, `user_id`, `action`, `resource_type`, `resource_id`, `ip_address`, `details`, `timestamp`.

---

## 6. Concurrency Strategy & Double-Booking Prevention

### The Overlapping Segment Problem
When passenger 1 books Station A (seq 1) $\rightarrow$ Station C (seq 3), and passenger 2 wants Station B (seq 2) $\rightarrow$ Station D (seq 4):
They overlap over segment $[2, 3]$. They **cannot** share the same seat.
However, passenger 3 booking Station C (seq 3) $\rightarrow$ Station D (seq 4) **can** reuse the exact same physical seat used by passenger 1!

### Concurrency Protection Rules:
1. **Pessimistic Row-Level Lock**: When attempting seat hold/allocation, the backend runs:
   ```sql
   SELECT * FROM seat_allocations 
   WHERE train_id = :t_id 
     AND journey_date = :j_date 
     AND status IN ('CONFIRMED', 'HELD')
     AND (hold_expires_at IS NULL OR hold_expires_at > :now)
     AND NOT (end_stop_sequence <= :req_start_seq OR start_stop_sequence >= :req_end_seq)
   FOR UPDATE;
   ```
2. **Atomic Hold Placement:** If no overlapping allocation exists, insert a hold record with `hold_expires_at = NOW() + INTERVAL '10 minutes'`.
3. **Idempotent Payment Confirmation:** Confirms the held seats within the valid expiration window, transitioning status to `CONFIRMED`.
4. **Hold Reclaimer:** Any query evaluating availability lazily treats expired holds as available and cleans them up.

---

## 7. Frontend Architecture & Page Map

- **Home Page (`/`)**: Hero section, quick train search widget, featured trains, popular routes, travel highlights, IRCTC-inspired modern travel tech aesthetic.
- **Search Results (`/trains/search`)**: Train cards, route timeline, live availability badges (Available, RAC, WL), fare breakdowns, sort by departure/arrival/duration/fare, filter by class/departure time.
- **Train Schedule Modal / Route Details (`/trains/:id/schedule`)**: Interactive sequence timeline showing halts, distances, and day offsets.
- **Passenger Booking Flow (`/booking/checkout`)**: Multi-passenger entry, berth preference, special assistance, fare review summary, quota selector.
- **Simulated Payment Page (`/booking/payment/:bookingId`)**: Interactive simulated payment gateway with UPI QR scan, card simulator, OTP confirmation, and mock failure options.
- **Booking Confirmation & Ticket Page (`/booking/confirmation/:pnr`)**: Printable e-ticket, QR code, passenger status badges, print/PDF button, travel guidelines.
- **PNR Enquiry (`/pnr`)**: Direct 10-digit PNR lookup with passenger status, coach, seat, and current confirmation level.
- **My Bookings (`/my-bookings`)**: Active/Upcoming, Completed, and Cancelled tabs; one-click ticket print and cancellation modal.
- **Ticket Cancellation Modal**: Multi-passenger selective cancellation with instant refund calculation preview.
- **Admin Dashboard (`/admin`)**: Key statistics (Total Users, Trains, Bookings, Revenue, Occupancy), Recharts analytics graphs, train fleet management, and recent booking logs.
- **Auth Modals/Pages (`/login`, `/register`)**: Responsive modal or page with role display and demo credentials banner.

---

## 8. Development Roadmap & Implementation Plan

1. **Backend Foundation:** FastAPI app structure, database settings, models, schemas, and security utilities.
2. **Seed Data:** Over 20 iconic Indian railway stations, 10+ express/Rajdhani/Vande Bharat trains with realistic stops, distances, coaches, and seats.
3. **Core Services:** Train routing search, segment overlap verification, seat availability, booking hold, payment confirmation, cancellation, and PNR generator.
4. **API Endpoints:** Authentication, Stations, Trains, Availability, Bookings, Payments, PNR, and Admin endpoints.
5. **Backend Automated Tests:** Pytest test suite covering Auth, Search, Availability, Concurrency, Booking, Payment, Cancellation, and PNR.
6. **Frontend Development:** Vite + React + TypeScript + Tailwind CSS setup with Lucide icons, Framer motion, and Recharts.
7. **Frontend-Backend Integration:** Complete end-to-end testing of booking, payment, PNR lookup, cancellation, and admin management.
8. **Documentation & Polish:** Comprehensive README, Docker configuration, and verification.
