// Student notifications (a document was verified or rejected).

import { useState, useEffect } from "react";
import Modal from "../components/Modal";
import { getNotifications, markNotificationRead, formatDate } from "../api";

function Notifications() {
  const [notes, setNotes] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadNotes() {
    try {
      const data = await getNotifications();
      setNotes(data.notifications);
      setUnread(data.unread_count);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadNotes();
  }, []);

  async function handleRead(id) {
    try {
      await markNotificationRead(id);
      loadNotes(); // refresh
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card">
      <h2>Notifications ({unread} unread)</h2>
      {loading && <p className="muted">Loading...</p>}
      {!loading && notes.length === 0 && <p>No notifications yet.</p>}

      {notes.map((note) => (
        <div key={note.id} className={note.is_read === 0 ? "note note-unread" : "note"}>
          <div>{note.message}</div>
          <div className="muted">{formatDate(note.created_at)}</div>
          {note.is_read === 0 && (
            <button className="btn btn-secondary" onClick={() => handleRead(note.id)}>Mark as read</button>
          )}
        </div>
      ))}

      {error && <Modal title="Error" type="error" onClose={() => setError("")}>{error}</Modal>}
    </div>
  );
}

export default Notifications;
