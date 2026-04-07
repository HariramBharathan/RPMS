import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "../api/axios";
import Navbar from "../components/Navbar";

function StudentDashboard() {
  const navigate = useNavigate();
  const [studentName, setStudentName] = useState("");
  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState("");
  const [abstract, setAbstract] = useState("");
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("DRAFT");
  const [facultyName, setFacultyName] = useState("");
  const [uploadedFile, setUploadedFile] = useState("");
  const [showFileInput, setShowFileInput] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [reviewHistory, setReviewHistory] = useState([]);
  const isWaiting = status === "SUBMITTED" || status === "UNDER_REVIEW";
  const isReviewed = status === "APPROVED" || status === "REJECTED";
  const canEdit = status === "DRAFT";
  const canStartNew = status === "APPROVED";
  const reviewedProjects = reviewHistory.filter(
    (h) => h.status === "APPROVED" || h.status === "REJECTED"
  );

  

  useEffect(() => {
    setStudentName(localStorage.getItem("name") || "");
    // Reset form state to avoid showing previous user's data
    setTitle("");
    setDomain("");
    setAbstract("");
    setFile(null);
    setStatus("DRAFT");
    setFacultyName("");
    setUploadedFile("");
    setShowFileInput(false);
    setStatusMessage("");
    axios
      .get("/student/my")
      .then((res) => {
        if (res.data) {
          setTitle(res.data.title || "");
          setDomain(res.data.domain || "");
          setAbstract(res.data.abstract || "");
          setStatus(res.data.status);
          setFacultyName(res.data.faculty?.name || "");
          setUploadedFile(res.data.file || "");
          setReviewHistory(res.data.reviewHistory || []);
        }
      })
      .catch((err) => {
        console.error("Failed to load project:", err);
      });
  }, []);

  const saveProject = async ({ silent = false } = {}) => {
    setIsSaving(true);
    if (!silent) setStatusMessage("Saving draft...");
    const formData = new FormData();
    formData.append("title", title);
    formData.append("domain", domain);
    formData.append("abstract", abstract);
    formData.append("status", "DRAFT");
    if (file) formData.append("file", file);

    try {
      const res = await axios.post("/student/save", formData);
      setUploadedFile(res.data?.file || uploadedFile);
      setShowFileInput(false);
      setFile(null);
      if (!silent) {
        alert("Project saved as draft");
        setStatusMessage("Draft saved successfully.");
      }
      return res;
    } catch (err) {
      console.error(err);
      if (!silent) {
        alert("Save failed");
        setStatusMessage("Save failed. Please try again.");
      }
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  const submitProject = async () => {
    setIsSubmitting(true);
    setStatusMessage("Submitting project...");
    try {
      await axios.post("/student/submit");
      alert("Project submitted for review");
      setStatus("SUBMITTED");
      setStatusMessage("Project submitted for review.");
    } catch (err) {
      const statusCode = err?.response?.status;
      if (statusCode === 404) {
        // No project exists yet, create draft then submit
        await saveProject({ silent: true });
        await axios.post("/student/submit");
        alert("Project submitted for review");
        setStatus("SUBMITTED");
        setStatusMessage("Project submitted for review.");
      } else {
        console.error(err);
        const message = err?.response?.data?.message || "Submit failed";
        alert(message);
        setStatusMessage(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const startNewProject = async () => {
    try {
      setStatusMessage("Preparing a new project...");
      await axios.post("/student/reset");
      setTitle("");
      setDomain("");
      setAbstract("");
      setFile(null);
      setUploadedFile("");
      setShowFileInput(false);
      setStatus("DRAFT");
      setStatusMessage("You can start a new project now.");
    } catch (err) {
      console.error("Failed to start new project:", err);
      setStatusMessage("Unable to start a new project. Please try again.");
    }
  };

  return (
    <>
      <Navbar />
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.4 }}
        className="container mx-auto px-4 py-8 md:py-12 flex flex-col items-center student-dashboard"
      >
        <div className="glass-panel w-full max-w-5xl rounded-3xl p-6 md:p-10 relative border border-slate-700/50 bg-slate-900/60 shadow-2xl backdrop-blur-xl student-panel">
          <div className="text-center mb-10 student-header">
            <p className="text-blue-400 font-semibold tracking-widest text-sm uppercase mb-2">Welcome</p>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-3 student-title">{studentName || "Student"}</h2>
            <p className="text-slate-400 text-lg student-subtitle">Submit and track your research project here.</p>
          </div>

          <div className="bg-slate-800/40 rounded-2xl p-6 md:p-8 border border-slate-700/50 student-form-card">
            <h3 className="text-2xl font-bold text-white mb-6 border-b border-slate-700/50 pb-4 student-section-title">Project Details</h3>

            {canEdit ? (
              <div className="space-y-6 student-edit-form">
                <div className="student-form-intro">
                  <div className="student-form-intro-icon" aria-hidden="true">
                    <ion-icon name="create-outline"></ion-icon>
                  </div>
                  <div>
                    <p className="student-form-intro-title">Fill in your project information here</p>
                    <p className="student-form-intro-copy">
                      Add the title, domain, summary, and document in this section before saving or submitting.
                    </p>
                  </div>
                </div>

                <div className="student-field">
                  <div className="student-field-heading">
                    <label className="block text-sm font-medium text-slate-300 mb-2 student-field-label">
                      <span className="student-field-step">01</span>
                      Project Title
                    </label>
                    <p className="student-field-help">Use a short, specific title that makes your project easy to identify.</p>
                  </div>
                  <input
                    className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-3 px-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all student-field-input"
                    placeholder="Enter your project title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="student-field">
                  <div className="student-field-heading">
                    <label className="block text-sm font-medium text-slate-300 mb-2 student-field-label">
                      <span className="student-field-step">02</span>
                      Domain
                    </label>
                    <p className="student-field-help">Mention the main area, such as AI, Web, Cybersecurity, IoT, or Data Science.</p>
                  </div>
                  <input
                    className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-3 px-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all student-field-input"
                    placeholder="e.g., AI, Web, IoT..."
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                  />
                </div>

                <div className="student-field">
                  <div className="student-field-heading">
                    <label className="block text-sm font-medium text-slate-300 mb-2 student-field-label">
                      <span className="student-field-step">03</span>
                      Abstract
                    </label>
                    <p className="student-field-help">Briefly explain the problem, your idea, and the expected outcome.</p>
                  </div>
                  <textarea
                    className="w-full bg-slate-900/50 border border-slate-700 rounded-xl py-3 px-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all min-h-[120px] resize-y student-field-input student-abstract-input"
                    placeholder="Briefly describe your project..."
                    value={abstract}
                    onChange={(e) => setAbstract(e.target.value)}
                  />
                </div>

                <div className="bg-slate-900/30 rounded-xl p-4 border border-slate-700/30 student-file-block">
                  <div className="student-field-heading">
                    <label className="block text-sm font-medium text-slate-300 mb-3 student-field-label">
                      <span className="student-field-step">04</span>
                      Project Document
                    </label>
                    <p className="student-field-help">Upload the latest file in PDF, DOCX, PPT, or PPTX format.</p>
                  </div>
                  {!uploadedFile || showFileInput ? (
                    <div className="space-y-3 student-file-input-wrap">
                      <input
                        className="block w-full text-sm text-slate-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-500/20 file:text-blue-400 hover:file:bg-blue-500/30 transition-all cursor-pointer student-file-input"
                        type="file"
                        accept=".pdf,.docx,.ppt,.pptx"
                        onChange={(e) => setFile(e.target.files[0])}
                      />
                      {file && (
                        <p className="text-sm text-emerald-400 flex items-center gap-2 student-file-name">
                          <ion-icon name="checkmark-circle"></ion-icon>
                          {file.name}
                        </p>
                      )}
                      {uploadedFile && (
                        <button
                          type="button"
                          className="text-sm text-slate-400 hover:text-white transition-colors student-inline-link-btn"
                          onClick={() => {
                            setShowFileInput(false);
                            setFile(null);
                          }}
                        >
                          Cancel Change
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between bg-slate-800/50 p-3 rounded-lg border border-slate-700/50 student-file-row">
                      <Link
                        className="text-blue-400 hover:text-blue-300 truncate flex items-center gap-2 student-file-link"
                        to={`/file/${encodeURIComponent(uploadedFile)}`}
                      >
                        <ion-icon name="document-text"></ion-icon>
                        <span className="truncate max-w-[200px] sm:max-w-xs student-file-text">{uploadedFile}</span>
                      </Link>
                      <button
                        type="button"
                        className="text-sm bg-slate-700 hover:bg-slate-600 text-white py-1.5 px-4 rounded-full transition-colors whitespace-nowrap student-file-change-btn"
                        onClick={() => setShowFileInput(true)}
                      >
                        Change File
                      </button>
                    </div>
                  )}
                </div>

                {statusMessage && (
                  <div className={`p-4 rounded-xl text-sm student-message ${statusMessage.includes("failed") ? "bg-red-500/20 text-red-300 border border-red-500/30" : "bg-blue-500/20 text-blue-300 border border-blue-500/30"}`}>
                    {statusMessage}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-4 pt-4 student-primary-actions">
                  <button
                    onClick={() => saveProject()}
                    disabled={isSaving || isSubmitting}
                    className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-medium py-3 px-6 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed student-action-btn"
                  >
                    {isSaving ? "Saving..." : "Save Draft"}
                  </button>

                  <button
                    onClick={submitProject}
                    disabled={isSaving || isSubmitting}
                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 px-6 rounded-xl transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed student-action-btn"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Project"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6 student-locked-view">
                <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-700/50 student-review-note">
                  {isWaiting && (
                    <div className="flex items-center gap-3 text-amber-400">
                      <ion-icon name="time-outline" class="text-xl"></ion-icon>
                      <p>Your project has been submitted and is under review.</p>
                    </div>
                  )}
                  {isReviewed && (
                    <div className="flex items-center gap-3 text-emerald-400">
                      <ion-icon name="checkmark-done-circle-outline" class="text-xl"></ion-icon>
                      <p>Review completed. Please view the review details.</p>
                    </div>
                  )}
                </div>

                {uploadedFile && (
                  <div className="bg-slate-900/30 p-4 rounded-xl border border-slate-700/30 student-file-block">
                    <p className="text-sm text-slate-400 mb-2">Submitted Document:</p>
                    <Link
                      className="text-blue-400 hover:text-blue-300 flex items-center gap-2 student-file-link"
                      to={`/file/${encodeURIComponent(uploadedFile)}`}
                    >
                      <ion-icon name="document-text"></ion-icon>
                      <span className="break-all">{uploadedFile}</span>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-4 items-center justify-between p-4 bg-slate-800/30 rounded-2xl border border-slate-700/30 student-summary">
            <div className="flex gap-6 student-summary-meta">
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Status</p>
                <p className="font-semibold text-white">
                  <span className={`inline-block w-2 h-2 rounded-full mr-2 ${status === 'APPROVED' ? 'bg-emerald-500' : status === 'REJECTED' ? 'bg-red-500' : status === 'SUBMITTED' ? 'bg-blue-500' : 'bg-slate-500'}`}></span>
                  {status}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Faculty</p>
                <p className="font-medium text-white">{facultyName || "Not assigned"}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 w-full sm:w-auto mt-4 sm:mt-0 student-summary-actions">
              {isReviewed && (
                <button
                  className="bg-slate-700 hover:bg-slate-600 text-white text-sm py-2 px-4 rounded-lg transition-colors"
                  onClick={() => navigate("/review")}
                >
                  View Review Details
                </button>
              )}
              {isWaiting && (
                <button
                  className="bg-slate-700 hover:bg-slate-600 text-white text-sm py-2 px-4 rounded-lg transition-colors"
                  onClick={() => navigate("/review")}
                >
                  View Review Status
                </button>
              )}
              {reviewedProjects.length > 0 && (
                <button
                  className="bg-slate-700 hover:bg-slate-600 text-white text-sm py-2 px-4 rounded-lg transition-colors"
                  onClick={() => navigate("/review-history")}
                >
                  Past Projects
                </button>
              )}
              {canStartNew && (
                <button
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm py-2 px-4 rounded-lg transition-colors shadow-lg shadow-emerald-500/20"
                  onClick={startNewProject}
                >
                  Start New Project
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}

export default StudentDashboard;
