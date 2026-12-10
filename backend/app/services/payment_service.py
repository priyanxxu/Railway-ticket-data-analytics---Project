from datetime import datetime, timezone
from typing import Optional, Dict, Any
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models.booking import Booking, BookingStatus, SeatAllocation, AllocationStatus, Passenger, PassengerStatus
from app.models.payment import Payment, PaymentStatus, PaymentMethod

def confirm_payment(
    db: Session,
    booking_id: int,
    user_id: int,
    transaction_reference: str,
    idempotency_key: Optional[str] = None,
    simulate_failure: bool = False,
    payment_method: PaymentMethod = PaymentMethod.UPI
) -> Dict[str, Any]:
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")

    if booking.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized access to booking")

    # Idempotency check: If already confirmed, return success
    if booking.booking_status == BookingStatus.CONFIRMED:
        return {
            "status": "ALREADY_CONFIRMED",
            "message": "Payment already confirmed previously",
            "booking_id": booking.id,
            "pnr_number": booking.pnr_number
        }

    if booking.booking_status == BookingStatus.CANCELLED:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Booking hold has expired or was cancelled")

    now = datetime.now(timezone.utc)

    # Check if seat hold has expired
    allocations = db.query(SeatAllocation).filter(SeatAllocation.booking_id == booking.id).all()
    for alloc in allocations:
        # Check hold expiration (handling naive vs timezone-aware)
        if alloc.hold_expires_at:
            hold_time = alloc.hold_expires_at
            if hold_time.tzinfo is None:
                hold_time = hold_time.replace(tzinfo=timezone.utc)
            if hold_time < now:
                booking.booking_status = BookingStatus.CANCELLED
                alloc.status = AllocationStatus.RELEASED
                db.commit()
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Payment window expired. Held seats have been released.")

    # Find or update payment record
    payment = db.query(Payment).filter(Payment.booking_id == booking.id).first()
    if not payment:
        payment = Payment(
            booking_id=booking.id,
            transaction_reference=transaction_reference,
            amount=booking.total_fare,
            payment_method=payment_method,
            payment_status=PaymentStatus.PENDING,
            idempotency_key=idempotency_key
        )
        db.add(payment)
        db.flush()

    if simulate_failure:
        payment.payment_status = PaymentStatus.FAILED
        booking.booking_status = BookingStatus.CANCELLED
        for alloc in allocations:
            alloc.status = AllocationStatus.RELEASED
        for p in booking.passengers:
            p.current_status = PassengerStatus.CAN
        db.commit()
        return {
            "status": "FAILED",
            "message": "Payment simulation was marked as failed.",
            "booking_id": booking.id,
            "pnr_number": booking.pnr_number
        }

    # Successful payment path
    payment.payment_status = PaymentStatus.SUCCESS
    payment.payment_method = payment_method
    payment.idempotency_key = idempotency_key
    booking.booking_status = BookingStatus.CONFIRMED

    for alloc in allocations:
        alloc.status = AllocationStatus.CONFIRMED
        alloc.hold_expires_at = None

    db.commit()
    db.refresh(booking)

    return {
        "status": "SUCCESS",
        "message": "Payment processed successfully. Ticket confirmed!",
        "booking_id": booking.id,
        "pnr_number": booking.pnr_number,
        "amount_paid": payment.amount
    }
