const router = require('express').Router();
const { authMiddleware } = require('../middleware/auth');
const { getDb } = require('../database/init');

// GET /api/wishlist
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const items = db.prepare(`
    SELECT wi.id, wi.created_at,
      p.id as product_id, p.name, p.price, p.original_price, p.brand, p.images, p.rating, p.category_name, p.stock
    FROM wishlist_items wi JOIN products p ON wi.product_id = p.id
    WHERE wi.user_id = ?
    ORDER BY wi.created_at DESC
  `).all(req.user.id).map(item => ({
    ...item,
    images: (() => { try { return JSON.parse(item.images || '[]'); } catch { return []; } })(),
    discount_pct: item.original_price > item.price ? Math.round((1 - item.price / item.original_price) * 100) : 0,
  }));

  res.json({ items, total: items.length });
});

// POST /api/wishlist
router.post('/', authMiddleware, (req, res) => {
  const { product_id } = req.body;
  if (!product_id) return res.status(400).json({ error: 'product_id is required' });

  const db = getDb();
  try {
    db.prepare('INSERT INTO wishlist_items (user_id, product_id) VALUES (?, ?)').run(req.user.id, product_id);
    res.json({ message: 'Added to wishlist!' });
  } catch {
    res.status(409).json({ error: 'Already in wishlist' });
  }
});

// DELETE /api/wishlist/:productId
router.delete('/:productId', authMiddleware, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?').run(req.user.id, req.params.productId);
  res.json({ message: 'Removed from wishlist' });
});

module.exports = router;
