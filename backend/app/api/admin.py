from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.user import User
from app.models.train import Train, TrainStop
from app.models.station import Station
from app.models.booking import Booking
from app.models.audit import AuditLog
from app.schemas.admin import AdminDashboardStats, AuditLogOut
from app.schemas.train import TrainOut, TrainCreate, TrainUpdate
from app.schemas.station import StationOut, StationCreate, StationUpdate
from app.schemas.booking import BookingOut
from app.schemas.auth import UserOut
from app.api.deps import get_current_active_admin
from app.api.bookings import enrich_booking
from app.services.admin_service import get_admin_dashboard_metrics

router = APIRouter(prefix="/admin", tags=["Administration"], dependencies=[Depends(get_current_active_admin)])

@router.get("/dashboard", response_model=AdminDashboardStats)
def get_dashboard_data(db: Session = Depends(get_db)):
    return get_admin_dashboard_metrics(db)

@router.get("/trains", response_model=List[TrainOut])
def admin_list_trains(db: Session = Depends(get_db)):
    return db.query(Train).order_by(Train.train_number.asc()).all()

@router.post("/trains", response_model=TrainOut, status_code=status.HTTP_201_CREATED)
def admin_create_train(
    train_in: TrainCreate,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    existing = db.query(Train).filter(Train.train_number == train_in.train_number).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Train number already exists")

    train = Train(
        train_number=train_in.train_number,
        name=train_in.name,
        train_type=train_in.train_type,
        source_station_id=train_in.source_station_id,
        destination_station_id=train_in.destination_station_id,
        runs_on_days=train_in.runs_on_days,
        total_distance_km=train_in.total_distance_km,
        is_active=train_in.is_active
    )
    db.add(train)
    db.flush()

    if train_in.stops:
        for s in train_in.stops:
            stop = TrainStop(
                train_id=train.id,
                station_id=s.station_id,
                stop_sequence=s.stop_sequence,
                arrival_time=s.arrival_time,
                departure_time=s.departure_time,
                halt_minutes=s.halt_minutes,
                distance_from_source_km=s.distance_from_source_km,
                day_offset=s.day_offset
            )
            db.add(stop)

    audit = AuditLog(
        user_id=current_admin.id,
        action="CREATE_TRAIN",
        resource_type="TRAIN",
        resource_id=str(train.id),
        details=f"Admin added train {train.train_number} - {train.name}"
    )
    db.add(audit)

    db.commit()
    db.refresh(train)
    return train

@router.put("/trains/{train_id}", response_model=TrainOut)
def admin_update_train(
    train_id: int,
    train_in: TrainUpdate,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    train = db.query(Train).filter(Train.id == train_id).first()
    if not train:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Train not found")

    data = train_in.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(train, k, v)

    audit = AuditLog(
        user_id=current_admin.id,
        action="UPDATE_TRAIN",
        resource_type="TRAIN",
        resource_id=str(train.id),
        details=f"Admin updated train {train.train_number}"
    )
    db.add(audit)

    db.commit()
    db.refresh(train)
    return train

@router.delete("/trains/{train_id}")
def admin_delete_train(
    train_id: int,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    train = db.query(Train).filter(Train.id == train_id).first()
    if not train:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Train not found")

    train.is_active = False
    audit = AuditLog(
        user_id=current_admin.id,
        action="DEACTIVATE_TRAIN",
        resource_type="TRAIN",
        resource_id=str(train.id),
        details=f"Admin deactivated train {train.train_number}"
    )
    db.add(audit)

    db.commit()
    return {"message": f"Train {train.train_number} has been deactivated"}

@router.get("/stations", response_model=List[StationOut])
def admin_list_stations(db: Session = Depends(get_db)):
    return db.query(Station).order_by(Station.code.asc()).all()

@router.post("/stations", response_model=StationOut, status_code=status.HTTP_201_CREATED)
def admin_create_station(
    st_in: StationCreate,
    current_admin: User = Depends(get_current_active_admin),
    db: Session = Depends(get_db)
):
    existing = db.query(Station).filter(Station.code == st_in.code.upper()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Station code already exists")

    st = Station(
        code=st_in.code.upper(),
        name=st_in.name,
        city=st_in.city,
        state=st_in.state,
        zone=st_in.zone,
        total_platforms=st_in.total_platforms or 5,
        is_active=st_in.is_active if st_in.is_active is not None else True
    )
    db.add(st)
    db.commit()
    db.refresh(st)
    return st

@router.get("/bookings", response_model=List[BookingOut])
def admin_list_bookings(db: Session = Depends(get_db)):
    bookings = db.query(Booking).order_by(Booking.created_at.desc()).limit(100).all()
    return [enrich_booking(b, db) for b in bookings]

@router.get("/users", response_model=List[UserOut])
def admin_list_users(db: Session = Depends(get_db)):
    return db.query(User).order_by(User.id.desc()).limit(100).all()

@router.get("/audit-logs", response_model=List[AuditLogOut])
def admin_list_audit_logs(db: Session = Depends(get_db)):
    return db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(100).all()
