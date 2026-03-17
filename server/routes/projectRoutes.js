const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const multer = require("multer");
const path = require("path");

const {
  saveProject,
  submitProject,
  getMyProject,
  resetProject
} = require("../controllers/projectController");

/* Multer config */
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = /pdf|docx|ppt|pptx/;
    const ext = path.extname(file.originalname).toLowerCase();
    allowed.test(ext) ? cb(null, true) : cb("Invalid file type");
  }
});

router.post(
  "/save",
  auth,
  role("STUDENT"),
  upload.single("file"),
  saveProject
);

router.post("/submit", auth, role("STUDENT"), submitProject);
router.get("/my", auth, role("STUDENT"), getMyProject);
router.post("/reset", auth, role("STUDENT"), resetProject);

module.exports = router;
