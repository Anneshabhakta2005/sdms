// Change password (for students, verifiers and admins).

import { useState } from "react";
import Modal from "../components/Modal";
import { changePassword } from "../api";
import { PASSWORD_REGEX, PASSWORD_MESSAGE } from "../config";

function ChangePassword() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [popup, setPopup] = useState({ title: "", message: "", type: "info" });
  const [loading, setLoading] = useState(false);

  function showError(message) {
    setPopup({ title: "Please check", message: message, type: "error" });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (currentPassword === "") {
      showError("Please enter your current password.");
      return;
    }
    if (!PASSWORD_REGEX.test(newPassword)) {
      showError(PASSWORD_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      showError("Passwords do not match");
      return;
    }
    if (newPassword === currentPassword) {
      showError("New password cannot be the same as the old password.");
      return;
    }

    setLoading(true);
    try {
      const data = await changePassword(currentPassword, newPassword, confirmPassword);
      setPopup({ title: "Done", message: data.message, type: "success" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      showError(error.message);
    }
    setLoading(false);
  }

  return (
    <div className="card narrow">
      <h2>Change password</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="current">Current Password</label>
        <input id="current" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />

        <label htmlFor="new">New Password</label>
        <input id="new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
        <p className="hint">At least 8 characters and one special character (@ # $ % ! & *).</p>

        <label htmlFor="confirm">Confirm New Password</label>
        <input id="confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" />

        <button type="submit" className="btn full" disabled={loading}>
          {loading ? "Please wait..." : "Change password"}
        </button>
      </form>

      {popup.message && (
        <Modal title={popup.title} type={popup.type} onClose={() => setPopup({ title: "", message: "", type: "info" })}>
          {popup.message}
        </Modal>
      )}
    </div>
  );
}

export default ChangePassword;
