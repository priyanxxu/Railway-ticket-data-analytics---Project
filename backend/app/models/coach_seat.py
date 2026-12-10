from sqlalchemy import Column, Integer, String, Float, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base
from app.models.base import TimestampMixin
from app.models.train import TrainType

class TravelClass(str, enum.Enum):
    SL = "SL"   # Sleeper
    THREE_A = "3A"  # AC 3 Tier
    TWO_A = "2A"    # AC 2 Tier
    ONE_A = "1A"    # AC 1st Class
    CC = "CC"   # AC Chair Car
    EC = "EC"   # Executive Chair Car

class BerthType(str, enum.Enum):
    LOWER = "LOWER"
    MIDDLE = "MIDDLE"
    UPPER = "UPPER"
    SIDE_LOWER = "SIDE_LOWER"
    SIDE_UPPER = "SIDE_UPPER"
    WINDOW = "WINDOW"
    AISLE = "AISLE"

class Coach(Base, TimestampMixin):
    __tablename__ = "coaches"

    id = Column(Integer, primary_key=True, index=True)
    train_id = Column(Integer, ForeignKey("trains.id", ondelete="CASCADE"), nullable=False)
    coach_code = Column(String(10), nullable=False)  # S1, B1, A1, H1, C1, E1
    travel_class = Column(SQLEnum(TravelClass), nullable=False)
    total_seats = Column(Integer, default=72, nullable=False)

    train = relationship("Train", back_populates="coaches")
    seats = relationship("Seat", back_populates="coach", cascade="all, delete-orphan")

class Seat(Base, TimestampMixin):
    __tablename__ = "seats"

    id = Column(Integer, primary_key=True, index=True)
    coach_id = Column(Integer, ForeignKey("coaches.id", ondelete="CASCADE"), nullable=False)
    seat_number = Column(Integer, nullable=False)
    berth_type = Column(SQLEnum(BerthType), nullable=False)

    coach = relationship("Coach", back_populates="seats")
    allocations = relationship("SeatAllocation", back_populates="seat")

class FareRule(Base, TimestampMixin):
    __tablename__ = "fare_rules"

    id = Column(Integer, primary_key=True, index=True)
    train_type = Column(SQLEnum(TrainType), nullable=False)
    travel_class = Column(SQLEnum(TravelClass), nullable=False)
    base_fare_per_km = Column(Float, default=0.50, nullable=False)
    reservation_charge = Column(Float, default=40.0, nullable=False)
    superfast_charge = Column(Float, default=45.0, nullable=False)
    gst_percent = Column(Float, default=5.0, nullable=False)
