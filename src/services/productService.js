// Database related tasks
import Product from "../models/Product.js";
import uploadFile from "../utils/file.js";
import promptGemini from "../utils/gemini.js";
import { formatProductData } from "../helpers/dataFormatter.js";

// 1. Sort: {fieldName:ORDER} for e.g {price: -1} 1: ASC | -1: DESC
// 2. Limit: Max no. of items

const getAllProducts = async (query, userId) => {
  const sort = JSON.parse(query.sort || "{}");
  const limit = query.limit;
  const offset = query.offset;
  const filters = {};

  const { category, brands, name, min, max } = query;

  if (category) filters.category = category;
  if (brands) {
    const brandItems = brands.split(",");
    filters.brand = { $in: brandItems };
  }
  if (name) {
    filters.name = { $regex: name, $options: "i" };
  }
  if (min) filters.price = { $gte: parseFloat(min) };
  if (max)
    filters.price = {
      ...filters.price,
      $lte: parseFloat(max),
    };

  if (userId) filters.createdBy = userId;

  const products = await Product.find(filters)
    .sort(sort)
    .limit(limit)
    .skip(offset);

  return products;
};

const getProductById = async (id) => {
  const product = await Product.findById(id);

  return formatProductData(product);
};

const createProduct = async (data, files, userId) => {
  let uploadedFiles = [];
  let description = data.description || "";
  
  // Only upload files if provided
  if (files && files.length > 0) {
    uploadedFiles = await uploadFile(files);
  }

  // Try to generate description with Gemini, but don't fail if it errors
  try {
    if (!description) {
      const geminiResponse = await promptGemini(data);
      description = geminiResponse;
    }
  } catch (error) {
    console.warn("⚠️ Gemini description generation failed, using default:", error.message);
    // Use a default description if Gemini fails
    description = `${data.name} - ${data.brand} (${data.category})`;
  }

  return await Product.create({
    ...data,
    stock: data.stock ? parseInt(data.stock) : 10,
    description: description,
    createdBy: userId,
    imageUrls: uploadedFiles?.map((item) => item?.url) || [],
  });
};

const updateProduct = async (id, data, files) => {
  const updateData = data;

  if (files?.length > 0) {
    const uploadedFiles = await uploadFile(files);
    updateData.imageUrls = uploadedFiles.map((item) => item?.url);
  }

  return await Product.findByIdAndUpdate(id, updateData, {
    new: true,
  });
};

const deleteProduct = async (id) => {
  await Product.findByIdAndDelete(id);
};

const getCategories = async () => {
  return await Product.distinct("category");
};

const getBrands = async () => {
  return await Product.distinct("brand");
};

export default {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  getBrands,
};
