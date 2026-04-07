import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "../api/axios";
import Navbar from "../components/Navbar";
import { formatProjectDate, toDateInputValue } from "../utils/projectDates";

function FacultyDashboard() {
  const navigate = useNavigate();
  const [facultyName, setFacultyName] = useState("");
  const [projects, setProjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [enrollmentRequests, setEnrollmentRequests] = useState([]);
  const [weekByProject, setWeekByProject] = useState({});
  const [markByProject, setMarkByProject] = useState({});
  const [commentByProject, setCommentByProject] = useState({});
  const [reviewingByProject, setReviewingByProject] = useState({});
  const [blockingByStudent, setBlockingByStudent] = useState({});
  const [deletingByStudent, setDeletingByStudent] = useState({});
  const [requestActionByFaculty, setRequestActionByFaculty] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    setFacultyName(localStorage.getItem("name") || "");
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setIsLoading(true);
      setLoadError("");
      const [projectsRes, studentsRes, requestRes] = await Promise.all([
        axios.get("/faculty/projects"),
        axios.get("/faculty/students"),
        axios.get("/faculty/enrollment-requests"),
      ]);
      setProjects(projectsRes.data || []);
      setStudents(studentsRes.data || []);
      setEnrollmentRequests(requestRes.data || []);
    } catch (err) {
      console.error("Failed to load faculty projects:", err);
      setLoadError("Unable to load assigned projects.");
    } finally {
      setIsLoading(false);
    }
  };

  const review = async (id, status) => {
    try {
      if (status === "REJECTED" && !commentByProject[id]) {
        alert("Please add a review comment for rejection");
        return;
      }
      const week = Number(weekByProject[id]);
      const mark = Number(markByProject[id]);
      if (!Number.isInteger(week) || week < 1) {
        alert("Week should be a positive whole number");
        return;
      }
      if (Number.isNaN(mark) || mark < 0 || mark > 10) {
        alert("Mark should be between 0 and 10");
        return;
      }
      setReviewingByProject((prev) => ({ ...prev, [id]: true }));
      await axios.post("/faculty/review", {
        projectId: id,
        status,
        week,
        mark,
        comment: commentByProject[id] || "",
      });
      alert("Review updated");
      await loadProjects();
      setWeekByProject((prev) => ({ ...prev, [id]: "" }));
      setMarkByProject((prev) => ({ ...prev, [id]: "" }));
      setCommentByProject((prev) => ({ ...prev, [id]: "" }));
    } catch (err) {
      console.error("Review update failed:", err);
      alert("Review update failed");
    } finally {
      setReviewingByProject((prev) => ({ ...prev, [id]: false }));
    }
  };

  const toggleStudentBlock = async (student) => {
    try {
      setBlockingByStudent((prev) => ({ ...prev, [student._id]: true }));
      const endpoint = student.isSubmissionBlocked
        ? `/faculty/students/${student._id}/unblock`
        : `/faculty/students/${student._id}/block`;
      await axios.patch(endpoint);
      await loadProjects();
    } catch (err) {
      console.error("Student block/unblock failed:", err);
      alert(err?.response?.data?.message || "Action failed");
    } finally {
      setBlockingByStudent((prev) => ({ ...prev, [student._id]: false }));
    }
  };

  const deleteStudent = async (student) => {
    const confirmed = window.confirm(
      `Delete student ${student.name} and all related details?`
    );
    if (!confirmed) return;

    try {
      setDeletingByStudent((prev) => ({ ...prev, [student._id]: true }));
      await axios.delete(`/faculty/students/${student._id}`);
      await loadProjects();
    } catch (err) {
      console.error("Student delete failed:", err);
      alert(err?.response?.data?.message || "Delete failed");
    } finally {
      setDeletingByStudent((prev) => ({ ...prev, [student._id]: false }));
    }
  };

  const handleEnrollmentRequest = async (requestId, action) => {
    try {
      setRequestActionByFaculty((prev) => ({ ...prev, [requestId]: action }));
      await axios.patch(`/faculty/enrollment-requests/${requestId}/${action}`);
      await loadProjects();
    } catch (err) {
      console.error(`Faculty enrollment request ${action} failed:`, err);
      alert(err?.response?.data?.message || "Action failed");
    } finally {
      setRequestActionByFaculty((prev) => ({ ...prev, [requestId]: "" }));
    }
  };

  return (
    <>
      <Navbar />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="container mx-auto px-4 py-8 md:py-12 flex justify-center"
      >
        <div className="glass-panel w-full max-w-6xl rounded-3xl p-6 md:p-10">
          <div className="text-center mb-8 md:mb-10">
            <p className="dashboard-kicker">Faculty Workspace</p>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-2">
              {facultyName || "Faculty"}
            </h2>
            <p className="dashboard-subtext">
              Review submitted projects and update weekly progress marks.
            </p>
          </div>

          <div className="mb-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              className="viewer-btn"
              onClick={() => navigate("/faculty/performance")}
            >
              View Performance Charts
            </button>
            <button
              type="button"
              className="viewer-btn secondary"
              onClick={() => navigate(-1)}
            >
              Back
            </button>
          </div>

          {loadError && <p className="dash-alert mb-4">{loadError}</p>}

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-10 w-10 rounded-full border-4 border-cyan-300/60 border-t-transparent animate-spin" />
            </div>
          ) : (
            <div className="space-y-5">
              <div className="dashboard-panel">
                <div className="dashboard-panel-head">
                  <h3 className="dashboard-panel-title">Student Enrollment Requests</h3>
                  <p className="dashboard-panel-meta">
                    Approve or reject new Google student requests that selected you as their faculty.
                  </p>
                </div>

                {enrollmentRequests.length === 0 ? (
                  <p className="dash-status">No pending enrollment requests for you.</p>
                ) : (
                  <div className="space-y-4">
                    {enrollmentRequests.map((request) => (
                      <div key={request._id} className="dashboard-item-card">
                        <div className="space-y-1">
                          <p>
                            <b>Name:</b> {request.name}
                          </p>
                          <p>
                            <b>Email:</b> {request.email}
                          </p>
                          <p>
                            <b>Admin Status:</b> {request.adminStatus}
                          </p>
                          <p>
                            <b>Submitted:</b> {new Date(request.createdAt).toLocaleString()}
                          </p>
                        </div>

                        <div className="admin-row">
                          <button
                            className="viewer-btn"
                            onClick={() => handleEnrollmentRequest(request._id, "approve")}
                            disabled={Boolean(requestActionByFaculty[request._id])}
                          >
                            {requestActionByFaculty[request._id] === "approve"
                              ? "Approving..."
                              : "Approve"}
                          </button>
                          <button
                            className="viewer-btn secondary"
                            onClick={() => handleEnrollmentRequest(request._id, "reject")}
                            disabled={Boolean(requestActionByFaculty[request._id])}
                          >
                            {requestActionByFaculty[request._id] === "reject"
                              ? "Rejecting..."
                              : "Reject"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {projects.length === 0 ? (
                <div className="dashboard-panel text-center">
                  <p className="dash-status">
                    No projects pending review. New submissions will appear here.
                  </p>
                </div>
              ) : (
                projects.map((p) => (
                  <div key={p._id} className="dashboard-panel">
                    <div className="dashboard-panel-head">
                      <h3 className="dashboard-panel-title">{p.title || "Untitled Project"}</h3>
                      <p className="dashboard-panel-meta">
                        Student: {p.student?.name || "Unknown"} | Status: {p.status}
                      </p>
                      <p className="dashboard-panel-meta">
                        Due Date: {formatProjectDate(p.dueDate)}
                      </p>
                    </div>

                    {p.file ? (
                      <Link
                        className="uploaded-link faculty-file"
                        to={`/faculty-file/${encodeURIComponent(p.file)}${
                          p.dueDate
                            ? `?dueDate=${encodeURIComponent(toDateInputValue(p.dueDate))}`
                            : ""
                        }`}
                      >
                        Uploaded File: <b>{p.file}</b>
                      </Link>
                    ) : (
                      <p className="dashboard-panel-meta">Uploaded File: Not uploaded</p>
                    )}

                    <div className="grid md:grid-cols-2 gap-3 mt-4">
                      <input
                        className="dash-input"
                        placeholder="Week No"
                        type="number"
                        min="1"
                        value={weekByProject[p._id] || ""}
                        onChange={(e) =>
                          setWeekByProject((prev) => ({
                            ...prev,
                            [p._id]: e.target.value,
                          }))
                        }
                      />
                      <input
                        className="dash-input"
                        placeholder="Mark (0 to 10)"
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        value={markByProject[p._id] || ""}
                        onChange={(e) =>
                          setMarkByProject((prev) => ({
                            ...prev,
                            [p._id]: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <textarea
                      className="dash-textarea faculty-comment mt-3"
                      placeholder="Review comment (required for rejection)"
                      value={commentByProject[p._id] || ""}
                      onChange={(e) =>
                        setCommentByProject((prev) => ({
                          ...prev,
                          [p._id]: e.target.value,
                        }))
                      }
                    />

                    <div className="dashboard-inline-actions mt-4">
                      <button
                        className="viewer-btn"
                        onClick={() => review(p._id, "APPROVED")}
                        disabled={reviewingByProject[p._id]}
                      >
                        Approve
                      </button>
                      <button
                        className="viewer-btn secondary"
                        onClick={() => review(p._id, "REJECTED")}
                        disabled={reviewingByProject[p._id]}
                      >
                        Reject
                      </button>
                    </div>

                    {reviewingByProject[p._id] && (
                      <p className="dash-status mt-2">Updating review...</p>
                    )}
                  </div>
                ))
              )}

              <div className="dashboard-panel">
                <div className="dashboard-panel-head">
                  <h3 className="dashboard-panel-title">Student Access Control</h3>
                  <p className="dashboard-panel-meta">
                    Temporarily block/unblock assigned students or delete student details.
                  </p>
                </div>

                {students.length === 0 ? (
                  <p className="dash-status">No assigned student records found.</p>
                ) : (
                  <div className="space-y-4">
                    {students.map((s) => (
                      <div key={s._id} className="dashboard-item-card">
                        <div className="space-y-1">
                          <p>
                            <b>Name:</b> {s.name}
                          </p>
                          <p>
                            <b>Email:</b> {s.email}
                          </p>
                          <p>
                            <b>Assigned Faculty:</b>{" "}
                            {s.assignedFaculty?.name || "Not Assigned"}
                          </p>
                          <p>
                            <b>Submission Access:</b>{" "}
                            {s.isSubmissionBlocked ? "Blocked" : "Active"}
                          </p>
                        </div>

                        <div className="admin-row">
                          <button
                            className={s.isSubmissionBlocked ? "viewer-btn secondary" : "viewer-btn"}
                            onClick={() => toggleStudentBlock(s)}
                            disabled={blockingByStudent[s._id] || deletingByStudent[s._id]}
                          >
                            {blockingByStudent[s._id]
                              ? "Updating..."
                              : s.isSubmissionBlocked
                              ? "Unblock Student"
                              : "Block Student"}
                          </button>

                          <button
                            className="viewer-btn danger-btn"
                            onClick={() => deleteStudent(s)}
                            disabled={deletingByStudent[s._id] || blockingByStudent[s._id]}
                          >
                            {deletingByStudent[s._id] ? "Deleting..." : "Delete Student"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}

export default FacultyDashboard;
