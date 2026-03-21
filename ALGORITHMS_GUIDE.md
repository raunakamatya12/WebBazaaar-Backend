# Algorithms Implementation Guide

This project includes two machine learning algorithms integrated into the e-commerce platform:

## 1. User-Based Collaborative Filtering

### What it does:
- Recommends products to users based on similar users' preferences
- Finds users with similar rating patterns
- Predicts products the current user might like

### How it works:
1. Calculates similarity between users based on common product ratings
2. Finds the most similar users to the current user
3. Recommends products that similar users rated highly but the current user hasn't rated yet

### API Endpoint:
```
GET /api/products/recommendations/for-me?limit=5
Authorization: Bearer <token>
```

### Response:
```json
{
  "success": true,
  "algorithm": "User-Based Collaborative Filtering",
  "data": [
    {
      "_id": "...",
      "name": "Product Name",
      "price": 99.99,
      "category": "Electronics",
      "averageRating": 4.5
    }
  ]
}
```

### Frontend Usage:
The home page automatically displays personalized recommendations for logged-in users using the collaborative filtering algorithm.

---

## 2. Apriori Algorithm (Market Basket Analysis)

### What it does:
- Finds products frequently bought together
- Identifies association rules between products
- Suggests complementary products on product detail pages

### How it works:
1. Analyzes purchase history to find product pairs that appear in orders frequently
2. Calculates support (how often items appear together)
3. Calculates confidence (likelihood of buying Y when buying X)
4. Generates association rules for product recommendations

### API Endpoint:
```
GET /api/products/:productId/associations?limit=5
```

### Response:
```json
{
  "success": true,
  "algorithm": "Apriori - Market Basket Analysis",
  "productId": "...",
  "data": [
    {
      "_id": "...",
      "name": "Associated Product",
      "price": 49.99,
      "category": "Accessories",
      "averageRating": 4.2
    }
  ]
}
```

### Frontend Usage:
The product detail page displays "Frequently Bought Together" recommendations using the Apriori algorithm.

---

## Implementation Details

### Backend Services

**File: `/src/services/collaborativeFiltering.js`**
- `calculateUserSimilarity()`: Computes similarity between two users
- `getUserRatings()`: Retrieves user's product ratings
- `findSimilarUsers()`: Finds users with similar rating patterns
- `getRecommendations()`: Generates recommendations for a user

**File: `/src/services/apriori.js`**
- `generateFrequentItemsets()`: Finds frequently purchased product combinations
- `generateAssociationRules()`: Creates rules for product associations
- `getAssociatedProducts()`: Gets products associated with a given product
- `getFrequentlyBoughtTogether()`: Retrieves products bought together

### Frontend Integration

**Home Page (`/views/home.hbs`):**
- Displays 6 personalized product recommendations
- Uses Collaborative Filtering algorithm
- Requires user authentication
- Automatic loading on page visit

**Product Detail Page (`/views/product.hbs`):**
- Shows "Frequently Bought Together" section
- Uses Apriori algorithm
- Displays up to 5 associated products
- No authentication required

---

## Data Requirements

### For Collaborative Filtering:
- User ratings on products (minimum 2-3 ratings per user recommended)
- Multiple users with overlapping product ratings

### For Apriori:
- Purchase history (orders with multiple items)
- Delivered orders recommended for best results

---

## Configuration & Tuning

### Collaborative Filtering Thresholds:
```javascript
// Minimum similarity score for considering users similar
minSimilarity = 0.3  // Range: 0-1, higher = stricter

// Number of recommendations to return
limit = 5  // Adjustable per request
```

### Apriori Thresholds:
```javascript
// Minimum support level (% of orders)
minSupport = 0.2  // 20% - adjust based on data volume

// Minimum confidence level (% likelihood)
minConfidence = 0.5  // 50% - adjust based on use case
```

---

## Testing the Algorithms

### 1. Test Collaborative Filtering:
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:5001/api/products/recommendations/for-me?limit=5
```

### 2. Test Apriori:
```bash
curl http://localhost:5001/api/products/PRODUCT_ID/associations?limit=5
```

---

## Performance Notes

- **Collaborative Filtering**: O(n²) complexity where n = number of users
- **Apriori**: O(2^m) where m = number of unique products
- Results are computed on-demand; consider caching for production
- Large datasets may need optimization or distributed computing

---

## Future Enhancements

1. **Caching**: Implement Redis cache for frequently requested recommendations
2. **Batch Processing**: Pre-compute recommendations during off-peak hours
3. **Content-Based Filtering**: Combine with product features (brand, category)
4. **Hybrid Approach**: Combine multiple algorithms for better accuracy
5. **Real-time Updates**: Stream recommendations as new data arrives
6. **A/B Testing**: Measure impact on conversion rates

---

## Troubleshooting

### No Recommendations:
- Ensure user has rated at least 1-2 products
- Check that other users exist with similar ratings
- Verify database has order data for Apriori

### Empty Associated Products:
- Ensure products have been purchased in orders
- Check that orders have status="Delivered"
- Verify multiple products in orders

### Performance Issues:
- Reduce minSupport for Apriori (e.g., 0.1 instead of 0.2)
- Implement pagination for large result sets
- Add database indexes on rating and order collections
