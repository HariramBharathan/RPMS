import { useEffect, useState } from "react";
import axios from "../api/axios";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roles, setRoles] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [facultyId, setFacultyId] = useState("");

  useEffect(() => {
    axios
      .get("/auth/faculty")
      .then((res) => setFacultyList(res.data || []))
      .catch((err) => {
        console.error("Failed to load faculty list:", err);
      });
  }, []);

  const toggleRole = (role) => {
    setRoles((prev) => {
      if (prev.includes(role)) return [];
      return [role];
    });
    if (role === "FACULTY") {
      setFacultyId("");
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    try {
      const res = await axios.post("/auth/register", {
        name,
        email,
        password,
        roles,
        facultyId,
      });

      alert(res.data.message);
      navigate("/", { state: { justRegistered: true } });
    } catch (err) {
      console.error(err.response?.data);
      alert(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="auth-section"
    >
      <div className="glass-panel auth-card">
        <form onSubmit={handleRegister}>
          <h2 className="auth-title">Create Account</h2>
          <p className="auth-note">Join the portal to submit and track your project reviews.</p>

          <div className="auth-field">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="auth-input"
              placeholder="Name"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="auth-input"
              placeholder="Email"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="auth-input"
              placeholder="Password"
            />
          </div>

          <div className="auth-field">
            <label>Role</label>
            <div className="auth-checkbox-row">
              <label>
                <input
                  type="checkbox"
                  onChange={() => toggleRole("STUDENT")}
                  checked={roles.includes("STUDENT")}
                />{" "}
                Student
              </label>
              <label>
                <input
                  type="checkbox"
                  onChange={() => toggleRole("FACULTY")}
                  checked={roles.includes("FACULTY")}
                />{" "}
                Faculty
              </label>
            </div>
          </div>

          {roles.includes("STUDENT") && (
            <div className="auth-field">
              <label htmlFor="facultyId">Faculty</label>
              <select
                id="facultyId"
                required
                value={facultyId}
                onChange={(e) => setFacultyId(e.target.value)}
                className="auth-input"
              >
                <option value="">Select Faculty</option>
                {facultyList.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button type="submit" className="auth-submit">
            Create Account
          </button>

          <p className="auth-footer">
            Already have an account?{" "}
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => navigate("/")}
            >
              Login
            </button>
          </p>
        </form>
      </div>
    </motion.section>
  );
}

export default Register;
