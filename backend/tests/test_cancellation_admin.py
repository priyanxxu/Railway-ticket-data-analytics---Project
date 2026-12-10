from datetime import date, timedelta
from app.models.booking import Booking, BookingStatus

def test_pnr_enquiry_existing_sample_booking(client):
    response = client.get("/api/pnr/2458910243")
    assert response.status_code == 200
    data = response.json()
    assert data["pnr_number"] == "2458910243"
    assert data["train_name"] == "Vande Bharat Express"
    assert len(data["passengers"]) == 2

def test_pnr_enquiry_non_existent(client):
    response = client.get("/api/pnr/9999999999")
    assert response.status_code == 404

def test_cancellation_and_refund(client, passenger_auth_headers, db):
    booking = db.query(Booking).filter(Booking.pnr_number == "2458910243").first()
    assert booking is not None

    cancel_res = client.post(f"/api/bookings/{booking.id}/cancel", json={
        "booking_id": booking.id,
        "reason": "Change of travel plan"
    }, headers=passenger_auth_headers)

    assert cancel_res.status_code == 200
    c_data = cancel_res.json()
    assert c_data["cancelled_passengers"] == 2
    assert c_data["refund_amount"] > 0
    assert c_data["booking_status"] == "CANCELLED"

def test_admin_authorization_protection(client, passenger_auth_headers, admin_auth_headers):
    # Regular passenger forbidden
    res = client.get("/api/admin/dashboard", headers=passenger_auth_headers)
    assert res.status_code == 403

    # Admin allowed
    res_admin = client.get("/api/admin/dashboard", headers=admin_auth_headers)
    assert res_admin.status_code == 200
    data = res_admin.json()
    assert "total_trains" in data
    assert "total_users" in data
    assert "total_bookings" in data
    assert "daily_trends" in data

def test_admin_create_and_delete_train(client, admin_auth_headers, db):
    from app.models.station import Station
    ndls = db.query(Station).filter(Station.code == "NDLS").first()
    asr = db.query(Station).filter(Station.code == "ASR").first()

    payload = {
        "train_number": "99991",
        "name": "Test Express",
        "train_type": "SUPERFAST",
        "source_station_id": ndls.id,
        "destination_station_id": asr.id,
        "runs_on_days": "MON,TUE,WED",
        "total_distance_km": 450.0,
        "is_active": True
    }
    create_res = client.post("/api/admin/trains", json=payload, headers=admin_auth_headers)
    assert create_res.status_code == 201
    created_id = create_res.json()["id"]

    # Deactivate
    del_res = client.delete(f"/api/admin/trains/{created_id}", headers=admin_auth_headers)
    assert del_res.status_code == 200
