const router = require('express').Router();
const { getDb } = require('../database/init');
const { optionalAuth } = require('../middleware/auth');

// Helper to parse product JSON fields
function parseProduct(p) {
  if (!p) return null;
  return {
    ...p,
    tags: JSON.parse(p.tags || '[]'),
    images: JSON.parse(p.images || '[]'),
    mood_tags: JSON.parse(p.mood_tags || '[]'),
  };
}

// GET /api/products - list with optional filters
router.get('/', optionalAuth, (req, res) => {
  const { category, brand, min_price, max_price, sort, featured, is_new, limit = 20, offset = 0 } = req.query;

  let query = 'SELECT * FROM products WHERE stock > 0';
  const params = [];

  if (category) { query += ' AND category_name = ?'; params.push(category); }
  if (brand) { query += ' AND brand = ?'; params.push(brand); }
  if (min_price) { query += ' AND price >= ?'; params.push(Number(min_price)); }
  if (max_price) { query += ' AND price <= ?'; params.push(Number(max_price)); }
  if (featured === '1') { query += ' AND is_featured = 1'; }
  if (is_new === '1') { query += ' AND is_new = 1'; }

  const sortMap = {
    price_asc: 'price ASC',
    price_desc: 'price DESC',
    rating: 'rating DESC',
    newest: 'created_at DESC',
    popular: 'review_count DESC',
  };
  query += ` ORDER BY ${sortMap[sort] || 'is_featured DESC, rating DESC'}`;
  query += ' LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const db = getDb();
  const products = db.prepare(query).all(...params).map(parseProduct);
  const total = db.prepare('SELECT COUNT(*) as c FROM products WHERE stock > 0').get().c;

  res.json({ products, total, limit: Number(limit), offset: Number(offset) });
});

// GET /api/products/search?q=
router.get('/search', optionalAuth, (req, res) => {
  const { q, limit = 20, offset = 0 } = req.query;
  if (!q || q.trim().length < 1) {
    return res.status(400).json({ error: 'Search query is required' });
  }

  const db = getDb();
  const term = `%${q.trim()}%`;
  const products = db.prepare(`
    SELECT * FROM products
    WHERE stock > 0 AND (
      name LIKE ? OR
      description LIKE ? OR
      brand LIKE ? OR
      category_name LIKE ? OR
      tags LIKE ?
    )
    ORDER BY
      CASE WHEN name LIKE ? THEN 0 ELSE 1 END,
      rating DESC
    LIMIT ? OFFSET ?
  `).all(term, term, term, term, term, term, Number(limit), Number(offset)).map(parseProduct);

  res.json({ products, query: q, total: products.length });
});

// GET /api/products/categories
router.get('/categories', (_req, res) => {
  const db = getDb();
  const categories = db.prepare('SELECT * FROM categories ORDER BY id').all();
  const counts = db.prepare('SELECT category_name, COUNT(*) as count FROM products GROUP BY category_name').all();
  const countMap = Object.fromEntries(counts.map(c => [c.category_name, c.count]));

  res.json({
    categories: categories.map(c => ({
      ...c,
      product_count: countMap[c.name] || 0,
    }))
  });
});

// GET /api/products/featured
router.get('/featured', (_req, res) => {
  const db = getDb();
  const products = db.prepare('SELECT * FROM products WHERE is_featured = 1 AND stock > 0 ORDER BY rating DESC LIMIT 8').all().map(parseProduct);
  res.json({ products });
});

// GET /api/products/:id
router.get('/:id', optionalAuth, (req, res) => {
  const db = getDb();
  const product = parseProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id));

  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  // Get reviews
  const reviews = db.prepare(`
    SELECT r.*, u.name as user_name
    FROM reviews r
    JOIN users u ON r.user_id = u.id
    WHERE r.product_id = ?
    ORDER BY r.created_at DESC
    LIMIT 10
  `).all(req.params.id);

  // Similar products (same category)
  const similar = db.prepare(`
    SELECT * FROM products
    WHERE category_name = ? AND id != ? AND stock > 0
    ORDER BY rating DESC LIMIT 8
  `).all(product.category_name, product.id).map(parseProduct);

  res.json({ product, reviews, similar });
});

// POST /api/products/:id/review
router.post('/:id/review', require('../middleware/auth').authMiddleware, (req, res) => {
  const { rating, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  const db = getDb();
  try {
    db.prepare('INSERT OR REPLACE INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)').run(req.user.id, req.params.id, rating, comment);

    // Update product avg rating
    const avg = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM reviews WHERE product_id = ?').get(req.params.id);
    db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(
      Math.round(avg.avg * 10) / 10, avg.cnt, req.params.id
    );

    res.json({ message: 'Review submitted!' });
  } catch {
    res.status(400).json({ error: 'You have already reviewed this product.' });
  }
});

module.exports = router;
