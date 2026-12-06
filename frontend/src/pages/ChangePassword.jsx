// ChangePassword.jsx - any logged in user can change the password.
import { useState } from "react";
import { changePassword } from "../api";
import { isStrongPassword, PASSWORD_MESSAGE } from "../utils";
import useModal from "../components/useModal";

export default function ChangePassword() {
  const [current, setCurrent] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const { show, element } = useModal();

  async function handleSubmit(event) {
    event.preventDefault();
    if (!current || !newPassword || !confirm) return show("error", "Missing details", "Please fill in all the fields.");
    if (!isStrongPassword(newPassword)) return show("error", "Weak password", PASSWORD_MESSAGE);
    if (newPassword !== confirm) return show("error", "Passwords do not match", "Passwords do not match");
    if (newPassword === current) return show("error", "Same password", "New password must be different from the old password.");

    setBusy(true);
    try {
      const data = await changePassword({ current_password: current, new_password: newPassword, confirm_password: confirm });
      show("success", "Done", data.message);
      setCurrent(""); setNewPassword(""); setConfirm("");
    } catch (error) {
      show("error", "Could not change password", error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Change Password</h1>
      <div className="card" style={{ maxWidth: 480 }}>
        <form onSubmit={handleSubmit}>
          <label>Current password</label>
          <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <label>New password</label>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <div className="hint">At least 8 characters with a special character (@ # $ ! ...)</div>
          <label>Confirm new password</label>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <div className="form-buttons">
            <button className="btn" type="submit" disabled={busy}>{busy ? "Please wait..." : "Change password"}</button>
          </div>
        </form>
      </div>
      {element}
    </>
  );
}
