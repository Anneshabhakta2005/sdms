// Notifications.jsx - messages about decisions on the student's documents.
import { useEffect, useState } from "react";
import { getNotifications, markRead, markAllRead } from "../api";
import { formatDate } from "../utils";
import useModal from "../components/useModal";

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const { show, element } = useModal();

  function load() {
    getNotifications()
      .then((data) => { setItems(data.notifications); setUnread(data.unread); })
      .catch((e) => show("error", "Error", e.message));
  }
  useEffect(load, []);

  async function readOne(id) {
    await markRead(id).catch(() => {});
    load();
  }
  async function readAll() {
    await markAllRead().catch(() => {});
    load();
  }

  return (
    <>
      <h1>Notifications {unread > 0 ? <span className="count">{unread} unread</span> : null}</h1>
      {unread > 0 && <button className="btn btn-secondary" style={{ marginBottom: 14 }} onClick={readAll}>Mark all as read</button>}

      {items.length === 0 ? (
        <div className="empty">No notifications yet.</div>
      ) : (
        items.map((n) => (
          <div key={n.id} className={"notice-item" + (n.is_read ? "" : " unread")}>
            <div>
              <div>{n.message}</div>
              <div className="muted">{formatDate(n.created_at)}</div>
            </div>
            {!n.is_read && <button className="btn btn-secondary btn-small" onClick={() => readOne(n.id)}>Mark read</button>}
          </div>
        ))
      )}
      {element}
    </>
  );
}
