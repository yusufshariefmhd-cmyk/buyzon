const router = require('express').Router();
const { authMiddleware } = require('../middleware/auth');
const { getDb } = require('../database/init');

// GET /api/orders
router.get('/', authMiddleware, (req, res) => {
  const db = getDb();
  const orders = db.prepare(`
    SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC
  `).all(req.user.id);

  const ordersWithItems = orders.map(order => {
    const items = db.prepare(`
      SELECT oi.*, p.name, p.images, p.brand, p.category_name
      FROM order_items oi JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `).all(order.id).map(item => ({
      ...item,
      images: (() => { try { return JSON.parse(item.images || '[]'); } catch { return []; } })(),
    }));
    return { ...order, items };
  });

  res.json({ orders: ordersWithItems, total: ordersWithItems.length });
});

// POST /api/orders - place order from cart
router.post('/', authMiddleware, (req, res) => {
  const { address, payment_method = 'online' } = req.body;
  if (!address) return res.status(400).json({ error: 'Delivery address is required' });

  const db = getDb();
  const cartItems = db.prepare(`
    SELECT ci.*, p.price, p.name, p.stock FROM cart_items ci JOIN products p ON ci.product_id = p.id WHERE ci.user_id = ?
  `).all(req.user.id);

  if (cartItems.length === 0) return res.status(400).json({ error: 'Your cart is empty' });

  // Check stock
  for (const item of cartItems) {
    if (item.stock < item.quantity) {
      return res.status(400).json({ error: `Insufficient stock for "${item.name}"` });
    }
  }

  const total = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);

  const placeOrder = db.transaction(() => {
    // Create order
    const order = db.prepare(`
      INSERT INTO orders (user_id, total_amount, status, address, payment_method)
      VALUES (?, ?, 'placed', ?, ?)
    `).run(req.user.id, total, address, payment_method);

    // Create order items
    const insertItem = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)');
    for (const item of cartItems) {
      insertItem.run(order.lastInsertRowid, item.product_id, item.quantity, item.price);
      // Reduce stock
      db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(item.quantity, item.product_id);
      // Record purchase behavior
      db.prepare(`
        INSERT INTO user_behaviors (user_id, product_id, event_type, category_name, session_id, weight)
        VALUES (?, ?, 'purchase', (SELECT category_name FROM products WHERE id = ?), 'order', 5)
      `).run(req.user.id, item.product_id, item.product_id);
    }

    // Clear cart
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);

    // Add loyalty points (1 point per ₹100)
    const pointsEarned = Math.floor(total / 100);
    db.prepare('UPDATE users SET loyalty_points = loyalty_points + ? WHERE id = ?').run(pointsEarned, req.user.id);

    return { orderId: order.lastInsertRowid, pointsEarned };
  });

  const result = placeOrder();
  res.status(201).json({
    message: 'Order placed successfully! 🎉',
    order_id: result.orderId,
    points_earned: result.pointsEarned,
    total,
  });
});

module.exports = router;
