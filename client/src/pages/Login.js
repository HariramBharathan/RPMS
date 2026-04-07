import { useCallback, useEffect, useRef, useState } from "react";
import axios from "../api/axios";
import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const justRegistered = location.state?.justRegistered;
  const googleButtonRef = useRef(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [facultyList, setFacultyList] = useState([]);
  const [isLoadingFacultyList, setIsLoadingFacultyList] = useState(false);
  const [pendingGoogleSetup, setPendingGoogleSetup] = useState(null);
  const [selectedFacultyId, setSelectedFacultyId] = useState("");
  const [isSubmittingGoogleSetup, setIsSubmittingGoogleSetup] = useState(false);
  const [authStatusMessage, setAuthStatusMessage] = useState("");
  const [googleConfig, setGoogleConfig] = useState({
    enabled: false,
    clientId: "",
    hostedDomain: "bitsathy.ac.in",
  });
  const [googleStatus, setGoogleStatus] = useState("loading");

  const storeAuthAndRedirect = useCallback(
    (data) => {
      const roles = Array.isArray(data?.roles) ? data.roles : [];
      localStorage.setItem("token", data?.token || "");
      localStorage.setItem("roles", JSON.stringify(roles));
      localStorage.setItem("name", data?.name || "");

      if (roles.length > 1) navigate("/select-role");
      else if (roles.includes("ADMIN")) navigate("/admin");
      else if (roles.includes("FACULTY")) navigate("/faculty");
      else navigate("/student");
    },
    [navigate]
  );

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      setAuthStatusMessage("");
      const res = await axios.post("/auth/login", {
        email,
        password,
      });

      storeAuthAndRedirect(res.data);
    } catch (err) {
      console.error("Login failed:", {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
      });
      alert("Invalid email or password");
    }
  };

  const loadFacultyOptions = useCallback(async () => {
    if (facultyList.length > 0) return;

    try {
      setIsLoadingFacultyList(true);
      const res = await axios.get("/auth/faculty");
      setFacultyList(res.data || []);
    } catch (err) {
      console.error("Failed to load faculty list for Google onboarding:", err);
      alert("Unable to load faculty list");
    } finally {
      setIsLoadingFacultyList(false);
    }
  }, [facultyList.length]);

  const handleGoogleCredential = useCallback(
    async (response) => {
      try {
        if (!response?.credential) {
          alert("Google login failed");
          return;
        }

        setAuthStatusMessage("");
        const res = await axios.post("/auth/google-login", {
          credential: response.credential,
        });
        setPendingGoogleSetup(null);
        setSelectedFacultyId("");
        storeAuthAndRedirect(res.data);
      } catch (err) {
        const responseData = err?.response?.data;
        if (responseData?.needsFacultySelection || responseData?.needsApprovalRequest) {
          setPendingGoogleSetup({
            credential: response.credential,
            name: responseData?.profile?.name || "",
            email: responseData?.profile?.email || "",
            role: responseData?.profile?.role || "STUDENT",
          });
          setSelectedFacultyId("");
          setAuthStatusMessage(responseData?.message || "");
          if (responseData?.needsFacultySelection) {
            await loadFacultyOptions();
          }
          return;
        }

        if (responseData?.pendingApproval) {
          setPendingGoogleSetup(null);
          setSelectedFacultyId("");
          setAuthStatusMessage(responseData?.message || "Enrollment request is pending approval.");
          return;
        }

        console.error("Google login failed:", {
          status: err?.response?.status,
          data: responseData,
          message: err?.message,
        });
        alert(responseData?.message || "Google login failed");
      }
    },
    [loadFacultyOptions, storeAuthAndRedirect]
  );

  const handleGoogleRegistration = async () => {
    if (!pendingGoogleSetup?.credential) {
      alert("Google sign in data missing. Please try again.");
      return;
    }

    if (pendingGoogleSetup?.role === "STUDENT" && !selectedFacultyId) {
      alert("Please select a faculty");
      return;
    }

    try {
      setIsSubmittingGoogleSetup(true);
      const res = await axios.post("/auth/google-enrollment-request", {
        credential: pendingGoogleSetup.credential,
        facultyId:
          pendingGoogleSetup?.role === "STUDENT" ? selectedFacultyId : undefined,
      });
      setPendingGoogleSetup(null);
      setSelectedFacultyId("");
      setAuthStatusMessage(
        res.data?.message ||
          "Enrollment request submitted. You can sign in after admin and faculty approval."
      );
    } catch (err) {
      console.error("Google registration failed:", {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
      });
      alert(err?.response?.data?.message || "Google sign in setup failed");
    } finally {
      setIsSubmittingGoogleSetup(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    axios
      .get("/auth/google-config")
      .then((res) => {
        if (!isMounted) return;
        const enabled = Boolean(res.data?.enabled && res.data?.clientId);
        setGoogleConfig({
          enabled,
          clientId: enabled ? res.data.clientId : "",
          hostedDomain: res.data?.hostedDomain || "bitsathy.ac.in",
        });
        setGoogleStatus(enabled ? "ready" : "disabled");
      })
      .catch((err) => {
        console.error("Failed to load Google auth config:", err);
        if (isMounted) setGoogleStatus("disabled");
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!googleConfig.enabled || !googleConfig.clientId) return undefined;

    const renderGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleButtonRef.current) return;

      window.google.accounts.id.initialize({
        client_id: googleConfig.clientId,
        callback: handleGoogleCredential,
        ux_mode: "popup",
        hd: googleConfig.hostedDomain,
      });

      googleButtonRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        width: 320,
      });
    };

    const scriptId = "google-identity-service";
    const existingScript = document.getElementById(scriptId);

    if (existingScript) {
      if (window.google?.accounts?.id) {
        renderGoogleButton();
      } else {
        existingScript.addEventListener("load", renderGoogleButton);
      }

      return () => {
        existingScript.removeEventListener("load", renderGoogleButton);
      };
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = renderGoogleButton;
    document.body.appendChild(script);

    return () => {
      script.onload = null;
    };
  }, [googleConfig, handleGoogleCredential]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="auth-section"
    >
      <div className="glass-panel auth-card">
        <form onSubmit={handleLogin}>
          <h2 className="auth-title">Welcome Back</h2>
          <p className="auth-note">Sign in to continue to your project workspace.</p>

          {justRegistered && (
            <p className="auth-note auth-note-success">
              Registration successful. Please log in.
            </p>
          )}

          {authStatusMessage && (
            <p className="auth-note auth-note-success">
              {authStatusMessage}
            </p>
          )}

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

          <button type="submit" className="auth-submit">
            Sign In
          </button>

          <div className="auth-separator">
            <span>OR</span>
          </div>

          <div className="auth-google">
            {googleStatus === "loading" ? (
              <p className="auth-note">Loading Google sign in...</p>
            ) : googleConfig.enabled ? (
              <div ref={googleButtonRef} />
            ) : (
              <p className="auth-note">Google sign in unavailable. Set `GOOGLE_CLIENT_ID` on the server.</p>
            )}
          </div>

          {pendingGoogleSetup && (
            <div className="dashboard-panel auth-onboarding">
              <p className="dashboard-kicker">New Google Account</p>
              <h3 className="dashboard-panel-title">
                {pendingGoogleSetup.role === "STUDENT"
                  ? "Choose Your Faculty"
                  : "Faculty Access Request"}
              </h3>
              <p className="dashboard-panel-meta auth-onboarding-copy">
                {pendingGoogleSetup.role === "STUDENT"
                  ? "This Google student email is not active yet. Select your faculty to send an approval request to admin and that faculty."
                  : "This Google faculty email is not active yet. Send an approval request to admin to enable Google sign in."}
              </p>

              <div className="auth-onboarding-meta">
                <p><b>Name:</b> {pendingGoogleSetup.name}</p>
                <p><b>Email:</b> {pendingGoogleSetup.email}</p>
              </div>

              {pendingGoogleSetup.role === "STUDENT" && (
                <div className="auth-field">
                  <label htmlFor="googleFacultyId">Faculty</label>
                  <select
                    id="googleFacultyId"
                    value={selectedFacultyId}
                    onChange={(e) => setSelectedFacultyId(e.target.value)}
                    className="auth-input"
                    disabled={isLoadingFacultyList || isSubmittingGoogleSetup}
                  >
                    <option value="">
                      {isLoadingFacultyList ? "Loading faculty..." : "Select Faculty"}
                    </option>
                    {facultyList.map((faculty) => (
                      <option key={faculty._id} value={faculty._id}>
                        {faculty.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="auth-actions">
                <button
                  type="button"
                  className="auth-submit"
                  onClick={handleGoogleRegistration}
                  disabled={isSubmittingGoogleSetup || isLoadingFacultyList}
                >
                  {isSubmittingGoogleSetup ? "Submitting Request..." : "Send Approval Request"}
                </button>
                <button
                  type="button"
                  className="viewer-btn secondary"
                  onClick={() => {
                    setPendingGoogleSetup(null);
                    setSelectedFacultyId("");
                  }}
                  disabled={isSubmittingGoogleSetup}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <p className="auth-footer">
            Don&apos;t have an account?{" "}
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => navigate("/register")}
            >
              Register
            </button>
          </p>
        </form>
      </div>
    </motion.section>
  );
}

export default Login;
