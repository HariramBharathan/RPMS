import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import axios from "../api/axios";

function ReviewHistory() {
  const [history, setHistory] = useState([]);
  const reviewedProjects = history.filter(
    (h) => h.status === "APPROVED" || h.status === "REJECTED"
  ).sort((a, b) => new Date(b.reviewedAt || 0) - new Date(a.reviewedAt || 0));

  useEffect(() => {
    axios
      .get("/student/my")
      .then((res) => setHistory(res.data?.reviewHistory || []))
      .catch((err) => {
        console.error("Failed to load review history:", err);
      });
  }, []);

  const getPerformance = (mark) => {
    const score = Number(mark);
    if (Number.isNaN(score)) return "N/A";
    if (score >= 9) return "Excellent";
    if (score >= 8) return "Good";
    if (score >= 6) return "Average";
    if (score >= 4) return "Needs Improvement";
    return "Poor";
  };

  const getAverage = (marks) => {
    const nums = marks.map((m) => Number(m)).filter((n) => !Number.isNaN(n));
    if (nums.length === 0) return null;
    const sum = nums.reduce((a, b) => a + b, 0);
    return sum / nums.length;
  };

  const getBestWeek = (weeklyMarks) => {
    if (!weeklyMarks || weeklyMarks.length === 0) return null;
    return weeklyMarks.reduce((best, cur) =>
      Number(cur.mark) > Number(best.mark) ? cur : best
    );
  };

  const getWorstWeek = (weeklyMarks) => {
    if (!weeklyMarks || weeklyMarks.length === 0) return null;
    return weeklyMarks.reduce((worst, cur) =>
      Number(cur.mark) < Number(worst.mark) ? cur : worst
    );
  };

  const overallAvg = getAverage(
    reviewedProjects.flatMap((h) =>
      (h.weeklyMarks || []).map((m) => Number(m.mark))
    )
  );
  const approvedCount = reviewedProjects.filter((h) => h.status === "APPROVED").length;
  const rejectedCount = reviewedProjects.filter((h) => h.status === "REJECTED").length;
  const latestReviewDate = reviewedProjects[0]?.reviewedAt || null;

  const formatDate = (value) => {
    if (!value) return "Not available";
    return new Date(value).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const heroStats = [
    {
      label: "Reviewed Projects",
      value: reviewedProjects.length,
      note: `${approvedCount} approved`,
      className: "review-history-stat-blue",
    },
    {
      label: "Overall Average",
      value: overallAvg === null ? "N/A" : `${overallAvg.toFixed(1)}/10`,
      note: overallAvg === null ? "Waiting for scores" : getPerformance(overallAvg),
      className: "review-history-stat-amber",
    },
    {
      label: "Latest Review",
      value: latestReviewDate ? formatDate(latestReviewDate) : "Not yet",
      note: `${rejectedCount} rejected`,
      className: "review-history-stat-emerald",
    },
  ];

  return (
    <>
      <Navbar />
      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.4 }}
        className="container mx-auto px-4 py-8 md:py-12 flex flex-col items-center review-history-page"
      >
        <div className="glass-panel w-full max-w-6xl rounded-3xl p-6 md:p-10 relative border border-slate-700/50 bg-slate-900/60 shadow-2xl backdrop-blur-xl review-history-shell">
          <div className="review-history-static">
            <div className="mb-8 border-b border-slate-700/50 pb-6 review-history-head">
              <div className="review-history-head-copy">
                <p className="text-purple-400 font-semibold tracking-widest text-sm uppercase mb-2">Review History</p>
                <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight review-history-title">Past Evaluated Projects</h2>
                <p className="text-slate-400 text-base md:text-lg review-history-subtitle">
                  Every completed project review appears here with scores, feedback, and weekly progress in one centered view.
                </p>
              </div>
            </div>

              <div className="review-history-stats">
                {heroStats.map((stat) => (
                  <div key={stat.label} className={`review-history-stat ${stat.className}`}>
                    <p className="review-history-stat-label">{stat.label}</p>
                    <p className="review-history-stat-value">{stat.value}</p>
                    <p className="review-history-stat-note">{stat.note}</p>
                  </div>
                ))}
              </div>
          </div>

          {reviewedProjects.length === 0 ? (
            <div className="bg-slate-800/40 rounded-2xl p-12 border border-slate-700/50 text-center review-history-empty">
              <ion-icon name="folder-open-outline" class="text-6xl text-slate-500/50 mb-4"></ion-icon>
              <p className="text-lg text-slate-400">No past reviews yet.</p>
            </div>
          ) : (
            <div className="review-history-scroll">
              <div className="review-history-body">
              <div className="review-history-list">
                {reviewedProjects.map((h, idx) => {
                  const avg = getAverage((h.weeklyMarks || []).map((m) => m.mark));
                  const bestWeek = getBestWeek(h.weeklyMarks || []);
                  const worstWeek = getWorstWeek(h.weeklyMarks || []);
                  const isApproved = h.status === "APPROVED";
                  const avgWidth = avg === null ? 0 : Math.max(8, Math.min(100, avg * 10));
                  const performanceTone =
                    avg === null
                      ? "text-slate-400"
                      : avg >= 8
                        ? "text-emerald-400"
                        : avg >= 6
                          ? "text-blue-400"
                          : "text-amber-400";
                  
                  return (
                    <motion.article
                      key={`${h.reviewedAt}-${idx}`}
                      initial={{ opacity: 0, y: 28 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: idx * 0.08 }}
                      className={`bg-slate-800/40 rounded-2xl p-6 md:p-8 border border-slate-700/50 relative overflow-hidden group review-history-card ${isApproved ? "review-history-card-approved" : "review-history-card-rejected"}`}
                    >
                      <div className="review-history-card-glow" aria-hidden="true"></div>
                      
                      <div className="review-history-card-head">
                        <div className="review-history-card-copy">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold tracking-wider mb-3 border review-history-status ${isApproved ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                            {h.status}
                          </span>
                          <h3 className="text-2xl font-bold text-white mb-1">{h.title}</h3>
                          <p className="text-slate-400 text-sm review-history-domain">Domain: <span className="text-slate-300">{h.domain}</span></p>
                        </div>
                        {h.reviewedAt && (
                          <div className="review-history-date">
                            <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">Reviewed On</p>
                            <p className="text-sm font-medium text-slate-300 bg-slate-900/50 px-3 py-1.5 rounded-lg border border-slate-700/50">
                              {formatDate(h.reviewedAt)}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 review-history-metrics">
                        <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-700/30 review-history-metric">
                          <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">Average</p>
                          <p className="font-bold text-white">{avg === null ? "N/A" : `${avg.toFixed(1)}/10`}</p>
                        </div>
                        <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-700/30 review-history-metric">
                          <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">Performance</p>
                          <p className={`font-bold ${performanceTone}`}>{avg === null ? "N/A" : getPerformance(avg)}</p>
                        </div>
                        <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-700/30 review-history-metric">
                          <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">Best Week</p>
                          <p className="font-bold text-emerald-400">{bestWeek ? `W${bestWeek.week} / ${bestWeek.mark}` : "N/A"}</p>
                        </div>
                        <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-700/30 review-history-metric">
                          <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-1">Needs Work</p>
                          <p className="font-bold text-amber-400">{worstWeek ? `W${worstWeek.week} / ${worstWeek.mark}` : "N/A"}</p>
                        </div>
                      </div>

                      <div className="review-history-scoreband">
                        <div className="review-history-scoreband-head">
                          <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Progress Snapshot</p>
                          <p className="text-sm font-semibold text-slate-300">{avg === null ? "No marks yet" : `${avg.toFixed(1)} / 10 overall`}</p>
                        </div>
                        <div className="review-history-scorebar">
                          <div
                            className={`review-history-scorefill ${isApproved ? "review-history-scorefill-approved" : "review-history-scorefill-rejected"}`}
                            style={{ width: `${avgWidth}%` }}
                          ></div>
                        </div>
                      </div>

                      {h.file && (
                        <div className="mb-6 flex items-center justify-center">
                          <Link
                            className="flex items-center gap-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 py-2 px-4 rounded-xl border border-blue-500/20 transition-colors text-sm font-medium review-history-file"
                            to={`/file/${encodeURIComponent(h.file)}`}
                          >
                            <ion-icon name="document-text"></ion-icon>
                            View Submission Document
                          </Link>
                        </div>
                      )}

                      {h.reviewComment && (
                        <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-700/30 mb-6 relative review-history-comment">
                          <p className="text-xs uppercase tracking-wider text-blue-400 font-semibold mb-2">Faculty Review</p>
                          <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">{h.reviewComment}</p>
                        </div>
                      )}

                      {h.weeklyMarks?.length > 0 && (
                         <div className="mt-4 review-history-weekly-wrap">
                           <p className="text-sm font-bold text-white mb-3">Weekly Breakdown</p>
                           <div className="flex flex-wrap gap-2 review-history-weekly">
                             {h.weeklyMarks.map((m, wIdx) => (
                               <div key={`${m.week}-${wIdx}`} className="bg-slate-700/30 px-3 py-1.5 rounded-lg border border-slate-600/50 text-xs flex items-center gap-2 review-history-week-chip">
                                 <span className="text-slate-400 font-medium">W{m.week}</span>
                                 <span className="text-white font-bold">{m.mark}/10</span>
                               </div>
                             ))}
                           </div>
                         </div>
                      )}
                    </motion.article>
                  );
                })}
              </div>
              </div>
            </div>
          )}
        </div>
      </motion.section>
    </>
  );
}

export default ReviewHistory;
