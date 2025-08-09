const router = require("express").Router();
const addressController = require("../controllers/userAddress.controller");
const { verifyToken } = require("../middleware/auth.middleware");

// 📌 Lấy tất cả địa chỉ của user (dùng trong checkout)
router.get("/", verifyToken, addressController.getMyAddresses);

// ✅ Thêm địa chỉ mới
router.post("/", verifyToken, addressController.addAddress);

// ✏️ Cập nhật địa chỉ (dùng để chỉnh sửa)
router.put("/:id", verifyToken, addressController.updateAddress);

// ❌ Xoá địa chỉ
router.delete("/:id", verifyToken, addressController.deleteAddress);

// 🔍 (Tuỳ chọn) Lấy 1 địa chỉ theo ID (dùng khi edit modal)
router.get("/:id", verifyToken, addressController.getAddressById);

module.exports = router;
