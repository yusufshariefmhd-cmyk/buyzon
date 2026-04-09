const { getDb } = require('../database/init');

// ─── Behavior weights ──────────────────────────────────────────────────────────
const BEHAVIOR_WEIGHTS = {
  view: 1,
  search_click: 1.5,
  click: 1.5,
  add_to_wishlist: 3,
  add_to_cart: 4,
  purchase: 5,
  remove_from_cart: -1,
};

// Time decay: behaviors older than N days get lower weight
function timeDecay(timestamp, halfLifeDays = 14) {
  const ageMs = Date.now() - new Date(timestamp).getTime();
  const ageDays = ageMs / (1000 * 60 * 60 * 24);
  return Math.pow(0.5, ageDays / halfLifeDays);
}

/**
 * Build a category affinity vector for a user
 * Returns: { "Electronics": 0.72, "Fashion Men": 0.18, ... }
 */
function getUserCategoryAffinity(userId) {
  const db = getDb();
  const behaviors = db.prepare(`
    SELECT ub.*, p.category_name, p.tags
    FROM user_behaviors ub
    JOIN products p ON ub.product_id = p.id
    WHERE ub.user_id = ?
    ORDER BY ub.created_at DESC
    LIMIT 200
  `).all(userId);

  const categoryScores = {};
  let totalScore = 0;

  for (const b of behaviors) {
    const baseWeight = BEHAVIOR_WEIGHTS[b.event_type] || 1;
    const decayedWeight = baseWeight * timeDecay(b.created_at);
    const category = b.category_name;
    if (!categoryScores[category]) categoryScores[category] = 0;
    categoryScores[category] += decayedWeight;
    totalScore += Math.abs(decayedWeight);
  }

  // Normalize to 0-1
  if (totalScore === 0) return {};
  return Object.fromEntries(
    Object.entries(categoryScores).map(([k, v]) => [k, Math.max(0, v / totalScore)])
  );
}

/**
 * Build a tag preference vector for a user
 * Returns: { "gaming": 0.3, "wireless": 0.25, ... }
 */
function getUserTagAffinity(userId) {
  const db = getDb();
  const behaviors = db.prepare(`
    SELECT ub.event_type, ub.created_at, p.tags
    FROM user_behaviors ub
    JOIN products p ON ub.product_id = p.id
    WHERE ub.user_id = ?
    ORDER BY ub.created_at DESC
    LIMIT 100
  `).all(userId);

  const tagScores = {};
  let totalScore = 0;

  for (const b of behaviors) {
    let tags = [];
    try { tags = JSON.parse(b.tags || '[]'); } catch {}
    const baseWeight = BEHAVIOR_WEIGHTS[b.event_type] || 1;
    const decayedWeight = baseWeight * timeDecay(b.created_at);

    for (const tag of tags) {
      if (!tagScores[tag]) tagScores[tag] = 0;
      tagScores[tag] += decayedWeight;
      totalScore += Math.abs(decayedWeight);
    }
  }

  if (totalScore === 0) return {};
  return Object.fromEntries(
    Object.entries(tagScores).map(([k, v]) => [k, Math.max(0, v / totalScore)])
  );
}

/**
 * Find top-K similar users using cosine similarity of purchase vectors
 */
function findSimilarUsers(userId, topK = 5) {
  const db = getDb();
  
  // Get products this user has purchased/carted
  const userProducts = db.prepare(`
    SELECT DISTINCT product_id
    FROM user_behaviors
    WHERE user_id = ? AND event_type IN ('purchase', 'add_to_cart', 'add_to_wishlist')
  `).all(userId).map(r => r.product_id);

  if (userProducts.length === 0) return [];

  // Find other users who interacted with the same products
  const placeholders = userProducts.map(() => '?').join(',');
  const otherUsers = db.prepare(`
    SELECT DISTINCT user_id
    FROM user_behaviors
    WHERE user_id != ? AND product_id IN (${placeholders})
  `).all(userId, ...userProducts).map(r => r.user_id);

  if (otherUsers.length === 0) return [];

  // Calculate similarity scores
  const similarities = [];
  for (const otherId of otherUsers) {
    const otherProducts = db.prepare(`
      SELECT DISTINCT product_id
      FROM user_behaviors
      WHERE user_id = ? AND event_type IN ('purchase', 'add_to_cart', 'add_to_wishlist')
    `).all(otherId).map(r => r.product_id);

    const intersection = userProducts.filter(p => otherProducts.includes(p)).length;
    const union = new Set([...userProducts, ...otherProducts]).size;
    const jaccardSimilarity = union > 0 ? intersection / union : 0;

    if (jaccardSimilarity > 0) {
      similarities.push({ userId: otherId, similarity: jaccardSimilarity });
    }
  }

  return similarities
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);
}

/**
 * Get products liked by similar users (collaborative filtering)
 */
