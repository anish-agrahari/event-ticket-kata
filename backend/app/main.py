from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from .routers import auth_router, event_router, booking_router

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Event Ticket Booking System API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(event_router.router)
app.include_router(booking_router.router)

@app.get("/")
def root():
    return {"status": "ok", "message": "Event Ticket Booking API running"}