from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.core.database import get_db
from app.models.station import Station
from app.schemas.station import StationOut, StationSearchItem

router = APIRouter(prefix="/stations", tags=["Stations"])

@router.get("", response_model=List[StationOut])
def list_stations(db: Session = Depends(get_db)):
    return db.query(Station).filter(Station.is_active == True).order_by(Station.name.asc()).all()

@router.get("/search", response_model=List[StationSearchItem])
def search_stations(
    q: str = Query(..., min_length=1, description="Station code, city or name"),
    db: Session = Depends(get_db)
):
    query_str = f"%{q.strip()}%"
    stations = db.query(Station).filter(
        Station.is_active == True,
        or_(
            Station.code.ilike(query_str),
            Station.name.ilike(query_str),
            Station.city.ilike(query_str)
        )
    ).limit(15).all()

    return [
        StationSearchItem(
            id=s.id,
            code=s.code,
            name=s.name,
            city=s.city,
            state=s.state,
            display_label=f"{s.name} ({s.code}) - {s.city}"
        )
        for s in stations
    ]
