// AdminDashboard.jsx - totals, and a form to add a new Verifier.
import { useEffect, useState } from "react";
import { getStats, getStaff, addVerifier } from "../api";
import { isStrongPassword, PASSWORD_MESSAGE, STUDENT_ID_RULE, EMAIL_RULE } from "../utils";
import useModal from "../components/useModal";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState({ staff_id: "", full_name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const { show, element } = useModal();

  function load() {
    getStats().then(setStats).catch((e) => show("error", "Error", e.message));
    getStaff().then(setStaff).catch(() => {});
  }
  useEffect(load, []);

  async function handleAdd(event) {
    event.preventDefault();
    if (Object.values(form).some((v) => !v.trim())) return show("error", "Missing details", "Please fill in all the fields.");
    if (!STUDENT_ID_RULE.test(form.staff_id)) return show("error", "Staff ID", "Staff ID must be 4 to 20 letters or numbers.");
    if (!EMAIL_RULE.test(form.email)) return show("error", "Email", "Please enter a valid email address.");
    if (!isStrongPassword(form.password)) return show("error", "Weak password", PASSWORD_MESSAGE);

    setBusy(true);
    try {
      const data = await addVerifier(form);
      show("success", "Done", data.message);
      setForm({ staff_id: "", full_name: "", email: "", password: "" });
      load();
    } catch (error) {
      show("error", "Could not add verifier", error.message);
    } finally {
      setBusy(false);
    }
  }

  const box = (number, label) => (
    <div className="stat"><div className="number">{number}</div><div className="label">{label}</div></div>
  );

  return (
    <>
      <h1>Admin Dashboard</h1>
      {stats && (
        <div className="grid">
          {box(stats.students, "Registered students")}
          {box(stats.total, "Total documents")}
          {box(stats.pending, "Pending")}
          {box(stats.verified, "Verified")}
          {box(stats.rejected, "Rejected")}
          {box(stats.not_valid, "Not valid")}
        </div>
      )}

      <div className="card" style={{ maxWidth: 560 }}>
        <h2>Add a Verifier</h2>
        <form onSubmit={handleAdd}>
          <div className="row">
            <div><label>Staff ID</label><input value={form.staff_id} onChange={(e) => setForm({ ...form, staff_id: e.target.value })} /></div>
            <div><label>Full name</label><input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
          </div>
          <div className="row">
            <div><label>Email</label><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><label>Password</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          </div>
          <div className="form-buttons"><button className="btn" type="submit" disabled={busy}>Create verifier</button></div>
        </form>
      </div>

      <h2>Staff accounts</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Staff ID</th><th>Name</th><th>Email</th><th>Role</th></tr></thead>
          <tbody>
            {staff.map((s) => <tr key={s.id}><td>{s.staff_id}</td><td>{s.full_name}</td><td>{s.email}</td><td>{s.role}</td></tr>)}
          </tbody>
        </table>
      </div>
      {element}
    </>
  );
}
