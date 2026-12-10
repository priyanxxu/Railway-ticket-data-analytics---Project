from datetime import datetime, date, timezone
from typing import List, Optional, Dict, Any
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models.booking import Booking, BookingStatus, Passenger, PassengerStatus, SeatAllocation, AllocationStatus
from app.models.payment import Payment, PaymentStatus, Cancellation

def calculate_refund_deduction(journey_date: date, fare_per_pax: float) -> tuple[float, float]:
    today = date.today()
    delta_days = (journey_date - today).days

    if delta_days >= 2:
        # > 48 hours: 80% refund, 20% cancellation charge
        deduction_rate = 0.20
    elif delta_days == 1:
        # 24-48 hours: 35% deduction
        deduction_rate = 0.35
    elif delta_days == 0:
        # Same day: 50% deduction
        deduction_rate = 0.50
    else:
        # Post-journey date or invalid
        deduction_rate = 0.80

    deduction = round(fare_per_pax * deduction_rate, 2)
    refund = round(fare_per_pax - deduction, 2)
    return max(refund, 0.0), deduction

def cancel_tickets(
    db: Session,
    booking_id: int,
    user_id: int,
    passenger_ids: Optional[List[int]] = None,
    reason: Optional[str] = "Passenger requested cancellation",
    is_admin: bool = False
) -> Dict[str, Any]:
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")

    if not is_admin and booking.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot cancel another passenger's booking")

    if booking.booking_status == BookingStatus.CANCELLED:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Booking is already cancelled")

    active_pax = [p for p in booking.passengers if p.current_status != PassengerStatus.CAN]
    if not active_pax:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active passengers to cancel")

    if passenger_ids:
        targets = [p for p in active_pax if p.id in passenger_ids]
    else:
        targets = active_pax

    if not targets:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Selected passenger(s) not found or already cancelled")

    fare_per_pax = booking.total_fare / max(len(booking.passengers), 1)
    total_refund = 0.0
    total_deduction = 0.0

    for p in targets:
        p.current_status = PassengerStatus.CAN
        ref, ded = calculate_refund_deduction(booking.journey_date, fare_per_pax)
        total_refund += ref
        total_deduction += ded

        # Release seat allocation if any
        alloc = db.query(SeatAllocation).filter(
            SeatAllocation.booking_id == booking.id,
            SeatAllocation.passenger_id == p.id
        ).first()
        if alloc:
            alloc.status = AllocationStatus.RELEASED

        # Record cancellation
        cancellation = Cancellation(
            booking_id=booking.id,
            passenger_id=p.id,
            refund_amount=ref,
            deduction_amount=ded,
            reason=reason,
            status="PROCESSED"
        )
        db.add(cancellation)

    # Check remaining active passengers
    remaining = [p for p in booking.passengers if p.current_status != PassengerStatus.CAN]
    if len(remaining) == 0:
        booking.booking_status = BookingStatus.CANCELLED
        payment = db.query(Payment).filter(Payment.booking_id == booking.id).first()
        if payment:
            payment.payment_status = PaymentStatus.REFUNDED
    else:
        booking.booking_status = BookingStatus.PARTIALLY_CANCELLED

    # Simulated Waitlist / RAC Promotion
    # If seats were freed, find first RAC passenger for this train and promote
    freed_seats_count = len(targets)
    if freed_seats_count > 0:
        rac_candidates = db.query(Passenger).join(Booking).filter(
            Booking.train_id == booking.train_id,
            Booking.journey_date == booking.journey_date,
            Booking.travel_class == booking.travel_class,
            Passenger.current_status == PassengerStatus.RAC
        ).order_by(Passenger.rac_or_wl_number.asc()).limit(freed_seats_count).all()

        for cand in rac_candidates:
            cand.current_status = PassengerStatus.CNF
            cand.rac_or_wl_number = None

    db.commit()
    db.refresh(booking)

    return {
        "booking_id": booking.id,
        "pnr_number": booking.pnr_number,
        "cancelled_passengers": len(targets),
        "refund_amount": round(total_refund, 2),
        "deduction_amount": round(total_deduction, 2),
        "booking_status": booking.booking_status.value,
        "message": f"Successfully cancelled {len(targets)} ticket(s). Refund of ₹{total_refund:.2f} processed."
    }
