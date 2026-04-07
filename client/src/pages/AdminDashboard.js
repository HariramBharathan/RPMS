import { useEffect, useState } from "react";
import axios from "../api/axios";
import Navbar from "../components/Navbar";
import { formatProjectDate, toDateInputValue } from "../utils/projectDates";

function AdminDashboard() {
  const [adminName, setAdminName] = useState("");
  const [stats, setStats] = useState({});
  const [projects, setProjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [enrollmentRequests, setEnrollmentRequests] = useState([]);
  const [selectedFaculty, setSelectedFaculty] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [assigningByProject, setAssigningByProject] = useState({});
  const [exportingType, setExportingType] = useState("");
  const [blockingByStudent, setBlockingByStudent] = useState({});
  const [deletingByStudent, setDeletingByStudent] = useState({});
  const [deletingByFaculty, setDeletingByFaculty] = useState({});
  const [requestActionByAdmin, setRequestActionByAdmin] = useState({});
  const [dueDateByProject, setDueDateByProject] = useState({});

  useEffect(() => {
    setAdminName(localStorage.getItem("name") || "");
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setLoadError("");
      const [statRes, projRes, facultyRes, studentsRes, requestRes] = await Promise.all([
        axios.get("/admin/dashboard"),
        axios.get("/reports/all"),
        axios.get("/admin/faculty"),
        axios.get("/admin/students"),
        axios.get("/admin/enrollment-requests"),
      ]);
      const projectRows = projRes.data || [];
      setStats(statRes.data);
      setProjects(projectRows);
      setFacultyList(facultyRes.data);
      setStudents(studentsRes.data || []);
      setEnrollmentRequests(requestRes.data || []);
      setSelectedFaculty(
        Object.fromEntries(
          projectRows.map((project) => [project._id, project.faculty?._id || ""])
        )
      );
      setDueDateByProject(
        Object.fromEntries(
          projectRows.map((project) => [project._id, toDateInputValue(project.dueDate)])
        )
      );
    } catch (err) {
      console.error("Failed to load admin dashboard data:", err);
      setLoadError("Unable to load admin dashboard.");
    } finally {
      setIsLoading(false);
    }
  };

  const assignFaculty = async (projectId) => {
    if (!selectedFaculty[projectId]) {
      alert("Select faculty first");
      return;
    }

    try {
      setAssigningByProject((prev) => ({ ...prev, [projectId]: true }));
      await axios.post("/admin/assign", {
        projectId,
        facultyId: selectedFaculty[projectId],
        dueDate: dueDateByProject[projectId] ?? "",
      });

      alert("Faculty assigned");
      await loadData();
    } catch (err) {
      console.error("Faculty assignment failed:", err);
      alert("Failed to assign faculty");
    } finally {
      setAssigningByProject((prev) => ({ ...prev, [projectId]: false }));
    }
  };

  const exportReport = async (type) => {
    try {
      setExportingType(type);
      const res = await axios.get(`/reports/${type}`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = type === "pdf" ? "projects.pdf" : "projects.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed:", err);
      alert("Export failed");
    } finally {
      setExportingType("");
    }
  };

  const toggleStudentBlock = async (student) => {
    try {
      setBlockingByStudent((prev) => ({ ...prev, [student._id]: true }));
      const endpoint = student.isSubmissionBlocked
        ? `/admin/students/${student._id}/unblock`
        : `/admin/students/${student._id}/block`;
      await axios.patch(endpoint);
      await loadData();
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
      await axios.delete(`/admin/students/${student._id}`);
      await loadData();
    } catch (err) {
      console.error("Student delete failed:", err);
      alert(err?.response?.data?.message || "Delete failed");
    } finally {
      setDeletingByStudent((prev) => ({ ...prev, [student._id]: false }));
    }
  };

  const getFacultyStudentCount = (facultyId) =>
    students.filter((student) => student.assignedFaculty?._id === facultyId).length;

  const getFacultyProjectCount = (facultyId) =>
    projects.filter((project) => project.faculty?._id === facultyId).length;

  const deleteFaculty = async (faculty) => {
    const confirmed = window.confirm(
      `Delete faculty ${faculty.name}? Assigned students will be unassigned and active reviews will be moved back for reassignment.`
    );
    if (!confirmed) return;

    try {
      setDeletingByFaculty((prev) => ({ ...prev, [faculty._id]: true }));
      await axios.delete(`/admin/faculty/${faculty._id}`);
      setSelectedFaculty((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((projectId) => {
          if (next[projectId] === faculty._id) {
            delete next[projectId];
          }
        });
        return next;
      });
      await loadData();
    } catch (err) {
      console.error("Faculty delete failed:", err);
      alert(err?.response?.data?.message || "Delete failed");
    } finally {
      setDeletingByFaculty((prev) => ({ ...prev, [faculty._id]: false }));
    }
  };

  const handleEnrollmentRequest = async (requestId, action) => {
    try {
      setRequestActionByAdmin((prev) => ({ ...prev, [requestId]: action }));
      await axios.patch(`/admin/enrollment-requests/${requestId}/${action}`);
      await loadData();
    } catch (err) {
      console.error(`Enrollment request ${action} failed:`, err);
      alert(err?.response?.data?.message || "Action failed");
    } finally {
      setRequestActionByAdmin((prev) => ({ ...prev, [requestId]: "" }));
    }
  };

  return (
    <>
      <Navbar />
      <div className="container mx-auto px-4 py-8 md:py-12 flex justify-center admin-static-wrapper">
        <div className="glass-panel w-full max-w-6xl rounded-3xl p-6 md:p-10 admin-static">
          <div className="admin-static-head">
            <div className="text-center mb-6 md:mb-8">
              <p className="dashboard-kicker">Admin Control</p>
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-2">
                {adminName || "Admin"}
              </h2>
              <p className="dashboard-subtext">
                Manage project flow, assign faculty, control access, and maintain faculty records.
              </p>
            </div>

            <div className="dashboard-stat-grid admin-stat-grid">
              <div className="dashboard-stat-card">
                <p className="dashboard-stat-label">Total Projects</p>
                <p className="dashboard-stat-value">{stats.totalProjects || 0}</p>
              </div>
              <div className="dashboard-stat-card">
                <p className="dashboard-stat-label">Approved</p>
                <p className="dashboard-stat-value">{stats.approved || 0}</p>
              </div>
              <div className="dashboard-stat-card">
                <p className="dashboard-stat-label">Rejected</p>
                <p className="dashboard-stat-value">{stats.rejected || 0}</p>
              </div>
              <div className="dashboard-stat-card">
                <p className="dashboard-stat-label">Under Review</p>
                <p className="dashboard-stat-value">{stats.underReview || 0}</p>
              </div>
              <div className="dashboard-stat-card">
                <p className="dashboard-stat-label">Pending Access</p>
                <p className="dashboard-stat-value">{stats.pendingEnrollments || 0}</p>
              </div>
            </div>

            {loadError && <p className="dash-alert admin-alert">{loadError}</p>}
          </div>

          <div className="admin-scroll">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="h-10 w-10 rounded-full border-4 border-cyan-300/60 border-t-transparent animate-spin" />
              </div>
            ) : (
              <div className="space-y-6">
                <div className="dashboard-panel">
                  <div className="dashboard-panel-head">
                    <h3 className="dashboard-panel-title">Google Access Requests</h3>
                    <p className="dashboard-panel-meta">
                      Student requests need admin plus faculty approval. Faculty requests need admin approval only.
                    </p>
                  </div>

                  {enrollmentRequests.length === 0 ? (
                    <p className="dash-status">No pending Google access requests.</p>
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
                              <b>Role:</b> {request.role}
                            </p>
                            <p>
                              <b>Requested Faculty:</b>{" "}
                              {request.role === "STUDENT"
                                ? request.faculty?.name || "Unknown"
                                : "Not required"}
                            </p>
                            <p>
                              <b>Admin Status:</b> {request.adminStatus}
                            </p>
                            <p>
                              <b>Faculty Status:</b> {request.facultyStatus}
                            </p>
                            <p>
                              <b>Submitted:</b> {new Date(request.createdAt).toLocaleString()}
                            </p>
                          </div>

                          <div className="admin-row">
                            <button
                              className="viewer-btn"
                              onClick={() => handleEnrollmentRequest(request._id, "approve")}
                              disabled={Boolean(requestActionByAdmin[request._id])}
                            >
                              {requestActionByAdmin[request._id] === "approve"
                                ? "Approving..."
                                : "Approve"}
                            </button>
                            <button
                              className="viewer-btn secondary"
                              onClick={() => handleEnrollmentRequest(request._id, "reject")}
                              disabled={Boolean(requestActionByAdmin[request._id])}
                            >
                              {requestActionByAdmin[request._id] === "reject"
                                ? "Rejecting..."
                                : "Reject"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="dashboard-panel">
                  <div className="dashboard-panel-head">
                    <h3 className="dashboard-panel-title">Reports</h3>
                    <p className="dashboard-panel-meta">
                      Export all project records in PDF or Excel format.
                    </p>
                  </div>

                  <div className="dashboard-inline-actions">
                    <button
                      className="viewer-btn"
                      onClick={() => exportReport("pdf")}
                      disabled={exportingType !== ""}
                    >
                      {exportingType === "pdf" ? "Exporting PDF..." : "Export PDF"}
                    </button>

                    <button
                      className="viewer-btn secondary"
                      onClick={() => exportReport("excel")}
                      disabled={exportingType !== ""}
                    >
                      {exportingType === "excel" ? "Exporting Excel..." : "Export Excel"}
                    </button>
                  </div>
                </div>

                <div className="dashboard-panel">
                  <div className="dashboard-panel-head">
                    <h3 className="dashboard-panel-title">Faculty Management</h3>
                    <p className="dashboard-panel-meta">
                      Delete faculty accounts and clear their current assignments so admins can reassign work.
                    </p>
                  </div>

                  {facultyList.length === 0 ? (
                    <p className="dash-status">No faculty records found.</p>
                  ) : (
                    <div className="space-y-4">
                      {facultyList.map((faculty) => (
                        <div key={faculty._id} className="dashboard-item-card">
                          <div className="space-y-1">
                            <p>
                              <b>Name:</b> {faculty.name}
                            </p>
                            <p>
                              <b>Email:</b> {faculty.email}
                            </p>
                            <p>
                              <b>Assigned Students:</b> {getFacultyStudentCount(faculty._id)}
                            </p>
                            <p>
                              <b>Projects Linked:</b> {getFacultyProjectCount(faculty._id)}
                            </p>
                          </div>

                          <div className="admin-row">
                            <button
                              className="viewer-btn danger-btn"
                              onClick={() => deleteFaculty(faculty)}
                              disabled={deletingByFaculty[faculty._id]}
                            >
                              {deletingByFaculty[faculty._id] ? "Deleting..." : "Delete Faculty"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="dashboard-panel">
                  <div className="dashboard-panel-head">
                    <h3 className="dashboard-panel-title">Faculty Assignment</h3>
                    <p className="dashboard-panel-meta">
                      Assign or reassign a faculty member for each project.
                    </p>
                  </div>

                  {projects.length === 0 ? (
                    <p className="dash-status">No projects awaiting assignment.</p>
                  ) : (
                    <div className="space-y-4">
                      {projects.map((p) => (
                        <div key={p._id} className="dashboard-item-card">
                          <div className="space-y-1">
                            <p>
                              <b>Student:</b> {p.student?.name}
                            </p>
                            <p>
                              <b>Project:</b> {p.title || "Untitled"}
                            </p>
                            <p>
                              <b>Current Faculty:</b> {p.faculty?.name || "Not Assigned"}
                            </p>
                            <p>
                              <b>Due Date:</b> {formatProjectDate(p.dueDate)}
                            </p>
                          </div>

                          <div className="admin-row">
                            <select
                              className="admin-select"
                              value={selectedFaculty[p._id] || ""}
                              onChange={(e) =>
                                setSelectedFaculty({
                                  ...selectedFaculty,
                                  [p._id]: e.target.value,
                                })
                              }
                            >
                              <option value="">Select Faculty</option>
                              {facultyList.map((f) => (
                                <option key={f._id} value={f._id}>
                                  {f.name}
                                </option>
                              ))}
                            </select>
                            <input
                              className="admin-select"
                              type="date"
                              value={dueDateByProject[p._id] || ""}
                              onChange={(e) =>
                                setDueDateByProject((prev) => ({
                                  ...prev,
                                  [p._id]: e.target.value,
                                }))
                              }
                            />

                            <button
                              className="viewer-btn"
                              onClick={() => assignFaculty(p._id)}
                              disabled={assigningByProject[p._id]}
                            >
                              {assigningByProject[p._id] ? "Assigning..." : "Assign / Reassign"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="dashboard-panel">
                  <div className="dashboard-panel-head">
                    <h3 className="dashboard-panel-title">Student Access Control</h3>
                    <p className="dashboard-panel-meta">
                      Temporarily block/unblock student submissions or delete student details.
                    </p>
                  </div>

                  {students.length === 0 ? (
                    <p className="dash-status">No student records found.</p>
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
        </div>
      </div>
    </>
  );
}

export default AdminDashboard;
