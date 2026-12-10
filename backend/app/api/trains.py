from typing import List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.train import Train, TrainStop
from app.models.coach_seat import TravelClass
from app.models.booking import QuotaType
from app.schemas.train import TrainOut, TrainSearchResult, TrainStopOut
from app.services.train_service import search_trains_route

router = APIRouter(prefix="/trains", tags=["Trains"])

@router.get("/search", response_model=List[TrainSearchResult])
def search_trains(
    source: str = Query(..., description="Source station code or city"),
    destination: str = Query(..., description="Destination station code or city"),
    journey_date: date = Query(..., description="Date of journey (YYYY-MM-DD)"),
    travel_class: Optional[TravelClass] = Query(None, description="Optional class filter"),
    quota: Optional[QuotaType] = Query(QuotaType.GENERAL, description="Quota type"),
    db: Session = Depends(get_db)
):
    if journey_date < date.today():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Journey date cannot be in the past")

    results = search_trains_route(
        db=db,
        source_query=source,
        dest_query=destination,
        journey_date=journey_date,
        travel_class_filter=travel_class,
        quota=quota
    )
    return results

@router.get("/{train_id}", response_model=TrainOut)
def get_train_details(train_id: int, db: Session = Depends(get_db)):
    train = db.query(Train).filter(Train.id == train_id).first()
    if not train:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Train not found")
    return train

@router.get("/{train_id}/schedule", response_model=List[TrainStopOut])
def get_train_schedule(train_id: int, db: Session = Depends(get_db)):
    train = db.query(Train).filter(Train.id == train_id).first()
    if not train:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Train not found")

    stops = db.query(TrainStop).filter(TrainStop.train_id == train_id).order_by(TrainStop.stop_sequence.asc()).all()
    return stops
