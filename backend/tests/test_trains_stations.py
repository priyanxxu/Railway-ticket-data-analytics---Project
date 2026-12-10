from datetime import date, timedelta

def test_list_stations(client):
    response = client.get("/api/stations")
    assert response.status_code == 200
    stations = response.json()
    assert len(stations) >= 20
    codes = [s["code"] for s in stations]
    assert "NDLS" in codes
    assert "BSB" in codes
    assert "MMCT" in codes

def test_search_station_autocomplete(client):
    response = client.get("/api/stations/search?q=Delhi")
    assert response.status_code == 200
    results = response.json()
    assert len(results) >= 1
    assert any("NDLS" in r["code"] for r in results)

def test_search_trains_between_stations(client):
    # Check 3 days ahead on a day Vande Bharat runs
    future_date = date.today() + timedelta(days=3)
    response = client.get(f"/api/trains/search?source=NDLS&destination=BSB&journey_date={future_date.isoformat()}")
    assert response.status_code == 200
    trains = response.json()
    # At least Vande Bharat or Rajdhani should match
    assert isinstance(trains, list)
    assert len(trains) >= 1
    first_train = trains[0]
    assert "train_number" in first_train
    assert "classes" in first_train
    assert len(first_train["classes"]) > 0

def test_train_schedule_stops_order(client):
    response = client.get("/api/trains/1/schedule")
    assert response.status_code == 200
    stops = response.json()
    assert len(stops) >= 2
    # Verify sequence is ordered 1, 2, 3...
    sequences = [s["stop_sequence"] for s in stops]
    assert sequences == sorted(sequences)

def test_invalid_past_date_train_search_rejected(client):
    past_date = date.today() - timedelta(days=1)
    response = client.get(f"/api/trains/search?source=NDLS&destination=BSB&journey_date={past_date.isoformat()}")
    assert response.status_code == 400
    assert "cannot be in the past" in response.json()["detail"]
