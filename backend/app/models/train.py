from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Enum as SQLEnum, Float
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base
from app.models.base import TimestampMixin

class TrainType(str, enum.Enum):
    VANDE_BHARAT = "VANDE_BHARAT"
    RAJDHANI = "RAJDHANI"
    SHATABDI = "SHATABDI"
    SUPERFAST = "SUPERFAST"
    EXPRESS = "EXPRESS"

class Train(Base, TimestampMixin):
    __tablename__ = "trains"

    id = Column(Integer, primary_key=True, index=True)
    train_number = Column(String(10), unique=True, index=True, nullable=False)  # e.g. 12424
    name = Column(String(150), index=True, nullable=False)
    train_type = Column(SQLEnum(TrainType), default=TrainType.EXPRESS, nullable=False)
    source_station_id = Column(Integer, ForeignKey("stations.id"), nullable=False)
    destination_station_id = Column(Integer, ForeignKey("stations.id"), nullable=False)
    runs_on_days = Column(String(50), default="MON,TUE,WED,THU,FRI,SAT,SUN", nullable=False)
    total_distance_km = Column(Float, default=0.0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    source_station = relationship("Station", foreign_keys=[source_station_id])
    destination_station = relationship("Station", foreign_keys=[destination_station_id])
    stops = relationship("TrainStop", back_populates="train", cascade="all, delete-orphan", order_by="TrainStop.stop_sequence")
    coaches = relationship("Coach", back_populates="train", cascade="all, delete-orphan")
    bookings = relationship("Booking", back_populates="train")

class TrainStop(Base, TimestampMixin):
    __tablename__ = "train_stops"

    id = Column(Integer, primary_key=True, index=True)
    train_id = Column(Integer, ForeignKey("trains.id", ondelete="CASCADE"), nullable=False)
    station_id = Column(Integer, ForeignKey("stations.id", ondelete="CASCADE"), nullable=False)
    stop_sequence = Column(Integer, nullable=False)  # 1 for source, 2, 3...
    arrival_time = Column(String(10), nullable=True)  # "06:15" (None for origin)
    departure_time = Column(String(10), nullable=True)  # "06:20" (None for destination)
    halt_minutes = Column(Integer, default=2, nullable=False)
    distance_from_source_km = Column(Float, default=0.0, nullable=False)
    day_offset = Column(Integer, default=0, nullable=False)  # 0: same day, 1: next day

    train = relationship("Train", back_populates="stops")
    station = relationship("Station", back_populates="train_stops")
