const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },

  email: {
    type: String,
    required: true,
    unique: true,
  },

  password: {
    type: String,
    required: true,
  },

  roles: {
    type: [String],
    enum: ["STUDENT", "FACULTY", "ADMIN"],
    required: true,
  },

  assignedFaculty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },

  // Admin can temporarily block a student from submitting projects.
  isSubmissionBlocked: {
    type: Boolean,
    default: false,
  },

  blockedAt: {
    type: Date,
    default: null,
  },
});

module.exports = mongoose.model("User", userSchema);
