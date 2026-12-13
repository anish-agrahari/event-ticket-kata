from datetime import datetime, timedelta, timezone

def future_iso(days=5):
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()

def past_iso(days=2):
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()

def test_booking_deducts_seats_and_calculates_total_price(client, admin_headers, user_headers):
    ev = client.post("/api/events", json={
        "event_code": "BK-01", "name": "AI Conference", "venue": "Jio Centre",
        "category": "conference", "event_datetime": future_iso(5), "ticket_price": 1200.0, "seats_available": 10
    }, headers=admin_headers).json()

    res = client.post(f"/api/events/{ev['id']}/book", json={"tickets": 3}, headers=user_headers)
    assert res.status_code == 201
    data = res.json()
    assert data["tickets"] == 3
    assert data["total_price"] == 3600.0
    assert data["status"] == "confirmed"

    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["seats_available"] == 7

def test_invalid_ticket_counts_rejected_without_changing_seats(client, admin_headers, user_headers):
    ev = client.post("/api/events", json={
        "event_code": "BK-02", "name": "Drama Play", "venue": "Prithvi",
        "category": "theatre", "event_datetime": future_iso(5), "ticket_price": 500.0, "seats_available": 5
    }, headers=admin_headers).json()

    # Zero, negative, decimal, or exceeding available seats
    assert client.post(f"/api/events/{ev['id']}/book", json={"tickets": 0}, headers=user_headers).status_code == 400
    assert client.post(f"/api/events/{ev['id']}/book", json={"tickets": -2}, headers=user_headers).status_code == 400
    assert client.post(f"/api/events/{ev['id']}/book", json={"tickets": 1.5}, headers=user_headers).status_code == 422
    assert client.post(f"/api/events/{ev['id']}/book", json={"tickets": 6}, headers=user_headers).status_code == 400

    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["seats_available"] == 5

def test_past_event_booking_rejected(client, admin_headers, user_headers):
    ev = client.post("/api/events", json={
        "event_code": "PAST-99", "name": "Past Concert", "venue": "Andheri",
        "category": "concert", "event_datetime": past_iso(1), "ticket_price": 700.0, "seats_available": 20
    }, headers=admin_headers).json()

    res = client.post(f"/api/events/{ev['id']}/book", json={"tickets": 1}, headers=user_headers)
    assert res.status_code == 400

def test_cancel_booking_restores_seats_and_blocks_double_cancel_or_other_user(client, admin_headers, user_headers):
    ev = client.post("/api/events", json={
        "event_code": "CN-01", "name": "Symphony", "venue": "NCPA",
        "category": "concert", "event_datetime": future_iso(6), "ticket_price": 1000.0, "seats_available": 10
    }, headers=admin_headers).json()

    book = client.post(f"/api/events/{ev['id']}/book", json={"tickets": 4}, headers=user_headers).json()
    bid = book["id"]

    # Another user (admin) cannot cancel user's booking
    other_cancel = client.post(f"/api/bookings/{bid}/cancel", headers=admin_headers)
    assert other_cancel.status_code == 403

    # Owner cancels successfully -> seats restored to 10
    ok_cancel = client.post(f"/api/bookings/{bid}/cancel", headers=user_headers)
    assert ok_cancel.status_code == 200
    assert ok_cancel.json()["status"] == "cancelled"

    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["seats_available"] == 10

    # Cannot cancel twice
    second_cancel = client.post(f"/api/bookings/{bid}/cancel", headers=user_headers)
    assert second_cancel.status_code == 400