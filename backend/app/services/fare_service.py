from sqlalchemy.orm import Session
from app.models.train import Train, TrainType
from app.models.coach_seat import FareRule, TravelClass

# Default fallback rates if specific fare rule is missing in DB
DEFAULT_KM_RATES = {
    TravelClass.SL: 0.45,
    TravelClass.THREE_A: 1.15,
    TravelClass.TWO_A: 1.75,
    TravelClass.ONE_A: 2.80,
    TravelClass.CC: 0.95,
    TravelClass.EC: 2.10
}

TRAIN_TYPE_MULTIPLIERS = {
    TrainType.VANDE_BHARAT: 1.35,
    TrainType.RAJDHANI: 1.30,
    TrainType.SHATABDI: 1.25,
    TrainType.SUPERFAST: 1.10,
    TrainType.EXPRESS: 1.00
}

def calculate_ticket_fare(db: Session, train_type: TrainType, travel_class: TravelClass, distance_km: float) -> dict:
    rule = db.query(FareRule).filter(
        FareRule.train_type == train_type,
        FareRule.travel_class == travel_class
    ).first()

    multiplier = TRAIN_TYPE_MULTIPLIERS.get(train_type, 1.0)
    base_km_rate = rule.base_fare_per_km if rule else DEFAULT_KM_RATES.get(travel_class, 0.50)
    reservation_fee = rule.reservation_charge if rule else 40.0
    superfast_fee = rule.superfast_charge if rule and train_type in (TrainType.SUPERFAST, TrainType.RAJDHANI, TrainType.VANDE_BHARAT) else (30.0 if train_type != TrainType.EXPRESS else 0.0)
    gst_percent = rule.gst_percent if rule else (5.0 if travel_class != TravelClass.SL else 0.0)

    # Base fare calculation
    base_fare = round(distance_km * base_km_rate * multiplier, 2)
    # Minimum fare floor
    if travel_class == TravelClass.SL:
        base_fare = max(base_fare, 120.0)
    elif travel_class == TravelClass.THREE_A:
        base_fare = max(base_fare, 450.0)
    elif travel_class == TravelClass.TWO_A:
        base_fare = max(base_fare, 750.0)
    elif travel_class == TravelClass.ONE_A:
        base_fare = max(base_fare, 1200.0)
    elif travel_class == TravelClass.CC:
        base_fare = max(base_fare, 280.0)
    elif travel_class == TravelClass.EC:
        base_fare = max(base_fare, 850.0)

    subtotal = base_fare + reservation_fee + superfast_fee
    gst_amount = round(subtotal * (gst_percent / 100.0), 2)
    total_fare = round(subtotal + gst_amount, 2)

    return {
        "base_fare": base_fare,
        "reservation_fee": reservation_fee,
        "superfast_fee": superfast_fee,
        "gst_amount": gst_amount,
        "total_fare": total_fare
    }
