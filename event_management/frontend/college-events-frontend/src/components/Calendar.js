import React, { useState, useEffect, useContext, useCallback } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import addHours from 'date-fns/addHours';
import startOfHour from 'date-fns/startOfHour';
import axios from 'axios';
import { AuthContext } from '../App';

const locales = {
  'en-US': require('date-fns/locale/en-US'),
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const CalendarPage = () => {
  const { token, clubId, isSuperuser } = useContext(AuthContext);
  const [events, setEvents] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchRooms = useCallback(async () => {
    try {
      const response = await axios.get('http://127.0.0.1:8000/api/rooms/', {
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      setRooms(response.data);
      if (response.data.length > 0) {
        setSelectedRoom(response.data[0].id); // Select the first room by default
      }
    } catch (err) {
      console.error("Error fetching rooms:", err);
    }
  }, [token]);

  const fetchBookings = useCallback(async (start, end) => {
    try {
      const response = await axios.get('http://127.0.0.1:8000/api/room-availability/', {
        headers: {
          Authorization: `Token ${token}`,
        },
        params: {
          start_date: format(start, 'yyyy-MM-dd'),
          end_date: format(end, 'yyyy-MM-dd'),
        },
      });
      const formattedEvents = response.data.bookings.map(booking => ({
        id: booking.id,
        title: `${booking.club} - ${booking.room} (${booking.status})`,
        start: new Date(`${booking.date}T${booking.start_time}`),
        end: new Date(`${booking.date}T${booking.end_time}`),
        resourceId: booking.room_id,
        status: booking.status,
        club_id: booking.club_id,
        requested_by: booking.requested_by
      }));
      setEvents(formattedEvents);
    } catch (err) {
      console.error("Error fetching bookings:", err);
    }
  }, [token]);

  useEffect(() => {
    fetchRooms();
    const today = new Date();
    fetchBookings(startOfWeek(today, { weekStartsOn: 0 }), addHours(startOfWeek(today, { weekStartsOn: 0 }), 7 * 24)); // Fetch a week's bookings
  }, [fetchRooms, fetchBookings]);

  const handleSelectSlot = ({ start, end, resourceId }) => {
    if (resourceId) {
        setSelectedSlot({ start: startOfHour(start), end: startOfHour(addHours(start, 1)), resourceId });
        setTitle(''); // Clear previous title
        setError('');
        setSuccess('');
    }
  };

  const handleBookRoom = async (e) => {
    e.preventDefault();
    if (!selectedSlot || !selectedRoom || !clubId) {
      setError('Please select a slot and ensure your club is associated with your account.');
      return;
    }

    // Check for overlapping bookings for the selected room and time slot (client-side validation)
    const overlap = events.some(event => {
        return event.resourceId === parseInt(selectedRoom) &&
               event.start < selectedSlot.end &&
               event.end > selectedSlot.start;
    });

    if (overlap) {
        setError('This slot is already booked for the selected room. Please choose another time.');
        return;
    }

    try {
      await axios.post('http://127.0.0.1:8000/api/bookings/', {
        room: selectedRoom,
        club: clubId,
        date: format(selectedSlot.start, 'yyyy-MM-dd'),
        start_time: format(selectedSlot.start, 'HH:mm:ss'),
        end_time: format(selectedSlot.end, 'HH:mm:ss'),
        status: 'pending', // Always pending initially
      }, {
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      setSuccess('Booking request submitted successfully! Awaiting superuser approval.');
      setError('');
      setSelectedSlot(null); // Clear selected slot
      fetchBookings(startOfWeek(selectedSlot.start, { weekStartsOn: 0 }), addHours(startOfWeek(selectedSlot.start, { weekStartsOn: 0 }), 7 * 24)); // Refresh bookings
    } catch (err) {
      console.error("Error booking room:", err.response.data);
      setError(err.response.data.detail || 'Error submitting booking request.');
      setSuccess('');
    }
  };

  const eventPropGetter = useCallback((event, start, end, isSelected) => {
    const backgroundColor = event.status === 'approved' ? '#4CAF50' : event.status === 'pending' ? '#FFC107' : '#F44336';
    return { style: { backgroundColor } };
  }, []);

  return (
    <div>
      <h2>Room Booking Calendar</h2>

      {!isSuperuser && (
        <form onSubmit={handleBookRoom} style={{ marginBottom: '20px' }}>
          <h3>Book a Room</h3>
          <div>
            <label>Room:</label>
            <select onChange={(e) => setSelectedRoom(e.target.value)} value={selectedRoom}>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>
          </div>
          {selectedSlot && (
            <p>
              Selected Slot: {format(selectedSlot.start, 'PPP p')} - {format(selectedSlot.end, 'p')} for room {
                rooms.find(room => room.id === parseInt(selectedSlot.resourceId))?.name || 'N/A'
              }
            </p>
          )}
          <button type="submit" disabled={!selectedSlot}>Submit Booking Request</button>
          {error && <p style={{ color: 'red' }}>{error}</p>}
          {success && <p style={{ color: 'green' }}>{success}</p>}
        </form>
      )}

      <div style={{ height: '700px' }}>
        <Calendar
          localizer={localizer}
          events={events}
          defaultView="week"
          views={['week', 'day']}
          step={60}
          showMultiDayTimes
          selectable
          onSelectSlot={handleSelectSlot}
          eventPropGetter={eventPropGetter}
          resources={rooms}
          resourceIdAccessor="id"
          resourceTitleAccessor="name"
          startAccessor="start"
          endAccessor="end"
          style={{ height: 700 }}
        />
      </div>
    </div>
  );
};

export default CalendarPage;

