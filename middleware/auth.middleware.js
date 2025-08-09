const jwt = require("jsonwebtoken");
require("dotenv").config();

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  console.log("Header nhận được:", authHeader);

  if (!authHeader) {
    return res.status(403).json({ message: "Thiếu token xác thực" });
  }

  const token = authHeader.split(" ")[1];
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: "Token không hợp lệ hoặc đã hết hạn" });
    }
    req.user = user;
    next();
  });
};

const isAdmin = (req, res, next) => {
  if (req.user?.role === "admin") return next();
  return res.status(403).json({ message: "Chỉ admin mới được phép truy cập!" });
};

const isAdminOrStaff = (req, res, next) => {
  if (req.user?.role === "admin" || req.user?.role === "staff") {
    return next();
  }
  return res.status(403).json({ message: "Chỉ admin hoặc staff được phép truy cập!" });
};

module.exports = {
  verifyToken,
  isAdmin,
  isAdminOrStaff
};
