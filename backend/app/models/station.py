from sqlalchemy import Column, Integer, String, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin

class Station(Base, TimestampMixin):
    __tablename__ = "stations"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(10), unique=True, index=True, nullable=False)  # NDLS, BSB, MMCT
    name = Column(String(150), index=True, nullable=False)
    city = Column(String(100), index=True, nullable=False)
    state = Column(String(100), nullable=False)
    zone = Column(String(20), nullable=True)  # NR, WR, ER, CR, etc.
    total_platforms = Column(Integer, default=5, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    train_stops = relationship("TrainStop", back_populates="station", cascade="all, delete-orphan")
