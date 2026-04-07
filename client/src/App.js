import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import StudentDashboard from "./pages/StudentDashboard";
import FacultyDashboard from "./pages/FacultyDashboard";
import FacultyPerformanceCharts from "./pages/FacultyPerformanceCharts";
import RoleSelector from "./components/RoleSelector";
import ProtectedRoute from "./components/ProtectedRoute";
import Register from "./pages/Register";
import FileViewer from "./pages/FileViewer";
import ReviewStatus from "./pages/ReviewStatus";
import ReviewHistory from "./pages/ReviewHistory";
import AdminDashboard from "./pages/AdminDashboard";
import Background3D from "./components/Background3D";
import { AnimatePresence } from "framer-motion";

function App() {
  return (
    <BrowserRouter>
      <Background3D />
      <div className="relative min-h-screen z-10 app-shell">
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/select-role" element={<RoleSelector />} />

            <Route
              path="/student"
              element={
                <ProtectedRoute role="STUDENT">
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/faculty"
              element={
                <ProtectedRoute role="FACULTY">
                  <FacultyDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/faculty/performance"
              element={
                <ProtectedRoute role="FACULTY">
                  <FacultyPerformanceCharts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute role="ADMIN">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/file/:filename"
              element={
                <ProtectedRoute role="STUDENT">
                  <FileViewer />
                </ProtectedRoute>
              }
            />
            <Route
              path="/faculty-file/:filename"
              element={
                <ProtectedRoute role="FACULTY">
                  <FileViewer />
                </ProtectedRoute>
              }
            />
            <Route
              path="/review"
              element={
                <ProtectedRoute role="STUDENT">
                  <ReviewStatus />
                </ProtectedRoute>
              }
            />
            <Route
              path="/review-history"
              element={
                <ProtectedRoute role="STUDENT">
                  <ReviewHistory />
                </ProtectedRoute>
              }
            />
            <Route path="/register" element={<Register />} />
          </Routes>
        </AnimatePresence>
      </div>
    </BrowserRouter>
  );
}

export default App;
