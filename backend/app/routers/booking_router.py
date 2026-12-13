from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from ..database import get_db
from ..models import Event, Booking, User
from ..schemas import BookRequest, BookingOut
from ..auth import get_current_user

router = APIRouter(prefix="/api", tags=["Bookings"])

def ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)

@router.post("/events/{event_id}/book", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def book_tickets(
    event_id: int,
    payload: BookRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    now = datetime.now(timezone.utc)
    if ensure_utc(event.event_datetime) <= now:
        raise HTTPException(status_code=400, detail="Cannot book tickets for a past or started event")

    if payload.tickets < 1:
        raise HTTPException(status_code=400, detail="Ticket count must be at least 1")

    if payload.tickets > event.seats_available:
        raise HTTPException(status_code=400, detail="Not enough seats available")

    total_price = round(event.ticket_price * payload.tickets, 2)
    event.seats_available -= payload.tickets

    booking = Booking(
        user_id=current_user.id,
        event_id=event.id,
        tickets=payload.tickets,
        total_price=total_price,
        booked_at=now,
        status="confirmed"
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking

@router.get("/bookings/me", response_model=List[BookingOut])
def my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return (
        db.query(Booking)
        .options(joinedload(Booking.event))
        .filter(Booking.user_id == current_user.id)
        .order_by(Booking.booked_at.desc())
        .all()
    )

@router.post("/bookings/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.event))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    if booking.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only cancel your own bookings")

    if booking.status == "cancelled":
        raise HTTPException(status_code=400, detail="Booking is already cancelled")

    now = datetime.now(timezone.utc)
    if ensure_utc(booking.event.event_datetime) <= now:
        raise HTTPException(status_code=400, detail="Cannot cancel a booking after the event has started")

    booking.status = "cancelled"
    booking.event.seats_available += booking.tickets

    db.commit()
    db.refresh(booking)
    return booking