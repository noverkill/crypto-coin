'use strict';

const crypto = require('crypto');

class Wallet {
  /**
   * Generate a new EC keypair and derive a CC address.
   * Returns { privateKey, publicKey, address }
   * - privateKey: PEM string
   * - publicKey:  PEM string
   * - address:    'CC' + first 40 chars of SHA-256(publicKey hex)
   */
  static generate() {
    const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'secp256k1',
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });

    const address = Wallet.getAddressFromPublicKey(publicKey);
    return { privateKey, publicKey, address };
  }

  /**
   * Derive address from PEM-encoded public key.
   * address = 'CC' + first 40 hex chars of SHA-256(publicKey)
   */
  static getAddressFromPublicKey(publicKey) {
    const hash = crypto.createHash('sha256').update(publicKey).digest('hex');
    return 'CC' + hash.substring(0, 40);
  }

  /**
   * Sign arbitrary data with a PEM private key.
   * Returns hex-encoded signature.
   */
  static sign(data, privateKey) {
    const sign = crypto.createSign('SHA256');
    sign.update(typeof data === 'string' ? data : JSON.stringify(data));
    sign.end();
    return sign.sign(privateKey, 'hex');
  }

  /**
   * Verify a hex-encoded signature against data with a PEM public key.
   */
  static verify(data, signature, publicKey) {
    try {
      const verify = crypto.createVerify('SHA256');
      verify.update(typeof data === 'string' ? data : JSON.stringify(data));
      verify.end();
      return verify.verify(publicKey, signature, 'hex');
    } catch {
      return false;
    }
  }
}

module.exports = { Wallet };
