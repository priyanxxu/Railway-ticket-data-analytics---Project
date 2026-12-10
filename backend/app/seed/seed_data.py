from datetime import datetime, date, timedelta, timezone
from sqlalchemy.orm import Session
from app.core.security import get_password_hash
from app.models.user import User, UserProfile, UserRole
from app.models.station import Station
from app.models.train import Train, TrainStop, TrainType
from app.models.coach_seat import Coach, Seat, FareRule, TravelClass, BerthType
from app.models.booking import Booking, Passenger, SeatAllocation, BookingStatus, QuotaType, PassengerStatus, Gender, AllocationStatus
from app.models.payment import Payment, PaymentMethod, PaymentStatus

STATIONS_DATA = [
    {"code": "NDLS", "name": "New Delhi", "city": "New Delhi", "state": "Delhi", "zone": "NR", "total_platforms": 16},
    {"code": "DLI", "name": "Old Delhi Junction", "city": "Delhi", "state": "Delhi", "zone": "NR", "total_platforms": 16},
    {"code": "LKO", "name": "Lucknow Charbagh", "city": "Lucknow", "state": "Uttar Pradesh", "zone": "NR", "total_platforms": 9},
    {"code": "CNB", "name": "Kanpur Central", "city": "Kanpur", "state": "Uttar Pradesh", "zone": "NCR", "total_platforms": 10},
    {"code": "BSB", "name": "Varanasi Junction", "city": "Varanasi", "state": "Uttar Pradesh", "zone": "NR", "total_platforms": 9},
    {"code": "MMCT", "name": "Mumbai Central", "city": "Mumbai", "state": "Maharashtra", "zone": "WR", "total_platforms": 8},
    {"code": "CSMT", "name": "Chhatrapati Shivaji Maharaj Terminus", "city": "Mumbai", "state": "Maharashtra", "zone": "CR", "total_platforms": 18},
    {"code": "JP", "name": "Jaipur Junction", "city": "Jaipur", "state": "Rajasthan", "zone": "NWR", "total_platforms": 8},
    {"code": "BPL", "name": "Bhopal Junction", "city": "Bhopal", "state": "Madhya Pradesh", "zone": "WCR", "total_platforms": 6},
    {"code": "PRYJ", "name": "Prayagraj Junction", "city": "Prayagraj", "state": "Uttar Pradesh", "zone": "NCR", "total_platforms": 10},
    {"code": "DDN", "name": "Dehradun Terminal", "city": "Dehradun", "state": "Uttarakhand", "zone": "NR", "total_platforms": 4},
    {"code": "HW", "name": "Haridwar Junction", "city": "Haridwar", "state": "Uttarakhand", "zone": "NR", "total_platforms": 9},
    {"code": "CDG", "name": "Chandigarh Junction", "city": "Chandigarh", "state": "Chandigarh", "zone": "NR", "total_platforms": 6},
    {"code": "AGC", "name": "Agra Cantt", "city": "Agra", "state": "Uttar Pradesh", "zone": "NCR", "total_platforms": 6},
    {"code": "PNBE", "name": "Patna Junction", "city": "Patna", "state": "Bihar", "zone": "ECR", "total_platforms": 10},
    {"code": "HWH", "name": "Howrah Junction", "city": "Kolkata", "state": "West Bengal", "zone": "ER", "total_platforms": 23},
    {"code": "MAS", "name": "Chennai Central", "city": "Chennai", "state": "Tamil Nadu", "zone": "SR", "total_platforms": 12},
    {"code": "SBC", "name": "KSR Bengaluru City", "city": "Bengaluru", "state": "Karnataka", "zone": "SWR", "total_platforms": 10},
    {"code": "ADI", "name": "Ahmedabad Junction", "city": "Ahmedabad", "state": "Gujarat", "zone": "WR", "total_platforms": 12},
    {"code": "PUNE", "name": "Pune Junction", "city": "Pune", "state": "Maharashtra", "zone": "CR", "total_platforms": 6},
    {"code": "GKP", "name": "Gorakhpur Junction", "city": "Gorakhpur", "state": "Uttar Pradesh", "zone": "NER", "total_platforms": 10},
    {"code": "ASR", "name": "Amritsar Junction", "city": "Amritsar", "state": "Punjab", "zone": "NR", "total_platforms": 8}
]

