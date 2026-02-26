'use strict';

const crypto = require('crypto');

const TRANSACTION_FEE = 0.0001;

class Transaction {
  constructor(id, from, to, amount, fee, timestamp, signature, memo) {
    this.id = id;
    this.from = from;       // sender address (or null for coinbase)
    this.to = to;           // recipient address
    this.amount = amount;
    this.fee = fee !== undefined ? fee : TRANSACTION_FEE;
    this.timestamp = timestamp || Date.now();
    this.signature = signature || null;
    this.memo = memo || '';
    this.type = from ? 'transfer' : 'coinbase';
  }

  /**
   * Create a signed transaction from one address to another.
   * privateKey must be a PEM-encoded EC private key string.
   */
  static create(from, to, amount, privateKey, memo = '') {
    const id = crypto.randomUUID();
    const timestamp = Date.now();
    const fee = TRANSACTION_FEE;

    const tx = new Transaction(id, from, to, amount, fee, timestamp, null, memo);
    const dataToSign = tx._signingData();

    const sign = crypto.createSign('SHA256');
    sign.update(dataToSign);
    sign.end();
    const signature = sign.sign(privateKey, 'hex');

    tx.signature = signature;
    return tx;
  }

  /** Creates a coinbase (mining reward) transaction - no fee, no signature */
  static createCoinbase(to, amount) {
    const id = crypto.randomUUID();
    return new Transaction(id, null, to, amount, 0, Date.now(), null, 'coinbase');
  }

  /** Returns the canonical string used for signing/verification */
  _signingData() {
    return JSON.stringify({
      id: this.id,
      from: this.from,
      to: this.to,
      amount: this.amount,
      fee: this.fee,
      timestamp: this.timestamp,
      memo: this.memo,
    });
  }

  /**
   * Verify the transaction signature.
   * For coinbase transactions, always valid.
   * The `from` field is the address (SHA-256 hash of public key).
   * To verify we need the public key - it must be attached or looked up.
   * We store publicKey on the transaction for verification purposes.
   */
  verify(publicKey) {
    if (!this.from) return true; // coinbase

    if (!publicKey || !this.signature) return false;

    try {
      const verify = crypto.createVerify('SHA256');
      verify.update(this._signingData());
      verify.end();
      return verify.verify(publicKey, this.signature, 'hex');
    } catch {
      return false;
    }
  }

  toJSON() {
    return {
      id: this.id,
      from: this.from,
      to: this.to,
      amount: this.amount,
      fee: this.fee,
      timestamp: this.timestamp,
      signature: this.signature,
      memo: this.memo,
      type: this.type,
      publicKey: this.publicKey || null,
    };
  }

  static fromJSON(obj) {
    const tx = new Transaction(
      obj.id,
      obj.from,
      obj.to,
      obj.amount,
      obj.fee,
      obj.timestamp,
      obj.signature,
      obj.memo
    );
    tx.type = obj.type || (obj.from ? 'transfer' : 'coinbase');
    tx.publicKey = obj.publicKey || null;
    return tx;
  }
}

Transaction.TRANSACTION_FEE = TRANSACTION_FEE;

module.exports = { Transaction, TRANSACTION_FEE };
