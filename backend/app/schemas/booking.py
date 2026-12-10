from typing import List, Optional
from datetime import date, datetime
from pydantic import BaseModel, EmailStr
from app.models.coach_seat import TravelClass, BerthType
from app.models.booking import QuotaType, BookingStatus, PassengerStatus, Gender
from app.schemas.station import StationOut

class PassengerInput(BaseModel):
    full_name: str
    age: int
    gender: Gender
    berth_preference: Optional[BerthType] = None
    special_assistance: Optional[str] = None

class BookingHoldRequest(BaseModel):
    train_id: int
    source_station_id: int
    destination_station_id: int
    journey_date: date
    travel_class: TravelClass
    quota: Optional[QuotaType] = QuotaType.GENERAL
    passengers: List[PassengerInput]
    contact_email: EmailStr
    contact_phone: str

class PassengerOut(BaseModel):
    id: int
    full_name: str
    age: int
    gender: Gender
    berth_preference: Optional[BerthType] = None
    special_assistance: Optional[str] = None
    allocated_coach: Optional[str] = None
    allocated_seat_number: Optional[int] = None
    allocated_berth_type: Optional[BerthType] = None
    current_status: PassengerStatus
    rac_or_wl_number: Optional[int] = None

    class Config:
        from_attributes = True

class BookingOut(BaseModel):
    id: int
    pnr_number: str
    user_id: int
    train_id: int
    source_station_id: int
    destination_station_id: int
    journey_date: date
    travel_class: TravelClass
    quota: QuotaType
    total_fare: float
    booking_status: BookingStatus
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    created_at: datetime
    passengers: List[PassengerOut] = []
    
    # Enriched details
    train_name: Optional[str] = None
    train_number: Optional[str] = None
    from_station_name: Optional[str] = None
    from_station_code: Optional[str] = None
    to_station_name: Optional[str] = None
    to_station_code: Optional[str] = None
    departure_time: Optional[str] = None
    arrival_time: Optional[str] = None

    class Config:
        from_attributes = True

class BookingHoldResponse(BaseModel):
    booking_id: int
    pnr_number: str
    total_fare: float
    hold_expires_at: datetime
    booking_status: BookingStatus
    passengers_count: int