TRAINS_DATA = [
    {
        "train_number": "22436",
        "name": "Vande Bharat Express",
        "train_type": TrainType.VANDE_BHARAT,
        "src_code": "NDLS",
        "dst_code": "BSB",
        "runs_on_days": "TUE,WED,FRI,SAT,SUN",
        "total_distance_km": 759.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "06:00", "halt": 0, "km": 0.0, "day": 0},
            {"code": "CNB", "seq": 2, "arr": "10:08", "dep": "10:10", "halt": 2, "km": 440.0, "day": 0},
            {"code": "PRYJ", "seq": 3, "arr": "12:08", "dep": "12:10", "halt": 2, "km": 634.0, "day": 0},
            {"code": "BSB", "seq": 4, "arr": "14:00", "dep": None, "halt": 0, "km": 759.0, "day": 0}
        ],
        "classes": [TravelClass.CC, TravelClass.EC]
    },
    {
        "train_number": "12424",
        "name": "Rajdhani Express",
        "train_type": TrainType.RAJDHANI,
        "src_code": "NDLS",
        "dst_code": "PNBE",
        "runs_on_days": "MON,TUE,WED,THU,FRI,SAT,SUN",
        "total_distance_km": 1000.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "16:10", "halt": 0, "km": 0.0, "day": 0},
            {"code": "CNB", "seq": 2, "arr": "21:02", "dep": "21:07", "halt": 5, "km": 440.0, "day": 0},
            {"code": "PRYJ", "seq": 3, "arr": "23:08", "dep": "23:10", "halt": 2, "km": 634.0, "day": 0},
            {"code": "BSB", "seq": 4, "arr": "01:25", "dep": "01:35", "halt": 10, "km": 759.0, "day": 1},
            {"code": "PNBE", "seq": 5, "arr": "05:25", "dep": None, "halt": 0, "km": 1000.0, "day": 1}
        ],
        "classes": [TravelClass.ONE_A, TravelClass.TWO_A, TravelClass.THREE_A]
    },
    {
        "train_number": "12004",
        "name": "Lucknow Shatabdi",
        "train_type": TrainType.SHATABDI,
        "src_code": "NDLS",
        "dst_code": "LKO",
        "runs_on_days": "MON,TUE,WED,THU,FRI,SAT,SUN",
        "total_distance_km": 511.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "06:10", "halt": 0, "km": 0.0, "day": 0},
            {"code": "AGC", "seq": 2, "arr": "07:50", "dep": "07:55", "halt": 5, "km": 195.0, "day": 0},
            {"code": "CNB", "seq": 3, "arr": "11:20", "dep": "11:25", "halt": 5, "km": 435.0, "day": 0},
            {"code": "LKO", "seq": 4, "arr": "12:40", "dep": None, "halt": 0, "km": 511.0, "day": 0}
        ],
        "classes": [TravelClass.CC, TravelClass.EC]
    },
    {
        "train_number": "12952",
        "name": "Mumbai Rajdhani",
        "train_type": TrainType.RAJDHANI,
        "src_code": "NDLS",
        "dst_code": "MMCT",
        "runs_on_days": "MON,TUE,WED,THU,FRI,SAT,SUN",
        "total_distance_km": 1384.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "16:55", "halt": 0, "km": 0.0, "day": 0},
            {"code": "JP", "seq": 2, "arr": "21:10", "dep": "21:15", "halt": 5, "km": 308.0, "day": 0},
            {"code": "BPL", "seq": 3, "arr": "02:30", "dep": "02:35", "halt": 5, "km": 702.0, "day": 1},
            {"code": "MMCT", "seq": 4, "arr": "08:35", "dep": None, "halt": 0, "km": 1384.0, "day": 1}
        ],
        "classes": [TravelClass.ONE_A, TravelClass.TWO_A, TravelClass.THREE_A]
    },
    {
        "train_number": "12017",
        "name": "Dehradun Shatabdi",
        "train_type": TrainType.SHATABDI,
        "src_code": "NDLS",
        "dst_code": "DDN",
        "runs_on_days": "MON,TUE,WED,THU,FRI,SAT,SUN",
        "total_distance_km": 314.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "06:45", "halt": 0, "km": 0.0, "day": 0},
            {"code": "HW", "seq": 2, "arr": "11:33", "dep": "11:38", "halt": 5, "km": 262.0, "day": 0},
            {"code": "DDN", "seq": 3, "arr": "12:55", "dep": None, "halt": 0, "km": 314.0, "day": 0}
        ],
        "classes": [TravelClass.CC, TravelClass.EC]
    },
    {
        "train_number": "12556",
        "name": "Gorakhdham Express",
        "train_type": TrainType.SUPERFAST,
        "src_code": "NDLS",
        "dst_code": "GKP",
        "runs_on_days": "MON,TUE,WED,THU,FRI,SAT,SUN",
        "total_distance_km": 780.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "21:25", "halt": 0, "km": 0.0, "day": 0},
            {"code": "CNB", "seq": 2, "arr": "03:00", "dep": "03:05", "halt": 5, "km": 440.0, "day": 1},
            {"code": "LKO", "seq": 3, "arr": "04:55", "dep": "05:05", "halt": 10, "km": 515.0, "day": 1},
            {"code": "GKP", "seq": 4, "arr": "09:45", "dep": None, "halt": 0, "km": 780.0, "day": 1}
        ],
        "classes": [TravelClass.SL, TravelClass.THREE_A, TravelClass.TWO_A]
    },
    {
        "train_number": "12055",
        "name": "Dehradun Jan Shatabdi",
        "train_type": TrainType.EXPRESS,
        "src_code": "NDLS",
        "dst_code": "DDN",
        "runs_on_days": "MON,TUE,WED,THU,FRI,SAT,SUN",
        "total_distance_km": 314.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "15:20", "halt": 0, "km": 0.0, "day": 0},
            {"code": "HW", "seq": 2, "arr": "19:35", "dep": "19:40", "halt": 5, "km": 262.0, "day": 0},
            {"code": "DDN", "seq": 3, "arr": "21:10", "dep": None, "halt": 0, "km": 314.0, "day": 0}
        ],
        "classes": [TravelClass.CC, TravelClass.SL]
    },
    {
        "train_number": "12302",
        "name": "Howrah Rajdhani",
        "train_type": TrainType.RAJDHANI,
        "src_code": "NDLS",
        "dst_code": "HWH",
        "runs_on_days": "MON,TUE,WED,THU,FRI,SAT,SUN",
        "total_distance_km": 1450.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "16:50", "halt": 0, "km": 0.0, "day": 0},
            {"code": "CNB", "seq": 2, "arr": "21:32", "dep": "21:37", "halt": 5, "km": 440.0, "day": 0},
            {"code": "PRYJ", "seq": 3, "arr": "23:43", "dep": "23:45", "halt": 2, "km": 634.0, "day": 0},
            {"code": "PNBE", "seq": 4, "arr": "04:15", "dep": "04:25", "halt": 10, "km": 1000.0, "day": 1},
            {"code": "HWH", "seq": 5, "arr": "09:55", "dep": None, "halt": 0, "km": 1450.0, "day": 1}
        ],
        "classes": [TravelClass.ONE_A, TravelClass.TWO_A, TravelClass.THREE_A]
    },
    {
        "train_number": "22691",
        "name": "Bengaluru Rajdhani",
        "train_type": TrainType.RAJDHANI,
        "src_code": "NDLS",
        "dst_code": "SBC",
        "runs_on_days": "MON,TUE,WED,THU,FRI,SAT,SUN",
        "total_distance_km": 2365.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "20:50", "halt": 0, "km": 0.0, "day": 0},
            {"code": "AGC", "seq": 2, "arr": "22:48", "dep": "22:50", "halt": 2, "km": 195.0, "day": 0},
            {"code": "BPL", "seq": 3, "arr": "04:45", "dep": "04:50", "halt": 5, "km": 702.0, "day": 1},
            {"code": "SBC", "seq": 4, "arr": "05:30", "dep": None, "halt": 0, "km": 2365.0, "day": 2}
        ],
        "classes": [TravelClass.ONE_A, TravelClass.TWO_A, TravelClass.THREE_A]
    },
    {
        "train_number": "12005",
        "name": "Kalka Shatabdi",
        "train_type": TrainType.SHATABDI,
        "src_code": "NDLS",
        "dst_code": "CDG",
        "runs_on_days": "MON,TUE,WED,THU,FRI,SAT,SUN",
        "total_distance_km": 266.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "17:15", "halt": 0, "km": 0.0, "day": 0},
            {"code": "CDG", "seq": 2, "arr": "20:30", "dep": None, "halt": 0, "km": 266.0, "day": 0}
        ],
        "classes": [TravelClass.CC, TravelClass.EC]
    },
    {
        "train_number": "12908",
        "name": "Maharashtra Sampark Kranti",
        "train_type": TrainType.SUPERFAST,
        "src_code": "NDLS",
        "dst_code": "PUNE",
        "runs_on_days": "MON,WED,FRI",
        "total_distance_km": 1520.0,
        "stops": [
            {"code": "NDLS", "seq": 1, "arr": None, "dep": "17:55", "halt": 0, "km": 0.0, "day": 0},
            {"code": "BPL", "seq": 2, "arr": "03:15", "dep": "03:20", "halt": 5, "km": 702.0, "day": 1},
            {"code": "PUNE", "seq": 3, "arr": "16:45", "dep": None, "halt": 0, "km": 1520.0, "day": 1}
        ],
        "classes": [TravelClass.SL, TravelClass.THREE_A, TravelClass.TWO_A]
    }
]

