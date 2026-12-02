// Student registration page.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Modal from "../components/Modal";
import { registerStudent } from "../api";
import {
  ROLL_REGEX, STUDENT_ID_REGEX, EMAIL_REGEX, PHONE_REGEX,
  PASSWORD_REGEX, PASSWORD_MESSAGE,
} from "../config";

function Register() {
  const navigate = useNavigate();

  // One object holds all the fields
  const [form, setForm] = useState({
    full_name: "", roll_no: "", student_id: "", email: "", phone: "",
    course: "", semester: "", password: "", confirm_password: "",
  });
  const [popup, setPopup] = useState({ title: "", message: "", type: "error" });
  const [loading, setLoading] = useState(false);

  // Runs when the user types in any field. The field "name" tells which one.
  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function showError(message) {
    setPopup({ title: "Please check", message: message, type: "error" });
  }

  function closePopup() {
    const wasSuccess = popup.type === "success";
    setPopup({ title: "", message: "", type: "error" });
    if (wasSuccess) {
      navigate("/login"); // after a good registration go to login
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    // Check every rule in the browser
    if (!form.full_name.trim() || !form.course.trim()) {
      showError("Please fill in all the fields.");
      return;
    }
    if (!ROLL_REGEX.test(form.roll_no.trim())) {
      showError("Roll Number must be exactly 11 digits.");
      return;
    }
    if (!STUDENT_ID_REGEX.test(form.student_id.trim())) {
      showError("Student ID must be 4 to 20 letters or numbers.");
      return;
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      showError("Please enter a valid Email.");
      return;
    }
    if (!PHONE_REGEX.test(form.phone.trim())) {
      showError("Phone must be 10 to 15 digits.");
      return;
    }
    const semester = Number(form.semester);
    if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
      showError("Semester must be a number from 1 to 12.");
      return;
    }
    if (!PASSWORD_REGEX.test(form.password)) {
      showError(PASSWORD_MESSAGE);
      return;
    }
    if (form.password !== form.confirm_password) {
      showError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const data = await registerStudent(form);
      setPopup({ title: "Registered", message: data.message, type: "success" });
    } catch (error) {
      showError(error.message); // for example: Roll Number already registered
    }
    setLoading(false);
  }

  return (
    <div className="card narrow">
      <h2>Student Registration</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="full_name">Full Name</label>
        <input id="full_name" name="full_name" value={form.full_name} onChange={handleChange} />

        <label htmlFor="roll_no">Roll Number (11 digits)</label>
        <input id="roll_no" name="roll_no" value={form.roll_no} onChange={handleChange} placeholder="13000124138" inputMode="numeric" maxLength={11} />

        <label htmlFor="student_id">Student ID</label>
        <input id="student_id" name="student_id" value={form.student_id} onChange={handleChange} placeholder="STU1001" maxLength={20} />

        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" value={form.email} onChange={handleChange} />

        <label htmlFor="phone">Phone</label>
        <input id="phone" name="phone" value={form.phone} onChange={handleChange} inputMode="numeric" maxLength={15} />

        <label htmlFor="course">Course</label>
        <input id="course" name="course" value={form.course} onChange={handleChange} placeholder="B.Tech CSE" />

        <label htmlFor="semester">Semester</label>
        <input id="semester" name="semester" value={form.semester} onChange={handleChange} inputMode="numeric" maxLength={2} />

        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" value={form.password} onChange={handleChange} autoComplete="new-password" />
        <p className="hint">At least 8 characters and one special character (@ # $ % ! & *).</p>

        <label htmlFor="confirm_password">Confirm Password</label>
        <input id="confirm_password" name="confirm_password" type="password" value={form.confirm_password} onChange={handleChange} autoComplete="new-password" />

        <button type="submit" className="btn full" disabled={loading}>
          {loading ? "Please wait..." : "Register"}
        </button>
      </form>

      <p>Already registered? <Link to="/login">Login</Link></p>

      {popup.message && (
        <Modal title={popup.title} type={popup.type} onClose={closePopup}>
          {popup.message}
        </Modal>
      )}
    </div>
  );
}

export default Register;
