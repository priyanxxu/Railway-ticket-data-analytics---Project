from typing import List, Optional
from pydantic import BaseModel
from app.models.train import TrainType
from app.models.coach_seat import TravelClass
from app.schemas.station import StationOut

class TrainStopBase(BaseModel):
    station_id: int
    stop_sequence: int
    arrival_time: Optional[str] = None
    departure_time: Optional[str] = None
    halt_minutes: int = 2
    distance_from_source_km: float = 0.0
    day_offset: int = 0

class TrainStopCreate(TrainStopBase):
    pass

class TrainStopOut(TrainStopBase):
    id: int
    station: Optional[StationOut] = None

    class Config:
        from_attributes = True

class TrainBase(BaseModel):
    train_number: str
    name: str
    train_type: TrainType
    source_station_id: int
    destination_station_id: int
    runs_on_days: str = "MON,TUE,WED,THU,FRI,SAT,SUN"
    total_distance_km: float = 0.0
    is_active: bool = True

class TrainCreate(TrainBase):
    stops: Optional[List[TrainStopCreate]] = None

class TrainUpdate(BaseModel):
    name: Optional[str] = None
    train_type: Optional[TrainType] = None
    runs_on_days: Optional[str] = None
    total_distance_km: Optional[float] = None
    is_active: Optional[bool] = None

class CoachOut(BaseModel):
    id: int
    coach_code: str
    travel_class: TravelClass
    total_seats: int

    class Config:
        from_attributes = True

class TrainOut(TrainBase):
    id: int
    source_station: Optional[StationOut] = None
    destination_station: Optional[StationOut] = None
    stops: List[TrainStopOut] = []
    coaches: List[CoachOut] = []

    class Config:
        from_attributes = True

class ClassFareAndAvailability(BaseModel):
    travel_class: TravelClass
    class_name: str
    base_fare: float
    total_fare: float
    status: str  # "AVAILABLE 42", "RAC 5", "WL 12"
    available_seats: int
    rac_count: int
    wl_count: int

class TrainSearchResult(BaseModel):
    train_id: int
    train_number: str
    train_name: str
    train_type: TrainType
    from_station_code: str
    from_station_name: str
    to_station_code: str
    to_station_name: str
    departure_time: str
    arrival_time: str
    duration_formatted: str
    duration_minutes: int
    day_offset: int
    distance_km: float
    runs_on_days: str
    classes: List[ClassFareAndAvailability] = []
