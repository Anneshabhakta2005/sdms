// All pages (routes) of the website.

import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import StudentDashboard from "./pages/StudentDashboard";
import UploadDocument from "./pages/UploadDocument";
import MyDocuments from "./pages/MyDocuments";
import Notifications from "./pages/Notifications";
import ChangePassword from "./pages/ChangePassword";
import VerifierDashboard from "./pages/VerifierDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Reports from "./pages/Reports";

function App() {
  return (
    <div>
      <Navbar />
      <div className="container">
        <Routes>
          {/* Pages for everyone */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Student pages */}
          <Route path="/student" element={<ProtectedRoute roles={["student"]}><StudentDashboard /></ProtectedRoute>} />
          <Route path="/student/upload" element={<ProtectedRoute roles={["student"]}><UploadDocument /></ProtectedRoute>} />
          <Route path="/student/documents" element={<ProtectedRoute roles={["student"]}><MyDocuments /></ProtectedRoute>} />
          <Route path="/student/notifications" element={<ProtectedRoute roles={["student"]}><Notifications /></ProtectedRoute>} />

          {/* Any logged-in user */}
          <Route path="/change-password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />

          {/* Verifier page */}
          <Route path="/verifier" element={<ProtectedRoute roles={["verifier"]}><VerifierDashboard /></ProtectedRoute>} />

          {/* Admin pages */}
          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute roles={["admin"]}><Reports /></ProtectedRoute>} />

          {/* Any other address goes to Home */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
