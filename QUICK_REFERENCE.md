# 🚀 Quick Reference Guide

## What's New

Your e-commerce platform now includes two AI-powered recommendation algorithms:

1. **Collaborative Filtering** - Smart personalized product recommendations
2. **Apriori Algorithm** - "Frequently Bought Together" suggestions

---

## ⚡ Quick Start (5 minutes)

### 1. Start the server
```bash
npm run dev
```

### 2. Test Collaborative Filtering
- Go to `http://localhost:5001/page/home`
- Log in with your account
- You'll see personalized recommendations (if you've rated products)

### 3. Test Apriori Algorithm  
- Go to any product detail page: `http://localhost:5001/page/products/{PRODUCT_ID}`
- You'll see "Frequently Bought Together" section
- Shows products often bought with this item

---

## 📚 Documentation Files

| File | What it contains |
|------|-----------------|
| `IMPLEMENTATION_SUMMARY.md` | Complete overview of what was added |
| `ALGORITHMS_GUIDE.md` | Deep dive into how algorithms work |
| `SETUP.md` | Detailed setup and troubleshooting |
| `QUICK_REFERENCE.md` | This file - quick answers |

---

## 🔌 API Endpoints

### Get Recommendations (Requires Login)
```
GET /api/products/recommendations/for-me?limit=5
Authorization: Bearer <your_token>
```
**Returns**: Products recommended for logged-in user

### Get Associated Products (Public)
```
GET /api/products/{productId}/associations?limit=5
```
**Returns**: Products frequently bought together with this product

---

## 📁 New/Modified Files

**New Backend:**
- `src/services/collaborativeFiltering.js`
- `src/services/apriori.js`

**Modified Backend:**
- `src/controllers/productController.js` (added 2 handlers)
- `src/routes/productRoute.js` (added 2 routes)

**Modified Frontend:**
- `views/home.hbs` (added recommendations section)
- `views/product.hbs` (added associations section)

---

## 🎯 Algorithms Explained Simply

### Collaborative Filtering
**What it does:**
- Finds users similar to you (based on ratings)
- Recommends products those similar users liked
- Shows products you haven't rated yet

**You need:**
- At least 2-3 user accounts
- Each user should rate 2-3 products
- Some ratings should overlap between users

### Apriori
**What it does:**
- Looks at past orders
- Finds products bought together
- Shows most popular combinations

**You need:**
- Orders with multiple items
- Orders marked as "Delivered"
- At least 10 orders (more is better)

---

## 🧪 Testing Without Real Data

### Create Test Data via API

**1. Create users** (register 3-4 accounts)
```
POST /api/auth/register
```

**2. Rate products** (as each user)
```
POST /api/products/{productId}/rate
Body: { "value": 4 }
```

**3. Create orders** (with multiple items)
- Use your app's normal checkout
- Make sure order status is "Delivered"

**4. Test recommendations**
- CF: Visit home page when logged in
- Apriori: Visit any product detail page

---

## ⚙️ How to Customize

### Make CF stricter (fewer recommendations)
Edit: `src/services/collaborativeFiltering.js`
```javascript
// Line ~32: Change minSimilarity from 0.3 to 0.5
async findSimilarUsers(userId, minSimilarity = 0.5) {
```

### Make CF looser (more recommendations)
```javascript
// Change minSimilarity from 0.3 to 0.1
async findSimilarUsers(userId, minSimilarity = 0.1) {
```

### Change number of recommendations
Edit: `src/controllers/productController.js`
```javascript
// Line 640: Change default limit
const limit = parseInt(req.query.limit) || 10;  // was 5
```

---

## 🔍 Common Questions

**Q: Why don't I see recommendations?**
A: You need to rate products first, and other users need to have similar ratings.

**Q: Why are "Frequently Bought Together" empty?**
A: You need orders with multiple items marked as "Delivered".

**Q: How accurate are these?**
A: Very accurate with enough data (20+ users for CF, 50+ orders for Apriori).

**Q: Can I use these in production?**
A: Yes! Recommend adding caching (Redis) for better performance.

**Q: How do I disable an algorithm?**
A: Simply remove the route from `src/routes/productRoute.js`.

---

## 🚨 Error Fixes

| Error | Fix |
|-------|-----|
| 401 Unauthorized | Make sure you're logged in for CF endpoint |
| No recommendations | Create more user ratings |
| Empty associations | Create orders with multiple items |
| Slow responses | Reduce `limit` parameter or add caching |

---

## 📊 Performance Tips

1. **For Production:**
   - Add Redis caching for recommendations
   - Pre-compute recommendations daily
   - Add database indexes

2. **For Faster Responses:**
   - Reduce `limit` (e.g., 3 instead of 5)
   - Use smaller `minSupport` for Apriori
   - Cache results for 1 hour

3. **For Accuracy:**
   - Collect more user data
   - Increase `minSimilarity` threshold
   - Add more orders for Apriori

---

## 🎓 Next Steps

1. **Read** the documentation files
2. **Test** the endpoints with your data
3. **Customize** thresholds if needed
4. **Deploy** to production
5. **Monitor** recommendation quality

---

## 📞 Need Help?

1. Check `SETUP.md` for troubleshooting
2. Check `ALGORITHMS_GUIDE.md` for technical details
3. Check `IMPLEMENTATION_SUMMARY.md` for overview
4. Review code comments in service files

---

## ✅ What Works

- ✅ Collaborative Filtering algorithm fully implemented
- ✅ Apriori algorithm fully implemented
- ✅ Frontend UI integrated and working
- ✅ API endpoints ready to use
- ✅ Error handling and validation included
- ✅ Authentication where needed
- ✅ No breaking changes to existing code

---

## 🎉 You're All Set!

Your e-commerce platform now has intelligent recommendations. Users will see:
- **Personalized products** on home page
- **Smart suggestions** on product pages
- **Better shopping experience**

Start testing and enjoy! 🚀
