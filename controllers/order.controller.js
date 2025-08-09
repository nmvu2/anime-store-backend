// controllers/order.controller.js
const db = require("../models");
const Order = db.order;
const OrderItem = db.orderItem;
const Cart = db.cart;
const Product = db.product;
const Promotion = db.promotion;
const User = db.user;

// ➕ Tạo đơn hàng từ giỏ hàng
const createOrder = async (req, res) => {
  const userId = req.user.id;
  const { name, email, phone, address, paymentMethod } = req.body;

  if (!paymentMethod || !phone || !address) {
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ thông tin đặt hàng!" });
  }

  try {
    const cartItems = await Cart.findAll({
      where: { userId },
      include: [
        {
          model: Product,
          as: "Product",
          include: [
            {
              model: Promotion,
              as: "promotion",
              attributes: ["discount", "startDate", "endDate"]
            }
          ]
        }
      ]
    });

    if (cartItems.length === 0) {
      return res.status(400).json({ message: "Giỏ hàng trống!" });
    }

    const now = new Date();
    let totalAmount = 0;

    const orderItemsData = cartItems.map((item) => {
      const product = item.Product;
      if (!product) return null;

      const basePrice = parseFloat(product.price);
      let finalPrice = basePrice;

      const promo = product.promotion;
      if (
        promo &&
        new Date(promo.startDate) <= now &&
        new Date(promo.endDate) >= now
      ) {
        finalPrice = basePrice - basePrice * (promo.discount / 100);
      }

      const itemTotal = finalPrice * item.quantity;
      totalAmount += itemTotal;

      return {
        productId: product.id,
        quantity: item.quantity,
        price: parseFloat(finalPrice.toFixed(2))
      };
    }).filter(Boolean);

    const newOrder = await Order.create({
      userId,
      name,
      email,
      phone,
      address,
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      paymentMethod,
      status: "pending"
    });

    for (const item of orderItemsData) {
      await OrderItem.create({
        orderId: newOrder.id,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price
      });
    }

    await Cart.destroy({ where: { userId } });

    res.status(201).json({
      message: "Tạo đơn hàng thành công!",
      orderId: newOrder.id,
      totalAmount: newOrder.totalAmount
    });
  } catch (err) {
    console.error("❌ Lỗi tạo đơn hàng:", err);
    res.status(500).json({ message: "Lỗi khi tạo đơn hàng!", error: err.message });
  }
};

// 📋 Admin/Staff: Lấy tất cả đơn hàng
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      include: [
        {
          model: OrderItem,
          as: "items",
          include: [{ model: Product, as: "product" }]
        },
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"]
        }
      ],
      order: [["createdAt", "DESC"]]
    });

    res.status(200).json(orders);
  } catch (err) {
    res.status(500).json({ message: "Lỗi khi lấy danh sách đơn hàng!", error: err.message });
  }
};

// 👤 Người dùng: Lấy đơn hàng của mình
const getMyOrders = async (req, res) => {
  const userId = req.user.id;
  try {
    const orders = await Order.findAll({
      where: { userId },
      include: [
        {
          model: OrderItem,
          as: "items",
          include: [{ model: Product, as: "product" }]
        }
      ],
      order: [["createdAt", "DESC"]]
    });
    res.status(200).json(orders);
  } catch (err) {
    res.status(500).json({ message: "Lỗi khi lấy đơn hàng của bạn!", error: err.message });
  }
};

// 🔍 Xem chi tiết đơn hàng (check quyền)
const getOrderById = async (req, res) => {
  const { id } = req.params;

  try {
    const order = await Order.findByPk(id, {
      include: [
        {
          model: OrderItem,
          as: "items",
          include: [{ model: Product, as: "product" }]
        },
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "email"]
        }
      ]
    });

    if (!order) {
      return res.status(404).json({ message: "Không tìm thấy đơn hàng!" });
    }

    // Nếu chỉ được phép xem đơn của mình → chặn nếu không phải chủ đơn
    if (req.onlyOwnOrder && order.userId !== req.user.id) {
      return res.status(403).json({ message: "Bạn không có quyền xem đơn hàng này!" });
    }

    res.status(200).json(order);
  } catch (err) {
    res.status(500).json({ message: "Lỗi khi lấy chi tiết đơn hàng!", error: err.message });
  }
};

// 🔄 Cập nhật trạng thái đơn hàng
const updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const allowedStatus = ["pending", "confirmed", "shipped", "cancelled"];
  if (!allowedStatus.includes(status)) {
    return res.status(400).json({ message: "Trạng thái không hợp lệ!" });
  }

  try {
    const order = await Order.findByPk(id);
    if (!order) return res.status(404).json({ message: "Không tìm thấy đơn hàng!" });

    order.status = status;
    await order.save();

    res.status(200).json({ message: "Cập nhật trạng thái thành công!", order });
  } catch (err) {
    res.status(500).json({ message: "Lỗi khi cập nhật trạng thái!", error: err.message });
  }
};

module.exports = {
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus
};
