const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");

const {
  getAssignedProjects,
  reviewProject,
  getAssignedStudents,
  getPerformanceSummary,
  getEnrollmentRequests,
  approveEnrollmentRequest,
  rejectEnrollmentRequest,
  blockStudent,
  unblockStudent,
  deleteStudent,
} = require("../controllers/facultyController");

router.get(
  "/projects",
  auth,
  role("FACULTY"),
  getAssignedProjects
);

router.post(
  "/review",
  auth,
  role("FACULTY"),
  reviewProject
);

router.get(
  "/students",
  auth,
  role("FACULTY"),
  getAssignedStudents
);

router.get(
  "/enrollment-requests",
  auth,
  role("FACULTY"),
  getEnrollmentRequests
);

router.get(
  "/performance",
  auth,
  role("FACULTY"),
  getPerformanceSummary
);

router.patch(
  "/enrollment-requests/:id/approve",
  auth,
  role("FACULTY"),
  approveEnrollmentRequest
);

router.patch(
  "/enrollment-requests/:id/reject",
  auth,
  role("FACULTY"),
  rejectEnrollmentRequest
);

router.patch(
  "/students/:id/block",
  auth,
  role("FACULTY"),
  blockStudent
);

router.patch(
  "/students/:id/unblock",
  auth,
  role("FACULTY"),
  unblockStudent
);

router.delete(
  "/students/:id",
  auth,
  role("FACULTY"),
  deleteStudent
);

module.exports = router;
