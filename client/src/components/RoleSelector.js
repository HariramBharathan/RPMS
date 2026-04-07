import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

function RoleSelector() {
  const navigate = useNavigate();
  const name = localStorage.getItem("name") || "User";
  let roles = [];
  try {
    roles = JSON.parse(localStorage.getItem("roles") || "[]");
  } catch {
    roles = [];
  }
  const token = localStorage.getItem("token");
  const primaryRole = roles[0];

  useEffect(() => {
    if (!token) {
      navigate("/");
      return;
    }
    if (roles.length === 1) {
      navigate(`/${primaryRole.toLowerCase()}`);
    }
  }, [navigate, token, roles.length, primaryRole]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="auth-section"
    >
      <div className="glass-panel auth-card role-card">
        <h2 className="auth-title">Choose Dashboard</h2>
        <p className="auth-note">Signed in as <b>{name}</b></p>

        {roles.length === 0 ? (
          <div className="auth-actions">
            <p className="auth-note">No roles found for this account.</p>
            <button className="auth-submit" onClick={() => navigate("/")}>
              Back to Login
            </button>
          </div>
        ) : (
          <div className="auth-actions">
            {roles.map((role) => (
              <button
                key={role}
                className="auth-submit"
                onClick={() => navigate(`/${role.toLowerCase()}`)}
              >
                Continue as {role}
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.section>
  );
}

export default RoleSelector;
