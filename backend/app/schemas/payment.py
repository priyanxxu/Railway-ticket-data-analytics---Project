from typing import Optional
from datetime import datetime
from pydantic import BaseModel
from app.models.payment import PaymentMethod, PaymentStatus

class PaymentInitiateRequest(BaseModel):
    booking_id: int
    payment_method: PaymentMethod = PaymentMethod.UPI

class PaymentConfirmRequest(BaseModel):
    booking_id: int
    transaction_reference: str
    idempotency_key: Optional[str] = None
    simulate_failure: Optional[bool] = False

class PaymentOut(BaseModel):
    id: int
    booking_id: int
    transaction_reference: str
    amount: float
    payment_method: PaymentMethod
    payment_status: PaymentStatus
    created_at: datetime

    class Config:
        from_attributes = True

class CancellationRequest(BaseModel):
    booking_id: int
    passenger_ids: Optional[list[int]] = None  # If None/empty, cancels all passengers
    reason: Optional[str] = "Personal emergency / change of plan"

class CancellationResponse(BaseModel):
    booking_id: int
    pnr_number: str
    cancelled_passengers: int
    refund_amount: float
    deduction_amount: float
    booking_status: str
    message: str
