from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.user import User
from app.models.booking import Booking, BookingStatus, SeatAllocation
from app.models.train import TrainStop
from app.schemas.booking import BookingHoldRequest, BookingHoldResponse, BookingOut, PassengerOut
from app.schemas.payment import CancellationRequest, CancellationResponse
from app.api.deps import get_current_user
from app.services.booking_service import create_booking_hold
from app.services.cancellation_service import cancel_tickets

router = APIRouter(prefix="/bookings", tags=["Bookings"])

def enrich_booking(b: Booking, db: Session) -> BookingOut:
    src_stop = db.query(TrainStop).filter(TrainStop.train_id == b.train_id, TrainStop.station_id == b.source_station_id).first()
    dest_stop = db.query(TrainStop).filter(TrainStop.train_id == b.train_id, TrainStop.station_id == b.destination_station_id).first()

    pax_outs = [
        PassengerOut(
            id=p.id,
            full_name=p.full_name,
            age=p.age,
            gender=p.gender,
            berth_preference=p.berth_preference,
            special_assistance=p.special_assistance,
            allocated_coach=p.allocated_coach,
            allocated_seat_number=p.allocated_seat_number,
            allocated_berth_type=p.allocated_berth_type,
            current_status=p.current_status,
            rac_or_wl_number=p.rac_or_wl_number
        )
        for p in b.passengers
    ]

    return BookingOut(
        id=b.id,
        pnr_number=b.pnr_number,
        user_id=b.user_id,
        train_id=b.train_id,
        source_station_id=b.source_station_id,
        destination_station_id=b.destination_station_id,
        journey_date=b.journey_date,
        travel_class=b.travel_class,
        quota=b.quota,
        total_fare=b.total_fare,
        booking_status=b.booking_status,
        contact_email=b.contact_email,
        contact_phone=b.contact_phone,
        created_at=b.created_at,
        passengers=pax_outs,
        train_name=b.train.name if b.train else None,
        train_number=b.train.train_number if b.train else None,
        from_station_name=b.source_station.name if b.source_station else None,
        from_station_code=b.source_station.code if b.source_station else None,
        to_station_name=b.destination_station.name if b.destination_station else None,
        to_station_code=b.destination_station.code if b.destination_station else None,
        departure_time=src_stop.departure_time if src_stop else None,
        arrival_time=dest_stop.arrival_time if dest_stop else None
    )

@router.post("/hold", response_model=BookingHoldResponse, status_code=status.HTTP_201_CREATED)
def hold_seats_for_booking(
    request: BookingHoldRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    booking = create_booking_hold(db=db, user_id=current_user.id, request=request)
    alloc = db.query(SeatAllocation).filter(SeatAllocation.booking_id == booking.id).first()
    hold_exp = alloc.hold_expires_at if alloc and alloc.hold_expires_at else (booking.created_at)

    return BookingHoldResponse(
        booking_id=booking.id,
        pnr_number=booking.pnr_number,
        total_fare=booking.total_fare,
        hold_expires_at=hold_exp,
        booking_status=booking.booking_status,
        passengers_count=len(booking.passengers)
    )

@router.get("/my-bookings", response_model=List[BookingOut])
def get_user_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    bookings = db.query(Booking).filter(Booking.user_id == current_user.id).order_by(Booking.created_at.desc()).all()
    return [enrich_booking(b, db) for b in bookings]

@router.get("/{booking_id}", response_model=BookingOut)
def get_booking_by_id(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")

    if booking.user_id != current_user.id and current_user.role.value != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access to booking")

    return enrich_booking(booking, db)

@router.post("/{booking_id}/cancel", response_model=CancellationResponse)
def cancel_booking_endpoint(
    booking_id: int,
    req: CancellationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    res = cancel_tickets(
        db=db,
        booking_id=booking_id,
        user_id=current_user.id,
        passenger_ids=req.passenger_ids,
        reason=req.reason,
        is_admin=(current_user.role.value == "ADMIN")
    )
    return CancellationResponse(**res)
