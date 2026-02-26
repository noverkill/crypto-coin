'use strict';

const express  = require('express');
const { v4: uuidv4 } = require('uuid');
const QRCode   = require('qrcode');
const crypto   = require('crypto');

const { db, fiatToCC } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');
const { Wallet }   = require('../blockchain/Wallet');
const { Transaction } = require('../blockchain/Transaction');

const axios = require('axios');

const router = express.Router();

const PAYMENT_EXPIRY_MS = 30 * 60 * 1000; // 30 minutes

// System key for encrypting payment private keys (not user-facing)
const SYSTEM_SECRET = process.env.JWT_SECRET || 'cryptocoin-dev-secret-change-in-production';
function encryptPaymentKey(privateKey) {
  const salt = crypto.randomBytes(16);
  const key  = crypto.scryptSync(SYSTEM_SECRET, salt, 32);
  const iv   = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  const enc = Buffer.concat([cipher.update(privateKey, 'utf8'), cipher.final()]);
  return salt.toString('hex') + ':' + iv.toString('hex') + ':' + enc.toString('hex');
}
function decryptPaymentKey(stored) {
  const [saltHex, ivHex, dataHex] = stored.split(':');
  const key = crypto.scryptSync(SYSTEM_SECRET, Buffer.from(saltHex, 'hex'), 32);
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, Buffer.from(ivHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
}

function getBlockchain() {
  return require('../server').blockchain;
}

// ── Merchant API key middleware ───────────────────────────────────────────────
function merchantAuth(req, res, next) {
  const apiKey = req.headers['x-api-key'] || req.body.apiKey;
  if (!apiKey) return res.status(401).json({ error: 'API key required' });

  const merchant = db.prepare('SELECT * FROM merchants WHERE api_key = ?').get(apiKey);
  if (!merchant) return res.status(403).json({ error: 'Invalid API key' });

  req.merchant = merchant;
  next();
}

// ── POST /api/gateway/register ────────────────────────────────────────────────
router.post('/register', authenticateToken, (req, res) => {
  try {
    const { businessName, webhookUrl, walletAddress } = req.body;
    if (!businessName || !walletAddress) {
      return res.status(400).json({ error: 'businessName and walletAddress are required' });
    }

    // Check wallet belongs to user
    const wallet = db.prepare('SELECT id FROM wallets WHERE address = ? AND user_id = ?').get(walletAddress, req.user.id);
    if (!wallet) return res.status(400).json({ error: 'Wallet address not found for this user' });

    // Check not already a merchant
    const existing = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(req.user.id);
    if (existing) return res.status(409).json({ error: 'Already registered as merchant' });

    const id     = uuidv4();
    const apiKey = crypto.randomBytes(32).toString('hex');

    db.prepare(`
      INSERT INTO merchants (id, user_id, business_name, webhook_url, api_key, wallet_address)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, req.user.id, businessName, webhookUrl || null, apiKey, walletAddress);

    // Elevate user role to merchant only if not already admin
    if (req.user.role === 'user') {
      db.prepare("UPDATE users SET role = 'merchant', updated_at = strftime('%s','now') WHERE id = ?").run(req.user.id);
    }

    res.status(201).json({ merchant: { id, businessName, apiKey, walletAddress } });
  } catch (err) {
    console.error('Gateway register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// ── GET /api/gateway/merchant ─────────────────────────────────────────────────
router.get('/merchant', authenticateToken, (req, res) => {
  const merchant = db.prepare('SELECT * FROM merchants WHERE user_id = ?').get(req.user.id);
  if (!merchant) return res.status(404).json({ error: 'Not a merchant' });
  res.json({ merchant });
});

// ── GET /api/gateway/merchant/payments ───────────────────────────────────────
router.get('/merchant/payments', authenticateToken, (req, res) => {
  const merchant = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(req.user.id);
  if (!merchant) return res.status(404).json({ error: 'Not a merchant' });

  const limit  = parseInt(req.query.limit)  || 50;
  const offset = parseInt(req.query.offset) || 0;
  const payments = db.prepare(
    'SELECT * FROM payments WHERE merchant_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ).all(merchant.id, limit, offset);

  res.json({ payments });
});

// ── GET /api/gateway/merchant/stats ──────────────────────────────────────────
router.get('/merchant/stats', authenticateToken, (req, res) => {
  const merchant = db.prepare('SELECT * FROM merchants WHERE user_id = ?').get(req.user.id);
  if (!merchant) return res.status(404).json({ error: 'Not a merchant' });

  const total     = db.prepare('SELECT COUNT(*) as c FROM payments WHERE merchant_id = ?').get(merchant.id).c;
  const confirmed = db.prepare("SELECT COUNT(*) as c, COALESCE(SUM(amount_cc),0) as vol FROM payments WHERE merchant_id = ? AND status = 'confirmed'").get(merchant.id);
  const pending   = db.prepare("SELECT COUNT(*) as c FROM payments WHERE merchant_id = ? AND status = 'pending'").get(merchant.id).c;

  res.json({
    totalPayments: total,
    confirmedPayments: confirmed.c,
    pendingPayments: pending,
    totalVolumCC: confirmed.vol,
    walletAddress: merchant.wallet_address,
  });
});

// ── POST /api/gateway/payment ─────────────────────────────────────────────────
router.post('/payment', merchantAuth, (req, res) => {
  try {
    const { orderId, amountCC, amountFiat, fiatCurrency } = req.body;
    if (!amountCC && !amountFiat) {
      return res.status(400).json({ error: 'Either amountCC or amountFiat is required' });
    }

    let ccAmount = amountCC ? parseFloat(amountCC) : fiatToCC(parseFloat(amountFiat), (fiatCurrency || 'USD').toUpperCase());

    // Generate a unique one-time CC address for this payment
    const { privateKey, publicKey, address } = Wallet.generate();
    const id        = uuidv4();
    const expiresAt = Math.floor((Date.now() + PAYMENT_EXPIRY_MS) / 1000);

    db.prepare(`
      INSERT INTO payments (id, merchant_id, order_id, amount_cc, amount_fiat, fiat_currency, payment_address, payment_private_key, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, req.merchant.id, orderId || null, ccAmount,
      amountFiat ? parseFloat(amountFiat) : null,
      (fiatCurrency || 'USD').toUpperCase(),
      address, encryptPaymentKey(privateKey), expiresAt
    );

    res.status(201).json({
      paymentId: id,
      paymentAddress: address,
      amountCC: ccAmount,
      expiresAt: expiresAt * 1000,
      status: 'pending',
    });
  } catch (err) {
    console.error('Create payment error:', err);
    res.status(400).json({ error: err.message });
  }
});

// ── GET /api/gateway/payment/:id ─────────────────────────────────────────────
router.get('/payment/:id', (req, res) => {
  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(req.params.id);
  if (!payment) return res.status(404).json({ error: 'Payment not found' });

  const bc = getBlockchain();
  let status = payment.status;

  if (status === 'pending' && bc) {
    // Check if expired
    if (Math.floor(Date.now() / 1000) > payment.expires_at) {
      db.prepare("UPDATE payments SET status = 'expired' WHERE id = ?").run(payment.id);
      status = 'expired';
    } else {
      // Scan blockchain for incoming payment
      const balance = bc.getBalance(payment.payment_address);
      if (balance >= payment.amount_cc) {
        // Find the transaction hash
        const txHistory = bc.getTransactionHistory(payment.payment_address);
        const incomingTx = txHistory.find(tx => tx.to === payment.payment_address);
        db.prepare("UPDATE payments SET status = 'confirmed', tx_hash = ? WHERE id = ?").run(
          incomingTx ? incomingTx.id : null, payment.id
        );
        status = 'confirmed';

        // Trigger webhook if configured
        const merchant = db.prepare('SELECT webhook_url FROM merchants WHERE id = ?').get(payment.merchant_id);
        if (merchant && merchant.webhook_url) {
          _sendWebhook(merchant.webhook_url, { paymentId: payment.id, status: 'confirmed', orderId: payment.order_id });
        }
      }
    }
  }

  res.json({ ...payment, status });
});

// ── GET /api/gateway/payment/:id/qr ──────────────────────────────────────────
router.get('/payment/:id/qr', async (req, res) => {
  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(req.params.id);
  if (!payment) return res.status(404).json({ error: 'Payment not found' });

  try {
    const payload  = `cryptocoin:${payment.payment_address}?amount=${payment.amount_cc}`;
    const dataUrl  = await QRCode.toDataURL(payload, { width: 300 });
    res.json({ qr: dataUrl, address: payment.payment_address, amount: payment.amount_cc });
  } catch (err) {
    res.status(500).json({ error: 'QR generation failed' });
  }
});

// ── POST /api/gateway/embed/config ────────────────────────────────────────────
router.post('/embed/config', merchantAuth, (req, res) => {
  const merchant = req.merchant;
  res.json({
    merchantId: merchant.id,
    businessName: merchant.business_name,
    walletAddress: merchant.wallet_address,
    acceptedCurrency: 'CC',
    ticker: 'CC',
    paymentEndpoint: '/api/gateway/payment',
    statusEndpoint: '/api/gateway/payment',
    scriptSrc: '/embed/payment.js',
  });
});

// ── Internal webhook helper ────────────────────────────────────────────────────
async function _sendWebhook(url, payload) {
  try {
    await axios.post(url, payload, { timeout: 5000 });
  } catch (err) {
    console.warn('Webhook delivery failed:', err.message);
  }
}

module.exports = router;
