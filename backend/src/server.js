'use strict';

require('dotenv').config();

const app  = require('./app');
const { db } = require('./db/database');
const persistence = require('./blockchain/BlockchainPersistence');
const { Blockchain } = require('./blockchain/Blockchain');

const PORT = process.env.PORT || 3000;
const MINE_INTERVAL_MS = 3000; // Mine every 3 seconds

// ── Global blockchain instance (shared across the process) ────────────────────
let blockchain = null;
let miningInterval = null;

// ── Initialize ────────────────────────────────────────────────────────────────
async function init() {
  if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
    console.error('[Fatal] JWT_SECRET environment variable must be set in production');
    process.exit(1);
  }
  if (!process.env.JWT_SECRET) {
    console.warn('[Warning] JWT_SECRET not set – using insecure default. Set JWT_SECRET in production!');
  }

  // Wire up persistence with the db
  persistence.setDb(db);

  // Try to load existing blockchain; create fresh if none found
  const loaded = persistence.load();
  if (loaded && loaded.chain && loaded.chain.length > 0) {
    blockchain = loaded;
    console.log(`[Blockchain] Loaded from DB – height: ${blockchain.chain.length - 1}`);
  } else {
    blockchain = new Blockchain();
    persistence.save(blockchain);
    console.log('[Blockchain] Created new chain with genesis block');
  }

  // ── Mining loop ─────────────────────────────────────────────────────────────
  const MINER_ADDRESS = process.env.MINER_ADDRESS || Blockchain.GENESIS_ADDRESS;

  miningInterval = setInterval(() => {
    try {
      if (blockchain.mempool.length > 0) {
        const block = blockchain.minePendingTransactions(MINER_ADDRESS);
        persistence.save(blockchain);
        console.log(`[Mined] Block #${block.index} | txs: ${block.transactions.length} | hash: ${block.hash.substring(0, 16)}...`);
      } else {
        // Mine an empty block every ~30 seconds to keep the chain alive
        // (skip if we mined one in the last 30 s)
        const last = blockchain.chain[blockchain.chain.length - 1];
        if (Date.now() - last.timestamp > 30_000) {
          const block = blockchain.minePendingTransactions(MINER_ADDRESS);
          persistence.save(blockchain);
          console.log(`[Mined] Empty block #${block.index}`);
        }
      }
    } catch (err) {
      console.error('[Mining error]', err.message);
    }
  }, MINE_INTERVAL_MS);

  // ── Start HTTP server ────────────────────────────────────────────────────────
  app.listen(PORT, () => {
    console.log(`[Server] CryptoCoin backend running on port ${PORT}`);
    console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

// ── Graceful shutdown ─────────────────────────────────────────────────────────
function shutdown(signal) {
  console.log(`\n[Server] Received ${signal}, saving blockchain and exiting...`);
  clearInterval(miningInterval);
  if (blockchain) {
    try { persistence.save(blockchain); } catch (err) { console.error('Failed to save blockchain on shutdown:', err); }
  }
  process.exit(0);
}
process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

init().catch(err => {
  console.error('[Fatal] Startup failed:', err);
  process.exit(1);
});

// Export for route modules that need lazy access
module.exports = { get blockchain() { return blockchain; } };
