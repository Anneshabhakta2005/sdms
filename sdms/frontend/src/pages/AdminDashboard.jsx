// Admin: counts and a form to add a Verifier.

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Modal from "../components/Modal";
import { getStats, addVerifier } from "../api";
import { PASSWORD_REGEX, PASSWORD_MESSAGE, STUDENT_ID_REGEX, EMAIL_REGEX } from "../config";

function AdminDashboard() {
  const [stats, setStats] = useState({ total: 0, pending: 0, verified: 0, rejected: 0 });
  const [form, setForm] = useState({ staff_id: "", full_name: "", email: "", password: "" });
  const [popup, setPopup] = useState({ title: "", message: "", type: "info" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await getStats();
        setStats(data);
      } catch (error) {
        setPopup({ title: "Error", message: error.message, type: "error" });
      }
    }
    loadStats();
  }, []);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function showError(message) {
    setPopup({ title: "Please check", message: message, type: "error" });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!STUDENT_ID_REGEX.test(form.staff_id.trim())) {
      showError("Staff ID must be 4 to 20 letters or numbers.");
      return;
    }
    if (!form.full_name.trim()) {
      showError("Please enter the Full Name.");
      return;
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      showError("Please enter a valid Email.");
      return;
    }
    if (!PASSWORD_REGEX.test(form.password)) {
      showError(PASSWORD_MESSAGE);
      return;
    }

    setLoading(true);
    try {
      const data = await addVerifier(form);
      setPopup({ title: "Done", message: data.message, type: "success" });
      setForm({ staff_id: "", full_name: "", email: "", password: "" });
    } catch (error) {
      showError(error.message);
    }
    setLoading(false);
  }

  return (
    <div>
      <div className="card">
        <h2>Admin dashboard</h2>
        <Link to="/admin/reports" className="btn">Open reports</Link>
      </div>

      <div className="stats">
        <div className="card stat"><div className="stat-number">{stats.total}</div><div className="muted">Total documents</div></div>
        <div className="card stat"><div className="stat-number">{stats.pending}</div><div className="muted">Pending</div></div>
        <div className="card stat"><div className="stat-number">{stats.verified}</div><div className="muted">Verified</div></div>
        <div className="card stat"><div className="stat-number">{stats.rejected}</div><div className="muted">Rejected</div></div>
      </div>

      <div className="card narrow">
        <h3>Add a Verifier</h3>
        <form onSubmit={handleSubmit}>
          <label htmlFor="staff_id">Staff ID</label>
          <input id="staff_id" name="staff_id" value={form.staff_id} onChange={handleChange} placeholder="VER002" maxLength={20} />

          <label htmlFor="full_name">Full Name</label>
          <input id="full_name" name="full_name" value={form.full_name} onChange={handleChange} />

          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" value={form.email} onChange={handleChange} />

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" value={form.password} onChange={handleChange} autoComplete="new-password" />
          <p className="hint">At least 8 characters and one special character (@ # $ % ! & *).</p>

          <button type="submit" className="btn full" disabled={loading}>
            {loading ? "Please wait..." : "Add Verifier"}
          </button>
        </form>
      </div>

      {popup.message && (
        <Modal title={popup.title} type={popup.type} onClose={() => setPopup({ title: "", message: "", type: "info" })}>
          {popup.message}
        </Modal>
      )}
    </div>
  );
}

export default AdminDashboard;
