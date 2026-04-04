import axios from "axios";
import crypto from "crypto";

const generateSignature = (data, secretKey) => {
  const message = `total_amount=${data.total_amount},transaction_uuid=${data.transaction_uuid},product_code=${data.product_code}`;
  const signature = crypto
    .createHmac("sha256", secretKey)
    .update(message)
    .digest("base64");
  return signature;
};

const payViaEsewa = async (data) => {
  const { amount, orderId, orderName, customerInfo, returnUrl, websiteUrl } = data;

  if (!amount) throw { message: "Amount is required." };
  if (!orderId) throw { message: "Order id is required." };
  if (!orderName) throw { message: "Order name is required." };

  const transactionUuid = `txn-${orderId}-${Date.now()}`;
  const productCode = process.env.ESEWA_PRODUCT_CODE || "EPAYTEST";
  const secretKey = process.env.ESEWA_SECRET_KEY;

  if (!secretKey) {
    throw { message: "Esewa secret key is not configured" };
  }

  const signatureData = {
    total_amount: Math.round(amount),
    transaction_uuid: transactionUuid,
    product_code: productCode,
  };

  const signature = generateSignature(signatureData, secretKey);

  // Return the data for frontend to make the request
  return {
    payload: {
      total_amount: Math.round(amount),
      transaction_uuid: transactionUuid,
      product_code: productCode,
      signature: signature,
      signed_field_names: "total_amount,transaction_uuid,product_code",
    },
    esewaUrl: process.env.ESEWA_URL || "https://epay.esewa.com.np/api/epay/main/v2/form",
    orderId: orderId,
    returnUrl: returnUrl,
  };
};

export default payViaEsewa;
