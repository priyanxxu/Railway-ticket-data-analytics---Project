from datetime import datetime, timedelta, date, timezone
from typing import Dict, Any, List
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.user import User, UserRole
from app.models.train import Train
from app.models.booking import Booking, BookingStatus, Passenger
from app.models.payment import Payment, PaymentStatus
from app.models.audit import AuditLog

def get_admin_dashboard_metrics(db: Session) -> Dict[str, Any]:
    total_users = db.query(User).count()
    total_trains = db.query(Train).count()
    total_bookings = db.query(Booking).count()

    confirmed_bookings = db.query(Booking).filter(Booking.booking_status == BookingStatus.CONFIRMED).count()
    cancelled_bookings = db.query(Booking).filter(Booking.booking_status == BookingStatus.CANCELLED).count()

    total_revenue_result = db.query(func.sum(Payment.amount)).filter(Payment.payment_status == PaymentStatus.SUCCESS).scalar()
    total_revenue = float(total_revenue_result or 0.0)

    # Class-wise distribution
    class_counts = db.query(
        Booking.travel_class,
        func.count(Booking.id)
    ).group_by(Booking.travel_class).all()

    class_distribution = []
    for tc, count in class_counts:
        pct = round((count / max(total_bookings, 1)) * 100, 1)
        class_distribution.append({
            "travel_class": str(tc.value if hasattr(tc, 'value') else tc),
            "count": count,
            "percentage": pct
        })

    # Route popularity (Source station code -> Dest station code)
    route_data = db.query(
        Booking.source_station_id,
        Booking.destination_station_id,
        func.count(Booking.id).label("b_count"),
        func.sum(Booking.total_fare).label("b_rev")
    ).filter(Booking.booking_status.in_([BookingStatus.CONFIRMED, BookingStatus.HELD])).group_by(
        Booking.source_station_id, Booking.destination_station_id
    ).order_by(func.count(Booking.id).desc()).limit(5).all()

    from app.models.station import Station
    stations_map = {s.id: s.code for s in db.query(Station).all()}

    popular_routes = []
    for r in route_data:
        s_code = stations_map.get(r.source_station_id, "SRC")
        d_code = stations_map.get(r.destination_station_id, "DST")
        popular_routes.append({
            "route": f"{s_code} ➔ {d_code}",
            "bookings_count": r.b_count,
            "revenue": float(r.b_rev or 0.0)
        })

    # Daily trends (last 7 days)
    today = date.today()
    daily_trends = []
    for i in range(6, -1, -1):
        day_val = today - timedelta(days=i)
        day_str = day_val.strftime("%b %d")
        
        day_b_count = db.query(Booking).filter(
            func.date(Booking.created_at) == day_val
        ).count()

        day_rev = db.query(func.sum(Payment.amount)).join(Booking).filter(
            func.date(Payment.created_at) == day_val,
            Payment.payment_status == PaymentStatus.SUCCESS
        ).scalar() or 0.0

        daily_trends.append({
            "date": day_str,
            "bookings": day_b_count,
            "revenue": float(day_rev)
        })

    return {
        "total_users": total_users,
        "total_trains": total_trains,
        "total_bookings": total_bookings,
        "confirmed_tickets": confirmed_bookings,
        "cancelled_tickets": cancelled_bookings,
        "total_revenue": total_revenue,
        "popular_routes": popular_routes,
        "class_distribution": class_distribution,
        "daily_trends": daily_trends
    }
