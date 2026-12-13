# EventTix — Full-Stack Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)** principles. The application provides a RESTful API built with **FastAPI** and **SQLite (SQLAlchemy)**, paired with a responsive single-page application built with **React**, **Vite**, and **Tailwind CSS**.

---

## Live Deployment

* **Frontend Application (Vercel):** `https://<your-vercel-app>.vercel.app` *(Update with your live Vercel URL if deployed, or remove this section if submitting locally)*
* **Backend API & Swagger Docs (Render):** `https://<your-render-api>.onrender.com/docs`

---

## Key Features

### Authentication & Role-Based Access Control (RBAC)
* User registration and login secured with **JWT (JSON Web Tokens)** and **bcrypt** password hashing.
* Supports `user` and `admin` roles. For evaluator convenience, the first registered account automatically receives `admin` privileges (and role selection is also available during registration).

### Event Management (Admin Only)
* Create, update, and delete upcoming events (`POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`).
* Enforces unique `event_code` across all events on both creation and updates.
* Add extra seat capacity to existing events (`POST /api/events/:id/add-seats`).

### Event Discovery & Multi-Criteria Search
* View all upcoming events sorted chronologically (`GET /api/events`).
* Search and filter events by **name**, **venue**, **category**, **date range**, and **price range** (`GET /api/events/search`).

### Ticket Booking & Cancellation Engine
* Book whole-number ticket quantities (`>= 1` and `<= seats_available`), automatically deducting seats and locking `total_price = ticket_price * tickets` at booking time.
* Rejects bookings for past/started events, sold-out events, non-integer/zero quantities, or requests exceeding available capacity without mutating seat counts.
* View personal booking history (`GET /api/bookings/me`) and cancel confirmed future bookings (`POST /api/bookings/:id/cancel`), restoring seats to the event while preventing duplicate cancellations or cross-user cancellations.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend Framework** | Python 3.12, FastAPI, Uvicorn |
| **Database & ORM** | SQLite (`events.db`), SQLAlchemy |
| **Validation & Auth** | Pydantic v2, PyJWT, bcrypt |
| **Testing (TDD)** | pytest, FastAPI TestClient (`httpx`) |
| **Frontend** | React, Vite, Tailwind CSS, Axios, Lucide Icons |

---

## Project Structure

```text
event-ticket-kata/
├── prompts/                        # Raw, unedited AI chat logs used during development
│   └── gemini_session.md
├── screenshots/                    # Application UI screenshots
│   ├── 01_login_register.png
│   ├── 02_admin_create_event.png
│   ├── 03_dashboard_search.png
│   ├── 04_book_tickets.png
│   └── 05_my_bookings.png
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app initialization, CORS, router mounting
│   │   ├── database.py             # SQLAlchemy engine, session management, Base
│   │   ├── models.py               # User, Event, and Booking ORM models
│   │   ├── schemas.py              # Pydantic request/response schemas & validators
│   │   ├── auth.py                 # Password hashing, JWT generation & RBAC dependencies
│   │   └── routers/
│   │       ├── auth_router.py      # /api/auth/register, /api/auth/login
│   │       ├── event_router.py     # /api/events CRUD, search, add-seats
│   │       └── booking_router.py   # /api/events/:id/book, /api/bookings/me, cancel
│   ├── tests/
│   │   ├── conftest.py             # Isolated SQLite test DB fixture & auth header fixtures
│   │   ├── test_auth.py            # Registration, duplicate check, JWT login tests
│   │   ├── test_events.py          # Admin CRUD, RBAC, unique code, search, add-seats tests
│   │   └── test_bookings.py        # Booking math, validation, past-event & cancel tests
│   ├── requirements.txt
│   └── test_report.txt
├── frontend/
│   ├── src/
│   │   ├── api.js                  # Axios instance with automatic Bearer token interceptor
│   │   ├── App.jsx                 # Complete SPA (Auth, Dashboard, Search, Bookings, Admin)
│   │   ├── index.css               # Tailwind CSS entry
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Local Setup & Running Instructions

### Prerequisites
* **Python 3.12+**
* **Node.js 18+** and **npm**

### 1. Backend Setup (FastAPI + SQLite)
Open a terminal in the project root (`event-ticket-kata`) and run:

```bash
cd backend
python -m venv venv

# Activate virtual environment:
# On Windows (Command Prompt):
venv\Scripts\activate.bat
# On Windows (PowerShell):
# .\venv\Scripts\Activate.ps1
# On macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload
```
* **API Base URL:** `http://127.0.0.1:8000`
* **Interactive API Documentation (Swagger UI):** `http://127.0.0.1:8000/docs`
* SQLite automatically creates `backend/events.db` on startup—no external database server installation is required.

### 2. Frontend Setup (React + Vite + Tailwind CSS)
Open a second terminal in the project root (`event-ticket-kata`) and run:

```bash
cd frontend
npm install
npm run dev
```
* **Frontend URL:** `http://localhost:5173`
* *(Optional)* To point the frontend to a custom backend URL, create a `frontend/.env` file containing `VITE_API_URL=http://127.0.0.1:8000`.

