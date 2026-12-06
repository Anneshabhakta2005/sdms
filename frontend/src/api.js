// api.js - every call to the server is written here, in one place.
import { API_BASE_URL } from "./config";
import { clearLogin } from "./utils";

// Sends a request. Adds the login token. Throws an Error with a readable message if something fails.
async function request(path, options = {}) {
  const token = localStorage.getItem("sdms_token");
  const headers = {};
  if (token) headers.Authorization = "Bearer " + token;

  const settings = { method: options.method || "GET", headers };
  if (options.body instanceof FormData) {
    settings.body = options.body;                 // file upload: the browser sets the headers
  } else if (options.body) {
    headers["Content-Type"] = "application/json";
    settings.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(API_BASE_URL + "/api" + path, settings);
  } catch (error) {
    throw new Error("Cannot reach the server. Please check your internet or try again after a minute.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // login expired: go back to the login page
    if (response.status === 401 && token && path !== "/login") {
      clearLogin();
      window.location.hash = "#/login";
    }
    const error = new Error(data.message || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}

// ---------- account ----------
export const login = (identifier, password) => request("/login", { method: "POST", body: { identifier, password } });
export const register = (form) => request("/register", { method: "POST", body: form });
export const changePassword = (form) => request("/change-password", { method: "POST", body: form });

// ---------- student documents ----------
export const uploadDocument = (formData) => request("/documents", { method: "POST", body: formData });
export const getMyDocuments = () => request("/documents");
export const getDocument = (id) => request("/documents/" + id);
export const resubmitDocument = (id, formData) => request("/documents/" + id + "/resubmit", { method: "PUT", body: formData });

// ---------- notifications ----------
export const getNotifications = () => request("/notifications");
export const markRead = (id) => request("/notifications/" + id + "/read", { method: "PUT" });
export const markAllRead = () => request("/notifications/read-all", { method: "PUT" });

// ---------- verifier ----------
export const getPending = () => request("/verifier/pending");
export const decide = (id, decision, remarks) =>
  request("/verifier/documents/" + id, { method: "PUT", body: { decision, remarks } });

// ---------- admin ----------
export const getStats = () => request("/admin/stats");
export const getReport = (filters) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => { if (value) params.append(key, value); });
  return request("/admin/documents?" + params.toString());
};
export const addVerifier = (form) => request("/admin/verifier", { method: "POST", body: form });
export const getStaff = () => request("/admin/staff");

// ---------- open a stored file in a new tab ----------
// The file address needs the login token, so we download it first and then show it.
export async function openFile(id) {
  const win = window.open("", "_blank");        // open the tab now so the browser does not block it
  try {
    const token = localStorage.getItem("sdms_token");
    const response = await fetch(API_BASE_URL + "/api/documents/" + id + "/file", {
      headers: { Authorization: "Bearer " + token },
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || "Document file not available.");
    }
    const blob = await response.blob();
    win.location.href = URL.createObjectURL(blob);
  } catch (error) {
    if (win) win.close();
    throw error;
  }
}
