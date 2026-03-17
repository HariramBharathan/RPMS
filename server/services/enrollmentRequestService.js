const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../models/User");

const buildRandomPasswordHash = async () => {
  const randomPassword = crypto.randomBytes(32).toString("hex");
  return bcrypt.hash(randomPassword, 10);
};

const finalizeApprovedEnrollmentRequest = async (requestDoc) => {
  if (!requestDoc) {
    return { completed: false, user: null, request: null };
  }

  if (requestDoc.overallStatus === "REJECTED") {
    return { completed: false, user: null, request: requestDoc };
  }

  const needsFacultyApproval = requestDoc.role === "STUDENT";
  const facultyApproved = needsFacultyApproval
    ? requestDoc.facultyStatus === "APPROVED"
    : true;

  if (requestDoc.adminStatus !== "APPROVED" || !facultyApproved) {
    return { completed: false, user: null, request: requestDoc };
  }

  let user = await User.findOne({ email: requestDoc.email });
  if (user) {
    if (!user.roles.includes(requestDoc.role)) {
      throw new Error("Existing account role mismatch");
    }

    if (
      requestDoc.role === "STUDENT" &&
      (
        !user.assignedFaculty ||
        user.assignedFaculty.toString() !== String(requestDoc.faculty)
      )
    ) {
      user.assignedFaculty = requestDoc.faculty;
      await user.save();
    }
  } else {
    const password = await buildRandomPasswordHash();
    user = await User.create({
      name: requestDoc.name,
      email: requestDoc.email,
      password,
      roles: [requestDoc.role],
      assignedFaculty:
        requestDoc.role === "STUDENT" ? requestDoc.faculty : undefined,
    });
  }

  requestDoc.overallStatus = "APPROVED";
  requestDoc.createdUser = user._id;
  await requestDoc.save();

  return { completed: true, user, request: requestDoc };
};

module.exports = {
  buildRandomPasswordHash,
  finalizeApprovedEnrollmentRequest,
};
