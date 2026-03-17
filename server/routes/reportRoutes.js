const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");

const {
  exportExcel,
  exportPDF,
  getAllReports
} = require("../controllers/reportController");

router.get(
  "/all",
  auth,
  role("ADMIN"),
  getAllReports
);

router.get(
  "/excel",
  auth,
  role("ADMIN"),
  exportExcel
);

router.get(
  "/pdf",
  auth,
  role("ADMIN"),
  exportPDF
);

module.exports = router;
