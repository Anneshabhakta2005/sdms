// Login page for students (Roll Number or Student ID) and staff (Staff ID).

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Modal from "../components/Modal";
import { loginUser, saveLogin, homePathFor } from "../api";
import { ROLL_REGEX, STUDENT_ID_REGEX } from "../config";

const INVALID_MESSAGE = "Invalid Roll Number/Student ID or password";

function Login() {
  const navigate = useNavigate();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [popup, setPopup] = useState("");      // text of the error popup
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault(); // do not reload the page
    const id = loginId.trim();

    // 11 digits = Roll Number. Otherwise it must be a Student ID (4 to 20 letters/numbers).
    const isRoll = ROLL_REGEX.test(id);
    const isStudentId = STUDENT_ID_REGEX.test(id);
    if ((!isRoll && !isStudentId) || password === "") {
      setPopup(INVALID_MESSAGE);
      return;
    }

    setLoading(true);
    try {
      const data = await loginUser(id, password);
      saveLogin(data.token, data.user);
      navigate(homePathFor(data.user.role));
    } catch (error) {
      setPopup(error.message);
    }
    setLoading(false);
  }

  return (
    <div className="card narrow">
      <h2>Login</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="loginId">Roll Number or Student ID</label>
        <input
          id="loginId"
          type="text"
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
          placeholder="13000124138 or STU1001"
          autoComplete="username"
        />
        <p className="hint">Staff (Verifier / Admin): type your Staff ID here.</p>

        <label htmlFor="password">Password</label>
        <div className="password-row">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          <button type="button" className="btn btn-secondary" onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        <button type="submit" className="btn full" disabled={loading}>
          {loading ? "Please wait..." : "Login"}
        </button>
      </form>

      <p>New student? <Link to="/register">Create an account</Link></p>

      {popup && (
        <Modal title="Login failed" type="error" onClose={() => setPopup("")}>
          {popup}
        </Modal>
      )}
    </div>
  );
}

export default Login;
