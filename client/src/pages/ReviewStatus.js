import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import axios from "../api/axios";

function ReviewStatus() {
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [newFile, setNewFile] = useState(null);
  const [isResubmitting, setIsResubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const reviewedAt = project?.reviewedAt
    ? new Date(project.reviewedAt).toLocaleString()
    : "";

  useEffect(() => {
    axios
      .get("/student/my")
      .then((res) => setProject(res.data))
      .catch((err) => {
        console.error("Failed to load review status:", err);
      });
  }, []);

  const status = project?.status;
  const isReviewed = status === "APPROVED" || status === "REJECTED";
  const canResubmit = status === "REJECTED";
  const canStartNew = status === "APPROVED";
  const weeklyMarks = project?.weeklyMarks || [];

  const getPerformance = (mark) => {
    const score = Number(mark);
    if (Number.isNaN(score)) return "N/A";
    // Marks are out of 10
    if (score >= 9) return "Excellent";
    if (score >= 8) return "Good";
    if (score >= 6) return "Average";
    if (score >= 4) return "Needs Improvement";
    return "Poor";
  };

  const reloadProject = async () => {
    const res = await axios.get("/student/my");
    setProject(res.data);
  };

  const handleResubmit = async () => {
    if (!newFile) {
      setMessage("Please select an updated file to resubmit.");
      return;
    }
    try {
      setIsResubmitting(true);
      setMessage("Resubmitting project...");
      const formData = new FormData();
      formData.append("title", project?.title || "");
      formData.append("domain", project?.domain || "");
      formData.append("abstract", project?.abstract || "");
      formData.append("status", "DRAFT");
      formData.append("file", newFile);
      await axios.post("/student/save", formData);
      await axios.post("/student/submit");
      setMessage("Project resubmitted for review.");
      setNewFile(null);
      await reloadProject();
    } catch (err) {
      console.error("Resubmit failed:", err);
      setMessage("Resubmit failed. Please try again.");
    } finally {
      setIsResubmitting(false);
    }
  };

  const startNewProject = async () => {
    try {
      setMessage("Preparing a new project...");
      await axios.post("/student/reset");
      setMessage("New project unlocked. Redirecting...");
      setTimeout(() => navigate("/student"), 500);
    } catch (err) {
      console.error("Start new project failed:", err);
      setMessage("Unable to start a new project. Please try again.");
    }
  };

  return (
    <>
      <Navbar />
      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.4 }}
        className="container mx-auto px-4 py-8 md:py-12 flex flex-col items-center"
      >
        <div className="glass-panel w-full max-w-4xl rounded-3xl p-6 md:p-10 relative border border-slate-700/50 bg-slate-900/60 shadow-2xl backdrop-blur-xl">
          <div className="mb-8 border-b border-slate-700/50 pb-6 text-center">
            <p className="text-blue-400 font-semibold tracking-widest text-sm uppercase mb-2">Review Status</p>
            <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">{project?.title || "Project"}</h2>
          </div>

          {isReviewed ? (
            <div className="space-y-8">
              <div className="bg-slate-800/40 rounded-2xl p-6 border border-slate-700/50 flex flex-col md:flex-row gap-6 md:items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400 uppercase tracking-wider mb-1">Status</p>
                  <div className="flex items-center gap-2">
                    <span className={`inline-block w-3 h-3 rounded-full ${status === 'APPROVED' ? 'bg-emerald-500' : status === 'REJECTED' ? 'bg-red-500' : 'bg-slate-500'}`}></span>
                    <p className="font-bold text-xl text-white">{status}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-slate-400 uppercase tracking-wider mb-1">Faculty</p>
                  <p className="font-semibold text-white">{project?.faculty?.name || "Not assigned"}</p>
                </div>
                {reviewedAt && (
                  <div>
                    <p className="text-sm text-slate-400 uppercase tracking-wider mb-1">Reviewed On</p>
                    <p className="font-semibold text-white">{reviewedAt}</p>
                  </div>
                )}
              </div>

              {weeklyMarks.length > 0 && (
                <div className="bg-slate-800/40 rounded-2xl p-6 border border-slate-700/50">
                  <h3 className="text-lg font-bold text-white mb-4">Weekly Performance</h3>
                  <div className="overflow-hidden rounded-xl border border-slate-700/50">
                    <table className="w-full text-left bg-slate-900/40 text-sm text-slate-300">
                      <thead className="bg-slate-800/80 text-white font-medium">
                        <tr>
                          <th className="p-4 text-center">Week</th>
                          <th className="p-4 text-center">Mark /10</th>
                          <th className="p-4">Performance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/50">
                        {weeklyMarks.map((m, idx) => {
                          const perf = getPerformance(m.mark);
                          const isHigh = m.mark >= 8;
                          const isLow = m.mark < 6;
                          return (
                            <tr key={`${m.week}-${idx}`} className="hover:bg-slate-800/50 transition-colors">
                              <td className="p-4 text-center font-semibold">Week {m.week}</td>
                              <td className={`p-4 text-center font-bold ${isHigh ? 'text-emerald-400' : isLow ? 'text-amber-400' : 'text-blue-400'}`}>{m.mark}</td>
                              <td className="p-4">
                                <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${isHigh ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : isLow ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'}`}>
                                  {perf}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {project?.reviewComment && (
                <div className="bg-slate-800/40 rounded-2xl p-6 border border-slate-700/50">
                  <h3 className="text-lg font-bold text-white mb-3">Faculty Feedback</h3>
                  <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-700/30">
                    <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{project.reviewComment}</p>
                  </div>
                </div>
              )}

              {canResubmit && (
                <div className="bg-red-500/10 rounded-2xl p-6 border border-red-500/20">
                  <h3 className="text-lg font-bold text-red-400 mb-4 flex items-center gap-2">
                    <ion-icon name="alert-circle"></ion-icon> Resubmit Updated File
                  </h3>
                  
                  <div className="space-y-4">
                    <input
                      className="block w-full text-sm text-slate-300 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-red-500/20 file:text-red-400 hover:file:bg-red-500/30 transition-all cursor-pointer bg-slate-900/50 border border-slate-700 p-2 rounded-xl"
                      type="file"
                      accept=".pdf,.docx,.ppt,.pptx"
                      onChange={(e) => setNewFile(e.target.files[0])}
                    />
                    
                    {newFile && (
                      <p className="text-sm text-emerald-400 flex items-center gap-2">
                        <ion-icon name="checkmark-circle"></ion-icon> {newFile.name}
                      </p>
                    )}
                    
                    {message && (
                      <p className={`p-3 rounded-lg text-sm border ${message.includes("failed") ? "bg-red-500/20 border-red-500/30 text-red-300" : "bg-blue-500/20 border-blue-500/30 text-blue-300"}`}>
                        {message}
                      </p>
                    )}
                    
                    <button
                      className="w-full sm:w-auto bg-red-600 hover:bg-red-500 text-white font-medium py-3 px-8 rounded-xl transition-all shadow-lg shadow-red-500/25 disabled:opacity-50"
                      onClick={handleResubmit}
                      disabled={isResubmitting}
                    >
                      {isResubmitting ? "Resubmitting..." : "Submit New Version"}
                    </button>
                  </div>
                </div>
              )}

              {canStartNew && (
                <div className="bg-emerald-500/10 rounded-2xl p-6 border border-emerald-500/20 text-center">
                  <h3 className="text-lg font-bold text-emerald-400 mb-2">Project Approved!</h3>
                  <p className="text-slate-300 mb-6">You can now start a new project submission.</p>
                  
                  {message && <p className="mb-4 text-emerald-400 text-sm">{message}</p>}
                  
                  <button 
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 px-8 rounded-xl transition-all shadow-lg shadow-emerald-500/25"
                    onClick={startNewProject}
                  >
                    Start New Project
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-800/40 rounded-2xl p-10 border border-slate-700/50 text-center">
              <ion-icon name="time-outline" class="text-6xl text-amber-500/60 mb-4"></ion-icon>
              <h3 className="text-xl font-bold text-white mb-2">Review in Progress</h3>
              <p className="text-slate-400">
                Your project is currently under review by the assigned faculty. Please check back later.
              </p>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-700/50">
            <button
              className="bg-slate-700 hover:bg-slate-600 text-white font-medium py-2.5 px-6 rounded-xl transition-all flex items-center gap-2"
              onClick={() => navigate(-1)}
            >
              <ion-icon name="arrow-back-outline"></ion-icon> Back
            </button>
          </div>
        </div>
      </motion.section>
    </>
  );
}

export default ReviewStatus;
