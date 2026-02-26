'use strict';

const { Block } = require('./Block');
const { Transaction, TRANSACTION_FEE } = require('./Transaction');
const { Wallet } = require('./Wallet');

const DIFFICULTY = 2;
const BLOCK_REWARD = 50;
const MAX_SUPPLY = 21_000_000;
const HALVING_INTERVAL = 210_000;
const TRANSACTION_FEE_CONST = TRANSACTION_FEE;

// Genesis address receives the initial coinbase reward
const GENESIS_ADDRESS = 'CC0000000000000000000000000000000000000000';

class Blockchain {
  constructor() {
    this.chain = [];
    this.mempool = []; // pending transactions
    this.difficulty = DIFFICULTY;
    this.blockReward = BLOCK_REWARD;
    this.maxSupply = MAX_SUPPLY;
    this.totalMined = 0;

    if (this.chain.length === 0) {
      const genesis = this.createGenesisBlock();
      this.chain.push(genesis);
      this.totalMined = BLOCK_REWARD;
    }
  }

  /** Create the genesis block with an initial coinbase to GENESIS_ADDRESS */
  createGenesisBlock() {
    const coinbase = Transaction.createCoinbase(GENESIS_ADDRESS, BLOCK_REWARD);
    const block = new Block(0, Date.now(), [coinbase], '0'.repeat(64), 0);
    block.mine(this.difficulty);
    block.miner = GENESIS_ADDRESS;
    return block;
  }

  /** Current block reward accounting for halvings */
  getCurrentReward() {
    const halvings = Math.floor(this.chain.length / HALVING_INTERVAL);
    const reward = BLOCK_REWARD / Math.pow(2, halvings);
    if (this.totalMined + reward > MAX_SUPPLY) {
      return Math.max(0, MAX_SUPPLY - this.totalMined);
    }
    return reward;
  }

  /**
   * Validate and add a transaction to the mempool.
   * `publicKey` must be provided to verify the signature.
   */
  addTransaction(transaction, publicKey) {
    if (!transaction.from || !transaction.to) {
      throw new Error('Transaction must have from and to addresses');
    }
    if (transaction.amount <= 0) {
      throw new Error('Transaction amount must be positive');
    }
    if (transaction.fee < TRANSACTION_FEE_CONST) {
      throw new Error(`Fee must be at least ${TRANSACTION_FEE_CONST} CC`);
    }

    // Verify signature if publicKey provided
    if (publicKey && !transaction.verify(publicKey)) {
      throw new Error('Invalid transaction signature');
    }

    // Check sender balance
    const balance = this.getBalance(transaction.from);
    const totalCost = transaction.amount + transaction.fee;
    if (balance < totalCost) {
      throw new Error(`Insufficient balance: have ${balance}, need ${totalCost}`);
    }

    // Prevent duplicate transactions
    const alreadyInMempool = this.mempool.some(tx => tx.id === transaction.id);
    if (alreadyInMempool) {
      throw new Error('Transaction already in mempool');
    }

    // Store publicKey on tx for later verification
    if (publicKey) transaction.publicKey = publicKey;
    this.mempool.push(transaction);
    return true;
  }

  /**
   * Mine a new block with all pending transactions.
   * Reward goes to minerAddress.
   */
  minePendingTransactions(minerAddress) {
    const reward = this.getCurrentReward();
    const transactions = [...this.mempool];

    // Add coinbase reward
    const coinbase = Transaction.createCoinbase(minerAddress, reward);
    transactions.unshift(coinbase);

    const previousBlock = this.chain[this.chain.length - 1];
    const block = new Block(
      this.chain.length,
      Date.now(),
      transactions,
      previousBlock.hash,
      0,
      null,
      minerAddress
    );

    block.mine(this.difficulty);
    block.miner = minerAddress;

    this.chain.push(block);
    this.mempool = [];
    this.totalMined += reward;

    return block;
  }

  /**
   * Calculate balance of an address by scanning the entire chain.
   */
  getBalance(address) {
    let balance = 0;
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.to === address) {
          balance += tx.amount;
        }
        if (tx.from === address) {
          balance -= tx.amount + tx.fee;
        }
      }
    }
    return parseFloat(balance.toFixed(8));
  }

  /**
   * Return all transactions involving an address, with block context.
   */
  getTransactionHistory(address) {
    const history = [];
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.from === address || tx.to === address) {
          history.push({
            ...tx.toJSON(),
            blockIndex: block.index,
            blockHash: block.hash,
            confirmations: this.chain.length - block.index,
          });
        }
      }
    }
    return history.sort((a, b) => b.timestamp - a.timestamp);
  }

  /** Validate the entire chain */
  isChainValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const current = this.chain[i];
      const previous = this.chain[i - 1];

      // Verify stored hash matches computed hash
      const computed = Block.calculateHash(
        current.index,
        current.timestamp,
        current.transactions.map(tx => (tx.toJSON ? tx.toJSON() : tx)),
        current.previousHash,
        current.nonce
      );
      if (current.hash !== computed) return false;

      // Verify chain linkage
      if (current.previousHash !== previous.hash) return false;

      // Verify proof of work
      if (!current.hash.startsWith('0'.repeat(this.difficulty))) return false;
    }
    return true;
  }

  /** Find a block by its hash */
  getBlock(hash) {
    return this.chain.find(b => b.hash === hash) || null;
  }

  /** Find a transaction by its id across all blocks */
  getTransaction(id) {
    for (const block of this.chain) {
      const tx = block.transactions.find(t => t.id === id);
      if (tx) {
        return {
          ...tx.toJSON(),
          blockIndex: block.index,
          blockHash: block.hash,
          confirmations: this.chain.length - block.index,
        };
      }
    }
    return null;
  }

  /** Total circulating supply */
  getCirculatingSupply() {
    return this.totalMined;
  }

  toJSON() {
    return {
      chain: this.chain.map(b => b.toJSON()),
      mempool: this.mempool.map(tx => tx.toJSON()),
      difficulty: this.difficulty,
      totalMined: this.totalMined,
    };
  }

  static fromJSON(obj) {
    const bc = new Blockchain();
    // Replace the auto-created genesis chain with the stored one
    bc.chain = (obj.chain || []).map(b => Block.fromJSON(b));
    bc.mempool = (obj.mempool || []).map(tx => Transaction.fromJSON(tx));
    bc.difficulty = obj.difficulty || DIFFICULTY;
    bc.totalMined = obj.totalMined || 0;
    return bc;
  }
}

Blockchain.GENESIS_ADDRESS = GENESIS_ADDRESS;
Blockchain.DIFFICULTY = DIFFICULTY;
Blockchain.BLOCK_REWARD = BLOCK_REWARD;
Blockchain.MAX_SUPPLY = MAX_SUPPLY;
Blockchain.TRANSACTION_FEE = TRANSACTION_FEE_CONST;

module.exports = { Blockchain };
