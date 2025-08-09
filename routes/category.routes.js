const express = require("express");
const router = express.Router();
const db = require("../models");
const Product = db.product;
const { Sequelize } = require("sequelize");

router.get("/", async (req, res) => {
  try {
    const categories = await Product.findAll({
      attributes: [[Sequelize.fn("DISTINCT", Sequelize.col("category")), "category"]],
      where: { category: { [Sequelize.Op.ne]: null } },
      order: [["category", "ASC"]],
    });

    res.json(categories.map((item) => item.category));
  } catch (err) {
    console.error("Lỗi khi lấy category:", err);
    res.status(500).json({ message: "Lỗi server!" });
  }
});

module.exports = router;
