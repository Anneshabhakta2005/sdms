// ProtectedRoute.jsx - blocks a page when the user is not logged in or has the wrong role.
// It also draws the left side menu (which depends on the role).
import { useEffect, useState } from "react";
import { Navigate, NavLink } from "react-router-dom";
import { getUser, homePathFor } from "../utils";
import { getNotifications } from "../api";

const MENUS = {
  student: [
    ["/student", "Dashboard"],
    ["/upload", "Upload Document"],
    ["/documents", "My Documents"],
    ["/notifications", "Notifications"],
    ["/change-password", "Change Password"],
  ],
  verifier: [
    ["/verifier", "Pending Documents"],
    ["/change-password", "Change Password"],
  ],
  admin: [
    ["/admin", "Dashboard"],
    ["/reports", "Reports"],
    ["/verifier", "Review Documents"],
    ["/change-password", "Change Password"],
  ],
};

export default function ProtectedRoute({ roles, children }) {
  const user = getUser();
  const [unread, setUnread] = useState(0);

  // students see the number of unread notifications next to the menu item
  useEffect(() => {
    if (user && user.role === "student") {
      getNotifications().then((data) => setUnread(data.unread)).catch(() => {});
    }
  }, []);

  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homePathFor(user.role)} replace />;

  return (
    <div className="layout">
      <aside className="sidebar">
        {MENUS[user.role].map(([path, label]) => (
          <NavLink key={path} to={path} className={({ isActive }) => (isActive ? "active" : "")}>
            {label}
            {path === "/notifications" && unread > 0 ? <span className="count">{unread}</span> : null}
          </NavLink>
        ))}
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