---

## API Endpoints Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user (`email`, `password`, optional `role`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive a JWT Bearer token |
| `GET` | `/api/events` | Authenticated | List all upcoming events |
| `GET` | `/api/events/search` | Authenticated | Search/filter by `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price` |
| `POST` | `/api/events` | Admin | Create a new event with a unique `event_code` |
| `PUT` | `/api/events/:id` | Admin | Update existing event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Increase `seats_available` for an event |
| `POST` | `/api/events/:id/book` | Authenticated | Book `tickets` (`>= 1`) for an upcoming event |
| `GET` | `/api/bookings/me` | Authenticated | Retrieve all bookings for the logged-in user |
| `POST` | `/api/bookings/:id/cancel` | Authenticated | Cancel user's own confirmed booking before event start |

---

## Test Suite & Execution Report

Tests are isolated using a dedicated SQLite test database (`test_events.db`) configured in `backend/tests/conftest.py` so running tests never affects local development data.

### Run Tests
```bash
cd backend
pytest -v
```

### Test Results (`backend/test_report.txt`)
```text
============================= test session starts =============================
platform win32 -- Python 3.12.7, pytest-9.2.0, pluggy-1.7.0
rootdir: C:\hpr\event-ticket-kata\backend
plugins: anyio-4.16.0
collected 13 items

tests/test_auth.py::test_register_success_and_first_user_is_admin PASSED   [  7%]
tests/test_auth.py::test_register_duplicate_email_rejected PASSED          [ 15%]
tests/test_auth.py::test_login_returns_jwt_token PASSED                    [ 23%]
tests/test_auth.py::test_login_invalid_credentials_rejected PASSED         [ 30%]
tests/test_events.py::test_admin_can_create_update_delete_event PASSED     [ 38%]
tests/test_events.py::test_non_admin_forbidden_from_event_mutations PASSED [ 46%]
tests/test_events.py::test_duplicate_event_code_rejected PASSED            [ 53%]
tests/test_events.py::test_search_events_by_filters PASSED                 [ 61%]
tests/test_events.py::test_admin_add_seats PASSED                          [ 69%]
tests/test_bookings.py::test_booking_deducts_seats_and_calculates_total_price PASSED [ 76%]
tests/test_bookings.py::test_invalid_ticket_counts_rejected_without_changing_seats PASSED [ 84%]
tests/test_bookings.py::test_past_event_booking_rejected PASSED            [ 92%]
tests/test_bookings.py::test_cancel_booking_restores_seats_and_blocks_double_cancel_or_other_user PASSED [100%]

============================= 13 passed in 2.41s ==============================
```

---

## Application Screenshots

### 1. User Registration & Login
![Login and Registration](screenshots/01_login_register.png)

### 2. Upcoming Events Dashboard & Multi-Criteria Search
![Events Dashboard and Search](screenshots/03_dashboard_search.png)

### 3. Admin Event Creation & Seat Management
![Admin Event Modal](screenshots/02_admin_create_event.png)

### 4. Ticket Booking Flow
![Ticket Booking](screenshots/04_book_tickets.png)

### 5. My Bookings & Cancellation
![My Bookings](screenshots/05_my_bookings.png)

---

## My AI Usage

### AI Tools Used
* **Google Gemini:** Used throughout the development lifecycle as an interactive engineering and TDD pair-programming assistant.

### How AI Was Used
1. **Architecture & Database Modeling:** Used Gemini to structure the modular FastAPI application (`app/routers/`, `models.py`, `schemas.py`, `auth.py`) and design relational foreign-key mappings between `User`, `Event`, and `Booking`.
2. **Test-Driven Development (TDD) Suite:** Collaborated with Gemini to design comprehensive `pytest` test cases covering positive workflows and edge cases—such as unique event code enforcement, strict integer validation for ticket counts, rejecting bookings on past events, preventing double cancellations, and blocking cross-user cancellations—committed following the Red-Green TDD workflow.
3. **Frontend Implementation:** Generated and refined the React + Vite + Tailwind CSS SPA (`App.jsx` and Axios JWT interceptor), including conditional UI states for sold-out/started events and role-gated Admin modals.
4. **Debugging & Environment Troubleshooting:** Used Gemini to diagnose a nested `.git` repository inside `backend/`, resolve Windows Python launcher (`py` vs `python`) path conflicts, and handle timezone-aware vs. timezone-naive `datetime` comparisons in SQLite.

### Reflection on AI Impact
AI significantly reduced boilerplate setup time across both FastAPI and React, allowing more focus on business-rule verification and edge-case testing. Following a structured Red-Green TDD commit workflow ensured that every AI-suggested endpoint and validation rule was verified against automated tests before integration.

# Event Ticket Kata

## Admin account

New users default to the `user` role. To test admin features after registering
the first account in the default SQLite database, promote it with:

```sql
UPDATE users SET role = 'admin' WHERE id = (SELECT MIN(id) FROM users);
```

For a non-default database, run the same statement against the database
configured by `DATABASE_URL`.
