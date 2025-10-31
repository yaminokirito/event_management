import React, { useState, useEffect, useContext, useCallback } from 'react';
import axios from 'axios';
import { AuthContext } from '../App';

const ApprovalPage = () => {
  const { token, isSuperuser } = useContext(AuthContext);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchPendingBookings = useCallback(async () => {
    if (!isSuperuser || !token) return;
    try {
      const response = await axios.get('http://127.0.0.1:8000/api/bookings/?status=pending', {
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      setPendingBookings(response.data);
    } catch (err) {
      console.error("Error fetching pending bookings:", err);
      setError('Failed to fetch pending bookings.');
    }
  }, [token, isSuperuser]);

  useEffect(() => {
    fetchPendingBookings();
  }, [fetchPendingBookings]);

  const handleAction = async (bookingId, actionType) => {
    try {
      await axios.post(`http://127.0.0.1:8000/api/bookings/${bookingId}/${actionType}/`, {},
        {
          headers: {
            Authorization: `Token ${token}`,
          },
        }
      );
      setSuccess(`Booking ${bookingId} ${actionType}d successfully.`);
      setError('');
      fetchPendingBookings(); // Refresh the list
    } catch (err) {
      console.error(`Error ${actionType}ing booking ${bookingId}:`, err.response.data);
      setError(`Failed to ${actionType} booking ${bookingId}.`);
      setSuccess('');
    }
  };

  if (!isSuperuser) {
    return <p>You do not have permission to view this page.</p>;
  }

  return (
    <div>
      <h2>Booking Approval Requests</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {success && <p style={{ color: 'green' }}>{success}</p>}
      {pendingBookings.length === 0 ? (
        <p>No pending booking requests.</p>
      ) : (
        <ul>
          {pendingBookings.map((booking) => (
            <li key={booking.id}>
              {booking.room_name} by {booking.club_name} on {booking.date} from {booking.start_time} to {booking.end_time}
              <button onClick={() => handleAction(booking.id, 'approve')} style={{ marginLeft: '10px', backgroundColor: 'green', color: 'white' }}>Approve</button>
              <button onClick={() => handleAction(booking.id, 'reject')} style={{ marginLeft: '5px', backgroundColor: 'red', color: 'white' }}>Reject</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ApprovalPage;

