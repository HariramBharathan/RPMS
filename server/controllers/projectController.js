const Project = require("../models/Project");
const Notification = require("../models/Notification");
const User = require("../models/User");

// Create / Update Project
exports.saveProject = async (req, res) => {
  try {
    const { title, domain, abstract } = req.body;
    const status = "DRAFT";

    let project = await Project.findOne({ student: req.user.id });
    const user = await User.findById(req.user.id).select("assignedFaculty");
    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }
    const assignedFaculty = user?.assignedFaculty;

    if (!project) {
      project = await Project.create({
        student: req.user.id,
        title,
        domain,
        abstract,
        status,
        faculty: assignedFaculty || undefined,
      });
    } else {
      project.title = title;
      project.domain = domain;
      project.abstract = abstract;
      project.status = status;
      if (!project.faculty && assignedFaculty) {
        project.faculty = assignedFaculty;
      }
    }

    if (req.file) project.file = req.file.filename;

    await project.save();

    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Submit Project
exports.submitProject = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("isSubmissionBlocked");
    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (user.isSubmissionBlocked) {
      return res.status(403).json({
        message:
          "Your submission is temporarily blocked by admin. Please contact admin.",
      });
    }

    const project = await Project.findOne({ student: req.user.id });
    if (!project) return res.status(404).json({ message: "No project found" });

    if (project.status === "APPROVED") {
      return res.status(400).json({ message: "Project already approved" });
    }

    if (project.status === "REJECTED") {
      project.reviewComment = "";
      project.reviewedAt = null;
    }

    project.status = "SUBMITTED";
    await project.save();

    if (project.faculty) {
      await Notification.create({
        user: project.faculty,
        message: "New project submitted for review"
      });
    }

    res.json({ message: "Project submitted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get Student Project
exports.getMyProject = async (req, res) => {
  const project = await Project.findOne({ student: req.user.id }).populate("faculty");
  res.json(project);
};

// Reset project for new submission
exports.resetProject = async (req, res) => {
  try {
    const project = await Project.findOne({ student: req.user.id });
    if (!project) return res.status(404).json({ message: "No project found" });

    project.title = "";
    project.domain = "";
    project.abstract = "";
    project.file = "";
    project.dueDate = null;
    project.status = "DRAFT";
    project.reviewComment = "";
    project.reviewedAt = null;
    project.weeklyMarks = [];

    await project.save();
    res.json({ message: "Project reset", project });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
