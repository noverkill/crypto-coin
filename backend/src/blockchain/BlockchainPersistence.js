'use strict';

const { Blockchain } = require('./Blockchain');

let db; // will be injected to avoid circular deps

function setDb(database) {
  db = database;
  _ensureTable();
}

function _ensureTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS blockchain (
      id   INTEGER PRIMARY KEY CHECK (id = 1),
      data TEXT    NOT NULL
    )
  `);
}

/**
 * Serialize and persist the blockchain to SQLite.
 */
function save(blockchain) {
  if (!db) throw new Error('BlockchainPersistence: db not initialized');
  const data = JSON.stringify(blockchain.toJSON());
  db.prepare(`
    INSERT INTO blockchain (id, data) VALUES (1, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data
  `).run(data);
}

/**
 * Load blockchain from SQLite.  Returns a new Blockchain instance.
 * Returns null if no saved state exists.
 */
function load() {
  if (!db) throw new Error('BlockchainPersistence: db not initialized');
  _ensureTable();
  const row = db.prepare('SELECT data FROM blockchain WHERE id = 1').get();
  if (!row) return null;
  try {
    const obj = JSON.parse(row.data);
    return Blockchain.fromJSON(obj);
  } catch (err) {
    console.error('Failed to parse stored blockchain:', err.message);
    return null;
  }
}

module.exports = { save, load, setDb };
