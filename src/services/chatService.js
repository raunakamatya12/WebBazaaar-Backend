import axios from "axios";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

const getReply = async ({ message, conversationId, user, products = [] }) => {
  // Check if this is a product-related query - prioritize our intelligent parsing
  const productQuery = parseProductQuery(message, products);
  if (productQuery.found) {
    return productQuery.response;
  }

  // If OpenAI is not available, use fallback
  if (!OPENAI_API_KEY) {
    return getFallbackReply(message, products);
  }

  const productInfo = products.length > 0
    ? `\n\nAvailable products:\n${products.map(p => `- ${p.name}: $${p.price} (${p.category})`).join('\n')}`
    : '';

  const systemPrompt = `You are a helpful assistant for an ecommerce site called Web Bazzar. Keep answers concise and helpful.${productInfo}`;

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: String(message) },
  ];

  const payload = {
    model: "gpt-3.5-turbo",
    messages,
    max_tokens: 500,
    temperature: 0.7,
  };

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${OPENAI_API_KEY}`,
  };

  try {
    const resp = await axios.post(OPENAI_URL, payload, { headers });
    const text = resp?.data?.choices?.[0]?.message?.content;
    return text || "";
  } catch (error) {
    console.error("OpenAI API error:", error.response?.status, error.response?.data);

    if (error.response?.status === 429) {
      if (error.response?.data?.error?.code === 'insufficient_quota') {
        console.log("OpenAI quota exceeded, using fallback responses");
        return getFallbackReply(message, products);
      } else {
        throw new Error("Chat service is temporarily rate limited. Please wait a moment and try again.");
      }
    } else if (error.response?.status === 401) {
      console.log("OpenAI auth failed, using fallback responses");
      return getFallbackReply(message, products);
    } else if (error.response?.status === 403) {
      console.log("OpenAI access denied, using fallback responses");
      return getFallbackReply(message, products);
    } else {
      console.log("OpenAI API error, using fallback responses");
      return getFallbackReply(message, products);
    }
  }
};

// Fallback response system when OpenAI is unavailable
const getFallbackReply = (message, products = []) => {
  const msg = message.toLowerCase();

  // Check for specific product queries
  const productQuery = parseProductQuery(message, products);
  if (productQuery.found) {
    return productQuery.response;
  }

  // Product-related queries
  if (msg.includes('product') || msg.includes('show') || msg.includes('buy') || msg.includes('price')) {
    if (products.length > 0) {
      const randomProduct = products[Math.floor(Math.random() * products.length)];
      return `I recommend checking out our ${randomProduct.name} for $${randomProduct.price}. It's in the ${randomProduct.category} category. Would you like to see more products?`;
    } else {
      return "I'd be happy to help you find products! You can browse our categories or search for specific items. What are you looking for?";
    }
  }

  // Order-related queries
  if (msg.includes('order') || msg.includes('track') || msg.includes('status')) {
    return "For order-related questions, please check your account dashboard or contact our support team. You can also visit the Orders page to track your purchases.";
  }

  // Account/help queries
  if (msg.includes('help') || msg.includes('support') || msg.includes('account')) {
    return "I'm here to help! You can browse products, check your orders, or contact our support team. Is there something specific you'd like assistance with?";
  }

  // Greeting responses
  if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey')) {
    return "Hello! Welcome to Web Bazzar. How can I assist you today? Feel free to ask about our products, orders, or any other questions!";
  }

  // Default response
  return "Thanks for your message! I'm here to help with product recommendations, order questions, or general assistance. What would you like to know about our store?";
};

