'use strict';

const { Block } = require('../src/blockchain/Block');
const { Transaction, TRANSACTION_FEE } = require('../src/blockchain/Transaction');
const { Wallet } = require('../src/blockchain/Wallet');
const { Blockchain } = require('../src/blockchain/Blockchain');

// ── Block ─────────────────────────────────────────────────────────────────────

describe('Block', () => {
  it('calculates a consistent hash', () => {
    const h1 = Block.calculateHash(0, 1000, [], '0'.repeat(64), 0);
    const h2 = Block.calculateHash(0, 1000, [], '0'.repeat(64), 0);
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });

  it('mines a block with correct difficulty', () => {
    const block = new Block(1, Date.now(), [], '0'.repeat(64), 0);
    block.mine(2);
    expect(block.hash.startsWith('00')).toBe(true);
  });

  it('serialises and deserialises correctly', () => {
    const block = new Block(0, 1000, [], '0'.repeat(64), 42, 'abc123', 'CC0000');
    const json = block.toJSON();
    const restored = Block.fromJSON(json);
    expect(restored.index).toBe(block.index);
    expect(restored.hash).toBe(block.hash);
    expect(restored.nonce).toBe(42);
  });
});

// ── Wallet ────────────────────────────────────────────────────────────────────

describe('Wallet', () => {
  let wallet;

  beforeAll(() => {
    wallet = Wallet.generate();
  });

  it('generates a wallet with address, privateKey, publicKey', () => {
    expect(wallet).toHaveProperty('address');
    expect(wallet).toHaveProperty('privateKey');
    expect(wallet).toHaveProperty('publicKey');
  });

  it('address starts with CC and is 42 chars', () => {
    expect(wallet.address.startsWith('CC')).toBe(true);
    expect(wallet.address).toHaveLength(42);
  });

  it('derives same address from public key', () => {
    const derived = Wallet.getAddressFromPublicKey(wallet.publicKey);
    expect(derived).toBe(wallet.address);
  });
});

// ── Transaction ───────────────────────────────────────────────────────────────

describe('Transaction', () => {
  let sender, receiver, tx;

  beforeAll(() => {
    sender = Wallet.generate();
    receiver = Wallet.generate();
    tx = Transaction.create(sender.address, receiver.address, 10, sender.privateKey, 'test memo');
  });

  it('has the correct flat fee', () => {
    expect(tx.fee).toBe(TRANSACTION_FEE);
    expect(TRANSACTION_FEE).toBe(0.0001);
  });

  it('verifies a valid signature', () => {
    expect(tx.verify(sender.publicKey)).toBe(true);
  });

  it('rejects a tampered signature', () => {
    const tampered = { ...tx, amount: 9999 };
    const fakeTx = Object.assign(Object.create(Transaction.prototype), tampered);
    expect(fakeTx.verify(sender.publicKey)).toBe(false);
  });

  it('coinbase transaction is always valid', () => {
    const cb = Transaction.createCoinbase(receiver.address, 50);
    expect(cb.verify()).toBe(true);
    expect(cb.fee).toBe(0);
    expect(cb.from).toBeNull();
  });

  it('serialises and deserialises correctly', () => {
    const json = tx.toJSON();
    const restored = Transaction.fromJSON(json);
    expect(restored.id).toBe(tx.id);
    expect(restored.amount).toBe(tx.amount);
    expect(restored.signature).toBe(tx.signature);
  });
});

// ── Blockchain ────────────────────────────────────────────────────────────────

describe('Blockchain', () => {
  let chain;

  beforeEach(() => {
    chain = new Blockchain();
  });

  it('starts with a genesis block', () => {
    expect(chain.chain).toHaveLength(1);
    expect(chain.chain[0].index).toBe(0);
    expect(chain.chain[0].previousHash).toBe('0'.repeat(64));
  });

  it('has a valid chain after genesis', () => {
    expect(chain.isChainValid()).toBe(true);
  });

  it('balances genesis address correctly', () => {
    const balance = chain.getBalance(Blockchain.GENESIS_ADDRESS);
    expect(balance).toBeGreaterThan(0);
  });

  it('mines pending transactions and updates balance', () => {
    const minerWallet = Wallet.generate();
    // No pending transactions – mine empty for reward
    chain.minePendingTransactions(minerWallet.address);
    const balance = chain.getBalance(minerWallet.address);
    expect(balance).toBeGreaterThan(0);
  });

  it('processes a transfer between two wallets', () => {
    const sender = Wallet.generate();
    const recipient = Wallet.generate();
    const miner = Wallet.generate();

    // Fund sender via mining
    chain.minePendingTransactions(sender.address);

    const senderBalance = chain.getBalance(sender.address);
    const sendAmount = 1;

    const tx = Transaction.create(sender.address, recipient.address, sendAmount, sender.privateKey);
    tx.publicKey = sender.publicKey;
    chain.addTransaction(tx);
    chain.minePendingTransactions(miner.address);

    const recipientBalance = chain.getBalance(recipient.address);
    expect(recipientBalance).toBeCloseTo(sendAmount, 5);

    const newSenderBalance = chain.getBalance(sender.address);
    expect(newSenderBalance).toBeCloseTo(senderBalance - sendAmount - TRANSACTION_FEE, 5);
  });

  it('rejects a transaction with insufficient funds', () => {
    const poorWallet = Wallet.generate();
    const rich = Wallet.generate();
    const tx = Transaction.create(poorWallet.address, rich.address, 9999, poorWallet.privateKey);
    tx.publicKey = poorWallet.publicKey;
    expect(() => chain.addTransaction(tx)).toThrow();
  });

  it('chain remains valid after several blocks', () => {
    const miner = Wallet.generate();
    chain.minePendingTransactions(miner.address);
    chain.minePendingTransactions(miner.address);
    chain.minePendingTransactions(miner.address);
    expect(chain.isChainValid()).toBe(true);
  });

  it('detects chain tampering', () => {
    const miner = Wallet.generate();
    chain.minePendingTransactions(miner.address);
    // Tamper with a transaction in block 1
    chain.chain[1].transactions[0].amount = 999999;
    expect(chain.isChainValid()).toBe(false);
  });

  it('serialises and deserialises the full chain', () => {
    const miner = Wallet.generate();
    chain.minePendingTransactions(miner.address);
    const json = chain.toJSON();
    const restored = Blockchain.fromJSON(json);
    expect(restored.chain).toHaveLength(chain.chain.length);
    expect(restored.isChainValid()).toBe(true);
  });
});
