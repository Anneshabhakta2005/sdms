// Blocks a page if the user is not logged in, or has the wrong role.
// Use:  <ProtectedRoute roles={["student"]}> ...page... </ProtectedRoute>

import { Navigate } from "react-router-dom";
import { getToken, getUser, homePathFor } from "../api";

function ProtectedRoute({ roles, children }) {
  const token = getToken();
  const user = getUser();

  // Not logged in -> go to login page
  if (!token || !user) {
    return <Navigate to="/login" />;
  }

  // Logged in but this role may not see this page -> go to his own home page
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homePathFor(user.role)} />;
  }

  return children;
}

export default ProtectedRoute;
