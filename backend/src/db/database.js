'use strict';

const path = require('path');
const fs   = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = path.join(__dirname, '../../data');
const DB_PATH  = path.join(DATA_DIR, 'cryptocoin.db');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            TEXT    PRIMARY KEY,
    email         TEXT    UNIQUE NOT NULL,
    password_hash TEXT    NOT NULL,
    role          TEXT    DEFAULT 'user',
    is_banned     INTEGER DEFAULT 0,
    created_at    INTEGER DEFAULT (strftime('%s','now')),
    updated_at    INTEGER DEFAULT (strftime('%s','now'))
  );

  CREATE TABLE IF NOT EXISTS wallets (
    id                  TEXT PRIMARY KEY,
    user_id             TEXT NOT NULL,
    address             TEXT UNIQUE NOT NULL,
    encrypted_private_key TEXT NOT NULL,
    public_key          TEXT NOT NULL,
    label               TEXT DEFAULT 'Main Wallet',
    created_at          INTEGER DEFAULT (strftime('%s','now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS merchants (
    id              TEXT PRIMARY KEY,
    user_id         TEXT UNIQUE NOT NULL,
    business_name   TEXT NOT NULL,
    webhook_url     TEXT,
    api_key         TEXT UNIQUE NOT NULL,
    wallet_address  TEXT NOT NULL,
    created_at      INTEGER DEFAULT (strftime('%s','now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS payments (
    id                  TEXT PRIMARY KEY,
    merchant_id         TEXT NOT NULL,
    order_id            TEXT,
    amount_cc           REAL NOT NULL,
    amount_fiat         REAL,
    fiat_currency       TEXT DEFAULT 'USD',
    status              TEXT DEFAULT 'pending',
    payment_address     TEXT NOT NULL,
    payment_private_key TEXT NOT NULL,
    tx_hash             TEXT,
    expires_at          INTEGER NOT NULL,
    created_at          INTEGER DEFAULT (strftime('%s','now')),
    FOREIGN KEY (merchant_id) REFERENCES merchants(id)
  );

  CREATE TABLE IF NOT EXISTS exchange_rates (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    currency     TEXT    NOT NULL,
    rate_usd     REAL    NOT NULL,
    cc_price_usd REAL    NOT NULL,
    updated_at   INTEGER DEFAULT (strftime('%s','now'))
  );

  CREATE TABLE IF NOT EXISTS fiat_transactions (
    id            TEXT PRIMARY KEY,
    user_id       TEXT NOT NULL,
    type          TEXT NOT NULL,
    fiat_currency TEXT NOT NULL,
    fiat_amount   REAL NOT NULL,
    cc_amount     REAL,
    status        TEXT DEFAULT 'completed',
    created_at    INTEGER DEFAULT (strftime('%s','now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS blockchain (
    id   INTEGER PRIMARY KEY CHECK (id = 1),
    data TEXT    NOT NULL
  );
`);

// Seed initial exchange rates if empty
const rateCount = db.prepare('SELECT COUNT(*) as c FROM exchange_rates').get().c;
if (rateCount === 0) {
  const insertRate = db.prepare(
    'INSERT INTO exchange_rates (currency, rate_usd, cc_price_usd) VALUES (?, ?, ?)'
  );
  insertRate.run('USD', 1.0,    0.50);
  insertRate.run('GBP', 0.79,   0.50);
  insertRate.run('EUR', 0.92,   0.50);
  insertRate.run('JPY', 149.50, 0.50);
  insertRate.run('CAD', 1.36,   0.50);
  insertRate.run('AUD', 1.53,   0.50);
}

// ──────────────────────────────────────────────────────
// Helper utilities
// ──────────────────────────────────────────────────────

/** Return all exchange rates as { currency -> { rate_usd, cc_price_usd } } */
function getExchangeRates() {
  const rows = db.prepare('SELECT * FROM exchange_rates').all();
  const map = {};
  for (const row of rows) map[row.currency] = row;
  return map;
}

/** Return the CC price in USD */
function getCCPriceUSD() {
  const row = db.prepare(
    "SELECT cc_price_usd FROM exchange_rates WHERE currency = 'USD' LIMIT 1"
  ).get();
  return row ? row.cc_price_usd : 0.50;
}

/** Convert fiat amount to CC */
function fiatToCC(amount, currency) {
  const rates = getExchangeRates();
  const ccPriceUSD = getCCPriceUSD();
  const entry = rates[currency.toUpperCase()];
  if (!entry) throw new Error(`Unsupported currency: ${currency}`);
  const amountUSD = amount / entry.rate_usd;
  return parseFloat((amountUSD / ccPriceUSD).toFixed(8));
}

/** Convert CC amount to fiat */
function ccToFiat(ccAmount, currency) {
  const rates = getExchangeRates();
  const ccPriceUSD = getCCPriceUSD();
  const entry = rates[currency.toUpperCase()];
  if (!entry) throw new Error(`Unsupported currency: ${currency}`);
  const amountUSD = ccAmount * ccPriceUSD;
  return parseFloat((amountUSD * entry.rate_usd).toFixed(2));
}

module.exports = { db, getExchangeRates, getCCPriceUSD, fiatToCC, ccToFiat };
