import Product from "../models/Product.js";
import Order from "../models/Order.js";

class CollaborativeFilteringService {
  
  // Calculate similarity between two users based on their ratings
  calculateUserSimilarity(user1Ratings, user2Ratings) {
    const commonProducts = [];
    const user1Map = new Map(user1Ratings.map(r => [String(r.product), r.rating]));
    
    user2Ratings.forEach(rating => {
      if (user1Map.has(String(rating.product))) {
        commonProducts.push({
          product: rating.product,
          rating1: user1Map.get(String(rating.product)),
          rating2: rating.rating
        });
      }
    });

    if (commonProducts.length === 0) return 0;

    const sumOfSquares = commonProducts.reduce((sum, item) => {
      return sum + Math.pow(item.rating1 - item.rating2, 2);
    }, 0);

    const similarity = 1 / (1 + Math.sqrt(sumOfSquares));
    return similarity;
  }

  // Get user ratings in a standardized format
  async getUserRatings(userId) {
    const products = await Product.find({
      "ratings.user": userId
    });

    const ratings = [];
    products.forEach(product => {
      const userRating = product.ratings.find(r => String(r.user) === String(userId));
      if (userRating) {
        ratings.push({
          product: product._id,
          rating: userRating.value
        });
      }
    });

    return ratings;
  }

  // Find similar users
  async findSimilarUsers(userId, minSimilarity = 0.3) {
    const userRatings = await this.getUserRatings(userId);
    
    if (userRatings.length === 0) return [];

    const products = await Product.find({
      "ratings.user": { $ne: userId }
    });

    const userSimilarities = {};

    for (const product of products) {
      for (const rating of product.ratings) {
        if (String(rating.user) !== String(userId)) {
          if (!userSimilarities[String(rating.user)]) {
            userSimilarities[String(rating.user)] = [];
          }
          userSimilarities[String(rating.user)].push({
            product: product._id,
            rating: rating.value
          });
        }
      }
    }

    const similarities = [];
    for (const [otherUserId, otherUserRatings] of Object.entries(userSimilarities)) {
      const similarity = this.calculateUserSimilarity(userRatings, otherUserRatings);
      if (similarity >= minSimilarity) {
        similarities.push({
          userId: otherUserId,
          similarity: similarity,
          ratings: otherUserRatings
        });
      }
    }

    return similarities.sort((a, b) => b.similarity - a.similarity);
  }

  // Get recommendations for a user based on collaborative filtering
  async getRecommendations(userId, limit = 5) {
    const userRatings = await this.getUserRatings(userId);
    const userRatedProductIds = userRatings.map(r => r.product);

    const similarUsers = await this.findSimilarUsers(userId);

    if (similarUsers.length === 0) {
      // Fallback: return top-rated products the user hasn't rated
      const topProducts = await Product.aggregate([
        { $match: { _id: { $nin: userRatedProductIds } } },
        {
          $addFields: {
            avgRating: {
              $avg: "$ratings.value"
            }
          }
        },
        { $sort: { avgRating: -1 } },
        { $limit: limit }
      ]);
      return topProducts;
    }

    // Calculate weighted scores for products
    const productScores = {};

    similarUsers.forEach(similarUser => {
      similarUser.ratings.forEach(rating => {
        if (!userRatedProductIds.includes(String(rating.product))) {
          const productId = String(rating.product);
          if (!productScores[productId]) {
            productScores[productId] = { totalScore: 0, totalWeight: 0 };
          }
          productScores[productId].totalScore += rating.rating * similarUser.similarity;
          productScores[productId].totalWeight += similarUser.similarity;
        }
      });
    });

    // Calculate weighted average scores
    const recommendations = Object.entries(productScores)
      .map(([productId, scores]) => ({
        productId,
        score: scores.totalScore / scores.totalWeight
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    // Fetch product details
    const recommendedProducts = await Promise.all(
      recommendations.map(rec => Product.findById(rec.productId))
    );

    return recommendedProducts.filter(p => p !== null);
  }
}

export default new CollaborativeFilteringService();
