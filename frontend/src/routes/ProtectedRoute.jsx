
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ allowedRoles = [] }) {
  const { user, accessToken, loading } = useAuth();

  // Wait until session restoration is complete
  if (loading) {
    return <div>Loading...</div>;
  }

  // No authenticated user: redirect to login.
  if (!user || !accessToken) {
    return <Navigate to="/login" replace />;
  }

  // User is logged in, but does not have permission for this route.
  if (
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user.role?.toUpperCase())
  ) {
    const role = user.role?.toUpperCase();

    if (role === "STUDENT") {
      return <Navigate to="/student/dashboard" replace />;
    }

    if (role === "INSTRUCTOR") {
      return <Navigate to="/instructor/dashboard" replace />;
    }

    if (role === "ADMIN") {
      return <Navigate to="/admin/dashboard" replace />;
    }

    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
