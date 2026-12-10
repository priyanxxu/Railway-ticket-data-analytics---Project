from datetime import datetime, date, timezone
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from app.models.train import Train, TrainStop
from app.models.coach_seat import Coach, Seat, TravelClass
from app.models.booking import Booking, Passenger, SeatAllocation, AllocationStatus, BookingStatus, QuotaType, PassengerStatus
from app.services.fare_service import calculate_ticket_fare

def cleanup_expired_holds(db: Session):
    now = datetime.now(timezone.utc)
    # Find expired allocations
    expired_allocations = db.query(SeatAllocation).filter(
        SeatAllocation.status == AllocationStatus.HELD,
        SeatAllocation.hold_expires_at <= now
    ).all()

    if expired_allocations:
        expired_booking_ids = {a.booking_id for a in expired_allocations}
        for alloc in expired_allocations:
            alloc.status = AllocationStatus.RELEASED
        
        # Mark bookings as cancelled if still in HELD status
        for b_id in expired_booking_ids:
            booking = db.query(Booking).filter(Booking.id == b_id, Booking.booking_status == BookingStatus.HELD).first()
            if booking:
                booking.booking_status = BookingStatus.CANCELLED
                for p in booking.passengers:
                    p.current_status = PassengerStatus.CAN
        
        db.commit()

def get_train_segment_availability(
    db: Session,
    train_id: int,
    source_seq: int,
    dest_seq: int,
    journey_date: date,
    travel_class: TravelClass,
    quota: QuotaType = QuotaType.GENERAL
) -> Dict[str, Any]:
    cleanup_expired_holds(db)

    # 1. Get all seats in coaches matching the travel class
    coaches = db.query(Coach).filter(
        Coach.train_id == train_id,
        Coach.travel_class == travel_class
    ).all()
    coach_ids = [c.id for c in coaches]

    all_seats = db.query(Seat).filter(Seat.coach_id.in_(coach_ids)).all() if coach_ids else []
    total_capacity = len(all_seats)

    if total_capacity == 0:
        return {
            "total_capacity": 0,
            "available_seats": 0,
            "rac_seats": 0,
            "wl_seats": 0,
            "status_summary": "NOT OPERATIONAL",
            "available_seat_objects": []
        }

    # 2. Get busy seat IDs that overlap with [source_seq, dest_seq]
    busy_allocations = db.query(SeatAllocation).filter(
        SeatAllocation.train_id == train_id,
        SeatAllocation.journey_date == journey_date,
        SeatAllocation.status.in_([AllocationStatus.HELD, AllocationStatus.CONFIRMED]),
        SeatAllocation.start_stop_sequence < dest_seq,
        SeatAllocation.end_stop_sequence > source_seq
    ).all()

    busy_seat_ids = {a.seat_id for a in busy_allocations}
    available_seats_list = [s for s in all_seats if s.id not in busy_seat_ids]
    available_count = len(available_seats_list)

    rac_capacity = 10
    wl_capacity = 30

    # Check RAC / WL count
    if available_count > 0:
        status_summary = f"AVAILABLE {available_count}"
        rac_count = 0
        wl_count = 0
    else:
        # Check active RAC/WL passengers for this train, class, date
        active_passengers = db.query(Passenger).join(Booking).filter(
            Booking.train_id == train_id,
            Booking.journey_date == journey_date,
            Booking.travel_class == travel_class,
            Booking.booking_status.in_([BookingStatus.HELD, BookingStatus.CONFIRMED])
        ).all()

        rac_assigned = len([p for p in active_passengers if p.current_status == PassengerStatus.RAC])
        wl_assigned = len([p for p in active_passengers if p.current_status == PassengerStatus.WL])

        if rac_assigned < rac_capacity:
            rac_count = rac_assigned + 1
            wl_count = 0
            status_summary = f"RAC {rac_count}"
        elif wl_assigned < wl_capacity:
            rac_count = rac_capacity
            wl_count = wl_assigned + 1
            status_summary = f"WL {wl_count}"
        else:
            status_summary = "REGRET"
            rac_count = rac_capacity
            wl_count = wl_capacity

    return {
        "total_capacity": total_capacity,
        "available_seats": available_count,
        "rac_seats": rac_count,
        "wl_seats": wl_count,
        "status_summary": status_summary,
        "available_seat_objects": available_seats_list
    }
