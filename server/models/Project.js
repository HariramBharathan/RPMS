const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  title: String,
  domain: String,
  abstract: String,
  file: String,
  dueDate: { type: Date, default: null },

  status: {
    type: String,
    enum: ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"],
    default: "DRAFT"
  },

  weeklyMarks: [
    {
      week: Number,
      mark: Number
    }
  ],

  reviewComment: { type: String, default: "" },
  reviewedAt: { type: Date },

  reviewHistory: [
    {
      title: String,
      domain: String,
      abstract: String,
      file: String,
      dueDate: Date,
      status: String,
      reviewComment: String,
      reviewedAt: Date,
      facultyName: String,
      weeklyMarks: [
        {
          week: Number,
          mark: Number,
        }
      ]
    }
  ],

  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Project", projectSchema);
