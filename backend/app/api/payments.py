from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.user import User
from app.models.booking import Booking
from app.models.payment import Payment, PaymentStatus
from app.schemas.payment import PaymentInitiateRequest, PaymentConfirmRequest, PaymentOut
from app.api.deps import get_current_user
from app.services.payment_service import confirm_payment

router = APIRouter(prefix="/payments", tags=["Payments"])

@router.post("/initiate")
def initiate_payment(
    req: PaymentInitiateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    booking = db.query(Booking).filter(Booking.id == req.booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    if booking.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized")

    payment = db.query(Payment).filter(Payment.booking_id == booking.id).first()
    if not payment:
        payment = Payment(
            booking_id=booking.id,
            transaction_reference=f"PAY-{booking.id}-{int(booking.created_at.timestamp())}",
            amount=booking.total_fare,
            payment_method=req.payment_method,
            payment_status=PaymentStatus.PENDING
        )
        db.add(payment)
        db.commit()
        db.refresh(payment)

    return {
        "payment_id": payment.id,
        "booking_id": booking.id,
        "amount": payment.amount,
        "transaction_reference": payment.transaction_reference,
        "payment_method": payment.payment_method.value,
        "payment_status": payment.payment_status.value
    }

@router.post("/confirm")
def confirm_payment_endpoint(
    req: PaymentConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    result = confirm_payment(
        db=db,
        booking_id=req.booking_id,
        user_id=current_user.id,
        transaction_reference=req.transaction_reference,
        idempotency_key=req.idempotency_key,
        simulate_failure=req.simulate_failure or False
    )
    return result

@router.get("/{payment_id}", response_model=PaymentOut)
def get_payment_status(
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment record not found")
    return payment
