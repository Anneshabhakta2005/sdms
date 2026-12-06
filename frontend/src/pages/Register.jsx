// Register.jsx - a new student creates an account and chooses a password.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../api";
import {
  ROLL_RULE, STUDENT_ID_RULE, EMAIL_RULE, PHONE_RULE, COURSES,
  isStrongPassword, PASSWORD_MESSAGE,
} from "../utils";
import useModal from "../components/useModal";

const EMPTY = {
  full_name: "", roll_no: "", student_id: "", email: "", phone: "",
  course: "B.Tech CSE", semester: "1", password: "", confirm_password: "",
};

export default function Register() {
  const [form, setForm] = useState(EMPTY);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const { show, element } = useModal();
  const navigate = useNavigate();

  // one function changes any field: setField("email", "a@b.com")
  function setField(name, value) {
    setForm({ ...form, [name]: value });
  }

  // returns an error text, or "" when everything is fine
  function findProblem() {
    if (Object.values(form).some((value) => !String(value).trim())) return "Please fill in all the fields.";
    if (!ROLL_RULE.test(form.roll_no)) return "Roll Number must be exactly 11 digits.";
    if (!STUDENT_ID_RULE.test(form.student_id)) return "Student ID must be 4 to 20 letters or numbers.";
    if (ROLL_RULE.test(form.student_id)) return "Student ID cannot be an 11-digit number (that is a Roll Number).";
    if (!EMAIL_RULE.test(form.email)) return "Please enter a valid email address.";
    if (!PHONE_RULE.test(form.phone)) return "Phone number must be 10 digits.";
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const problem = findProblem();
    if (problem) return show("error", "Please check the form", problem);

    // password rule: 8 characters + 1 special character  -> pop-up if it is broken
    if (!isStrongPassword(form.password)) return show("error", "Weak password", PASSWORD_MESSAGE);
    if (form.password !== form.confirm_password) return show("error", "Passwords do not match", "Passwords do not match");

    setBusy(true);
    try {
      const data = await register(form);
      show("success", "Registered", data.message, () => navigate("/login"));
    } catch (error) {
      show("error", "Registration failed", error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-narrow" style={{ maxWidth: 720 }}>
      <div className="card">
        <h2>Student Registration</h2>
        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input value={form.full_name} onChange={(e) => setField("full_name", e.target.value)} />

          <div className="row">
            <div>
              <label>Roll Number (11 digits)</label>
              <input value={form.roll_no} maxLength={11} onChange={(e) => setField("roll_no", e.target.value.replace(/\D/g, ""))} />
            </div>
            <div>
              <label>Student ID</label>
              <input value={form.student_id} maxLength={20} onChange={(e) => setField("student_id", e.target.value)} />
            </div>
          </div>

          <div className="row">
            <div>
              <label>Email</label>
              <input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} />
            </div>
            <div>
              <label>Phone (10 digits)</label>
              <input value={form.phone} maxLength={10} onChange={(e) => setField("phone", e.target.value.replace(/\D/g, ""))} />
            </div>
          </div>

          <div className="row">
            <div>
              <label>Course</label>
              <select value={form.course} onChange={(e) => setField("course", e.target.value)}>
                {COURSES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label>Semester</label>
              <select value={form.semester} onChange={(e) => setField("semester", e.target.value)}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="row">
            <div>
              <label>Password</label>
              <div className="password-box">
                <input type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => setField("password", e.target.value)} />
                <button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button>
              </div>
              <div className="hint">At least 8 characters with a special character (@ # $ ! ...)</div>
            </div>
            <div>
              <label>Confirm Password</label>
              <input type={showPassword ? "text" : "password"} value={form.confirm_password} onChange={(e) => setField("confirm_password", e.target.value)} />
            </div>
          </div>

          <div className="form-buttons">
            <button className="btn" type="submit" disabled={busy}>{busy ? "Please wait..." : "Register"}</button>
          </div>
        </form>
        <p className="muted" style={{ marginTop: 16 }}>Already registered? <Link to="/login">Login</Link></p>
      </div>
      {element}
    </div>
  );
}
