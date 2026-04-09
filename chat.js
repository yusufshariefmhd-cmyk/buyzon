const router = require('express').Router();
const { authMiddleware } = require('../middleware/auth');
const { getDb } = require('../database/init');

// Rule-based intent parser (fallback when no API key)
function parseIntentRuleBased(message) {
  const msg = message.toLowerCase();
  const intent = { categories: [], budgetMax: null, budgetMin: null, keywords: [], mood: null };

  // Budget detection
  const budgetMatch = msg.match(/(?:under|below|less than|upto|up to|within|₹|rs\.?|inr)\s*(\d[\d,]*)/i);
  if (budgetMatch) intent.budgetMax = parseInt(budgetMatch[1].replace(/,/g, ''));

  const betweenMatch = msg.match(/between\s*₹?\s*(\d+)\s*(?:and|to|-)\s*₹?\s*(\d+)/i);
  if (betweenMatch) { intent.budgetMin = parseInt(betweenMatch[1]); intent.budgetMax = parseInt(betweenMatch[2]); }

  // Category detection
  if (/phone|mobile|smartphone|5g|iphone|android/i.test(msg)) intent.categories.push('Electronics');
  if (/laptop|notebook|macbook|computer|pc\b/i.test(msg)) intent.categories.push('Electronics');
  if (/headphone|earphone|earbuds|headset|speaker/i.test(msg)) intent.categories.push('Electronics');
  if (/gaming|game|xbox|playstation|ps5|nintendo/i.test(msg)) intent.categories.push('Gaming');
  if (/shirt|jeans|jacket|hoodie|trouser|pant|men.*cloth/i.test(msg)) intent.categories.push('Fashion Men');
  if (/dress|kurta|saree|blouse|women.*cloth|girl/i.test(msg)) intent.categories.push('Fashion Women');
  if (/shoe|sneaker|footwear|boots|sandal/i.test(msg)) { intent.categories.push('Fashion Men'); intent.categories.push('Fashion Women'); }
  if (/gym|fitness|workout|yoga|dumbbell|protein|supplement/i.test(msg)) intent.categories.push('Sports & Fitness');
  if (/kitchen|cook|appliance|home|decor|bedsheet/i.test(msg)) intent.categories.push('Home & Kitchen');
  if (/book|novel|self.help|read/i.test(msg)) intent.categories.push('Books');

  // Mood keywords
  if (/budget|cheap|affordable|low.price/i.test(msg)) intent.mood = 'budget';
  if (/premium|luxury|best|flagship/i.test(msg)) intent.mood = 'premium';
  if (/gift/i.test(msg)) intent.mood = 'gifting';

  // General keywords
  const words = msg.replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 3);
  intent.keywords = words.slice(0, 5);

  return intent;
}

