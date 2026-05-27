import Order from "../models/Order.js";
import Product from "../models/Product.js";

class AprioriService {
  getFallbackKeywords(product) {
    const category = String(product?.category || "").toLowerCase();

    if (category.includes("laptop")) {
      return ["mouse", "keyboard", "headphones", "headset", "charger", "bag", "sleeve"];
    }

    if (category.includes("smartphone")) {
      return ["case", "cover", "charger", "earbuds", "headphones", "screen protector"];
    }

    if (category.includes("headphones") || category.includes("audio")) {
      return ["charger", "case", "adapter", "speaker"];
    }

    return [];
  }

  async getAccessoryFallbackProducts(productId, limit = 5) {
    const product = await Product.findById(productId);
    if (!product) return [];

    const keywords = this.getFallbackKeywords(product);

    const baseCandidates = await Product.find({ _id: { $ne: productId } })
      .sort({ createdAt: -1 })
      .limit(limit * 10);

    const currentCategory = String(product.category || "").toLowerCase();
    const currentBrand = String(product.brand || "").toLowerCase();

    const scoredProducts = baseCandidates
      .map((item) => {
        const itemCategory = String(item.category || "").toLowerCase();
        const itemBrand = String(item.brand || "").toLowerCase();
        const haystack = `${item.name || ""} ${item.category || ""} ${item.brand || ""}`.toLowerCase();

        let score = 0;

        if (currentCategory && itemCategory === currentCategory) score += 100;
        if (currentBrand && itemBrand && itemBrand === currentBrand) score += 30;

        if (keywords.length > 0) {
          score += keywords.reduce((total, keyword, index) => {
            return haystack.includes(keyword)
              ? total + (keywords.length - index) * 10
              : total;
          }, 0);
        }

        return { item, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ item }) => item);

    return scoredProducts;
  }
  
  // Generate frequent itemsets using Apriori algorithm
  async generateFrequentItemsets(minSupport = 0.2) {
    // Get all orders with their items
    const orders = await Order.aggregate([
      {
        $lookup: {
          from: "products",
          localField: "orderItems.product",
          foreignField: "_id",
          as: "products"
        }
      }
    ]);

    if (orders.length === 0) {
      return { itemsets: [], rules: [] };
    }

    // Convert orders to transaction format
    const transactions = orders.map(order => {
      return order.orderItems.map(item => String(item.product)).sort();
    });

    const minSupportCount = Math.ceil(transactions.length * minSupport);

    // Generate 1-itemsets
    const itemCounts = {};
    transactions.forEach(transaction => {
      transaction.forEach(item => {
        itemCounts[item] = (itemCounts[item] || 0) + 1;
      });
    });

    let frequentItemsets = Object.entries(itemCounts)
      .filter(([_, count]) => count >= minSupportCount)
      .map(([item, count]) => ({
        items: [item],
        support: count / transactions.length,
        count
      }));

    if (frequentItemsets.length === 0) {
      return { itemsets: [], rules: [] };
    }

    // Generate larger itemsets
    let currentItemsets = frequentItemsets;
    const allFrequentItemsets = [...frequentItemsets];

    while (currentItemsets.length > 0) {
      const candidates = this.generateCandidates(
        currentItemsets.map(is => is.items)
      );

      const candidateCounts = {};
      candidates.forEach(candidate => {
        candidateCounts[JSON.stringify(candidate)] = 0;
      });

      transactions.forEach(transaction => {
        candidates.forEach(candidate => {
          if (candidate.every(item => transaction.includes(item))) {
            candidateCounts[JSON.stringify(candidate)]++;
          }
        });
      });

      currentItemsets = Object.entries(candidateCounts)
        .filter(([_, count]) => count >= minSupportCount)
        .map(([itemset, count]) => ({
          items: JSON.parse(itemset),
          support: count / transactions.length,
          count
        }));

      if (currentItemsets.length > 0) {
        allFrequentItemsets.push(...currentItemsets);
      }
    }

    return allFrequentItemsets;
  }