function getCollaborativeProducts(userId, excludeProductIds = [], limit = 20) {
  const db = getDb();
  const similarUsers = findSimilarUsers(userId);

  if (similarUsers.length === 0) return [];

  const productScores = {};
  for (const { userId: simUserId, similarity } of similarUsers) {
    const products = db.prepare(`
      SELECT product_id, event_type
      FROM user_behaviors
      WHERE user_id = ? AND event_type IN ('purchase', 'add_to_cart', 'add_to_wishlist')
    `).all(simUserId);

    for (const { product_id, event_type } of products) {
      if (excludeProductIds.includes(product_id)) continue;
      const weight = BEHAVIOR_WEIGHTS[event_type] || 1;
      if (!productScores[product_id]) productScores[product_id] = 0;
      productScores[product_id] += weight * similarity;
    }
  }

  return Object.entries(productScores)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([productId, score]) => ({ productId: Number(productId), score }));
}

/**
 * Get trending products based on recent activity (last 7 days)
 */
function getTrendingScores(limit = 30) {
  const db = getDb();
  const trending = db.prepare(`
    SELECT product_id,
      SUM(CASE WHEN event_type = 'purchase' THEN 5
               WHEN event_type = 'add_to_cart' THEN 3
               WHEN event_type = 'add_to_wishlist' THEN 2
               ELSE 1 END) as trend_score
    FROM user_behaviors
    WHERE created_at >= datetime('now', '-7 days')
    GROUP BY product_id
    ORDER BY trend_score DESC
    LIMIT ?
  `).all(limit);

  const maxScore = trending[0]?.trend_score || 1;
  return Object.fromEntries(trending.map(t => [t.product_id, t.trend_score / maxScore]));
}

/**
 * Main recommendation function
 * Returns products with scores, confidence, and reasons
 */
function getRecommendations({
  userId,
  limit = 10,
  mode = 'focus',      // 'focus' | 'explore'
  mood = null,          // 'casual' | 'workout' | 'party' | 'work' | etc.
  sessionCategoryContext = null, // recent category in this session
  excludeProductIds = [],
}) {
  const db = getDb();

  // Get user's already-viewed/purchased products to exclude
  const alreadyInteracted = db.prepare(`
    SELECT DISTINCT product_id FROM user_behaviors WHERE user_id = ?
  `).all(userId).map(r => r.product_id);

  const excluded = new Set([...excludeProductIds, ...alreadyInteracted]);

  // Build affinity vectors
  const categoryAffinity = getUserCategoryAffinity(userId);
  const tagAffinity = getUserTagAffinity(userId);
  const trendingScores = getTrendingScores(50);
  const collaborativeProducts = getCollaborativeProducts(userId, [...excluded], 20);
  const colabMap = Object.fromEntries(collaborativeProducts.map(c => [c.productId, c.score]));

  // Get candidate products
  let candidateQuery = 'SELECT * FROM products WHERE stock > 0';
  const params = [];

  if (mood) {
    candidateQuery += ' AND mood_tags LIKE ?';
    params.push(`%${mood}%`);
  }
  candidateQuery += ' ORDER BY RANDOM() LIMIT 100';

  const candidates = db.prepare(candidateQuery).all(...params);

  // Score each candidate
  const scoredProducts = candidates
    .filter(p => !excluded.has(p.id))
    .map(p => {
      let tags = [];
      try { tags = JSON.parse(p.tags || '[]'); } catch {}

      // 1. Content-based score (category + tag affinity)
      const catScore = categoryAffinity[p.category_name] || 0;
      const tagScore = tags.reduce((sum, t) => sum + (tagAffinity[t] || 0), 0) / Math.max(tags.length, 1);
      const contentScore = catScore * 0.6 + tagScore * 0.4;

      // 2. Collaborative score
      const maxColabScore = Math.max(...Object.values(colabMap), 1);
      const collabScore = colabMap[p.id] ? colabMap[p.id] / maxColabScore : 0;

      // 3. Trending score
      const trendScore = trendingScores[p.id] || 0;

      // 4. Session context score
      let sessionScore = 0;
      if (sessionCategoryContext && p.category_name === sessionCategoryContext) {
        sessionScore = 0.8;
      }

      // 5. Explore mode: boost variety, penalize already-high affinity items
      let exploreBoost = 0;
      if (mode === 'explore') {
        exploreBoost = (1 - contentScore) * 0.3; // Boost unfamiliar categories
      }

      // Hybrid final score
      const weights = mode === 'focus'
        ? { content: 0.40, collab: 0.30, trend: 0.15, session: 0.15 }
        : { content: 0.15, collab: 0.20, trend: 0.30, session: 0.10 }; // Explore: trend-heavy

      const rawScore =
        weights.content * contentScore +
        weights.collab * collabScore +
        weights.trend * trendScore +
        weights.session * sessionScore +
        exploreBoost;

      // Small random noise to avoid static ordering
      const finalScore = rawScore + (Math.random() * 0.05);

      // Determine primary reason
      let reason = 'Trending now';
      let reasonType = 'trending';
      if (sessionScore > 0.5) { reason = `Based on your recent browsing`; reasonType = 'session'; }
      else if (contentScore > 0.3 && catScore > tagScore) { reason = `Because you browse ${p.category_name}`; reasonType = 'category'; }
      else if (contentScore > 0.2 && tagScore > catScore) { reason = `Matches your interests`; reasonType = 'tags'; }
      else if (collabScore > 0.4) { reason = `Popular with users like you`; reasonType = 'collaborative'; }
      else if (p.is_new) { reason = `New arrival`; reasonType = 'new'; }
      else if (p.is_featured) { reason = `Editor's pick`; reasonType = 'featured'; }

      // Confidence score (60-95%)
      const confidence = Math.min(95, Math.max(60, Math.round(
        (finalScore * 50) + 55 + (p.rating / 5 * 10)
      )));

      return {
        ...p,
        tags,
        images: (() => { try { return JSON.parse(p.images || '[]'); } catch { return []; } })(),
        mood_tags: (() => { try { return JSON.parse(p.mood_tags || '[]'); } catch { return []; } })(),
        _score: finalScore,
        reason,
        reasonType,
        confidence,
        discount_pct: p.original_price > p.price
          ? Math.round((1 - p.price / p.original_price) * 100)
          : 0,
      };
    })
    .sort((a, b) => b._score - a._score)
    .slice(0, limit);

  return scoredProducts;
}

