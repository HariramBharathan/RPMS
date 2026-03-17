module.exports = (role) => (req, res, next) => {
  if (!req.user.roles.includes(role)) {
    return res.status(403).json({ message: "Access denied" });
  }
  next();
};
