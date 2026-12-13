from datetime import datetime, timedelta, timezone

def future_iso(days=5):
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()

def test_admin_can_create_update_delete_event(client, admin_headers):
    payload = {
        "event_code": "EVT-001",
        "name": "Rock Concert",
        "venue": "Mumbai Arena",
        "category": "concert",
        "event_datetime": future_iso(10),
        "ticket_price": 1500.0,
        "seats_available": 100
    }
    create_res = client.post("/api/events", json=payload, headers=admin_headers)
    assert create_res.status_code == 201
    event_id = create_res.json()["id"]

    update_res = client.put(f"/api/events/{event_id}", json={"ticket_price": 2000.0}, headers=admin_headers)
    assert update_res.status_code == 200
    assert update_res.json()["ticket_price"] == 2000.0

    del_res = client.delete(f"/api/events/{event_id}", headers=admin_headers)
    assert del_res.status_code == 204

def test_non_admin_forbidden_from_event_mutations(client, user_headers):
    payload = {
        "event_code": "EVT-002",
        "name": "Tech Talk",
        "venue": "BKC",
        "category": "conference",
        "event_datetime": future_iso(5),
        "ticket_price": 500.0,
        "seats_available": 50
    }
    res = client.post("/api/events", json=payload, headers=user_headers)
    assert res.status_code == 403

def test_duplicate_event_code_rejected(client, admin_headers):
    payload = {
        "event_code": "UNIQUE-99",
        "name": "Event A",
        "venue": "Hall 1",
        "category": "theatre",
        "event_datetime": future_iso(4),
        "ticket_price": 300.0,
        "seats_available": 40
    }
    assert client.post("/api/events", json=payload, headers=admin_headers).status_code == 201
    assert client.post("/api/events", json=payload, headers=admin_headers).status_code == 400

def test_search_events_by_filters(client, admin_headers, user_headers):
    client.post("/api/events", json={
        "event_code": "S-1", "name": "IPL Final", "venue": "Wankhede",
        "category": "sports", "event_datetime": future_iso(7), "ticket_price": 3000.0, "seats_available": 200
    }, headers=admin_headers)
    client.post("/api/events", json={
        "event_code": "S-2", "name": "Jazz Night", "venue": "NCPA",
        "category": "concert", "event_datetime": future_iso(8), "ticket_price": 800.0, "seats_available": 50
    }, headers=admin_headers)

    res = client.get("/api/events/search?category=sports&max_price=3500", headers=user_headers)
    assert res.status_code == 200
    assert len(res.json()) == 1
    assert res.json()[0]["event_code"] == "S-1"

def test_admin_add_seats(client, admin_headers):
    ev = client.post("/api/events", json={
        "event_code": "SEAT-1", "name": "Comedy Show", "venue": "Habitat",
        "category": "theatre", "event_datetime": future_iso(3), "ticket_price": 499.0, "seats_available": 20
    }, headers=admin_headers).json()

    res = client.post(f"/api/events/{ev['id']}/add-seats", json={"seats": 30}, headers=admin_headers)
    assert res.status_code == 200
    assert res.json()["seats_available"] == 50