// The top bar. Links change with the role. Logout button when logged in.

import { Link, useNavigate } from "react-router-dom";
import { getUser, clearLogin } from "../api";

function Navbar() {
  const navigate = useNavigate();
  const user = getUser();

  function handleLogout() {
    clearLogin();        // remove token and user from the browser
    navigate("/login");
  }

  return (
    <div className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">SDMS</Link>

        <div className="nav-links">
          {/* Not logged in */}
          {!user && <Link to="/">Home</Link>}
          {!user && <Link to="/login">Login</Link>}
          {!user && <Link to="/register">Register</Link>}

          {/* Student */}
          {user && user.role === "student" && <Link to="/student">Dashboard</Link>}
          {user && user.role === "student" && <Link to="/student/upload">Upload</Link>}
          {user && user.role === "student" && <Link to="/student/documents">My Documents</Link>}
          {user && user.role === "student" && <Link to="/student/notifications">Notifications</Link>}

          {/* Verifier */}
          {user && user.role === "verifier" && <Link to="/verifier">Pending Documents</Link>}

          {/* Admin */}
          {user && user.role === "admin" && <Link to="/admin">Dashboard</Link>}
          {user && user.role === "admin" && <Link to="/admin/reports">Reports</Link>}

          {/* Every logged-in user */}
          {user && <Link to="/change-password">Change Password</Link>}
        </div>

        {user && (
          <div className="nav-user">
            <span className="muted">{user.full_name} ({user.role})</span>
            <button className="btn btn-secondary" onClick={handleLogout}>Logout</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Navbar;
