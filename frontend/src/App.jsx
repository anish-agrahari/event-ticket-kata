import { useState, useEffect } from 'react';
import { Calendar, MapPin, Ticket, Search, Plus, Trash2, Edit, LogOut, ShieldCheck } from 'lucide-react';
import api from './api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(localStorage.getItem('role') || 'user');
  const [email, setEmail] = useState(localStorage.getItem('email') || '');
  const [tab, setTab] = useState('events');

  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({ email: '', password: '', role: 'user' });
  const [error, setError] = useState('');

  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [filters, setFilters] = useState({ name: '', venue: '', category: '', start_date: '', end_date: '', min_price: '', max_price: '' });
  const [ticketCounts, setTicketCounts] = useState({});

  const [showAdminModal, setShowAdminModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [eventForm, setEventForm] = useState({
    event_code: '', name: '', venue: '', category: 'concert',
    event_datetime: '', ticket_price: 500, seats_available: 50
  });

  const fetchEvents = async () => {
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== '') {
          if (k === 'start_date' || k === 'end_date') {
            params[k] = new Date(v).toISOString();
          } else {
            params[k] = v;
          }
        }
      });
      const hasFilters = Object.keys(params).length > 0;
      const res = await api.get(hasFilters ? '/api/events/search' : '/api/events', { params });
      setEvents(res.data);
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
    }
  };

  const fetchBookings = async () => {
    try {
      const res = await api.get('/api/bookings/me');
      setBookings(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchEvents();
      fetchBookings();
    }
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (isRegister) {
        await api.post('/api/auth/register', authForm);
        setIsRegister(false);
        alert('Registered successfully! Please log in.');
      } else {
        const res = await api.post('/api/auth/login', { email: authForm.email, password: authForm.password });
        localStorage.setItem('token', res.data.access_token);
        localStorage.setItem('role', res.data.role);
        localStorage.setItem('email', res.data.email);
        setToken(res.data.access_token);
        setRole(res.data.role);
        setEmail(res.data.email);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Authentication failed');
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    setToken(null);
    setEvents([]);
    setBookings([]);
  };

  const handleBook = async (eventId) => {
    const count = parseInt(ticketCounts[eventId] || 1, 10);
    try {
      await api.post(`/api/events/${eventId}/book`, { tickets: count });
      alert(`Booked ${count} ticket(s)!`);
      fetchEvents();
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.detail || 'Booking failed');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    try {
      await api.post(`/api/bookings/${bookingId}/cancel`);
      fetchBookings();
      fetchEvents();
    } catch (err) {
      alert(err.response?.data?.detail || 'Cancellation failed');
    }
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...eventForm,
        event_datetime: new Date(eventForm.event_datetime).toISOString(),
        ticket_price: parseFloat(eventForm.ticket_price),
        seats_available: parseInt(eventForm.seats_available, 10)
      };
      if (editingEvent) {
        await api.put(`/api/events/${editingEvent.id}`, payload);
      } else {
        await api.post('/api/events', payload);
      }
      setShowAdminModal(false);
      setEditingEvent(null);
      fetchEvents();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to save event');
    }
  };

  const handleAddSeats = async (eventId) => {
    const seats = parseInt(prompt('How many seats to add?', '25'), 10);
    if (!seats || seats <= 0) return;
    try {
      await api.post(`/api/events/${eventId}/add-seats`, { seats });
      fetchEvents();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to add seats');
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!confirm('Delete this event?')) return;
    await api.delete(`/api/events/${eventId}`);
    fetchEvents();
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <form onSubmit={handleAuth} className="bg-slate-900 border border-slate-800 p-8 rounded-2xl w-full max-w-md space-y-4 shadow-xl">
          <h1 className="text-2xl font-bold text-indigo-400">EventTix Booking</h1>
          <p className="text-sm text-slate-400">{isRegister ? 'Create an account (first user gets Admin)' : 'Sign in to book tickets'}</p>
          {error && <div className="bg-red-500/10 border border-red-500 text-red-400 p-2 rounded text-sm">{error}</div>}
          <input
            type="email" required placeholder="Email"
            className="w-full p-2.5 rounded bg-slate-800 border border-slate-700"
            value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
          />
          <input
            type="password" required placeholder="Password (min 6 chars)"
            className="w-full p-2.5 rounded bg-slate-800 border border-slate-700"
            value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
          />
          {isRegister && (
            <select
              className="w-full p-2.5 rounded bg-slate-800 border border-slate-700"
              value={authForm.role} onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
            >
              <option value="user">Standard User</option>
              <option value="admin">Admin</option>
            </select>
          )}
          <button className="w-full bg-indigo-600 hover:bg-indigo-500 py-2.5 rounded-lg font-semibold">
            {isRegister ? 'Register' : 'Login'}
          </button>
          <button type="button" onClick={() => setIsRegister(!isRegister)} className="w-full text-sm text-indigo-400 hover:underline">
            {isRegister ? 'Already have an account? Login' : 'Need an account? Register'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <nav className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="font-bold text-xl text-indigo-400 flex items-center gap-2"><Ticket /> EventTix</span>
            <button onClick={() => setTab('events')} className={`text-sm font-medium ${tab === 'events' ? 'text-white' : 'text-slate-400'}`}>
              Upcoming Events
            </button>
            <button onClick={() => { setTab('bookings'); fetchBookings(); }} className={`text-sm font-medium ${tab === 'bookings' ? 'text-white' : 'text-slate-400'}`}>
              My Bookings ({bookings.length})
            </button>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs bg-slate-800 px-2.5 py-1 rounded-full flex items-center gap-1">
              {role === 'admin' && <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />} {email} ({role})
            </span>
            <button onClick={handleLogout} className="text-slate-400 hover:text-red-400"><LogOut className="w-5 h-5" /></button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-6">
        {tab === 'events' ? (
          <>
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl mb-6 flex flex-wrap gap-3 items-center">
              <input placeholder="Event name..." className="bg-slate-800 px-3 py-2 rounded text-sm"
                value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
              <input placeholder="Venue..." className="bg-slate-800 px-3 py-2 rounded text-sm"
                value={filters.venue} onChange={(e) => setFilters({ ...filters, venue: e.target.value })} />
              <select className="bg-slate-800 px-3 py-2 rounded text-sm"
                value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
                <option value="">All Categories</option>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
              <input type="number" placeholder="Min ₹" className="bg-slate-800 px-3 py-2 rounded text-sm w-24"
                value={filters.min_price} onChange={(e) => setFilters({ ...filters, min_price: e.target.value })} />
              <input type="number" placeholder="Max ₹" className="bg-slate-800 px-3 py-2 rounded text-sm w-24"
                value={filters.max_price} onChange={(e) => setFilters({ ...filters, max_price: e.target.value })} />
              <input type="date" className="bg-slate-800 px-3 py-2 rounded text-sm"
                value={filters.start_date} onChange={(e) => setFilters({ ...filters, start_date: e.target.value })} />
              <input type="date" className="bg-slate-800 px-3 py-2 rounded text-sm"
                value={filters.end_date} onChange={(e) => setFilters({ ...filters, end_date: e.target.value })} />
              <button onClick={fetchEvents} className="bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded text-sm font-medium flex items-center gap-1">
                <Search className="w-4 h-4" /> Filter
              </button>
              <button onClick={() => { setFilters({ name: '', venue: '', category: '', start_date: '', end_date: '', min_price: '', max_price: '' }); }} className="bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded text-sm">
                Reset
              </button>
              {role === 'admin' && (
                <button
                  onClick={() => {
                    setEditingEvent(null);
                    setEventForm({ event_code: '', name: '', venue: '', category: 'concert', event_datetime: '', ticket_price: 500, seats_available: 100 });
                    setShowAdminModal(true);
                  }}
                  className="ml-auto bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded text-sm font-medium flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> New Event
                </button>
              )}
            </div>

            {events.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                No upcoming events found. {role === 'admin' ? 'Click "+ New Event" to add one!' : ''}
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((ev) => {
                  const isPast = new Date(ev.event_datetime) <= new Date();
                  const isSoldOut = ev.seats_available <= 0;
                  const disabled = isPast || isSoldOut;

                  return (
                    <div key={ev.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs uppercase tracking-wider bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded">{ev.category}</span>
                          <span className="text-xs font-mono text-slate-400">{ev.event_code}</span>
                        </div>
                        <h2 className="text-lg font-bold mb-2">{ev.name}</h2>
                        <p className="text-sm text-slate-400 flex items-center gap-1.5 mb-1"><MapPin className="w-4 h-4" /> {ev.venue}</p>
                        <p className="text-sm text-slate-400 flex items-center gap-1.5 mb-4"><Calendar className="w-4 h-4" /> {new Date(ev.event_datetime).toLocaleString()}</p>
                      </div>

                      <div className="border-t border-slate-800 pt-4">
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-xl font-bold text-emerald-400">₹{ev.ticket_price}</span>
                          <span className="text-xs text-slate-400">{ev.seats_available} seats left</span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="number" min="1" max={ev.seats_available} disabled={disabled}
                            value={ticketCounts[ev.id] || 1}
                            onChange={(e) => setTicketCounts({ ...ticketCounts, [ev.id]: e.target.value })}
                            className="w-16 bg-slate-800 rounded px-2 text-center"
                          />
                          <button
                            disabled={disabled}
                            onClick={() => handleBook(ev.id)}
                            className="flex-1 bg-indigo-600 disabled:bg-slate-700 disabled:text-slate-500 hover:bg-indigo-500 py-2 rounded-lg text-sm font-semibold"
                          >
                            {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
                          </button>
                        </div>

                        {role === 'admin' && (
                          <div className="flex gap-2 mt-3 pt-3 border-t border-slate-800 text-xs">
                            <button onClick={() => handleAddSeats(ev.id)} className="bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 rounded">+ Seats</button>
                            <button
                              onClick={() => {
                                setEditingEvent(ev);
                                setEventForm({
                                  event_code: ev.event_code, name: ev.name, venue: ev.venue,
                                  category: ev.category, event_datetime: ev.event_datetime.slice(0, 16),
                                  ticket_price: ev.ticket_price, seats_available: ev.seats_available
                                });
                                setShowAdminModal(true);
                              }}
                              className="bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 rounded flex items-center gap-1"
                            >
                              <Edit className="w-3 h-3" /> Edit
                            </button>
                            <button onClick={() => handleDeleteEvent(ev.id)} className="bg-red-950 text-red-400 hover:bg-red-900 px-2.5 py-1.5 rounded ml-auto">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div className="space-y-4">
            <h2 className="text-xl font-bold mb-4">My Bookings</h2>
            {bookings.length === 0 ? (
              <p className="text-slate-400">You have no bookings yet.</p>
            ) : (
              bookings.map((b) => {
                const canCancel = b.status === 'confirmed' && b.event && new Date(b.event.event_datetime) > new Date();
                return (
                  <div key={b.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lg">{b.event?.name || `Event #${b.event_id}`}</h3>
                      <p className="text-sm text-slate-400">
                        {b.tickets} ticket(s) • Total Paid: <span className="text-emerald-400 font-semibold">₹{b.total_price}</span> • Booked: {new Date(b.booked_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs uppercase px-2.5 py-1 rounded-full font-semibold ${b.status === 'confirmed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                        {b.status}
                      </span>
                      {canCancel && (
                        <button onClick={() => handleCancelBooking(b.id)} className="bg-red-600 hover:bg-red-500 px-3 py-1.5 rounded text-sm font-medium">
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>

      {showAdminModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSaveEvent} className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-md space-y-3">
            <h2 className="text-lg font-bold">{editingEvent ? 'Edit Event' : 'Create New Event'}</h2>
            <input required placeholder="Event Code (e.g. EVT-01)" className="w-full p-2 rounded bg-slate-800"
              value={eventForm.event_code} onChange={(e) => setEventForm({ ...eventForm, event_code: e.target.value })} />
            <input required placeholder="Event Name" className="w-full p-2 rounded bg-slate-800"
              value={eventForm.name} onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })} />
            <input required placeholder="Venue" className="w-full p-2 rounded bg-slate-800"
              value={eventForm.venue} onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })} />
            <select className="w-full p-2 rounded bg-slate-800"
              value={eventForm.category} onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
            <input required type="datetime-local" className="w-full p-2 rounded bg-slate-800"
              value={eventForm.event_datetime} onChange={(e) => setEventForm({ ...eventForm, event_datetime: e.target.value })} />
            <div className="flex gap-2">
              <input required type="number" step="0.01" placeholder="Price" className="w-1/2 p-2 rounded bg-slate-800"
                value={eventForm.ticket_price} onChange={(e) => setEventForm({ ...eventForm, ticket_price: e.target.value })} />
              <input required type="number" placeholder="Seats" className="w-1/2 p-2 rounded bg-slate-800"
                value={eventForm.seats_available} onChange={(e) => setEventForm({ ...eventForm, seats_available: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdminModal(false)} className="px-4 py-2 rounded bg-slate-800">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded bg-indigo-600 font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}