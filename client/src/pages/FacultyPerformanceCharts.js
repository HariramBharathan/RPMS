import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "../api/axios";
import Navbar from "../components/Navbar";

function FacultyPerformanceCharts() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        setLoadError("");
        const res = await axios.get("/faculty/performance");
        setRows(res.data || []);
      } catch (err) {
        console.error("Failed to load faculty performance:", err);
        setLoadError("Unable to load performance analytics.");
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const maxAverage = useMemo(() => {
    const values = rows
      .map((r) => Number(r.averageMark))
      .filter((n) => !Number.isNaN(n));
    if (values.length === 0) return 10;
    return Math.max(...values, 10);
  }, [rows]);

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
          <div className="dashboard-panel-head text-center">
            <p className="dashboard-kicker">Faculty Analytics</p>
            <h2 className="text-4xl md:text-5xl font-bold text-white">
              Student Performance Charts
            </h2>
            <p className="dashboard-panel-meta">
              Students under your faculty, ranked by overall average marks (top to low).
            </p>
          </div>

          <div className="dashboard-inline-actions mt-4 mb-5">
            <button
              type="button"
              className="viewer-btn secondary"
              onClick={() => navigate("/faculty")}
            >
              Back to Faculty Dashboard
            </button>
          </div>

          {loadError && <p className="dash-alert mb-4">{loadError}</p>}

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-10 w-10 rounded-full border-4 border-cyan-300/60 border-t-transparent animate-spin" />
            </div>
          ) : rows.length === 0 ? (
            <div className="dashboard-panel text-center">
              <p className="dash-status">No students found under this faculty.</p>
            </div>
          ) : (
            <div className="dashboard-panel">
              <div className="dashboard-panel-head">
                <h3 className="dashboard-panel-title">Top Performance Chart</h3>
                <p className="dashboard-panel-meta">Higher bar indicates higher average mark.</p>
              </div>

              <div className="performance-chart-list">
                {rows.map((row) => {
                  const value = row.averageMark ?? 0;
                  const width = Math.max(4, (value / maxAverage) * 100);
                  return (
                    <div key={row.studentId} className="performance-chart-row">
                      <div className="performance-chart-label">
                        <span className="performance-rank">#{row.rank}</span>
                        <span className="performance-name">{row.name}</span>
                      </div>
                      <div className="performance-chart-track">
                        <div
                          className="performance-chart-fill"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                      <div className="performance-chart-value">
                        {row.averageMark === null ? "N/A" : `${row.averageMark}/10`}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="performance-table-wrap">
                <table className="marks-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Student</th>
                      <th>Average</th>
                      <th>Marks Count</th>
                      <th>Reviewed Entries</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={`${row.studentId}-table`}>
                        <td>{row.rank}</td>
                        <td>{row.name}</td>
                        <td>{row.averageMark === null ? "N/A" : `${row.averageMark}/10`}</td>
                        <td>{row.markCount}</td>
                        <td>{row.reviewedEntries}</td>
                        <td>{row.lastStatus || "N/A"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}

export default FacultyPerformanceCharts;
