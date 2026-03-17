const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");

const {
  assignFaculty,
  dashboard,
  getEnrollmentRequests,
  getFaculty,
  getStudents,
  approveEnrollmentRequest,
  rejectEnrollmentRequest,
  blockStudent,
  unblockStudent,
  deleteStudent,
  deleteFaculty,
} = require("../controllers/adminController");

router.post(
  "/assign",
  auth,
  role("ADMIN"),
  assignFaculty
);

router.get(
  "/dashboard",
  auth,
  role("ADMIN"),
  dashboard
);

router.get(
  "/enrollment-requests",
  auth,
  role("ADMIN"),
  getEnrollmentRequests
);

router.get(
  "/faculty",
  auth,
  role("ADMIN"),
  getFaculty
);

router.get(
  "/students",
  auth,
  role("ADMIN"),
  getStudents
);

router.patch(
  "/enrollment-requests/:id/approve",
  auth,
  role("ADMIN"),
  approveEnrollmentRequest
);

router.patch(
  "/enrollment-requests/:id/reject",
  auth,
  role("ADMIN"),
  rejectEnrollmentRequest
);

router.patch(
  "/students/:id/block",
  auth,
  role("ADMIN"),
  blockStudent
);

router.patch(
  "/students/:id/unblock",
  auth,
  role("ADMIN"),
  unblockStudent
);

router.delete(
  "/faculty/:id",
  auth,
  role("ADMIN"),
  deleteFaculty
);

router.delete(
  "/students/:id",
  auth,
  role("ADMIN"),
  deleteStudent
);

module.exports = router;
