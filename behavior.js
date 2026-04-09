const router = require('express').Router();
const { authMiddleware } = require('../middleware/auth');
const { getDb } = require('../database/init');

const VALID_EVENTS = ['view', 'click', 'add_to_cart', 'add_to_wishlist', 'purchase', 'remove_from_cart', 'search_click'];
const EVENT_WEIGHTS = { view: 1, search_click: 1.5, click: 1.5, add_to_wishlist: 3, add_to_cart: 4, purchase: 5, remove_from_cart: -1 };

// POST /api/behavior/track
router.post('/track', authMiddleware, (req, res) => {
  const { product_id, event_type, session_id } = req.body;

  if (!product_id || !event_type) {
    return res.status(400).json({ error: 'product_id and event_type are required' });
  }
  if (!VALID_EVENTS.includes(event_type)) {
    return res.status(400).json({ error: `Invalid event_type. Use: ${VALID_EVENTS.join(', ')}` });
  }

  const db = getDb();
  const product = db.prepare('SELECT category_name FROM products WHERE id = ?').get(product_id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  db.prepare(`
    INSERT INTO user_behaviors (user_id, product_id, event_type, category_name, session_id, weight)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    req.user.id,
    product_id,
    event_type,
    product.category_name,
    session_id || null,
    EVENT_WEIGHTS[event_type] || 1
  );

  res.json({ tracked: true });
});

// POST /api/behavior/track-batch - batch tracking for performance
router.post('/track-batch', authMiddleware, (req, res) => {
  const { events } = req.body;
  if (!Array.isArray(events) || events.length === 0) {
    return res.status(400).json({ error: 'events array is required' });
  }

  const db = getDb();
  const insert = db.prepare(`
    INSERT INTO user_behaviors (user_id, product_id, event_type, category_name, session_id, weight)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const batchInsert = db.transaction((evts) => {
    for (const e of evts.slice(0, 50)) { // Max 50 events per batch
      if (!e.product_id || !VALID_EVENTS.includes(e.event_type)) continue;
      const product = db.prepare('SELECT category_name FROM products WHERE id = ?').get(e.product_id);
      if (!product) continue;
      insert.run(req.user.id, e.product_id, e.event_type, product.category_name, e.session_id || null, EVENT_WEIGHTS[e.event_type] || 1);
    }
  });

  batchInsert(events);
  res.json({ tracked: true, count: events.length });
});

module.exports = router;
