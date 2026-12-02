// Settings used in many places.

// 1) The address of your Flask server.
//    Local test:  http://localhost:5000
//    After deploying: put your Render address here, for example
//    https://sdms-backend.onrender.com   (no slash at the end)
export const API_URL = "http://localhost:5000";

// 2) Rules (the same rules are checked again on the server)
export const PASSWORD_REGEX = /^(?=.*[^A-Za-z0-9]).{8,}$/;
export const PASSWORD_MESSAGE =
  "Password must be at least 8 characters long and include at least one special character (for example @, #, $, !).";
export const ROLL_REGEX = /^\d{11}$/;
export const STUDENT_ID_REGEX = /^[A-Za-z0-9]{4,20}$/;
export const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const PHONE_REGEX = /^\d{10,15}$/;

// 3) Upload settings
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const DOC_TYPES = ["Mark Sheet", "Certificate", "ID Proof", "Address Proof", "Other"];

// 4) Names of the statuses (key = value saved in the database)
export const STATUS_LABELS = {
  uploaded: "Uploaded",
  valid: "Valid",
  not_valid: "Not Valid",
  verified: "Verified",
  rejected: "Rejected",
  resubmitted: "Resubmitted",
};
