import random
import string
from datetime import datetime, date, timedelta, timezone
from typing import List, Dict, Any
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from app.core.config import settings
from app.models.train import Train, TrainStop
from app.models.station import Station
from app.models.coach_seat import Coach, Seat, TravelClass, BerthType
from app.models.booking import (
    Booking, Passenger, SeatAllocation,
    BookingStatus, QuotaType, PassengerStatus, AllocationStatus
)
from app.models.payment import Payment, PaymentStatus, PaymentMethod
from app.schemas.booking import BookingHoldRequest
from app.services.fare_service import calculate_ticket_fare
from app.services.availability_service import cleanup_expired_holds

def generate_unique_pnr(db: Session) -> str:
    """Generates a realistic 10-digit Indian Railway format PNR (e.g. 245-8192031)"""
    for _ in range(20):
        prefix = random.randint(200, 899)
        suffix = random.randint(1000000, 9999999)
        pnr = f"{prefix}{suffix}"
        existing = db.query(Booking).filter(Booking.pnr_number == pnr).first()
        if not existing:
            return pnr
    return f"{random.randint(1000000000, 9999999999)}"

def create_booking_hold(db: Session, user_id: int, request: BookingHoldRequest) -> Booking:
    cleanup_expired_holds(db)

    # 1. Validate train
    train = db.query(Train).filter(Train.id == request.train_id, Train.is_active == True).first()
    if not train:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Train not found or inactive")

    # 2. Validate source & dest stops on this train
    src_stop = db.query(TrainStop).filter(
        TrainStop.train_id == train.id,
        TrainStop.station_id == request.source_station_id
    ).first()
    dest_stop = db.query(TrainStop).filter(
        TrainStop.train_id == train.id,
        TrainStop.station_id == request.destination_station_id
    ).first()

    if not src_stop or not dest_stop:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Selected stations are not valid stops for this train")

    if src_stop.stop_sequence >= dest_stop.stop_sequence:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Destination station must be after source station in route")

    # 3. Calculate distance & fare
    segment_distance = max(dest_stop.distance_from_source_km - src_stop.distance_from_source_km, 25.0)
    single_fare = calculate_ticket_fare(db, train.train_type, request.travel_class, segment_distance)
    pax_count = len(request.passengers)
    if pax_count == 0 or pax_count > 6:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Number of passengers must be between 1 and 6")

    total_fare = round(single_fare["total_fare"] * pax_count, 2)

    # 4. Seat Allocation and Hold Logic under transaction
    coaches = db.query(Coach).filter(
        Coach.train_id == train.id,
        Coach.travel_class == request.travel_class
    ).all()
    coach_ids = [c.id for c in coaches]

    all_seats = db.query(Seat).filter(Seat.coach_id.in_(coach_ids)).all() if coach_ids else []

    # Find conflicting allocations
    busy_allocations = db.query(SeatAllocation).filter(
        SeatAllocation.train_id == train.id,
        SeatAllocation.journey_date == request.journey_date,
        SeatAllocation.status.in_([AllocationStatus.HELD, AllocationStatus.CONFIRMED]),
        SeatAllocation.start_stop_sequence < dest_stop.stop_sequence,
        SeatAllocation.end_stop_sequence > src_stop.stop_sequence
    ).all()

    busy_seat_ids = {a.seat_id for a in busy_allocations}
    available_seats = [s for s in all_seats if s.id not in busy_seat_ids]

    # Create Booking
    pnr = generate_unique_pnr(db)
    hold_duration = timedelta(minutes=settings.SEAT_HOLD_DURATION_MINUTES)
    hold_expires_at = datetime.now(timezone.utc) + hold_duration

    new_booking = Booking(
        pnr_number=pnr,
        user_id=user_id,
        train_id=train.id,
        source_station_id=request.source_station_id,
        destination_station_id=request.destination_station_id,
        journey_date=request.journey_date,
        travel_class=request.travel_class,
        quota=request.quota or QuotaType.GENERAL,
        total_fare=total_fare,
        booking_status=BookingStatus.HELD,
        contact_email=request.contact_email,
        contact_phone=request.contact_phone
    )
    db.add(new_booking)
    db.flush()  # to get new_booking.id

    # Create Initial Payment Entry
    payment_ref = f"PAY-{random.randint(100000, 999999)}-{new_booking.id}"
    payment = Payment(
        booking_id=new_booking.id,
        transaction_reference=payment_ref,
        amount=total_fare,
        payment_method=PaymentMethod.UPI,
        payment_status=PaymentStatus.PENDING
    )
    db.add(payment)

    # Allocate passengers
    coach_map = {c.id: c for c in coaches}
    allocated_in_batch = set()

    # Active RAC / WL counts
    active_pax = db.query(Passenger).join(Booking).filter(
        Booking.train_id == train.id,
        Booking.journey_date == request.journey_date,
        Booking.travel_class == request.travel_class,
        Booking.booking_status.in_([BookingStatus.HELD, BookingStatus.CONFIRMED])
    ).all()
    current_rac = len([p for p in active_pax if p.current_status == PassengerStatus.RAC])
    current_wl = len([p for p in active_pax if p.current_status == PassengerStatus.WL])

    for pax_in in request.passengers:
        # Find candidate seat from remaining available
        candidate_seat = None
        # Try preference first
        if pax_in.berth_preference:
            for s in available_seats:
                if s.id not in allocated_in_batch and s.berth_type == pax_in.berth_preference:
                    candidate_seat = s
                    break

        if not candidate_seat:
            for s in available_seats:
                if s.id not in allocated_in_batch:
                    candidate_seat = s
                    break

        if candidate_seat:
            allocated_in_batch.add(candidate_seat.id)
            coach_obj = coach_map.get(candidate_seat.coach_id)
            coach_name = coach_obj.coach_code if coach_obj else "C1"

            passenger = Passenger(
                booking_id=new_booking.id,
                full_name=pax_in.full_name,
                age=pax_in.age,
                gender=pax_in.gender,
                berth_preference=pax_in.berth_preference,
                special_assistance=pax_in.special_assistance,
                allocated_coach=coach_name,
                allocated_seat_number=candidate_seat.seat_number,
                allocated_berth_type=candidate_seat.berth_type,
                current_status=PassengerStatus.CNF,
                rac_or_wl_number=None
            )
            db.add(passenger)
            db.flush()

            # Create SeatAllocation record
            allocation = SeatAllocation(
                seat_id=candidate_seat.id,
                train_id=train.id,
                journey_date=request.journey_date,
                booking_id=new_booking.id,
                passenger_id=passenger.id,
                start_stop_sequence=src_stop.stop_sequence,
                end_stop_sequence=dest_stop.stop_sequence,
                status=AllocationStatus.HELD,
                hold_expires_at=hold_expires_at
            )
            db.add(allocation)
        else:
            # Over-capacity: allocate RAC or WL
            if current_rac < 10:
                current_rac += 1
                p_status = PassengerStatus.RAC
                p_num = current_rac
            elif current_wl < 30:
                current_wl += 1
                p_status = PassengerStatus.WL
                p_num = current_wl
            else:
                db.rollback()
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No seats or waitlist available for this segment")

            passenger = Passenger(
                booking_id=new_booking.id,
                full_name=pax_in.full_name,
                age=pax_in.age,
                gender=pax_in.gender,
                berth_preference=pax_in.berth_preference,
                special_assistance=pax_in.special_assistance,
                allocated_coach=None,
                allocated_seat_number=None,
                allocated_berth_type=None,
                current_status=p_status,
                rac_or_wl_number=p_num
            )
            db.add(passenger)

    db.commit()
    db.refresh(new_booking)
    return new_booking
