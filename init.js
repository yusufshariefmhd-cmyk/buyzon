const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'buyzen.db');
let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initDatabase() {
  const db = getDb();

  db.exec(`
    -- ─── Users ───────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      email       TEXT    NOT NULL UNIQUE,
      password    TEXT    NOT NULL,
      avatar      TEXT,
      gender      TEXT    CHECK(gender IN ('male','female','other')),
      age_group   TEXT    CHECK(age_group IN ('teen','young_adult','adult','senior')),
      loyalty_tier TEXT   DEFAULT 'bronze' CHECK(loyalty_tier IN ('bronze','silver','gold','platinum')),
      loyalty_points INTEGER DEFAULT 0,
      created_at  TEXT    DEFAULT (datetime('now')),
      updated_at  TEXT    DEFAULT (datetime('now'))
    );

    -- ─── Categories ──────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS categories (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL UNIQUE,
      slug        TEXT    NOT NULL UNIQUE,
      icon        TEXT,
      parent_id   INTEGER REFERENCES categories(id)
    );

    -- ─── Products ────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS products (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      name            TEXT    NOT NULL,
      slug            TEXT    NOT NULL UNIQUE,
      description     TEXT,
      price           REAL    NOT NULL,
      original_price  REAL,
      category_id     INTEGER REFERENCES categories(id),
      category_name   TEXT,
      subcategory     TEXT,
      brand           TEXT,
      tags            TEXT    DEFAULT '[]',
      images          TEXT    DEFAULT '[]',
      rating          REAL    DEFAULT 4.0,
      review_count    INTEGER DEFAULT 0,
      stock           INTEGER DEFAULT 100,
      is_featured     INTEGER DEFAULT 0,
      is_new          INTEGER DEFAULT 0,
      mood_tags       TEXT    DEFAULT '[]',
      created_at      TEXT    DEFAULT (datetime('now'))
    );

    -- ─── User Behaviors ───────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS user_behaviors (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       INTEGER NOT NULL REFERENCES users(id),
      product_id    INTEGER NOT NULL REFERENCES products(id),
      event_type    TEXT    NOT NULL CHECK(event_type IN ('view','click','add_to_cart','add_to_wishlist','purchase','remove_from_cart','search_click')),
      category_name TEXT,
      session_id    TEXT,
      weight        REAL    NOT NULL DEFAULT 1.0,
      created_at    TEXT    DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_behavior_user ON user_behaviors(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_behavior_product ON user_behaviors(product_id);

    -- ─── Cart ────────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS cart_items (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(id),
      product_id  INTEGER NOT NULL REFERENCES products(id),
      quantity    INTEGER NOT NULL DEFAULT 1,
      price_at_add REAL,
      created_at  TEXT    DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id)
    );

    -- ─── Wishlist ─────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS wishlist_items (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(id),
      product_id  INTEGER NOT NULL REFERENCES products(id),
      created_at  TEXT    DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id)
    );

    -- ─── Orders ──────────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS orders (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       INTEGER NOT NULL REFERENCES users(id),
      total_amount  REAL    NOT NULL,
      status        TEXT    DEFAULT 'placed' CHECK(status IN ('placed','confirmed','shipped','delivered','cancelled')),
      address       TEXT,
      payment_method TEXT   DEFAULT 'online',
      created_at    TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id    INTEGER NOT NULL REFERENCES orders(id),
      product_id  INTEGER NOT NULL REFERENCES products(id),
      quantity    INTEGER NOT NULL,
      price       REAL    NOT NULL
    );

    -- ─── Product Reviews ──────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS reviews (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(id),
      product_id  INTEGER NOT NULL REFERENCES products(id),
      rating      INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment     TEXT,
      created_at  TEXT    DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id)
    );
  `);

  return db;
}

module.exports = { getDb, initDatabase };
