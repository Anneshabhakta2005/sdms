// ALL calls to the Flask server are in this file.

import { API_URL, MAX_FILE_SIZE } from "./config";

const NETWORK_MESSAGE =
  "Cannot reach the server. The free server may be waking up (this can take about 1 minute). Please try again.";

// ---------- Login data saved in the browser ----------
export function getToken() {
  return localStorage.getItem("token");
}

export function getUser() {
  const text = localStorage.getItem("user");
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

export function saveLogin(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function clearLogin() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

// Which page is the "home" page for each role
export function homePathFor(role) {
  if (role === "admin") return "/admin";
  if (role === "verifier") return "/verifier";
  return "/student";
}

// ---------- One function that sends every request ----------
async function request(path, options = {}) {
  const headers = {};
  const token = getToken();
  if (token) {
    headers["Authorization"] = "Bearer " + token;
  }

  let body = options.body;
  // JSON data is sent as text. FormData (file upload) is sent as it is.
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(API_URL + path, {
      method: options.method || "GET",
      headers: headers,
      body: body,
    });
  } catch (error) {
    throw new Error(NETWORK_MESSAGE);
  }

  let data = {};
  try {
    data = await response.json();
  } catch (error) {
    data = {};
  }

  if (!response.ok) {
    // Token is old or wrong: log out and go to the login page
    if (response.status === 401 && token && path !== "/api/login") {
      clearLogin();
      window.location.hash = "#/login";
    }
    throw new Error(data.message || "Something went wrong");
  }
  return data;
}

// ---------- Account ----------
export function registerStudent(form) {
  return request("/api/register", { method: "POST", body: form });
}

export function loginUser(loginId, password) {
  return request("/api/login", { method: "POST", body: { login_id: loginId, password: password } });
}

export function changePassword(currentPassword, newPassword, confirmPassword) {
  return request("/api/change-password", {
    method: "POST",
    body: {
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    },
  });
}

// ---------- Student documents ----------
export function uploadDocument(docType, file) {
  const formData = new FormData();
  formData.append("doc_type", docType);
  formData.append("file", file);
  return request("/api/documents", { method: "POST", body: formData });
}

export function getMyDocuments() {
  return request("/api/documents");
}

export function resubmitDocument(id, file) {
  const formData = new FormData();
  formData.append("file", file);
  return request("/api/documents/" + id + "/resubmit", { method: "PUT", body: formData });
}

// Open a document in a new tab. The file needs the login token,
// so we download it as a blob first and then open the blob.
export async function openDocumentFile(id) {
  // Open the new tab NOW (before waiting), so the browser does not block it
  const newTab = window.open("", "_blank");
  try {
    let response;
    try {
      response = await fetch(API_URL + "/api/documents/" + id + "/file", {
        headers: { Authorization: "Bearer " + getToken() },
      });
    } catch (error) {
      throw new Error(NETWORK_MESSAGE);
    }
    if (!response.ok) {
      let data = {};
      try {
        data = await response.json();
      } catch (error) {
        data = {};
      }
      throw new Error(data.message || "Document not found");
    }
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    if (newTab) {
      newTab.location.href = blobUrl;
    } else {
      window.location.href = blobUrl;
    }
  } catch (error) {
    if (newTab) {
      newTab.close();
    }
    throw error;
  }
}

// ---------- Notifications ----------
export function getNotifications() {
  return request("/api/notifications");
}

export function markNotificationRead(id) {
  return request("/api/notifications/" + id + "/read", { method: "PUT" });
}

// ---------- Verifier ----------
export function getPendingDocuments() {
  return request("/api/verifier/pending");
}

export function decideDocument(id, decision, remarks) {
  return request("/api/verifier/documents/" + id, {
    method: "PUT",
    body: { decision: decision, remarks: remarks },
  });
}

// ---------- Admin ----------
export function getStats() {
  return request("/api/admin/stats");
}

export function getAdminDocuments(filters) {
  const params = new URLSearchParams();
  if (filters.date_from) params.append("date_from", filters.date_from);
  if (filters.date_to) params.append("date_to", filters.date_to);
  if (filters.course) params.append("course", filters.course);
  if (filters.status) params.append("status", filters.status);
  return request("/api/admin/documents?" + params.toString());
}

export function addVerifier(form) {
  return request("/api/admin/verifier", { method: "POST", body: form });
}

// ---------- Small helpers ----------
export function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "-";
  return date.toLocaleString();
}

export function formatSize(bytes) {
  if (bytes < 1024 * 1024) {
    return Math.max(1, Math.round(bytes / 1024)) + " KB";
  }
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

// Check a chosen file in the browser. Returns an error text, or "" if fine.
// (The server checks everything again.)
export function checkFileInBrowser(file) {
  if (!file) {
    return "Please choose a file.";
  }
  const name = file.name.toLowerCase();
  const isPdfOrJpg = name.endsWith(".pdf") || name.endsWith(".jpg") || name.endsWith(".jpeg");
  if (!isPdfOrJpg) {
    return "Only PDF and JPG files are allowed.";
  }
  if (file.size === 0) {
    return "The file is empty.";
  }
  if (file.size > MAX_FILE_SIZE) {
    return "File is too big. Maximum size is 5 MB.";
  }
  return "";
}
