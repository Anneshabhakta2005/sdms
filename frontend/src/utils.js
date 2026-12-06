// utils.js - small helper functions and constants used in many pages.

// ----- rules (the same rules are also checked again on the server) -----
export const PASSWORD_RULE = /^(?=.*[^A-Za-z0-9]).{8,}$/;   // 8+ characters and 1 special character
export const ROLL_RULE = /^\d{11}$/;                         // exactly 11 digits
export const STUDENT_ID_RULE = /^[A-Za-z0-9]{4,20}$/;        // letters and numbers, 4 to 20
export const EMAIL_RULE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const PHONE_RULE = /^\d{10}$/;

export const PASSWORD_MESSAGE =
  "Password must be at least 8 characters long and include at least one special character (for example @, #, $, !).";

export function isStrongPassword(password) {
  return PASSWORD_RULE.test(password);
}

// ----- file rules -----
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const DOC_TYPES = ["Mark Sheet", "Certificate", "ID Proof", "Address Proof", "Other"];
export const COURSES = ["B.Tech CSE", "B.Tech IT", "B.Tech ECE", "B.Tech EE", "B.Tech ME", "BCA", "MCA", "B.Sc", "M.Sc", "Other"];

// Returns an error text if the file is not allowed, or "" if it is fine.
export function checkFile(file) {
  if (!file) return "Please choose a file.";
  const name = file.name.toLowerCase();
  if (!(name.endsWith(".pdf") || name.endsWith(".jpg") || name.endsWith(".jpeg"))) {
    return "Only PDF and JPG files are allowed.";
  }
  if (file.size > MAX_FILE_SIZE) return "File must be 5 MB or less.";
  return "";
}

// ----- status names shown to the user -----
export const STATUS_LABELS = {
  uploaded: "Uploaded",
  valid: "Valid (waiting)",
  not_valid: "Not Valid",
  verified: "Verified",
  rejected: "Rejected",
  resubmitted: "Resubmitted",
};

// ----- who is logged in (saved in the browser) -----
export function getUser() {
  try {
    return JSON.parse(localStorage.getItem("sdms_user"));
  } catch {
    return null;
  }
}
export function saveLogin(token, user) {
  localStorage.setItem("sdms_token", token);
  localStorage.setItem("sdms_user", JSON.stringify(user));
}
export function clearLogin() {
  localStorage.removeItem("sdms_token");
  localStorage.removeItem("sdms_user");
}
// The first page of each role
export function homePathFor(role) {
  if (role === "verifier") return "/verifier";
  if (role === "admin") return "/admin";
  return "/student";
}

// ----- small display helpers -----
export function formatDate(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString();
}
export function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}
