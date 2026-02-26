'use strict';

const express  = require('express');
const crypto   = require('crypto');
const { v4: uuidv4 } = require('uuid');
const QRCode   = require('qrcode');

const { db, getExchangeRates, getCCPriceUSD, fiatToCC, ccToFiat } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');
const { Wallet } = require('../blockchain/Wallet');
const { Transaction } = require('../blockchain/Transaction');
const { Blockchain } = require('../blockchain/Blockchain');

const router = express.Router();

// All wallet routes require authentication
router.use(authenticateToken);

// Lazy-load blockchain reference (set by server.js after init)
function getBlockchain() {
  return require('../server').blockchain;
}

// ── Encrypt/Decrypt private key with user password ──────────────────────────
function encryptPrivateKey(privateKey, password) {
  const salt = crypto.randomBytes(16);
  const key  = crypto.scryptSync(password, salt, 32);
  const iv   = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  const encrypted = Buffer.concat([cipher.update(privateKey, 'utf8'), cipher.final()]);
  // Format: salt:iv:ciphertext (all hex)
  return salt.toString('hex') + ':' + iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decryptPrivateKey(encrypted, password) {
  const parts = encrypted.split(':');
  if (parts.length === 3) {
    // New format: salt:iv:ciphertext
    const [saltHex, ivHex, dataHex] = parts;
    const salt = Buffer.from(saltHex, 'hex');
    const key  = crypto.scryptSync(password, salt, 32);
    const iv   = Buffer.from(ivHex, 'hex');
    const data = Buffer.from(dataHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  }
  // Legacy format (iv:ciphertext) – for backwards compatibility
  const [ivHex, dataHex] = parts;
  const key    = crypto.scryptSync(password, 'cryptocoin-salt', 32);
  const iv     = Buffer.from(ivHex, 'hex');
  const data   = Buffer.from(dataHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

// ── GET /api/wallet ──────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  const wallets = db.prepare('SELECT id, address, public_key, label, created_at FROM wallets WHERE user_id = ?').all(req.user.id);
  const bc = getBlockchain();
  const result = wallets.map(w => ({
    ...w,
    balance: bc ? bc.getBalance(w.address) : 0,
  }));
  res.json({ wallets: result });
});

// ── POST /api/wallet/create ──────────────────────────────────────────────────
router.post('/create', (req, res) => {
  try {
    const { label, password } = req.body;
    if (!password) return res.status(400).json({ error: 'Password required to encrypt wallet' });

    const { privateKey, publicKey, address } = Wallet.generate();
    const encryptedPK = encryptPrivateKey(privateKey, password);
    const id = uuidv4();

    db.prepare(`
      INSERT INTO wallets (id, user_id, address, encrypted_private_key, public_key, label)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, req.user.id, address, encryptedPK, publicKey, label || 'My Wallet');

    res.status(201).json({ wallet: { id, address, publicKey, label: label || 'My Wallet' } });
  } catch (err) {
    console.error('Create wallet error:', err);
    res.status(500).json({ error: 'Failed to create wallet' });
  }
});

// ── GET /api/wallet/rates ────────────────────────────────────────────────────
router.get('/rates', (req, res) => {
  const rates = getExchangeRates();
  const ccPriceUSD = getCCPriceUSD();
  res.json({ ccPriceUSD, rates });
});

// ── POST /api/wallet/load ────────────────────────────────────────────────────
router.post('/load', (req, res) => {
  try {
    const { fiatAmount, fiatCurrency, walletAddress } = req.body;
    if (!fiatAmount || !fiatCurrency || !walletAddress) {
      return res.status(400).json({ error: 'fiatAmount, fiatCurrency and walletAddress required' });
    }

    // Confirm wallet belongs to user
    const wallet = db.prepare('SELECT * FROM wallets WHERE address = ? AND user_id = ?').get(walletAddress, req.user.id);
    if (!wallet) return res.status(404).json({ error: 'Wallet not found' });

    const ccAmount = fiatToCC(parseFloat(fiatAmount), fiatCurrency.toUpperCase());
    const bc = getBlockchain();
    if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });

    // Create a coinbase-style transaction crediting the wallet (simulated fiat on-ramp)
    const coinbase = Transaction.createCoinbase(walletAddress, ccAmount);
    bc.mempool.push(coinbase);

    // Record the fiat transaction
    db.prepare(`
      INSERT INTO fiat_transactions (id, user_id, type, fiat_currency, fiat_amount, cc_amount)
      VALUES (?, ?, 'deposit', ?, ?, ?)
    `).run(uuidv4(), req.user.id, fiatCurrency.toUpperCase(), parseFloat(fiatAmount), ccAmount);

    res.json({ ccAmount, fiatAmount: parseFloat(fiatAmount), fiatCurrency: fiatCurrency.toUpperCase() });
  } catch (err) {
    console.error('Load wallet error:', err);
    res.status(400).json({ error: err.message });
  }
});

// ── POST /api/wallet/exchange ────────────────────────────────────────────────
router.post('/exchange', (req, res) => {
  try {
    const { direction, amount, currency, walletAddress, password } = req.body;
    if (!direction || !amount || !currency || !walletAddress) {
      return res.status(400).json({ error: 'direction, amount, currency and walletAddress required' });
    }

    const wallet = db.prepare('SELECT * FROM wallets WHERE address = ? AND user_id = ?').get(walletAddress, req.user.id);
    if (!wallet) return res.status(404).json({ error: 'Wallet not found' });

    const bc = getBlockchain();
    if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });

    let ccAmount, fiatAmount, txType;

    if (direction === 'buy') {
      // fiat -> CC: credit CC to wallet
      fiatAmount = parseFloat(amount);
      ccAmount   = fiatToCC(fiatAmount, currency.toUpperCase());
      const coinbase = Transaction.createCoinbase(walletAddress, ccAmount);
      bc.mempool.push(coinbase);
      txType = 'exchange_buy';
    } else if (direction === 'sell') {
      // CC -> fiat: deduct from wallet balance
      if (!password) return res.status(400).json({ error: 'Password required for sell' });
      ccAmount   = parseFloat(amount);
      fiatAmount = ccToFiat(ccAmount, currency.toUpperCase());

      const balance = bc.getBalance(walletAddress);
      if (balance < ccAmount + Transaction.TRANSACTION_FEE) {
        return res.status(400).json({ error: 'Insufficient CC balance' });
      }

      // Decrypt private key and create transaction to genesis (burn/exchange)
      const privateKey = decryptPrivateKey(wallet.encrypted_private_key, password);
      const tx = Transaction.create(walletAddress, Blockchain.GENESIS_ADDRESS, ccAmount, privateKey, 'exchange_sell');
      tx.publicKey = wallet.public_key;
      bc.addTransaction(tx, wallet.public_key);
      txType = 'exchange_sell';
    } else {
      return res.status(400).json({ error: 'direction must be buy or sell' });
    }

    db.prepare(`
      INSERT INTO fiat_transactions (id, user_id, type, fiat_currency, fiat_amount, cc_amount)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), req.user.id, txType, currency.toUpperCase(), fiatAmount, ccAmount);

    res.json({ ccAmount, fiatAmount, currency: currency.toUpperCase(), direction });
  } catch (err) {
    console.error('Exchange error:', err);
    res.status(400).json({ error: err.message });
  }
});

// ── POST /api/wallet/send ────────────────────────────────────────────────────
router.post('/send', (req, res) => {
  try {
    const { from, to, amount, password, memo } = req.body;
    if (!from || !to || !amount || !password) {
      return res.status(400).json({ error: 'from, to, amount and password are required' });
    }

    const wallet = db.prepare('SELECT * FROM wallets WHERE address = ? AND user_id = ?').get(from, req.user.id);
    if (!wallet) return res.status(404).json({ error: 'Sender wallet not found' });

    const privateKey = decryptPrivateKey(wallet.encrypted_private_key, password);
    const tx = Transaction.create(from, to, parseFloat(amount), privateKey, memo || '');
    tx.publicKey = wallet.public_key;

    const bc = getBlockchain();
    if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });

    bc.addTransaction(tx, wallet.public_key);

    res.json({ transaction: tx.toJSON() });
  } catch (err) {
    console.error('Send error:', err);
    res.status(400).json({ error: err.message });
  }
});

// ── GET /api/wallet/:address/balance ─────────────────────────────────────────
router.get('/:address/balance', (req, res) => {
  const bc = getBlockchain();
  if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });
  const balance = bc.getBalance(req.params.address);
  res.json({ address: req.params.address, balance });
});

// ── GET /api/wallet/:address/transactions ─────────────────────────────────────
router.get('/:address/transactions', (req, res) => {
  const bc = getBlockchain();
  if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });
  const txs = bc.getTransactionHistory(req.params.address);
  res.json({ address: req.params.address, transactions: txs });
});

// ── GET /api/wallet/:address/qr ───────────────────────────────────────────────
router.get('/:address/qr', async (req, res) => {
  try {
    const dataUrl = await QRCode.toDataURL(req.params.address, { width: 256 });
    res.json({ address: req.params.address, qr: dataUrl });
  } catch (err) {
    res.status(500).json({ error: 'QR generation failed' });
  }
});

module.exports = router;
