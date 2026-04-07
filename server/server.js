require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");
const User = require("./models/User");

const app = express();
const uploadsDir = process.env.UPLOADS_DIR || path.join(__dirname, "uploads");
const clientBuildDir = path.join(__dirname, "..", "client", "build");

fs.mkdirSync(uploadsDir, { recursive: true });

const allowedOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const ensureAdminUser = async () => {
  const email = "admin@gmail.com";
  const existing = await User.findOne({ email });
  if (existing) return;

  const hashedPassword = await bcrypt.hash("123", 10);
  await User.create({
    name: "Admin",
    email,
    password: hashedPassword,
    roles: ["ADMIN"],
  });
  console.log("Default admin user created:", email);
};

/* Middleware */
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(uploadsDir));

/* Routes */
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/student", require("./routes/projectRoutes"));
app.use("/api/faculty", require("./routes/facultyRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/reports", require("./routes/reportRoutes"));

if (fs.existsSync(clientBuildDir)) {
  app.use(express.static(clientBuildDir));

  app.get(/^(?!\/api|\/uploads).*/, (req, res) => {
    res.sendFile(path.join(clientBuildDir, "index.html"));
  });
}

/* DB */
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("MongoDB Connected");
    await ensureAdminUser();
  })
  .catch((err) => console.error(err));

/* Server */
const PORT = process.env.PORT || 4000;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);
