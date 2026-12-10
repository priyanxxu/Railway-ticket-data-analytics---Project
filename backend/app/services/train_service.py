from datetime import datetime, date
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.models.station import Station
from app.models.train import Train, TrainStop
from app.models.coach_seat import Coach, TravelClass
from app.models.booking import QuotaType
from app.services.fare_service import calculate_ticket_fare
from app.services.availability_service import get_train_segment_availability

DAY_NAMES = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]

CLASS_NAMES = {
    TravelClass.SL: "Sleeper Class (SL)",
    TravelClass.THREE_A: "AC 3 Tier (3A)",
    TravelClass.TWO_A: "AC 2 Tier (2A)",
    TravelClass.ONE_A: "AC First Class (1A)",
    TravelClass.CC: "AC Chair Car (CC)",
    TravelClass.EC: "Exec. Chair Car (EC)"
}

def parse_time_to_minutes(time_str: str) -> int:
    try:
        parts = time_str.split(":")
        return int(parts[0]) * 60 + int(parts[1])
    except Exception:
        return 0

def format_minutes_to_duration(minutes: int) -> str:
    h = minutes // 60
    m = minutes % 60
    return f"{h}h {m}m"

def search_trains_route(
    db: Session,
    source_query: str,
    dest_query: str,
    journey_date: date,
    travel_class_filter: Optional[TravelClass] = None,
    quota: QuotaType = QuotaType.GENERAL
) -> List[Dict[str, Any]]:
    # 1. Resolve source and destination stations
    src_station = db.query(Station).filter(
        or_(
            Station.code.ilike(source_query),
            Station.name.ilike(f"%{source_query}%"),
            Station.city.ilike(f"%{source_query}%")
        )
    ).first()

    dest_station = db.query(Station).filter(
        or_(
            Station.code.ilike(dest_query),
            Station.name.ilike(f"%{dest_query}%"),
            Station.city.ilike(f"%{dest_query}%")
        )
    ).first()

    if not src_station or not dest_station or src_station.id == dest_station.id:
        return []

    # 2. Day of week check
    day_name = DAY_NAMES[journey_date.weekday()]

    # 3. Find trains stopping at both stations where source sequence < destination sequence
    src_stops = db.query(TrainStop).filter(TrainStop.station_id == src_station.id).all()
    results = []

    for s_stop in src_stops:
        train = db.query(Train).filter(Train.id == s_stop.train_id, Train.is_active == True).first()
        if not train:
            continue

        # Check running days
        if train.runs_on_days and day_name not in train.runs_on_days:
            continue

        d_stop = db.query(TrainStop).filter(
            TrainStop.train_id == train.id,
            TrainStop.station_id == dest_station.id,
            TrainStop.stop_sequence > s_stop.stop_sequence
        ).first()

        if not d_stop:
            continue

        # Calculate journey distance
        segment_distance = max(d_stop.distance_from_source_km - s_stop.distance_from_source_km, 25.0)

        # Calculate journey duration
        dep_minutes = parse_time_to_minutes(s_stop.departure_time or "00:00")
        arr_minutes = parse_time_to_minutes(d_stop.arrival_time or "00:00")
        day_diff = max(d_stop.day_offset - s_stop.day_offset, 0)
        
        total_duration_minutes = (day_diff * 1440) + arr_minutes - dep_minutes
        if total_duration_minutes <= 0:
            total_duration_minutes += 1440  # Crossing midnight fallback

        duration_formatted = format_minutes_to_duration(total_duration_minutes)

        # Get available coaches and classes on this train
        coaches = db.query(Coach).filter(Coach.train_id == train.id).all()
        classes_present = sorted(list({c.travel_class for c in coaches}))

        if travel_class_filter and travel_class_filter in classes_present:
            classes_to_check = [travel_class_filter]
        else:
            classes_to_check = classes_present

        class_details = []
        for tc in classes_to_check:
            fare_info = calculate_ticket_fare(db, train.train_type, tc, segment_distance)
            avail_info = get_train_segment_availability(
                db=db,
                train_id=train.id,
                source_seq=s_stop.stop_sequence,
                dest_seq=d_stop.stop_sequence,
                journey_date=journey_date,
                travel_class=tc,
                quota=quota
            )

            class_details.append({
                "travel_class": tc,
                "class_name": CLASS_NAMES.get(tc, str(tc)),
                "base_fare": fare_info["base_fare"],
                "total_fare": fare_info["total_fare"],
                "status": avail_info["status_summary"],
                "available_seats": avail_info["available_seats"],
                "rac_count": avail_info["rac_seats"],
                "wl_count": avail_info["wl_seats"]
            })

        results.append({
            "train_id": train.id,
            "train_number": train.train_number,
            "train_name": train.name,
            "train_type": train.train_type,
            "from_station_code": src_station.code,
            "from_station_name": src_station.name,
            "to_station_code": dest_station.code,
            "to_station_name": dest_station.name,
            "departure_time": s_stop.departure_time or "00:00",
            "arrival_time": d_stop.arrival_time or "00:00",
            "duration_formatted": duration_formatted,
            "duration_minutes": total_duration_minutes,
            "day_offset": day_diff,
            "distance_km": segment_distance,
            "runs_on_days": train.runs_on_days,
            "classes": class_details
        })

    return results
