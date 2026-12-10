# RAILCONNECT 🚆

### *Your Journey, Simplified.*

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110.0-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)

> **Academic & Educational Disclaimer:**  
> **RAILCONNECT** is an independent full-stack computer science project demonstrating realistic railway reservation mechanics, dynamic inventory allocation, concurrency protection, and travel-tech design. It does not use IRCTC branding, proprietary APIs, or live railway data. All transactions and payments are simulated.

---

## 1. Project Overview & Problem Statement

Modern railway ticketing systems operate under extreme concurrency, strict inventory consistency, and intricate multi-stop segment routing constraints. An individual train passing through $N$ stations represents $\frac{N(N-1)}{2}$ distinct booking sectors. Traditional e-commerce architectures fail in this domain because reserving a seat between Station A and Station C frees that exact physical seat for Station C to Station D, yet strictly forbids overlapping allocations between Station B and Station D.

**RAILCONNECT** addresses these architectural challenges by providing:
- Segment-level route validation ensuring $StopSequence_{Origin} < StopSequence_{Destination}$.
- Pessimistic row-locking concurrency control (`SELECT ... FOR UPDATE`) preventing double-booking race conditions during high-volume checkouts.
- 10-minute temporary seat hold state machines with automated TTL expiration cleanup.
- Multi-passenger allocation with realistic berth preference matching (Lower, Middle, Upper, Window, Aisle).
- Deterministic 10-digit PNR tracking with real-time status progression (CNF, RAC, WL, CAN).
- Transparent simulated multi-channel payment gateway (UPI QR, Cards, Netbanking, Wallets).
- Automated graduated refund calculation for full and partial cancellations.
- Real-time operational administration console with Recharts metrics.

---

## 2. Technology Stack

| Component | Technology | Description |
|---|---|---|
| **Backend Framework** | **FastAPI** | High-performance asynchronous REST API with automatic OpenAPI / Swagger generation. |
| **Language** | **Python 3.11** | Clean, modular typing and robust concurrency primitives. |
| **ORM & Database** | **SQLAlchemy 2.0 & Alembic** | Modern Python SQL toolkit with PostgreSQL (production) & SQLite (zero-friction dev). |
| **Security & Auth** | **JWT & Bcrypt** | Argon2/Bcrypt password hashing, short-lived access tokens, and rotating refresh tokens. |
| **Frontend Framework** | **React 19 + TypeScript + Vite** | Fast, responsive UI with strict type safety. |
| **Styling & Design** | **Tailwind CSS v4** | Deep navy, royal blue, and cyan modern travel-tech design language. |
| **Icons & Charts** | **Lucide React & Recharts** | Travel-tech iconography and operational analytics visualizations. |
| **Testing Suite** | **Pytest & TestClient** | Automated test suite verifying Auth, Search, Availability, Concurrency, and Refunds. |

---

## 3. High-Level Architecture Diagram

```mermaid
flowchart TD
    Client["Client Browser\n(React 19 + TypeScript + Tailwind)"]
    
    subgraph FastAPI_Backend ["FastAPI Application Core (Port 8000)"]
        Router["API Gateway / Routers\n(/auth, /trains, /bookings, /payments, /admin)"]
        AuthSvc["Auth & RBAC Service\n(JWT Verification & Passwords)"]
        TrainSvc["Train & Segment Routing Engine"]
        AvailSvc["Seat Availability & Hold Manager"]
        BookSvc["Transaction-Safe Booking Service\n(Row Locks & 10-Digit PNR)"]
        PaySvc["Payment State Machine\n(Simulated Gateway)"]
        CancelSvc["Cancellation & Refund Calculator"]
        AdminSvc["Admin Analytics Aggregator"]
    end
    
    subgraph Database_Layer ["Relational Storage Layer"]
        DB[("PostgreSQL / SQLite\n- users & user_profiles\n- stations & train_stops\n- trains, coaches & seats\n- bookings & passengers\n- seat_allocations & payments\n- audit_logs")]
    end
    
    Client -->|REST JSON + JWT| Router
    Router --> AuthSvc
    Router --> TrainSvc
    Router --> AvailSvc
    Router --> BookSvc
    Router --> PaySvc
    Router --> CancelSvc
    Router --> AdminSvc
    
    AuthSvc --> DB
    TrainSvc --> DB
    AvailSvc --> DB
    BookSvc --> DB
    PaySvc --> DB
    CancelSvc --> DB
    AdminSvc --> DB
```

