const express = require("express");
const router = express.Router();
const {
  register,
  login,
  googleLogin,
  googleEnrollmentRequest,
  getGoogleConfig,
  getFacultyList,
} = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);
router.post("/google-login", googleLogin);
router.post("/google-enrollment-request", googleEnrollmentRequest);
router.get("/google-config", getGoogleConfig);
router.get("/faculty", getFacultyList);

module.exports = router;
