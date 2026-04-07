import { useLocation, useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const name = localStorage.getItem("name") || "User";
  let roles = [];
  try {
    roles = JSON.parse(localStorage.getItem("roles") || "[]");
  } catch {
    roles = [];
  }

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <nav className="top-nav">
      <div className="top-nav-brand" onClick={() => navigate("/")}>
        <span className="top-nav-logo">RPMS</span>
      </div>

      <div className="top-nav-actions">
        <span className="top-nav-user">{name}</span>

        {roles.includes("STUDENT") && (
          <button
            className={`top-nav-link ${isActive("/student") ? "active" : ""}`}
            onClick={() => navigate("/student")}
          >
            Student
          </button>
        )}

        {roles.includes("FACULTY") && (
          <button
            className={`top-nav-link ${isActive("/faculty") ? "active" : ""}`}
            onClick={() => navigate("/faculty")}
          >
            Faculty
          </button>
        )}

        {roles.includes("ADMIN") && (
          <button
            className={`top-nav-link ${isActive("/admin") ? "active" : ""}`}
            onClick={() => navigate("/admin")}
          >
            Admin
          </button>
        )}

        <button className="top-nav-logout" onClick={logout}>
          Logout
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