def seed_database_if_empty(db: Session):
    # Check if stations exist
    if db.query(Station).count() > 0:
        return

    print(">>> Seeding RAILCONNECT Database with comprehensive railway datasets...")

    # 1. Seed Users
    admin_pw = get_password_hash("Admin@12345")
    passenger_pw = get_password_hash("Passenger@12345")

    admin = User(
        email="admin@railconnect.com",
        hashed_password=admin_pw,
        role=UserRole.ADMIN,
        is_active=True
    )
    db.add(admin)
    db.flush()
    db.add(UserProfile(user_id=admin.id, full_name="System Administrator", phone_number="+91-9876543210", city="New Delhi", state="Delhi"))

    passenger = User(
        email="passenger@railconnect.com",
        hashed_password=passenger_pw,
        role=UserRole.PASSENGER,
        is_active=True
    )
    db.add(passenger)
    db.flush()
    db.add(UserProfile(user_id=passenger.id, full_name="Aarav Sharma", phone_number="+91-9123456780", city="Lucknow", state="Uttar Pradesh"))

    # 2. Seed Stations
    station_map = {}
    for st_data in STATIONS_DATA:
        station = Station(**st_data)
        db.add(station)
        db.flush()
        station_map[station.code] = station

    # 3. Seed Fare Rules
    for tt in [TrainType.VANDE_BHARAT, TrainType.RAJDHANI, TrainType.SHATABDI, TrainType.SUPERFAST, TrainType.EXPRESS]:
        for tc in [TravelClass.SL, TravelClass.THREE_A, TravelClass.TWO_A, TravelClass.ONE_A, TravelClass.CC, TravelClass.EC]:
            base_rate = 0.50
            if tc == TravelClass.SL: base_rate = 0.42
            elif tc == TravelClass.THREE_A: base_rate = 1.15
            elif tc == TravelClass.TWO_A: base_rate = 1.70
            elif tc == TravelClass.ONE_A: base_rate = 2.85
            elif tc == TravelClass.CC: base_rate = 0.95
            elif tc == TravelClass.EC: base_rate = 2.15

            rule = FareRule(
                train_type=tt,
                travel_class=tc,
                base_fare_per_km=base_rate,
                reservation_charge=40.0,
                superfast_charge=30.0 if tt in (TrainType.SUPERFAST, TrainType.RAJDHANI, TrainType.VANDE_BHARAT) else 0.0,
                gst_percent=5.0 if tc != TravelClass.SL else 0.0
            )
            db.add(rule)

    # 4. Seed Trains, Stops, Coaches, Seats
    for t_data in TRAINS_DATA:
        src_st = station_map.get(t_data["src_code"])
        dst_st = station_map.get(t_data["dst_code"])

        train = Train(
            train_number=t_data["train_number"],
            name=t_data["name"],
            train_type=t_data["train_type"],
            source_station_id=src_st.id,
            destination_station_id=dst_st.id,
            runs_on_days=t_data["runs_on_days"],
            total_distance_km=t_data["total_distance_km"],
            is_active=True
        )
        db.add(train)
        db.flush()

        # Add Stops
        for stop_d in t_data["stops"]:
            st_obj = station_map.get(stop_d["code"])
            train_stop = TrainStop(
                train_id=train.id,
                station_id=st_obj.id,
                stop_sequence=stop_d["seq"],
                arrival_time=stop_d["arr"],
                departure_time=stop_d["dep"],
                halt_minutes=stop_d["halt"],
                distance_from_source_km=stop_d["km"],
                day_offset=stop_d["day"]
            )
            db.add(train_stop)

        # Add Coaches and Seats
        coach_prefix_map = {
            TravelClass.SL: ("S", 30),
            TravelClass.THREE_A: ("B", 24),
            TravelClass.TWO_A: ("A", 18),
            TravelClass.ONE_A: ("H", 12),
            TravelClass.CC: ("C", 24),
            TravelClass.EC: ("E", 16)
        }

        for tc in t_data["classes"]:
            pfx, seat_count = coach_prefix_map.get(tc, ("C", 20))
            # Create 2 coaches per class for realism
            for c_idx in [1, 2]:
                coach = Coach(
                    train_id=train.id,
                    coach_code=f"{pfx}{c_idx}",
                    travel_class=tc,
                    total_seats=seat_count
                )
                db.add(coach)
                db.flush()

                # Generate seats
                berth_cycle = [
                    BerthType.LOWER, BerthType.MIDDLE, BerthType.UPPER,
                    BerthType.LOWER, BerthType.MIDDLE, BerthType.UPPER,
                    BerthType.SIDE_LOWER, BerthType.SIDE_UPPER
                ]
                if tc in (TravelClass.CC, TravelClass.EC):
                    berth_cycle = [BerthType.WINDOW, BerthType.AISLE, BerthType.AISLE, BerthType.WINDOW]

                for s_num in range(1, seat_count + 1):
                    b_type = berth_cycle[(s_num - 1) % len(berth_cycle)]
                    seat = Seat(
                        coach_id=coach.id,
                        seat_number=s_num,
                        berth_type=b_type
                    )
                    db.add(seat)

    # 5. Create Sample Confirmed Bookings for demonstration
    sample_train = db.query(Train).filter(Train.train_number == "22436").first()
    if sample_train:
        delhi_st = station_map["NDLS"]
        varanasi_st = station_map["BSB"]
        journey_d = date.today() + timedelta(days=3)

        sample_booking = Booking(
            pnr_number="2458910243",
            user_id=passenger.id,
            train_id=sample_train.id,
            source_station_id=delhi_st.id,
            destination_station_id=varanasi_st.id,
            journey_date=journey_d,
            travel_class=TravelClass.CC,
            quota=QuotaType.GENERAL,
            total_fare=1750.00,
            booking_status=BookingStatus.CONFIRMED,
            contact_email="passenger@railconnect.com",
            contact_phone="+91-9123456780"
        )
        db.add(sample_booking)
        db.flush()

        # Passenger 1
        p1 = Passenger(
            booking_id=sample_booking.id,
            full_name="Aarav Sharma",
            age=28,
            gender=Gender.MALE,
            berth_preference=BerthType.WINDOW,
            allocated_coach="C1",
            allocated_seat_number=12,
            allocated_berth_type=BerthType.WINDOW,
            current_status=PassengerStatus.CNF
        )
        db.add(p1)

        # Passenger 2
        p2 = Passenger(
            booking_id=sample_booking.id,
            full_name="Pooja Sharma",
            age=26,
            gender=Gender.FEMALE,
            berth_preference=BerthType.AISLE,
            allocated_coach="C1",
            allocated_seat_number=13,
            allocated_berth_type=BerthType.AISLE,
            current_status=PassengerStatus.CNF
        )
        db.add(p2)
        db.flush()

        # Payment
        sample_payment = Payment(
            booking_id=sample_booking.id,
            transaction_reference="PAY-245891-9921",
            amount=1750.00,
            payment_method=PaymentMethod.UPI,
            payment_status=PaymentStatus.SUCCESS
        )
        db.add(sample_payment)
        db.flush()

        # Allocate seats
        cc_coach = db.query(Coach).filter(Coach.train_id == sample_train.id, Coach.coach_code == "C1").first()
        if cc_coach:
            s1 = db.query(Seat).filter(Seat.coach_id == cc_coach.id, Seat.seat_number == 12).first()
            s2 = db.query(Seat).filter(Seat.coach_id == cc_coach.id, Seat.seat_number == 13).first()
            if s1:
                db.add(SeatAllocation(
                    seat_id=s1.id, train_id=sample_train.id, journey_date=journey_d,
                    booking_id=sample_booking.id, passenger_id=p1.id,
                    start_stop_sequence=1, end_stop_sequence=4, status=AllocationStatus.CONFIRMED
                ))
            if s2:
                db.add(SeatAllocation(
                    seat_id=s2.id, train_id=sample_train.id, journey_date=journey_d,
                    booking_id=sample_booking.id, passenger_id=p2.id,
                    start_stop_sequence=1, end_stop_sequence=4, status=AllocationStatus.CONFIRMED
                ))

    db.commit()
    print(">>> Seeding completed successfully! 22 Stations, 11 Trains, Coaches, Seats and Demo Users added.")
