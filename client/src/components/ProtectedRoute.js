import { Navigate } from "react-router-dom";

function ProtectedRoute({ role, children }) {
  const token = localStorage.getItem("token");
  let roles = [];
  try {
    roles = JSON.parse(localStorage.getItem("roles") || "[]");
  } catch {
    roles = [];
  }

  const defaultRoute = roles.length > 1
    ? "/select-role"
    : roles.includes("ADMIN")
      ? "/admin"
      : roles.includes("FACULTY")
        ? "/faculty"
        : roles.includes("STUDENT")
          ? "/student"
          : "/";

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (role && !roles.includes(role)) {
    return <Navigate to={defaultRoute} replace />;
  }

  return children;
}

export default ProtectedRoute;
