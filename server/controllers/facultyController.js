const fs = require("fs/promises");
const path = require("path");
const Project = require("../models/Project");
const Notification = require("../models/Notification");
const User = require("../models/User");
const EnrollmentRequest = require("../models/EnrollmentRequest");
const {
  finalizeApprovedEnrollmentRequest,
} = require("../services/enrollmentRequestService");

const getManagedStudentIds = async (facultyId) => {
  const profileStudents = await User.find({
    roles: "STUDENT",
    assignedFaculty: facultyId,
  }).select("_id");
  const projectStudentIds = await Project.find({ faculty: facultyId }).distinct(
    "student"
  );

  return Array.from(
    new Set([
      ...profileStudents.map((s) => s._id.toString()),
      ...projectStudentIds.filter(Boolean).map((id) => String(id)),
    ])
  );
};

const ensureManagedStudent = async (studentId, facultyId) => {
  const student = await User.findOne({ _id: studentId, roles: "STUDENT" }).select(
    "roles assignedFaculty"
  );
  if (!student) {
    return { ok: false, code: 404, message: "Student not found" };
  }

  const managedByProfile =
    student.assignedFaculty &&
    student.assignedFaculty.toString() === facultyId.toString();
  const managedByProject = await Project.exists({
    student: studentId,
    faculty: facultyId,
  });

  if (!managedByProfile && !managedByProject) {
    return { ok: false, code: 403, message: "Not your assigned student" };
  }

  return { ok: true, student };
};

