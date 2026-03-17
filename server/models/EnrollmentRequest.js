const mongoose = require("mongoose");

const enrollmentRequestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ["STUDENT", "FACULTY"],
      required: true,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    source: {
      type: String,
      enum: ["GOOGLE"],
      default: "GOOGLE",
    },
    adminStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    facultyStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    overallStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },
    adminReviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    facultyReviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    adminReviewedAt: {
      type: Date,
      default: null,
    },
    facultyReviewedAt: {
      type: Date,
      default: null,
    },
    createdUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

enrollmentRequestSchema.path("faculty").validate(function validateFaculty(value) {
  if (this.role === "STUDENT") {
    return Boolean(value);
  }

  return true;
}, "Faculty selection is required for student requests");

module.exports = mongoose.model("EnrollmentRequest", enrollmentRequestSchema);
