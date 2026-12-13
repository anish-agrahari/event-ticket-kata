from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Event, User
from ..schemas import EventCreate, EventUpdate, EventOut, AddSeatsRequest
from ..auth import get_current_user, require_admin

router = APIRouter(prefix="/api/events", tags=["Events"])

@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    if db.query(Event).filter(Event.event_code == payload.event_code).first():
        raise HTTPException(status_code=400, detail=f"Event code '{payload.event_code}' already exists")

    event = Event(**payload.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event

@router.get("", response_model=List[EventOut])
def list_upcoming_events(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now = datetime.now(timezone.utc)
    return (
        db.query(Event)
        .filter(Event.event_datetime >= now)
        .order_by(Event.event_datetime.asc())
        .all()
    )

@router.get("/search", response_model=List[EventOut])
def search_events(
    name: Optional[str] = Query(None),
    venue: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Event)
    if name:
        query = query.filter(Event.name.ilike(f"%{name}%"))
    if venue:
        query = query.filter(Event.venue.ilike(f"%{venue}%"))
    if category:
        query = query.filter(Event.category.ilike(f"%{category}%"))
    if start_date:
        query = query.filter(Event.event_datetime >= start_date)
    if end_date:
        query = query.filter(Event.event_datetime <= end_date)
    if min_price is not None:
        query = query.filter(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.filter(Event.ticket_price <= max_price)

    return query.order_by(Event.event_datetime.asc()).all()

@router.put("/{event_id}", response_model=EventOut)
def update_event(
    event_id: int,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    update_data = payload.model_dump(exclude_unset=True)
    if "event_code" in update_data and update_data["event_code"] != event.event_code:
        duplicate = db.query(Event).filter(Event.event_code == update_data["event_code"]).first()
        if duplicate:
            raise HTTPException(status_code=400, detail=f"Event code '{update_data['event_code']}' already exists")

    for key, value in update_data.items():
        setattr(event, key, value)

    db.commit()
    db.refresh(event)
    return event

@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    db.delete(event)
    db.commit()
    return None

@router.post("/{event_id}/add-seats", response_model=EventOut)
def add_seats(
    event_id: int,
    payload: AddSeatsRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    event.seats_available += payload.seats
    db.commit()
    db.refresh(event)
    return event