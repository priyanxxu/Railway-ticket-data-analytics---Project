from datetime import date, timedelta
from app.models.station import Station
from app.models.train import Train
from app.models.coach_seat import TravelClass

def test_booking_hold_and_payment_flow(client, passenger_auth_headers, db):
    ndls = db.query(Station).filter(Station.code == "NDLS").first()
    bsb = db.query(Station).filter(Station.code == "BSB").first()
    train = db.query(Train).filter(Train.train_number == "22436").first()
    target_date = date.today() + timedelta(days=5)

    # 1. Hold seats for 2 passengers
    hold_payload = {
        "train_id": train.id,
        "source_station_id": ndls.id,
        "destination_station_id": bsb.id,
        "journey_date": target_date.isoformat(),
        "travel_class": "CC",
        "quota": "GN",
        "contact_email": "passenger@railconnect.com",
        "contact_phone": "+91-9876543210",
        "passengers": [
            {
                "full_name": "Test Passenger 1",
                "age": 30,
                "gender": "MALE",
                "berth_preference": "WINDOW"
            },
            {
                "full_name": "Test Passenger 2",
                "age": 28,
                "gender": "FEMALE",
                "berth_preference": "AISLE"
            }
        ]
    }

    hold_res = client.post("/api/bookings/hold", json=hold_payload, headers=passenger_auth_headers)
    assert hold_res.status_code == 201
    hold_data = hold_res.json()
    assert "booking_id" in hold_data
    assert "pnr_number" in hold_data
    assert len(hold_data["pnr_number"]) == 10
    assert hold_data["booking_status"] == "HELD"

    booking_id = hold_data["booking_id"]
    pnr = hold_data["pnr_number"]

    # 2. Confirm Payment
    pay_payload = {
        "booking_id": booking_id,
        "transaction_reference": f"TXN-TEST-{pnr}",
        "simulate_failure": False
    }
    pay_res = client.post("/api/payments/confirm", json=pay_payload, headers=passenger_auth_headers)
    assert pay_res.status_code == 200
    pay_data = pay_res.json()
    assert pay_data["status"] == "SUCCESS"

    # 3. Verify PNR enquiry shows CONFIRMED
    pnr_res = client.get(f"/api/pnr/{pnr}")
    assert pnr_res.status_code == 200
    pnr_data = pnr_res.json()
    assert pnr_data["booking_status"] == "CONFIRMED"
    assert len(pnr_data["passengers"]) == 2
    for p in pnr_data["passengers"]:
        assert p["current_status"] == "CNF"
        assert p["allocated_seat_number"] is not None

def test_payment_failure_releases_held_seats(client, passenger_auth_headers, db):
    ndls = db.query(Station).filter(Station.code == "NDLS").first()
    bsb = db.query(Station).filter(Station.code == "BSB").first()
    train = db.query(Train).filter(Train.train_number == "22436").first()
    target_date = date.today() + timedelta(days=6)

    hold_payload = {
        "train_id": train.id,
        "source_station_id": ndls.id,
        "destination_station_id": bsb.id,
        "journey_date": target_date.isoformat(),
        "travel_class": "CC",
        "quota": "GN",
        "contact_email": "passenger@railconnect.com",
        "contact_phone": "+91-9876543210",
        "passengers": [
            {
                "full_name": "Failed Payment Passenger",
                "age": 25,
                "gender": "MALE"
            }
        ]
    }
    hold_res = client.post("/api/bookings/hold", json=hold_payload, headers=passenger_auth_headers)
    assert hold_res.status_code == 201
    booking_id = hold_res.json()["booking_id"]

    # Fail payment
    fail_res = client.post("/api/payments/confirm", json={
        "booking_id": booking_id,
        "transaction_reference": f"TXN-FAIL-{booking_id}",
        "simulate_failure": True
    }, headers=passenger_auth_headers)

    assert fail_res.status_code == 200
    assert fail_res.json()["status"] == "FAILED"

    # Booking should now be cancelled
    b_res = client.get(f"/api/bookings/{booking_id}", headers=passenger_auth_headers)
    assert b_res.status_code == 200
    assert b_res.json()["booking_status"] == "CANCELLED"