// POST /api/chat/message
router.post('/message', authMiddleware, async (req, res) => {
  const { message, history = [] } = req.body;
  if (!message || message.trim().length === 0) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const db = getDb();

  try {
    let intent;
    let assistantText;

    // ─── Try Claude API if available ──────────────────────────────────────────
    if (process.env.ANTHROPIC_API_KEY) {
      const Anthropic = require('@anthropic-ai/sdk');
      const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

      const systemPrompt = `You are BUYZEN's AI shopping assistant. Analyze the user's message and respond in two parts:
1. A friendly, helpful response (1-2 sentences) that acknowledges their need
2. A JSON block with search parameters

Respond in this EXACT format:
REPLY: [your friendly response here]
JSON: {"categories": [], "budgetMax": null, "budgetMin": null, "keywords": [], "mood": null}

Categories must be from: Electronics, Fashion Men, Fashion Women, Sports & Fitness, Home & Kitchen, Books, Gaming
Mood can be: budget, premium, gifting, workout, casual, party, or null
Extract price budgets from text (e.g. "under 2000" → budgetMax: 2000)`;

      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 300,
        system: systemPrompt,
        messages: [
          ...history.slice(-4).map(h => ({ role: h.role, content: h.content })),
          { role: 'user', content: message }
        ],
      });

      const rawText = response.content[0].text;
      const replyMatch = rawText.match(/REPLY:\s*(.+?)(?=JSON:|$)/s);
      const jsonMatch = rawText.match(/JSON:\s*(\{.+?\})/s);

      assistantText = replyMatch ? replyMatch[1].trim() : "I found some products for you!";
      try { intent = JSON.parse(jsonMatch[1]); } catch { intent = parseIntentRuleBased(message); }

    } else {
      // ─── Fallback: Rule-based parsing ─────────────────────────────────────
      intent = parseIntentRuleBased(message);
      assistantText = generateRuleBasedReply(message, intent);
    }

    // ─── Query database with parsed intent ────────────────────────────────────
    let query = 'SELECT * FROM products WHERE stock > 0';
    const params = [];

    if (intent.categories && intent.categories.length > 0) {
      const placeholders = intent.categories.map(() => '?').join(',');
      query += ` AND category_name IN (${placeholders})`;
      params.push(...intent.categories);
    }
    if (intent.budgetMax) { query += ' AND price <= ?'; params.push(intent.budgetMax); }
    if (intent.budgetMin) { query += ' AND price >= ?'; params.push(intent.budgetMin); }
    if (intent.mood === 'budget') { query += ' AND price < 2000'; }
    if (intent.mood === 'premium') { query += ' AND price > 10000'; }

    if (intent.keywords && intent.keywords.length > 0) {
      const keywordClauses = intent.keywords.map(() => '(name LIKE ? OR tags LIKE ? OR description LIKE ?)').join(' OR ');
      query += ` AND (${keywordClauses})`;
      intent.keywords.forEach(k => params.push(`%${k}%`, `%${k}%`, `%${k}%`));
    }

    query += ' ORDER BY rating DESC, review_count DESC LIMIT 6';
    const products = db.prepare(query).all(...params).map(p => ({
      ...p,
      images: (() => { try { return JSON.parse(p.images || '[]'); } catch { return []; } })(),
      tags: (() => { try { return JSON.parse(p.tags || '[]'); } catch { return []; } })(),
      discount_pct: p.original_price > p.price ? Math.round((1 - p.price / p.original_price) * 100) : 0,
    }));

    // If no specific products found, return general recommendations
    if (products.length === 0) {
      const fallback = db.prepare('SELECT * FROM products WHERE stock > 0 ORDER BY rating DESC LIMIT 4').all().map(p => ({
        ...p,
        images: (() => { try { return JSON.parse(p.images || '[]'); } catch { return []; } })(),
        discount_pct: p.original_price > p.price ? Math.round((1 - p.price / p.original_price) * 100) : 0,
      }));
      return res.json({
        reply: `${assistantText} Here are some of our top picks that you might like:`,
        products: fallback,
        intent,
      });
    }

    res.json({ reply: assistantText, products, intent });

  } catch (err) {
    console.error('[Chat]', err.message);
    // Graceful fallback
    const fallback = db.prepare('SELECT * FROM products WHERE stock > 0 ORDER BY rating DESC LIMIT 4').all().map(p => ({
      ...p,
      images: (() => { try { return JSON.parse(p.images || '[]'); } catch { return []; } })(),
    }));
    res.json({
      reply: "Here are some popular products you might love! Tell me more about what you're looking for.",
      products: fallback,
      intent: {},
    });
  }
});

function generateRuleBasedReply(message, intent) {
  const msg = message.toLowerCase();
  if (/gift/i.test(msg)) return "Great choice! Here are some wonderful gift options that are sure to impress:";
  if (/budget|cheap|affordable/i.test(msg)) return `Looking for budget-friendly options? ${intent.budgetMax ? `Under ₹${intent.budgetMax.toLocaleString('en-IN')} — ` : ''}here are the best value picks:`;
  if (/best|top|premium|flagship/i.test(msg)) return "You deserve the best! Here are our top-rated premium picks:";
  if (intent.categories.length > 0) return `Perfect! Here are the best ${intent.categories[0]} products I found for you:`;
  return "I found some great products based on your request. Take a look:";
}

module.exports = router;
