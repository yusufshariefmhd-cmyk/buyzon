// ─── cart.js ──────────────────────────────────────────────────────────────────
const cartRouter = require('express').Router();
const { authMiddleware } = require('../middleware/auth');
const { getDb } = require('../database/init');

function parseProduct(p) {
  if (!p) return null;
  return { ...p, images: (() => { try { return JSON.parse(p.images || '[]'); } catch { return []; } })() };
}

// GET /api/cart
cartRouter.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const items = db.prepare(`
    SELECT ci.id, ci.quantity, ci.price_at_add,
      p.id as product_id, p.name, p.price, p.original_price, p.brand, p.images, p.stock, p.category_name
    FROM cart_items ci JOIN products p ON ci.product_id = p.id
    WHERE ci.user_id = ?
  `).all(req.user.id).map(item => ({ ...item, images: (() => { try { return JSON.parse(item.images || '[]'); } catch { return []; } })() }));

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  res.json({ items, total: Math.round(total * 100) / 100, count });
});

// POST /api/cart
cartRouter.post('/', authMiddleware, (req, res) => {
  const { product_id, quantity = 1 } = req.body;
  if (!product_id) return res.status(400).json({ error: 'product_id is required' });

  const db = getDb();
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  if (product.stock < 1) return res.status(400).json({ error: 'Product is out of stock' });

  db.prepare(`
    INSERT INTO cart_items (user_id, product_id, quantity, price_at_add)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = quantity + ?
  `).run(req.user.id, product_id, quantity, product.price, quantity);

  res.json({ message: 'Added to cart!' });
});

// PUT /api/cart/:id
cartRouter.put('/:id', authMiddleware, (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) {
    db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    return res.json({ message: 'Item removed' });
  }
  const db = getDb();
  db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?').run(quantity, req.params.id, req.user.id);
  res.json({ message: 'Cart updated' });
});

// DELETE /api/cart/:id
cartRouter.delete('/:id', authMiddleware, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ message: 'Item removed from cart' });
});

// DELETE /api/cart - clear all
cartRouter.delete('/', authMiddleware, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
  res.json({ message: 'Cart cleared' });
});

module.exports = cartRouter;