// Parse user query to find specific product requests
const parseProductQuery = (message, products) => {
  const msg = message.toLowerCase().trim();

  // Direct product name matches (highest priority)
  for (const product of products) {
    const productName = product.name.toLowerCase();

    // Exact or close matches
    if (msg.includes(productName) ||
        productName.includes(msg) ||
        // Check for partial matches with significant words
        productName.split(' ').some(word => word.length > 3 && msg.includes(word))) {
      return {
        found: true,
        response: `Here's information about the ${product.name}:
• **Price**: $${product.price}
• **Category**: ${product.category}
• **Description**: ${product.description || 'High-quality product from our collection'}
• **Rating**: ${product.ratings || 'Not rated yet'} stars

Would you like to purchase this item or see similar products?`
      };
    }
  }

  // Category-based queries
  const categoryKeywords = {
    'laptop': ['laptop', 'laptops', 'notebook', 'computer'],
    'mobile': ['mobile', 'phone', 'smartphone', 'cellphone', 'android', 'iphone'],
    'tablet': ['tablet', 'ipad'],
    'headphone': ['headphone', 'headphones', 'earphone', 'earphones', 'audio'],
    'watch': ['watch', 'smartwatch'],
    'camera': ['camera', 'dslr'],
    'gaming': ['gaming', 'game', 'console'],
    'accessory': ['accessory', 'accessories', 'charger', 'case']
  };

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some(keyword => msg.includes(keyword))) {
      const categoryProducts = products.filter(p =>
        p.category.toLowerCase().includes(category) ||
        category.includes(p.category.toLowerCase())
      );

      if (categoryProducts.length > 0) {
        const productList = categoryProducts.slice(0, 5).map(p =>
          `• ${p.name} - $${p.price}`
        ).join('\n');

        const categoryName = category.charAt(0).toUpperCase() + category.slice(1);
        return {
          found: true,
          response: `Here are ${categoryName} products we offer:\n\n${productList}\n\nAsk me about any specific product for more details!`
        };
      }
    }
  }

  // Handle "about" queries for categories
  if (msg.startsWith('about ')) {
    const queryCategory = msg.replace('about ', '').trim();
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(keyword => queryCategory.includes(keyword))) {
        const categoryProducts = products.filter(p =>
          p.category.toLowerCase().includes(category) ||
          category.includes(p.category.toLowerCase())
        );

        if (categoryProducts.length > 0) {
          const productList = categoryProducts.slice(0, 3).map(p =>
            `• ${p.name} - $${p.price}`
          ).join('\n');

          const categoryName = category.charAt(0).toUpperCase() + category.slice(1);
          return {
            found: true,
            response: `Here are our ${categoryName} products:\n\n${productList}\n\nWould you like more details about any of these?`
          };
        }
      }
    }
  }

  // Price queries - enhanced matching
  const priceMatch = msg.match(/price\s+of\s+(.+)|(.+)\s+price|how\s+much\s+(.+)/i);
  if (priceMatch) {
    const productQuery = (priceMatch[1] || priceMatch[2] || priceMatch[3]).trim().toLowerCase();

    for (const product of products) {
      const productName = product.name.toLowerCase();
      // More flexible matching for price queries
      if (productName.includes(productQuery) ||
          productQuery.includes(productName) ||
          // Check for brand/model matches (e.g., "mac book" matches "MacBook")
          productName.replace(/\s+/g, '').includes(productQuery.replace(/\s+/g, '')) ||
          productQuery.replace(/\s+/g, '').includes(productName.replace(/\s+/g, ''))) {
        return {
          found: true,
          response: `The ${product.name} costs $${product.price}. ${product.description ? `Description: ${product.description}` : ''}`
        };
      }
    }
  }

  // Price range queries
  const priceRangeMatch = msg.match(/under\s*\$?(\d+)|below\s*\$?(\d+)|less\s*than\s*\$?(\d+)/i);
  if (priceRangeMatch) {
    const maxPrice = parseInt(priceRangeMatch[1] || priceRangeMatch[2] || priceRangeMatch[3]);
    const affordableProducts = products.filter(p => p.price <= maxPrice);

    if (affordableProducts.length > 0) {
      const productList = affordableProducts.slice(0, 5).map(p =>
        `• ${p.name} - $${p.price} (${p.category})`
      ).join('\n');
      return {
        found: true,
        response: `Here are products under $${maxPrice}:\n\n${productList}\n\nWould you like details about any of these?`
      };
    } else {
      return {
        found: true,
        response: `I couldn't find any products under $${maxPrice}. Our cheapest products start at $${Math.min(...products.map(p => p.price))}. Would you like to see our full catalog?`
      };
    }
  }

  // Rating queries
  if (msg.includes('rating') || msg.includes('rated') || msg.includes('best')) {
    const highRatedProducts = products.filter(p => (p.ratings || 0) >= 4.0).sort((a, b) => (b.ratings || 0) - (a.ratings || 0));

    if (highRatedProducts.length > 0) {
      const productList = highRatedProducts.slice(0, 3).map(p => `• ${p.name} - ${p.ratings || 'N/A'} stars ($${p.price})`).join('\n');
      return {
        found: true,
        response: `Here are our highest-rated products:\n\n${productList}\n\nAsk me about any specific product for more details!`
      };
    }
  }

  return { found: false };
};

export default { getReply };
