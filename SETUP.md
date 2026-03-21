# Setup Instructions for Algorithms Integration

## Quick Start

### 1. Files Added/Modified

**New Backend Files:**
- `/src/services/collaborativeFiltering.js` - User-based collaborative filtering algorithm
- `/src/services/apriori.js` - Apriori market basket analysis algorithm

**Modified Files:**
- `/src/controllers/productController.js` - Added recommendation endpoints
- `/src/routes/productRoute.js` - Added algorithm routes
- `/views/home.hbs` - Added personalized recommendations section
- `/views/product.hbs` - Added frequently bought together section

**Documentation:**
- `/ALGORITHMS_GUIDE.md` - Detailed algorithm documentation

### 2. Start the Server

```bash
npm run dev
# or
npm start
```

The server will run on `http://localhost:5001`

### 3. Test the API Endpoints

#### Test Collaborative Filtering (Personalized Recommendations):
```bash
# First, get an auth token by logging in
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Then use the token to get recommendations
curl http://localhost:5001/api/products/recommendations/for-me?limit=5 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Test Apriori (Frequently Bought Together):
```bash
# Get a product ID first (list all products)
curl http://localhost:5001/api/products

# Then get associated products
curl http://localhost:5001/api/products/{PRODUCT_ID}/associations?limit=5
```

### 4. Frontend Usage

**Home Page:**
- Navigate to `/page/home`
- If logged in, you'll see "Recommended For You" section
- Recommendations are based on similar users' ratings

**Product Detail Page:**
- Navigate to `/page/products/{PRODUCT_ID}`
- You'll see "Frequently Bought Together" section
- Shows products commonly bought with the current product

### 5. How the Algorithms Work

**Collaborative Filtering:**
1. Finds users with similar rating patterns to you
2. Looks at products those similar users rated highly
3. Recommends those products if you haven't rated them yet

**Apriori:**
1. Analyzes all completed orders
2. Finds product combinations that appear together frequently
3. Ranks them by how often they're bought together

### 6. Required Data for Algorithms

**For Collaborative Filtering to work:**
- Multiple users must exist in the database
- Users should have rated at least 2-3 products
- Multiple ratings should exist for same products (from different users)

**For Apriori to work:**
- Orders with multiple items must exist
- Orders should have status = "Delivered"
- Product history in orders

### 7. Generate Test Data (Optional)

To populate test data, you can:

1. **Create multiple user accounts**
2. **Rate different products as each user:**
   - User 1 rates Product A (5 stars), Product B (4 stars)
   - User 2 rates Product A (4 stars), Product B (5 stars), Product C (3 stars)
   - User 3 rates Product C (4 stars), Product D (5 stars)

3. **Create orders with multiple items:**
   - Order 1: Product A + Product B (Delivered)
   - Order 2: Product A + Product B + Product C (Delivered)
   - Order 3: Product C + Product D (Delivered)

### 8. Troubleshooting

**"No recommendations available yet":**
- Not enough users with ratings
- No similar users found
- Solution: Rate more products as different users

**"No associated products found":**
- Not enough order history
- Orders don't have multiple items
- Solution: Create orders with multiple products

**API returns 401 Unauthorized:**
- Make sure you're logged in
- Check that token is valid and not expired
- For Apriori endpoint, token is not required

**Slow performance:**
- Reduce number of users/orders in database
- Lower limit parameter (?limit=3 instead of ?limit=10)
- Consider database indexing

### 9. Production Considerations

1. **Caching**: Implement Redis for caching recommendations
2. **Batch Processing**: Pre-compute recommendations during off-peak hours
3. **Scaling**: Consider distributed computing for large datasets
4. **Accuracy**: Monitor recommendation quality
5. **Performance**: Add database indexes on ratings and orders

### 10. Customization

**Adjust recommendation algorithms:**

Edit `/src/services/collaborativeFiltering.js`:
```javascript
// Line: await this.findSimilarUsers(userId, minSimilarity = 0.3)
// Change minSimilarity value (0-1, higher = stricter)

// Line: getRecommendations(userId, limit = 5)
// Change limit value for more/fewer recommendations
```

Edit `/src/services/apriori.js`:
```javascript
// Line: generateFrequentItemsets(minSupport = 0.2)
// Change minSupport value (0-1, higher = stricter)

// Line: generateAssociationRules(minConfidence = 0.5)
// Change minConfidence value (0-1, higher = stricter)
```

### 11. API Response Examples

**Collaborative Filtering Response:**
```json
{
  "success": true,
  "algorithm": "User-Based Collaborative Filtering",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Laptop",
      "price": 50000,
      "category": "Electronics",
      "averageRating": "4.5",
      "ratingsCount": 5
    },
    {
      "_id": "507f1f77bcf86cd799439012",
      "name": "Wireless Mouse",
      "price": 2000,
      "category": "Accessories",
      "averageRating": "4.8",
      "ratingsCount": 8
    }
  ]
}
```

**Apriori Response:**
```json
{
  "success": true,
  "algorithm": "Apriori - Market Basket Analysis",
  "productId": "507f1f77bcf86cd799439011",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439020",
      "name": "USB-C Cable",
      "price": 500,
      "category": "Accessories",
      "averageRating": "4.3"
    }
  ]
}
```

## Support

For issues or questions:
1. Check `/ALGORITHMS_GUIDE.md` for detailed documentation
2. Ensure database connection is working
3. Verify you have the required data in database
4. Check server logs for error messages
