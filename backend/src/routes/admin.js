'use strict';

const express = require('express');
const { db, getExchangeRates } = require('../db/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// All admin routes require authentication + admin role
router.use(authenticateToken, requireRole('admin'));

function getBlockchain() {
  return require('../server').blockchain;
}

// ── GET /api/admin/stats ──────────────────────────────────────────────────────
router.get('/stats', (req, res) => {
  const bc = getBlockchain();

  const userCount     = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const merchantCount = db.prepare('SELECT COUNT(*) as c FROM merchants').get().c;
  const walletCount   = db.prepare('SELECT COUNT(*) as c FROM wallets').get().c;
  const paymentCount  = db.prepare('SELECT COUNT(*) as c FROM payments').get().c;
  const confirmedPayments = db.prepare("SELECT COALESCE(SUM(amount_cc),0) as vol FROM payments WHERE status='confirmed'").get().vol;

  let blockCount = 0, txCount = 0, totalMined = 0;
  if (bc) {
    blockCount = bc.chain.length;
    txCount    = bc.chain.reduce((sum, b) => sum + b.transactions.length, 0);
    totalMined = bc.totalMined;
  }

  res.json({
    users: userCount,
    merchants: merchantCount,
    wallets: walletCount,
    payments: paymentCount,
    confirmedPaymentVolumeCC: confirmedPayments,
    blocks: blockCount,
    transactions: txCount,
    totalMinedCC: totalMined,
    mempoolSize: bc ? bc.mempool.length : 0,
  });
});

// ── GET /api/admin/users ──────────────────────────────────────────────────────
router.get('/users', (req, res) => {
  const limit  = Math.min(parseInt(req.query.limit)  || 50, 200);
  const offset = parseInt(req.query.offset) || 0;
  const users  = db.prepare('SELECT id, email, role, is_banned, created_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?').all(limit, offset);
  const total  = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  res.json({ users, total, limit, offset });
});

// ── GET /api/admin/merchants ──────────────────────────────────────────────────
router.get('/merchants', (req, res) => {
  const merchants = db.prepare('SELECT * FROM merchants ORDER BY created_at DESC').all();
  res.json({ merchants });
});

// ── GET /api/admin/transactions ───────────────────────────────────────────────
router.get('/transactions', (req, res) => {
  const bc = getBlockchain();
  if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });

  const limit  = Math.min(parseInt(req.query.limit)  || 50, 200);
  const offset = parseInt(req.query.offset) || 0;

  const allTxs = [];
  for (const block of bc.chain) {
    for (const tx of block.transactions) {
      allTxs.push({
        ...tx.toJSON(),
        blockIndex: block.index,
        blockHash: block.hash,
      });
    }
  }
  allTxs.sort((a, b) => b.timestamp - a.timestamp);

  res.json({
    transactions: allTxs.slice(offset, offset + limit),
    total: allTxs.length,
    limit,
    offset,
  });
});

// ── GET /api/admin/blocks ─────────────────────────────────────────────────────
router.get('/blocks', (req, res) => {
  const bc = getBlockchain();
  if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });

  const limit  = Math.min(parseInt(req.query.limit)  || 50, 200);
  const offset = parseInt(req.query.offset) || 0;
  const total  = bc.chain.length;

  const blocks = bc.chain
    .slice()
    .reverse()
    .slice(offset, offset + limit)
    .map(b => b.toJSON());

  res.json({ blocks, total, limit, offset });
});

// ── POST /api/admin/users/:id/ban ─────────────────────────────────────────────
router.post('/users/:id/ban', (req, res) => {
  const user = db.prepare('SELECT id, role FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'admin') return res.status(400).json({ error: 'Cannot ban an admin' });

  const { ban } = req.body; // true = ban, false = unban
  const isBanned = ban === true ? 1 : 0;
  db.prepare("UPDATE users SET is_banned = ?, updated_at = strftime('%s','now') WHERE id = ?").run(isBanned, req.params.id);
  res.json({ id: req.params.id, is_banned: isBanned });
});

// ── GET /api/admin/exchange-rates ─────────────────────────────────────────────
router.get('/exchange-rates', (req, res) => {
  const rates = db.prepare('SELECT * FROM exchange_rates').all();
  res.json({ rates });
});

// ── PUT /api/admin/exchange-rates ─────────────────────────────────────────────
router.put('/exchange-rates', (req, res) => {
  try {
    const { currency, rateUsd, ccPriceUsd } = req.body;
    if (!currency) return res.status(400).json({ error: 'currency required' });

    const existing = db.prepare('SELECT id FROM exchange_rates WHERE currency = ?').get(currency.toUpperCase());
    if (existing) {
      const updates = [];
      const params  = [];
      if (rateUsd   !== undefined) { updates.push('rate_usd = ?');     params.push(rateUsd); }
      if (ccPriceUsd !== undefined) { updates.push('cc_price_usd = ?'); params.push(ccPriceUsd); }
      updates.push("updated_at = strftime('%s','now')");
      params.push(currency.toUpperCase());
      db.prepare(`UPDATE exchange_rates SET ${updates.join(', ')} WHERE currency = ?`).run(...params);
    } else {
      if (rateUsd === undefined || ccPriceUsd === undefined) {
        return res.status(400).json({ error: 'rateUsd and ccPriceUsd required for new currency' });
      }
      db.prepare('INSERT INTO exchange_rates (currency, rate_usd, cc_price_usd) VALUES (?, ?, ?)').run(
        currency.toUpperCase(), rateUsd, ccPriceUsd
      );
    }
    const rate = db.prepare('SELECT * FROM exchange_rates WHERE currency = ?').get(currency.toUpperCase());
    res.json({ rate });
  } catch (err) {
    console.error('Update exchange rates error:', err);
    res.status(500).json({ error: 'Failed to update exchange rates' });
  }
});

module.exports = router;
