// Login.jsx - students log in with Roll Number (11 digits) or Student ID. Staff use their Staff ID.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../api";
import { saveLogin, homePathFor } from "../utils";
import useModal from "../components/useModal";

export default function Login() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const { show, element } = useModal();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();                       // stop the page from reloading
    if (!identifier.trim() || !password) {
      show("error", "Missing details", "Please enter your Roll Number or Student ID and your password.");
      return;
    }
    setBusy(true);
    try {
      const data = await login(identifier.trim(), password);
      saveLogin(data.token, data.user);           // remember who is logged in
      navigate(homePathFor(data.user.role));      // go to the first page of that role
    } catch (error) {
      show("error", "Login failed", error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-narrow">
      <div className="card">
        <h2>Login</h2>
        <form onSubmit={handleSubmit}>
          <label>Roll Number (11 digits) or Student ID</label>
          <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="13000124101 or STU101" autoFocus />

          <label>Password</label>
          <div className="password-box">
            <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button>
          </div>

          <div className="form-buttons">
            <button className="btn" type="submit" disabled={busy}>{busy ? "Please wait..." : "Login"}</button>
          </div>
        </form>
        <p className="muted" style={{ marginTop: 16 }}>
          New student? <Link to="/register">Register here</Link>. Staff members log in with their Staff ID.
        </p>
      </div>
      {element}
    </div>
  );
}
