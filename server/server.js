require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

const app = express();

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
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads"));

/* Routes */
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/student", require("./routes/projectRoutes"));
app.use("/api/faculty", require("./routes/facultyRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/reports", require("./routes/reportRoutes"));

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
