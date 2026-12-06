// Navbar.jsx - the bar at the top of every page.
import { Link, useNavigate } from "react-router-dom";
import { getUser, clearLogin, homePathFor } from "../utils";

export default function Navbar() {
  const user = getUser();
  const navigate = useNavigate();

  function logout() {
    clearLogin();
    navigate("/login");
  }

  return (
    <header className="topbar">
      <Link to={user ? homePathFor(user.role) : "/"} className="brand">
        SDMS <span>Student Document Management System</span>
      </Link>
      <nav>
        {user ? (
          <>
            <span className="who">{user.name} ({user.role})</span>
            <button className="btn btn-secondary" onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}
