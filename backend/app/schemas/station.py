from typing import Optional
from pydantic import BaseModel

class StationBase(BaseModel):
    code: str
    name: str
    city: str
    state: str
    zone: Optional[str] = "NR"
    total_platforms: Optional[int] = 5
    is_active: Optional[bool] = True

class StationCreate(StationBase):
    pass

class StationUpdate(BaseModel):
    name: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zone: Optional[str] = None
    total_platforms: Optional[int] = None
    is_active: Optional[bool] = None

class StationOut(StationBase):
    id: int

    class Config:
        from_attributes = True

class StationSearchItem(BaseModel):
    id: int
    code: str
    name: str
    city: str
    state: str
    display_label: str
