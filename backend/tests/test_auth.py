def test_user_registration_success(client):
    payload = {
        "email": "newuser@example.com",
        "password": "Password123!",
        "full_name": "Rohan Verma",
        "phone_number": "+91-9988776655"
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "newuser@example.com"
    assert data["profile"]["full_name"] == "Rohan Verma"

def test_duplicate_email_registration_fails(client):
    payload = {
        "email": "passenger@railconnect.com",
        "password": "Password123!",
        "full_name": "Duplicate User"
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 400
    assert "already exists" in response.json()["detail"]

def test_user_login_success(client):
    response = client.post("/api/auth/login", json={
        "email": "passenger@railconnect.com",
        "password": "Passenger@12345"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["role"] == "PASSENGER"

def test_user_login_invalid_password(client):
    response = client.post("/api/auth/login", json={
        "email": "passenger@railconnect.com",
        "password": "WrongPassword"
    })
    assert response.status_code == 401

def test_get_current_user_profile(client, passenger_auth_headers):
    response = client.get("/api/auth/me", headers=passenger_auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "passenger@railconnect.com"
    assert data["profile"]["full_name"] == "Aarav Sharma"
