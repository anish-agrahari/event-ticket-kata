from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator

# --- Auth Schemas ---
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)
    role: Optional[str] = "user"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    email: str
    role: str
    model_config = {"from_attributes": True}

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    email: str

# --- Event Schemas ---
class EventCreate(BaseModel):
    event_code: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    venue: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1)
    event_datetime: datetime
    ticket_price: float = Field(..., ge=0)
    seats_available: int = Field(..., ge=0)

class EventUpdate(BaseModel):
    event_code: Optional[str] = None
    name: Optional[str] = None
    venue: Optional[str] = None
    category: Optional[str] = None
    event_datetime: Optional[datetime] = None
    ticket_price: Optional[float] = Field(None, ge=0)
    seats_available: Optional[int] = Field(None, ge=0)

class EventOut(BaseModel):
    id: int
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: float
    seats_available: int
    model_config = {"from_attributes": True}

# --- Booking & Seat Schemas ---
class BookRequest(BaseModel):
    tickets: int

    @field_validator("tickets", mode="before")
    @classmethod
    def must_be_strict_int(cls, v):
        if isinstance(v, float) and not v.is_integer():
            raise ValueError("Tickets must be a whole number")
        if isinstance(v, bool) or not isinstance(v, int):
            raise ValueError("Tickets must be an integer")
        return v

class AddSeatsRequest(BaseModel):
    seats: int = Field(..., gt=0)

class BookingOut(BaseModel):
    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: float
    booked_at: datetime
    status: str
    event: Optional[EventOut] = None
    model_config = {"from_attributes": True}