/**
 * Generate smart bundles for a user
 * Bundles = complementary products from 2-3 categories
 */
function generateSmartBundles(userId, maxBudget = 5000, count = 3) {
  const db = getDb();
  const categoryAffinity = getUserCategoryAffinity(userId);
  const topCategories = Object.entries(categoryAffinity)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4)
    .map(([cat]) => cat);

  if (topCategories.length < 2) {
    // Fallback: use top 2 categories by product count
    topCategories.push('Electronics', 'Fashion Men');
  }

  const bundles = [];
  const bundleThemes = [
    { name: 'Tech Setup Bundle', cats: ['Electronics', 'Gaming'], icon: '💻' },
    { name: 'Fitness Starter Pack', cats: ['Sports & Fitness'], icon: '🏋️' },
    { name: 'Work From Home Kit', cats: ['Electronics', 'Home & Kitchen'], icon: '🏠' },
    { name: 'Style Upgrade Bundle', cats: ['Fashion Men', 'Fashion Women'], icon: '✨' },
    { name: 'Knowledge Bundle', cats: ['Books'], icon: '📚' },
  ];

  for (let i = 0; i < Math.min(count, bundleThemes.length); i++) {
    const theme = bundleThemes[i];
    const bundleProducts = [];
    let bundleTotal = 0;

    for (const cat of theme.cats) {
      const products = db.prepare(`
        SELECT * FROM products
        WHERE category_name = ? AND stock > 0 AND price <= ?
        ORDER BY rating DESC, review_count DESC
        LIMIT 3
      `).all(cat, maxBudget);

      // Greedily pick products that fit budget
      for (const p of products) {
        if (bundleTotal + p.price <= maxBudget && bundleProducts.length < 4) {
          bundleProducts.push({
            ...p,
            tags: (() => { try { return JSON.parse(p.tags); } catch { return []; } })(),
            images: (() => { try { return JSON.parse(p.images); } catch { return []; } })(),
          });
          bundleTotal += p.price;
          break;
        }
      }
    }

    if (bundleProducts.length >= 2) {
      const originalTotal = bundleProducts.reduce((s, p) => s + (p.original_price || p.price), 0);
      const savings = originalTotal - bundleTotal;
      bundles.push({
        id: i + 1,
        name: theme.name,
        icon: theme.icon,
        products: bundleProducts,
        total_price: bundleTotal,
        original_total: originalTotal,
        savings: Math.max(0, savings),
        savings_pct: originalTotal > 0 ? Math.round((savings / originalTotal) * 100) : 0,
      });
    }
  }

  return bundles;
}

/**
 * Recommendations for NEW users (no history)
 */
function getNewUserRecommendations(limit = 10) {
  const db = getDb();
  return db.prepare(`
    SELECT *, 
      CASE WHEN original_price > price THEN ROUND((1.0 - price/original_price) * 100) ELSE 0 END as discount_pct
    FROM products
    WHERE stock > 0
    ORDER BY is_featured DESC, rating DESC, review_count DESC
    LIMIT ?
  `).all(limit).map(p => ({
    ...p,
    tags: (() => { try { return JSON.parse(p.tags); } catch { return []; } })(),
    images: (() => { try { return JSON.parse(p.images); } catch { return []; } })(),
    mood_tags: (() => { try { return JSON.parse(p.mood_tags); } catch { return []; } })(),
    reason: 'Top rated',
    reasonType: 'featured',
    confidence: Math.round(70 + p.rating * 5),
  }));
}

module.exports = {
  getRecommendations,
  generateSmartBundles,
  getNewUserRecommendations,
  getUserCategoryAffinity,
};
