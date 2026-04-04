import express from "express";
import {
  addComment,
  getCommentsByProduct,
  deleteComment,
} from "../controllers/CommentController.js";
import auth from "../middlewares/auth.js";
import Order from "../models/Order.js";
import { ORDER_STATUS_DELIVERED } from "../constants/orderStatus.js";

const router = express.Router();

// Check if user can comment on a product
router.get("/:productId/can-comment", auth, async (req, res) => {
  try {
    const productId = req.params.productId;
    const userId = req.user.id;

    // Find any delivered order that contains this product
    const deliveredOrder = await Order.findOne({
      user: userId,
      status: { $in: ["Delivered", "delivered"] },
      "orderItems.product": productId,
    }).lean();

    res.json({ canComment: !!deliveredOrder });
  } catch (err) {
    console.error("Can comment check error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", auth, addComment);
router.get("/:productId", getCommentsByProduct);
router.delete("/:id", auth, deleteComment);

export default router;
