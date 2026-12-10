from datetime import datetime, date, timezone
from sqlalchemy import Column, Integer, String, Float, Date, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base
from app.models.base import TimestampMixin
from app.models.coach_seat import TravelClass, BerthType

class BookingStatus(str, enum.Enum):
    HELD = "HELD"
    CONFIRMED = "CONFIRMED"
    CANCELLED = "CANCELLED"
    PARTIALLY_CANCELLED = "PARTIALLY_CANCELLED"

class QuotaType(str, enum.Enum):
    GENERAL = "GN"
    TATKAL = "TQ"
    LADIES = "LD"
    SENIOR_CITIZEN = "SS"

class PassengerStatus(str, enum.Enum):
    CNF = "CNF"
    RAC = "RAC"
    WL = "WL"
    CAN = "CAN"

class Gender(str, enum.Enum):
    MALE = "MALE"
    FEMALE = "FEMALE"
    OTHER = "OTHER"

class AllocationStatus(str, enum.Enum):
    HELD = "HELD"
    CONFIRMED = "CONFIRMED"
    RELEASED = "RELEASED"

class Booking(Base, TimestampMixin):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    pnr_number = Column(String(10), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    train_id = Column(Integer, ForeignKey("trains.id"), nullable=False)
    source_station_id = Column(Integer, ForeignKey("stations.id"), nullable=False)
    destination_station_id = Column(Integer, ForeignKey("stations.id"), nullable=False)
    journey_date = Column(Date, nullable=False, index=True)
    travel_class = Column(SQLEnum(TravelClass), nullable=False)
    quota = Column(SQLEnum(QuotaType), default=QuotaType.GENERAL, nullable=False)
    total_fare = Column(Float, nullable=False)
    booking_status = Column(SQLEnum(BookingStatus), default=BookingStatus.HELD, nullable=False, index=True)
    contact_email = Column(String(255), nullable=True)
    contact_phone = Column(String(20), nullable=True)

    user = relationship("User", back_populates="bookings")
    train = relationship("Train", back_populates="bookings")
    source_station = relationship("Station", foreign_keys=[source_station_id])
    destination_station = relationship("Station", foreign_keys=[destination_station_id])
    passengers = relationship("Passenger", back_populates="booking", cascade="all, delete-orphan")
    payment = relationship("Payment", back_populates="booking", uselist=False, cascade="all, delete-orphan")
    allocations = relationship("SeatAllocation", back_populates="booking", cascade="all, delete-orphan")
    cancellations = relationship("Cancellation", back_populates="booking", cascade="all, delete-orphan")

class Passenger(Base, TimestampMixin):
    __tablename__ = "passengers"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False)
    full_name = Column(String(150), nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(SQLEnum(Gender), nullable=False)
    berth_preference = Column(SQLEnum(BerthType), nullable=True)
    special_assistance = Column(String(100), nullable=True)

    allocated_coach = Column(String(10), nullable=True)  # e.g. B1
    allocated_seat_number = Column(Integer, nullable=True)  # e.g. 21
    allocated_berth_type = Column(SQLEnum(BerthType), nullable=True)
    current_status = Column(SQLEnum(PassengerStatus), default=PassengerStatus.CNF, nullable=False)
    rac_or_wl_number = Column(Integer, nullable=True)

    booking = relationship("Booking", back_populates="passengers")
    allocation = relationship("SeatAllocation", back_populates="passenger", uselist=False)
    cancellations = relationship("Cancellation", back_populates="passenger")

class SeatAllocation(Base, TimestampMixin):
    __tablename__ = "seat_allocations"

    id = Column(Integer, primary_key=True, index=True)
    seat_id = Column(Integer, ForeignKey("seats.id", ondelete="CASCADE"), nullable=False)
    train_id = Column(Integer, ForeignKey("trains.id", ondelete="CASCADE"), nullable=False, index=True)
    journey_date = Column(Date, nullable=False, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False)
    passenger_id = Column(Integer, ForeignKey("passengers.id", ondelete="CASCADE"), nullable=False)
    start_stop_sequence = Column(Integer, nullable=False)
    end_stop_sequence = Column(Integer, nullable=False)
    status = Column(SQLEnum(AllocationStatus), default=AllocationStatus.HELD, nullable=False, index=True)
    hold_expires_at = Column(DateTime, nullable=True, index=True)

    seat = relationship("Seat", back_populates="allocations")
    booking = relationship("Booking", back_populates="allocations")
    passenger = relationship("Passenger", back_populates="allocation")
