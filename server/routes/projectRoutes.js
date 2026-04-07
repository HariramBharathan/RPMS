const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const {
  saveProject,
  submitProject,
  getMyProject,
  resetProject
} = require("../controllers/projectController");

const uploadDir = process.env.UPLOADS_DIR || path.join(__dirname, "..", "uploads");
const maxFileSize = Number(process.env.MAX_FILE_SIZE || 5 * 1024 * 1024);

fs.mkdirSync(uploadDir, { recursive: true });

/* Multer config */
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: maxFileSize },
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
