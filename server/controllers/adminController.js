const fs = require("fs/promises");
const path = require("path");
const User = require("../models/User");
const Project = require("../models/Project");
const Notification = require("../models/Notification");
const EnrollmentRequest = require("../models/EnrollmentRequest");
const {
  finalizeApprovedEnrollmentRequest,
} = require("../services/enrollmentRequestService");

// Assign faculty
exports.assignFaculty = async (req, res) => {
  try {
    const { projectId, facultyId, dueDate } = req.body;
    const faculty = await User.findById(facultyId);

    if (!faculty || !faculty.roles.includes("FACULTY")) {
      return res.status(400).json({ message: "Not a faculty" });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    project.faculty = facultyId;
    if (dueDate !== undefined) {
      if (!dueDate) {
        project.dueDate = null;
      } else {
        const parsedDueDate = new Date(dueDate);
        if (Number.isNaN(parsedDueDate.getTime())) {
          return res.status(400).json({ message: "Invalid due date" });
        }
        project.dueDate = parsedDueDate;
      }
    }
    project.status = "UNDER_REVIEW";
    await project.save();

    res.json({ message: "Faculty assigned" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Dashboard stats
exports.dashboard = async (req, res) => {
  try {
    const stats = {
      totalProjects: await Project.countDocuments(),
      approved: await Project.countDocuments({ status: "APPROVED" }),
      rejected: await Project.countDocuments({ status: "REJECTED" }),
      underReview: await Project.countDocuments({ status: "UNDER_REVIEW" }),
      pendingEnrollments: await EnrollmentRequest.countDocuments({
        overallStatus: "PENDING",
      }),
    };

    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Pending student enrollment requests
exports.getEnrollmentRequests = async (req, res) => {
  try {
    const requests = await EnrollmentRequest.find({ overallStatus: "PENDING" })
      .populate("faculty", "name email")
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Faculty list
exports.getFaculty = async (req, res) => {
  try {
    const faculty = await User.find({ roles: "FACULTY" })
      .select("name email roles")
      .sort({ name: 1 });
    res.json(faculty);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Student list for access control
exports.getStudents = async (req, res) => {
  try {
    const students = await User.find({ roles: "STUDENT" })
      .select("name email assignedFaculty isSubmissionBlocked blockedAt")
      .populate("assignedFaculty", "name email")
      .sort({ name: 1 });

    res.json(students);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Temporarily block student submission
exports.blockStudent = async (req, res) => {
  try {
    const student = await User.findOne({
      _id: req.params.id,
      roles: "STUDENT",
    });

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    student.isSubmissionBlocked = true;
    student.blockedAt = new Date();
    await student.save();

    res.json({ message: "Student temporarily blocked" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Remove temporary submission block
exports.unblockStudent = async (req, res) => {
  try {
    const student = await User.findOne({
      _id: req.params.id,
      roles: "STUDENT",
    });

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    student.isSubmissionBlocked = false;
    student.blockedAt = null;
    await student.save();

    res.json({ message: "Student unblocked" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Approve pending student enrollment request as admin
exports.approveEnrollmentRequest = async (req, res) => {
  try {
    const requestDoc = await EnrollmentRequest.findById(req.params.id);
    if (!requestDoc || requestDoc.overallStatus !== "PENDING") {
      return res.status(404).json({ message: "Enrollment request not found" });
    }

    requestDoc.adminStatus = "APPROVED";
    requestDoc.adminReviewer = req.user.id;
    requestDoc.adminReviewedAt = new Date();
    await requestDoc.save();

    const finalization = await finalizeApprovedEnrollmentRequest(requestDoc);
    res.json({
      message: finalization.completed
        ? "Enrollment request approved and student account activated"
        : "Enrollment request approved. Waiting for faculty approval.",
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Reject pending student enrollment request as admin
exports.rejectEnrollmentRequest = async (req, res) => {
  try {
    const requestDoc = await EnrollmentRequest.findById(req.params.id);
    if (!requestDoc || requestDoc.overallStatus !== "PENDING") {
      return res.status(404).json({ message: "Enrollment request not found" });
    }

    requestDoc.adminStatus = "REJECTED";
    requestDoc.adminReviewer = req.user.id;
    requestDoc.adminReviewedAt = new Date();
    requestDoc.overallStatus = "REJECTED";
    await requestDoc.save();

    res.json({ message: "Enrollment request rejected" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Delete faculty and clear faculty references
exports.deleteFaculty = async (req, res) => {
  try {
    const faculty = await User.findById(req.params.id).select("roles");
    if (!faculty || !faculty.roles.includes("FACULTY")) {
      return res.status(404).json({ message: "Faculty not found" });
    }

    const hasOtherRole = faculty.roles.some((r) => r !== "FACULTY");
    if (hasOtherRole) {
      return res
        .status(400)
        .json({ message: "Cannot delete a user with non-faculty roles" });
    }

    await User.updateMany(
      { assignedFaculty: req.params.id },
      { $set: { assignedFaculty: null } }
    );

    await Project.updateMany(
      { faculty: req.params.id, status: "UNDER_REVIEW" },
      { $set: { faculty: null, status: "SUBMITTED" } }
    );

    await Project.updateMany(
      { faculty: req.params.id, status: { $ne: "UNDER_REVIEW" } },
      { $set: { faculty: null } }
    );

    await Notification.deleteMany({ user: req.params.id });
    await User.deleteOne({ _id: req.params.id });

    res.json({ message: "Faculty deleted and assignments cleared" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Delete student and all student details
exports.deleteStudent = async (req, res) => {
  try {
    const student = await User.findById(req.params.id).select("roles");
    if (!student || !student.roles.includes("STUDENT")) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Avoid deleting mixed-role accounts through student endpoint.
    const hasOtherRole = student.roles.some((r) => r !== "STUDENT");
    if (hasOtherRole) {
      return res
        .status(400)
        .json({ message: "Cannot delete a user with non-student roles" });
    }

    const projects = await Project.find({ student: req.params.id }).select(
      "file reviewHistory.file"
    );

    const filesToDelete = new Set();
    for (const project of projects) {
      if (project.file) filesToDelete.add(project.file);
      for (const entry of project.reviewHistory || []) {
        if (entry.file) filesToDelete.add(entry.file);
      }
    }

    await Project.deleteMany({ student: req.params.id });
    await Notification.deleteMany({ user: req.params.id });
    await User.deleteOne({ _id: req.params.id });

    const uploadsDir = path.join(__dirname, "..", "uploads");
    await Promise.all(
      Array.from(filesToDelete).map((filename) =>
        fs.unlink(path.join(uploadsDir, filename)).catch(() => {})
      )
    );

    res.json({ message: "Student and related details deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
