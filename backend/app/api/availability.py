from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.train import Train, TrainStop
from app.models.station import Station
from app.models.coach_seat import TravelClass, Coach, Seat
from app.models.booking import QuotaType, SeatAllocation, AllocationStatus
from app.schemas.availability import AvailabilityResponse, SeatStatusItem
from app.services.fare_service import calculate_ticket_fare
from app.services.availability_service import get_train_segment_availability

router = APIRouter(prefix="/availability", tags=["Seat Availability"])

@router.get("", response_model=AvailabilityResponse)
def check_availability(
    train_id: int = Query(...),
    source_station_id: int = Query(...),
    destination_station_id: int = Query(...),
    journey_date: date = Query(...),
    travel_class: TravelClass = Query(...),
    quota: QuotaType = Query(QuotaType.GENERAL),
    include_seat_map: bool = Query(False),
    db: Session = Depends(get_db)
):
    train = db.query(Train).filter(Train.id == train_id).first()
    if not train:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Train not found")

    src_stop = db.query(TrainStop).filter(TrainStop.train_id == train_id, TrainStop.station_id == source_station_id).first()
    dest_stop = db.query(TrainStop).filter(TrainStop.train_id == train_id, TrainStop.station_id == destination_station_id).first()

    if not src_stop or not dest_stop or src_stop.stop_sequence >= dest_stop.stop_sequence:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid route segment")

    src_station = db.query(Station).filter(Station.id == source_station_id).first()
    dest_station = db.query(Station).filter(Station.id == destination_station_id).first()

    segment_distance = max(dest_stop.distance_from_source_km - src_stop.distance_from_source_km, 25.0)
    fare_info = calculate_ticket_fare(db, train.train_type, travel_class, segment_distance)

    avail_info = get_train_segment_availability(
        db=db,
        train_id=train.id,
        source_seq=src_stop.stop_sequence,
        dest_seq=dest_stop.stop_sequence,
        journey_date=journey_date,
        travel_class=travel_class,
        quota=quota
    )

    seat_map_items = None
    if include_seat_map:
        coaches = db.query(Coach).filter(Coach.train_id == train_id, Coach.travel_class == travel_class).all()
        coach_ids = [c.id for c in coaches]
        c_map = {c.id: c.coach_code for c in coaches}

        seats = db.query(Seat).filter(Seat.coach_id.in_(coach_ids)).all() if coach_ids else []

        busy_allocs = db.query(SeatAllocation).filter(
            SeatAllocation.train_id == train_id,
            SeatAllocation.journey_date == journey_date,
            SeatAllocation.status.in_([AllocationStatus.HELD, AllocationStatus.CONFIRMED]),
            SeatAllocation.start_stop_sequence < dest_stop.stop_sequence,
            SeatAllocation.end_stop_sequence > src_stop.stop_sequence
        ).all()
        busy_ids = {a.seat_id for a in busy_allocs}

        seat_map_items = [
            SeatStatusItem(
                coach_code=c_map.get(s.coach_id, "C1"),
                seat_number=s.seat_number,
                berth_type=s.berth_type,
                is_available=(s.id not in busy_ids)
            )
            for s in seats
        ]

    return AvailabilityResponse(
        train_id=train.id,
        train_number=train.train_number,
        train_name=train.name,
        journey_date=journey_date,
        from_station_code=src_station.code if src_station else "SRC",
        to_station_code=dest_station.code if dest_station else "DST",
        travel_class=travel_class,
        quota=quota,
        total_capacity=avail_info["total_capacity"],
        available_seats=avail_info["available_seats"],
        rac_seats=avail_info["rac_seats"],
        wl_seats=avail_info["wl_seats"],
        status_summary=avail_info["status_summary"],
        base_fare=fare_info["base_fare"],
        gst=fare_info["gst_amount"],
        total_fare=fare_info["total_fare"],
        seat_map=seat_map_items
    )
