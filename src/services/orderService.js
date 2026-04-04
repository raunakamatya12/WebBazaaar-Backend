import {
  ORDER_STATUS_CONFIRMED,
  ORDER_STATUS_PENDING,
} from "../constants/orderStatus.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import payViaKhalti from "../utils/khalti.js";
import payViaEsewa from "../utils/esewa.js";
import paymentService from "./paymentService.js";

const getAllOrders = async (query) => {
  const statusQuery = query.status ? { status: query.status } : {};

  return await Order.find(statusQuery)
    .sort({ createdAt: -1 })
    .populate("orderItems.product")
    .populate("user", ["name", "email", "phone", "address"])
    .populate("payment", ["paymentMethod", "status"])
    .lean();
};

const getOrdersByUser = async (query, userId) => {
  return await Order.find({
    user: userId,
    status: query?.status || ORDER_STATUS_PENDING,
  })
    .sort({ createdAt: -1 })
    .populate("orderItems.product")
    .populate("user", ["name", "email", "phone", "address"])
    .populate("payment", ["paymentMethod", "status"])
    .lean();
};

const getOrderById = async (id) => {
  const order = await Order.findById(id)
    .populate("orderItems.product")
    .populate("user", ["name", "email", "phone", "address"]);

  if (!order) {
    throw {
      statusCode: 404,
      message: "Order not found.",
    };
  }

  return order;
};

const createOrder = async (data) => {
  // Check stock availability and decrement
  for (const item of data.orderItems) {
    const product = await Product.findById(item.product);
    if (!product) {
      throw {
        statusCode: 404,
        message: `Product ${item.product} not found.`,
      };
    }
    if (product.stock < item.quantity) {
      throw {
        statusCode: 400,
        message: `Insufficient stock for product ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`,
      };
    }
  }

  // Decrement stock
  for (const item of data.orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: -item.quantity }
    });
  }

  data.orderNumber = crypto.randomUUID();

  return await Order.create(data);
};

// Initiate payment
const checkoutOrder = async (id, data) => {
  const order = await Order.findById(id).populate("user", [
    "name",
    "email",
    "phone",
  ]);

  if (!order) {
    throw {
      statusCode: 404,
      message: "Order not found.",
    };
  }

  //initiate khalti payment
  return await payViaKhalti({
    returnUrl: data.returnUrl,
    websiteUrl: data.websiteUrl,
    amount: order.totalPrice,
    orderId: order.id,
    orderName: order.orderNumber,
    customerInfo: order.user,
  });
};

// Initiate Esewa payment
const checkoutOrderEsewa = async (id, data) => {
  const order = await Order.findById(id).populate("user", [
    "name",
    "email",
    "phone",
  ]);

  if (!order) {
    throw {
      statusCode: 404,
      message: "Order not found.",
    };
  }

  // Initiate Esewa payment
  return await payViaEsewa({
    amount: order.totalPrice,
    orderId: order.id,
    orderName: order.orderNumber,
    customerInfo: order.user,
    returnUrl: data.returnUrl,
    websiteUrl: data.websiteUrl,
  });
};

const updateOrderStatus = async (id, status) => {
  return await Order.findByIdAndUpdate(
    id,
    {
      status,
    },
    { new: true }
  );
};

const deleteOrder = async (id) => {
  return await Order.findByIdAndDelete(id);
};

const confirmOrder = async (id, data) => {
  const order = await Order.findById(id);

  if (!order) {
    throw {
      statusCode: 404,
      message: "Order not found.",
    };
  }

  const isPaymentSuccess = data.status == "completed";

  await paymentService.createPayment({
    amount: order.totalPrice,
    paymentMethod: data.paymentMethod || "online",
    status: isPaymentSuccess ? "completed" : "failed",
    order: id,
    transactionId: data.transactionId,
  });

  if (!isPaymentSuccess) {
    throw {
      statusCode: 400,
      message: "Payment failed",
    };
  }

  return await Order.findByIdAndUpdate(
    id,
    { status: ORDER_STATUS_CONFIRMED },
    { new: true }
  );
};

export default {
  getAllOrders,
  createOrder,
  getOrdersByUser,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
  checkoutOrder,
  checkoutOrderEsewa,
  confirmOrder,
};
