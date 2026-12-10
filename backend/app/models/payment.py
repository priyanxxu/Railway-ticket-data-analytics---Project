from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base
from app.models.base import TimestampMixin

class PaymentMethod(str, enum.Enum):
    UPI = "UPI"
    CARD = "CARD"
    NETBANKING = "NETBANKING"
    WALLET = "WALLET"

class PaymentStatus(str, enum.Enum):
    PENDING = "PENDING"
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"
    REFUNDED = "REFUNDED"

class Payment(Base, TimestampMixin):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="CASCADE"), unique=True, nullable=False)
    transaction_reference = Column(String(50), unique=True, index=True, nullable=False)
    amount = Column(Float, nullable=False)
    payment_method = Column(SQLEnum(PaymentMethod), default=PaymentMethod.UPI, nullable=False)
    payment_status = Column(SQLEnum(PaymentStatus), default=PaymentStatus.PENDING, nullable=False, index=True)
    idempotency_key = Column(String(64), unique=True, index=True, nullable=True)

    booking = relationship("Booking", back_populates="payment")

class Cancellation(Base, TimestampMixin):
    __tablename__ = "cancellations"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False)
    passenger_id = Column(Integer, ForeignKey("passengers.id", ondelete="SET NULL"), nullable=True)
    cancellation_time = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    refund_amount = Column(Float, default=0.0, nullable=False)
    deduction_amount = Column(Float, default=0.0, nullable=False)
    reason = Column(String(255), nullable=True)
    status = Column(String(50), default="PROCESSED", nullable=False)

    booking = relationship("Booking", back_populates="cancellations")
    passenger = relationship("Passenger", back_populates="cancellations")
