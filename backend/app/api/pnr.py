from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.booking import Booking
from app.models.train import TrainStop
from app.schemas.booking import BookingOut, PassengerOut

router = APIRouter(prefix="/pnr", tags=["PNR Enquiry"])

@router.get("/{pnr_number}", response_model=BookingOut)
def get_pnr_status(pnr_number: str, db: Session = Depends(get_db)):
    clean_pnr = pnr_number.replace("-", "").strip()
    booking = db.query(Booking).filter(Booking.pnr_number == clean_pnr).first()
    if not booking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"PNR '{pnr_number}' was not found. Please verify the 10-digit number."
        )

    src_stop = db.query(TrainStop).filter(TrainStop.train_id == booking.train_id, TrainStop.station_id == booking.source_station_id).first()
    dest_stop = db.query(TrainStop).filter(TrainStop.train_id == booking.train_id, TrainStop.station_id == booking.destination_station_id).first()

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
        for p in booking.passengers
    ]

    return BookingOut(
        id=booking.id,
        pnr_number=booking.pnr_number,
        user_id=booking.user_id,
        train_id=booking.train_id,
        source_station_id=booking.source_station_id,
        destination_station_id=booking.destination_station_id,
        journey_date=booking.journey_date,
        travel_class=booking.travel_class,
        quota=booking.quota,
        total_fare=booking.total_fare,
        booking_status=booking.booking_status,
        contact_email=booking.contact_email,
        contact_phone=booking.contact_phone,
        created_at=booking.created_at,
        passengers=pax_outs,
        train_name=booking.train.name if booking.train else None,
        train_number=booking.train.train_number if booking.train else None,
        from_station_name=booking.source_station.name if booking.source_station else None,
        from_station_code=booking.source_station.code if booking.source_station else None,
        to_station_name=booking.destination_station.name if booking.destination_station else None,
        to_station_code=booking.destination_station.code if booking.destination_station else None,
        departure_time=src_stop.departure_time if src_stop else None,
        arrival_time=dest_stop.arrival_time if dest_stop else None
    )
