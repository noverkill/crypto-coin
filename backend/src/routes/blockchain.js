'use strict';

const express = require('express');
const router  = express.Router();

function getBlockchain() {
  return require('../server').blockchain;
}

// ── GET /api/blockchain/info ──────────────────────────────────────────────────
router.get('/info', (req, res) => {
  const bc = getBlockchain();
  if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });

  const latestBlock = bc.chain[bc.chain.length - 1];
  res.json({
    name: 'CryptoCoin',
    ticker: 'CC',
    height: bc.chain.length - 1,
    latestHash: latestBlock.hash,
    difficulty: bc.difficulty,
    blockReward: bc.getCurrentReward(),
    totalMined: bc.totalMined,
    maxSupply: bc.maxSupply,
    circulatingSupply: bc.getCirculatingSupply(),
    mempoolSize: bc.mempool.length,
    isValid: bc.isChainValid(),
    transactionFee: require('../blockchain/Transaction').TRANSACTION_FEE,
  });
});

// ── GET /api/blockchain/blocks ────────────────────────────────────────────────
router.get('/blocks', (req, res) => {
  const bc = getBlockchain();
  if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });

  const limit  = Math.min(parseInt(req.query.limit)  || 20, 100);
  const offset = parseInt(req.query.offset) || 0;

  const total  = bc.chain.length;
  const blocks = bc.chain
    .slice()
    .reverse()
    .slice(offset, offset + limit)
    .map(b => ({
      index: b.index,
      hash: b.hash,
      previousHash: b.previousHash,
      timestamp: b.timestamp,
      miner: b.miner,
      transactionCount: b.transactions.length,
      nonce: b.nonce,
    }));

  res.json({ blocks, total, limit, offset });
});

// ── GET /api/blockchain/blocks/:hash ─────────────────────────────────────────
router.get('/blocks/:hash', (req, res) => {
  const bc = getBlockchain();
  if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });

  const block = bc.getBlock(req.params.hash);
  if (!block) return res.status(404).json({ error: 'Block not found' });

  res.json({ block: block.toJSON() });
});

// ── GET /api/blockchain/transactions/:id ─────────────────────────────────────
router.get('/transactions/:id', (req, res) => {
  const bc = getBlockchain();
  if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });

  const tx = bc.getTransaction(req.params.id);
  if (!tx) return res.status(404).json({ error: 'Transaction not found' });

  res.json({ transaction: tx });
});

// ── GET /api/blockchain/address/:address ─────────────────────────────────────
router.get('/address/:address', (req, res) => {
  const bc = getBlockchain();
  if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });

  const address  = req.params.address;
  const balance  = bc.getBalance(address);
  const limit    = Math.min(parseInt(req.query.limit) || 20, 100);
  const allTxs   = bc.getTransactionHistory(address);
  const txs      = allTxs.slice(0, limit);

  res.json({
    address,
    balance,
    transactionCount: allTxs.length,
    transactions: txs,
  });
});

// ── GET /api/blockchain/mempool ───────────────────────────────────────────────
router.get('/mempool', (req, res) => {
  const bc = getBlockchain();
  if (!bc) return res.status(503).json({ error: 'Blockchain not ready' });
  res.json({ mempool: bc.mempool.map(tx => tx.toJSON()), count: bc.mempool.length });
});

module.exports = router;
