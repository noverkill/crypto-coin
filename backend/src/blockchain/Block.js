'use strict';

const crypto = require('crypto');

class Block {
  constructor(index, timestamp, transactions, previousHash, nonce, hash, miner) {
    this.index = index;
    this.timestamp = timestamp || Date.now();
    this.transactions = transactions || [];
    this.previousHash = previousHash || '0'.repeat(64);
    this.nonce = nonce || 0;
    this.hash = hash || Block.calculateHash(
      index, this.timestamp, this.transactions, this.previousHash, this.nonce
    );
    this.miner = miner || null;
  }

  /**
   * Compute SHA-256 hash of block contents.
   */
  static calculateHash(index, timestamp, transactions, previousHash, nonce) {
    const data = JSON.stringify({ index, timestamp, transactions, previousHash, nonce });
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Proof-of-work: increment nonce until hash starts with `difficulty` zeros.
   */
  mine(difficulty) {
    const target = '0'.repeat(difficulty);
    while (!this.hash.startsWith(target)) {
      this.nonce++;
      this.hash = Block.calculateHash(
        this.index,
        this.timestamp,
        this.transactions.map(tx => (tx.toJSON ? tx.toJSON() : tx)),
        this.previousHash,
        this.nonce
      );
    }
  }

  toJSON() {
    return {
      index: this.index,
      timestamp: this.timestamp,
      transactions: this.transactions.map(tx => (tx.toJSON ? tx.toJSON() : tx)),
      previousHash: this.previousHash,
      nonce: this.nonce,
      hash: this.hash,
      miner: this.miner,
    };
  }

  static fromJSON(obj) {
    const { Transaction } = require('./Transaction');
    const transactions = (obj.transactions || []).map(tx => Transaction.fromJSON(tx));
    return new Block(
      obj.index,
      obj.timestamp,
      transactions,
      obj.previousHash,
      obj.nonce,
      obj.hash,
      obj.miner
    );
  }
}

module.exports = { Block };