---

## 4. Database Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ USER_PROFILES : has
    USERS ||--o{ BOOKINGS : places
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o{ AUDIT_LOGS : records
    
    STATIONS ||--o{ TRAIN_STOPS : contains
    TRAINS ||--o{ TRAIN_STOPS : stops_at
    TRAINS ||--o{ COACHES : consists_of
    COACHES ||--o{ SEATS : has
    
    TRAINS ||--o{ BOOKINGS : booked_on
    BOOKINGS ||--o{ PASSENGERS : includes
    BOOKINGS ||--|| PAYMENTS : settled_by
    BOOKINGS ||--o{ SEAT_ALLOCATIONS : holds
    PASSENGERS ||--o| SEAT_ALLOCATIONS : assigned_to
    BOOKINGS ||--o{ CANCELLATIONS : requests
    
    USERS {
        int id PK
        string email UK
        string hashed_password
        string role
        boolean is_active
    }
    TRAINS {
        int id PK
        string train_number UK
        string name
        string train_type
        string runs_on_days
        float total_distance_km
    }
    STATIONS {
        int id PK
        string code UK
        string name
        string city
        string state
    }
    TRAIN_STOPS {
        int id PK
        int train_id FK
        int station_id FK
        int stop_sequence
        string arrival_time
        string departure_time
        float distance_from_source_km
        int day_offset
    }
    BOOKINGS {
        int id PK
        string pnr_number UK
        int user_id FK
        int train_id FK
        date journey_date
        string travel_class
        string booking_status
        float total_fare
    }
    PASSENGERS {
        int id PK
        int booking_id FK
        string full_name
        int age
        string gender
        string allocated_coach
        int allocated_seat_number
        string allocated_berth_type
        string current_status
    }
    SEAT_ALLOCATIONS {
        int id PK
        int seat_id FK
        int train_id FK
        date journey_date
        int start_stop_sequence
        int end_stop_sequence
        string status
        datetime hold_expires_at
    }
```

---

## 5. Core Features & Operational Mechanics

### A. Segment Overlap Detection & Double-Booking Prevention
When Passenger 1 books Station A (seq 1) $\rightarrow$ Station C (seq 3) and Passenger 2 attempts Station B (seq 2) $\rightarrow$ Station D (seq 4):
The intervals $[1, 3]$ and $[2, 4]$ overlap on $[2, 3]$. They cannot share a physical seat.
The allocation algorithm executes an atomic search:
```sql
SELECT seat_id FROM seat_allocations
WHERE train_id = :train_id
  AND journey_date = :journey_date
  AND status IN ('CONFIRMED', 'HELD')
  AND start_stop_sequence < :dest_seq
  AND end_stop_sequence > :source_seq;
```
Free seats are computed dynamically. Temporary holds expire after 10 minutes unless confirmed via payment.

### B. Multi-Channel Simulated Payment Gateway
- **UPI**: Live QR code generator + Virtual Payment Address simulator.
- **Credit / Debit Cards**: Card details input with CVV simulator.
- **Net Banking**: Instant simulation with major Indian banks (SBI, HDFC, ICICI, Axis).
- **Failure Simulation**: Dedicated button allows testers to simulate bank declines and verify automatic seat release.

### C. 10-Digit PNR & Digital Ticket Generation
- Instant PNR generation matching Indian Railways conventions.
- Complete printable E-Ticket (ERS) with boarding information, passenger seat allocations, and verified digital security hashes.

### D. Automated Refund & Cancellation Engine
Refunds are calculated automatically based on cancellation lead time:
- **$\ge 48$ Hours before Journey:** 80% refund (20% clerkage fee).
- **24 to 48 Hours before Journey:** 65% refund (35% cancellation fee).
- **Same Day ($\le 24$ Hours):** 50% refund.
- Cancelled seats are immediately freed and waiting list / RAC passengers are promoted.

---

## 6. Pre-Configured Evaluation Accounts

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Passenger (Demo)** | `passenger@railconnect.com` | `Passenger@12345` | Search, book, pay, view bookings, download tickets, cancel. |
| **Administrator (Demo)** | `admin@railconnect.com` | `Admin@12345` | Global fleet control, add trains/stations, view all bookings, revenue analytics. |

*(Both accounts are pre-seeded upon first application launch. One-click sign-in buttons are also provided on the login page).*

---

## 7. Installation & Local Setup

### Prerequisites
- **Python 3.10+** (or Astral `uv`)
- **Node.js v18+** and **npm**
- **Git**

### Step 1: Clone Repository
```bash
git clone https://github.com/your-username/railconnect.git
cd railconnect
```

### Step 2: Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows (PowerShell):
.\.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start backend server (seeds 22 stations, 11 trains, coaches & demo users automatically)
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
*Backend Swagger UI will be live at: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)*

### Step 3: Frontend Setup
```bash
cd ../frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
*Frontend application will be live at: [http://127.0.0.1:5173/](http://127.0.0.1:5173/)*

---

## 8. Running Automated Test Suite

The test suite validates authentication, train search, segment routing, seat availability, double booking prevention, payment states, and cancellations.

```bash
cd backend
.\.venv\Scripts\pytest -v
```

### Test Suite Summary:
```
tests/test_auth.py::test_user_registration_success PASSED
tests/test_auth.py::test_duplicate_email_registration_fails PASSED
tests/test_auth.py::test_user_login_success PASSED
tests/test_auth.py::test_user_login_invalid_password PASSED
tests/test_auth.py::test_get_current_user_profile PASSED
tests/test_bookings_concurrency.py::test_booking_hold_and_payment_flow PASSED
tests/test_bookings_concurrency.py::test_payment_failure_releases_held_seats PASSED
tests/test_cancellation_admin.py::test_pnr_enquiry_existing_sample_booking PASSED
tests/test_cancellation_admin.py::test_pnr_enquiry_non_existent PASSED
tests/test_cancellation_admin.py::test_cancellation_and_refund PASSED
tests/test_cancellation_admin.py::test_admin_authorization_protection PASSED
tests/test_cancellation_admin.py::test_admin_create_and_delete_train PASSED
tests/test_trains_stations.py::test_list_stations PASSED
tests/test_trains_stations.py::test_search_station_autocomplete PASSED
tests/test_trains_stations.py::test_search_trains_between_stations PASSED
tests/test_trains_stations.py::test_train_schedule_stops_order PASSED
tests/test_trains_stations.py::test_invalid_past_date_train_search_rejected PASSED

======================= 17 passed in 3.30s =======================
```

---

## 9. Running with Docker Compose

To spin up the entire application including PostgreSQL database, FastAPI backend, and Nginx-powered React frontend:

```bash
docker-compose up --build
```
- Web Application: `http://localhost`
- Backend API Docs: `http://localhost:8000/docs`
- PostgreSQL Database: `localhost:5432`

---

## 10. API Specification Highlights

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new passenger account | No |
| `POST` | `/api/auth/login` | Authenticate & obtain JWT tokens | No |
| `GET` | `/api/stations/search` | Station autocomplete by city or code | No |
| `GET` | `/api/trains/search` | Search trains between stations on date | No |
| `GET` | `/api/trains/{id}/schedule` | View stops, halts, distances & day offset | No |
| `GET` | `/api/availability` | Check seat count and fare for travel class | No |
| `POST` | `/api/bookings/hold` | Place 10-minute pessimistic hold on seats | Yes (Passenger) |
| `POST` | `/api/payments/confirm` | Confirm simulated payment & lock seats | Yes (Passenger) |
| `GET` | `/api/pnr/{pnr_number}` | Public PNR status enquiry | No |
| `GET` | `/api/bookings/my-bookings`| User's booking history | Yes (Passenger) |
| `POST` | `/api/bookings/{id}/cancel`| Cancel booking or passengers with refund | Yes (Passenger) |
| `GET` | `/api/admin/dashboard` | Administrative analytics and charts | Yes (Admin) |
| `POST` | `/api/admin/trains` | Add new train to fleet | Yes (Admin) |

---

## 11. Future Scope
- Integration with live GPS-based National Train Enquiry System (NTES) feed.
- Multi-language localization (Hindi, Bengali, Tamil, Telugu).
- Webhook dispatchers for WhatsApp and SMS notification gateways.
- Dynamic Tatkal quota demand-based surge pricing algorithms.

---

## License
Distributed under the MIT License for educational and demonstration purposes.
