from typing import List, Optional
from datetime import date
from pydantic import BaseModel
from app.models.coach_seat import TravelClass, BerthType
from app.models.booking import QuotaType

class SeatStatusItem(BaseModel):
    coach_code: str
    seat_number: int
    berth_type: BerthType
    is_available: bool

class AvailabilityResponse(BaseModel):
    train_id: int
    train_number: str
    train_name: str
    journey_date: date
    from_station_code: str
    to_station_code: str
    travel_class: TravelClass
    quota: QuotaType
    total_capacity: int
    available_seats: int
    rac_seats: int
    wl_seats: int
    status_summary: str  # "AVAILABLE 18", "RAC 4", "WL 12"
    base_fare: float
    gst: float
    total_fare: float
    seat_map: Optional[List[SeatStatusItem]] = None