  // Generate candidate itemsets
  generateCandidates(itemsets) {
    const candidates = [];
    
    for (let i = 0; i < itemsets.length; i++) {
      for (let j = i + 1; j < itemsets.length; j++) {
        const union = [...new Set([...itemsets[i], ...itemsets[j]])].sort();
        
        if (union.length === itemsets[i].length + 1) {
          const candidateStr = JSON.stringify(union);
          if (!candidates.some(c => JSON.stringify(c) === candidateStr)) {
            candidates.push(union);
          }
        }
      }
    }

    return candidates;
  }

  // Generate association rules from frequent itemsets
  async generateAssociationRules(minConfidence = 0.5) {
    const frequentItemsets = await this.generateFrequentItemsets(0.15);
    const rules = [];

    for (const itemset of frequentItemsets) {
      if (itemset.items.length < 2) continue;

      for (let i = 0; i < itemset.items.length; i++) {
        const antecedent = [itemset.items[i]];
        const consequent = itemset.items.filter((_, idx) => idx !== i);

        // Find support of antecedent
        const antecedentSupport = frequentItemsets.find(
          is => JSON.stringify(is.items.sort()) === JSON.stringify(antecedent.sort())
        )?.support || 0;

        if (antecedentSupport > 0) {
          const confidence = itemset.support / antecedentSupport;

          if (confidence >= minConfidence) {
            rules.push({
              antecedent: antecedent,
              consequent: consequent,
              support: itemset.support,
              confidence: confidence,
              lift: itemset.support / (antecedentSupport * (frequentItemsets.find(
                is => JSON.stringify(is.items.sort()) === JSON.stringify(consequent.sort())
              )?.support || 1))
            });
          }
        }
      }
    }

    return rules.sort((a, b) => b.confidence - a.confidence);
  }

  // Get product associations for a given product
  async getAssociatedProducts(productId, limit = 5) {
    const rules = await this.generateAssociationRules();

    const productIdStr = String(productId);
    const associatedProductIds = new Set();

    for (const rule of rules) {
      if (rule.antecedent.includes(productIdStr)) {
        rule.consequent.forEach(item => associatedProductIds.add(item));
      }
    }

    if (associatedProductIds.size === 0) {
      return this.getAccessoryFallbackProducts(productId, limit);
    }

    const productIds = Array.from(associatedProductIds).slice(0, limit);
    const products = await Product.find({
      _id: { $in: productIds }
    });

    return productIds
      .map(id => products.find(product => String(product._id) === String(id)))
      .filter(Boolean);
  }

  // Get frequently bought together products
  async getFrequentlyBoughtTogether(productId, limit = 5) {
    const mongoose = await import("mongoose");
    const objectId = new mongoose.default.Types.ObjectId(productId);
    
    const orders = await Order.aggregate([
      {
        $match: {
          "orderItems.product": objectId
        }
      },
      {
        $lookup: {
          from: "products",
          localField: "orderItems.product",
          foreignField: "_id",
          as: "products"
        }
      }
    ]);

    if (orders.length === 0) {
      return this.getAccessoryFallbackProducts(productId, limit);
    }

    const productCounts = {};
    orders.forEach(order => {
      const productIds = order.orderItems.map(item => String(item.product));
      
      productIds.forEach(id => {
        if (String(id) !== String(productId)) {
          productCounts[id] = (productCounts[id] || 0) + 1;
        }
      });
    });

    const topProducts = Object.entries(productCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => id);

    const products = await Product.find({
      _id: { $in: topProducts }
    });

    const rankedProducts = topProducts
      .map(id => products.find(product => String(product._id) === String(id)))
      .filter(Boolean);

    const fallbackProducts = await this.getAccessoryFallbackProducts(productId, limit);
    const mergedProducts = [];
    const seenIds = new Set();

    [...fallbackProducts, ...rankedProducts].forEach((product) => {
      const productIdStr = String(product._id);
      if (!seenIds.has(productIdStr)) {
        seenIds.add(productIdStr);
        mergedProducts.push(product);
      }
    });

    return mergedProducts.slice(0, limit);
  }
}

export default new AprioriService();
