from typing import List, Dict, Any, Optional
from datetime import datetime
from pydantic import BaseModel

class ClassBookingDistribution(BaseModel):
    travel_class: str
    count: int
    percentage: float

class RoutePopularity(BaseModel):
    route: str
    bookings_count: int
    revenue: float

class DailyTrend(BaseModel):
    date: str
    bookings: int
    revenue: float

class AdminDashboardStats(BaseModel):
    total_users: int
    total_trains: int
    total_bookings: int
    confirmed_tickets: int
    cancelled_tickets: int
    total_revenue: float
    popular_routes: List[RoutePopularity] = []
    class_distribution: List[ClassBookingDistribution] = []
    daily_trends: List[DailyTrend] = []

class AuditLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    ip_address: Optional[str] = None
    details: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True
