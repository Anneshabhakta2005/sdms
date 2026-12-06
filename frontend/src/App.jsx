// App.jsx - lists all the pages of the website and who may open them.
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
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

export default function App() {
  return (
    <HashRouter>
      <Navbar />
      <Routes>
        {/* pages for everyone */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* student pages */}
        <Route path="/student" element={<ProtectedRoute roles={["student"]}><StudentDashboard /></ProtectedRoute>} />
        <Route path="/upload" element={<ProtectedRoute roles={["student"]}><UploadDocument /></ProtectedRoute>} />
        <Route path="/documents" element={<ProtectedRoute roles={["student"]}><MyDocuments /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute roles={["student"]}><Notifications /></ProtectedRoute>} />

        {/* verifier and admin pages */}
        <Route path="/verifier" element={<ProtectedRoute roles={["verifier", "admin"]}><VerifierDashboard /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute roles={["admin"]}><Reports /></ProtectedRoute>} />

        {/* any logged in user */}
        <Route path="/change-password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