// Get assigned projects
exports.getAssignedProjects = async (req, res) => {
  try {
    const projects = await Project.find({
      faculty: req.user.id,
      status: { $in: ["SUBMITTED", "UNDER_REVIEW"] },
    }).populate("student");
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Get students assigned to faculty
exports.getAssignedStudents = async (req, res) => {
  try {
    const studentIds = await getManagedStudentIds(req.user.id);
    if (studentIds.length === 0) return res.json([]);

    const students = await User.find({
      _id: { $in: studentIds },
      roles: "STUDENT",
    })
      .select("name email assignedFaculty isSubmissionBlocked blockedAt")
      .populate("assignedFaculty", "name email")
      .sort({ name: 1 });

    res.json(students);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Pending student enrollment requests for this faculty
exports.getEnrollmentRequests = async (req, res) => {
  try {
    const requests = await EnrollmentRequest.find({
      faculty: req.user.id,
      overallStatus: "PENDING",
    })
      .populate("faculty", "name email")
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Top student performance analytics for this faculty
exports.getPerformanceSummary = async (req, res) => {
  try {
    const studentIds = await getManagedStudentIds(req.user.id);
    if (studentIds.length === 0) return res.json([]);

    const students = await User.find({
      _id: { $in: studentIds },
      roles: "STUDENT",
    })
      .select("name email")
      .lean();

    const projects = await Project.find({
      student: { $in: studentIds },
      faculty: req.user.id,
    })
      .select("student status weeklyMarks reviewHistory reviewedAt updatedAt")
      .lean();

    const statsByStudent = new Map();
    for (const s of students) {
      statsByStudent.set(String(s._id), {
        studentId: String(s._id),
        name: s.name,
        email: s.email,
        totalMarks: 0,
        markCount: 0,
        reviewedEntries: 0,
        lastStatus: "N/A",
        lastEventAt: null,
      });
    }

    const addMarks = (entry, markRows = []) => {
      const nums = (markRows || [])
        .map((m) => Number(m?.mark))
        .filter((n) => !Number.isNaN(n));
      if (nums.length > 0) entry.reviewedEntries += 1;
      for (const n of nums) {
        entry.totalMarks += n;
        entry.markCount += 1;
      }
    };

    for (const project of projects) {
      const key = String(project.student);
      const entry = statsByStudent.get(key);
      if (!entry) continue;

      addMarks(entry, project.weeklyMarks);

      for (const h of project.reviewHistory || []) {
        addMarks(entry, h.weeklyMarks);
        if (h.status && h.reviewedAt) {
          const hTime = new Date(h.reviewedAt).getTime();
          const prev = entry.lastEventAt ? new Date(entry.lastEventAt).getTime() : 0;
          if (hTime >= prev) {
            entry.lastEventAt = h.reviewedAt;
            entry.lastStatus = h.status;
          }
        }
      }

      const pEvent = project.reviewedAt || project.updatedAt || null;
      if (project.status && pEvent) {
        const pTime = new Date(pEvent).getTime();
        const prev = entry.lastEventAt ? new Date(entry.lastEventAt).getTime() : 0;
        if (pTime >= prev) {
          entry.lastEventAt = pEvent;
          entry.lastStatus = project.status;
        }
      }
    }

    const result = Array.from(statsByStudent.values())
      .map((entry) => {
        const averageMark =
          entry.markCount > 0 ? Number((entry.totalMarks / entry.markCount).toFixed(2)) : null;
        return {
          studentId: entry.studentId,
          name: entry.name,
          email: entry.email,
          averageMark,
          markCount: entry.markCount,
          reviewedEntries: entry.reviewedEntries,
          lastStatus: entry.lastStatus,
          lastEventAt: entry.lastEventAt,
        };
      })
      .sort((a, b) => {
        if (a.averageMark === null && b.averageMark === null) return a.name.localeCompare(b.name);
        if (a.averageMark === null) return 1;
        if (b.averageMark === null) return -1;
        return b.averageMark - a.averageMark;
      })
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Temporarily block student submission
exports.blockStudent = async (req, res) => {
  try {
    const access = await ensureManagedStudent(req.params.id, req.user.id);
    if (!access.ok) {
      return res.status(access.code).json({ message: access.message });
    }

    const student = await User.findById(req.params.id);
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
    const access = await ensureManagedStudent(req.params.id, req.user.id);
    if (!access.ok) {
      return res.status(access.code).json({ message: access.message });
    }

    const student = await User.findById(req.params.id);
    student.isSubmissionBlocked = false;
    student.blockedAt = null;
    await student.save();

    res.json({ message: "Student unblocked" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Approve pending student enrollment request as faculty
exports.approveEnrollmentRequest = async (req, res) => {
  try {
    const requestDoc = await EnrollmentRequest.findOne({
      _id: req.params.id,
      faculty: req.user.id,
    });

    if (!requestDoc || requestDoc.overallStatus !== "PENDING") {
      return res.status(404).json({ message: "Enrollment request not found" });
    }

    requestDoc.facultyStatus = "APPROVED";
    requestDoc.facultyReviewer = req.user.id;
    requestDoc.facultyReviewedAt = new Date();
    await requestDoc.save();

    const finalization = await finalizeApprovedEnrollmentRequest(requestDoc);
    res.json({
      message: finalization.completed
        ? "Enrollment request approved and student account activated"
        : "Enrollment request approved. Waiting for admin approval.",
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Reject pending student enrollment request as faculty
exports.rejectEnrollmentRequest = async (req, res) => {
  try {
    const requestDoc = await EnrollmentRequest.findOne({
      _id: req.params.id,
      faculty: req.user.id,
    });

    if (!requestDoc || requestDoc.overallStatus !== "PENDING") {
      return res.status(404).json({ message: "Enrollment request not found" });
    }

    requestDoc.facultyStatus = "REJECTED";
    requestDoc.facultyReviewer = req.user.id;
    requestDoc.facultyReviewedAt = new Date();
    requestDoc.overallStatus = "REJECTED";
    await requestDoc.save();

    res.json({ message: "Enrollment request rejected" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Delete assigned student and related details
exports.deleteStudent = async (req, res) => {
  try {
    const access = await ensureManagedStudent(req.params.id, req.user.id);
    if (!access.ok) {
      return res.status(access.code).json({ message: access.message });
    }

    const hasOtherRole = access.student.roles.some((r) => r !== "STUDENT");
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

// Review project
exports.reviewProject = async (req, res) => {
  try {
    const { projectId, status, comment, week, mark } = req.body;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: "Project not found" });

    if (project.faculty.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not your assigned student" });
    }

    project.status = status;
    if (comment !== undefined) {
      project.reviewComment = comment;
    }
    project.reviewedAt = new Date();

    if (week && mark !== undefined) {
      project.weeklyMarks.push({ week, mark });
    }

    await project.populate("faculty", "name");
    project.reviewHistory = project.reviewHistory || [];
    project.reviewHistory.push({
      title: project.title,
      domain: project.domain,
      abstract: project.abstract,
      file: project.file,
      dueDate: project.dueDate,
      status,
      reviewComment: comment || "",
      reviewedAt: project.reviewedAt,
      facultyName: project.faculty?.name || "",
      weeklyMarks: project.weeklyMarks.map((m) => ({
        week: m.week,
        mark: m.mark,
      })),
    });

    await project.save();

    await Notification.create({
      user: project.student,
      message: `Project ${status}. Faculty comment: ${comment || "N/A"}`,
    });

    res.json({ message: "Review updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
