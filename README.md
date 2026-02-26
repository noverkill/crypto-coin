# CryptoCoin (CC)

> **Fast, low-fee blockchain with a web wallet, payment gateway, and explorer.**

## Overview

CryptoCoin (CC) is a custom blockchain implementation designed for reliable, ultra-low-cost transactions with **stable, predictable fees** that can be calculated in advance.

| Feature | Detail |
|---------|--------|
| **Transaction Fee** | 0.0001 CC (flat, always predictable) |
| **Block Time** | ~3 seconds |
| **Consensus** | Proof-of-Work (low difficulty for speed) |
| **Max Supply** | 21,000,000 CC |
| **Initial Price** | $0.50 USD per CC |

## Architecture

```
crypto-coin/
├── backend/          # Node.js + Express API & blockchain node
│   ├── src/
│   │   ├── blockchain/   # Block, Transaction, Wallet, Blockchain, Persistence
│   │   ├── db/           # SQLite schema and helpers
│   │   ├── middleware/   # JWT auth, role guards
│   │   └── routes/       # auth, wallet, gateway, blockchain, admin
│   ├── public/           # Built frontend (served statically)
│   │   └── cc-pay.js     # Embeddable payment widget
│   └── __tests__/        # Jest tests
└── frontend/         # React + Vite + Tailwind CSS
    └── src/
        ├── pages/        # Home, Wallet, Explorer, Gateway, Admin, PaymentWidget
        └── components/   # Layout, StatCard, TxTable, Badge, CopyButton
```

## Quick Start

### 1. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Build the Frontend

```bash
cd frontend && npm run build
# Outputs to backend/public/
```

### 3. Configure Environment (optional)

```bash
cp backend/.env.example backend/.env
# Edit JWT_SECRET, PORT, MINER_ADDRESS
```

### 4. Start the Server

```bash
cd backend && npm start
# Server runs at http://localhost:3000
```

The server auto-mines blocks every 3 seconds and serves the frontend at `/`.

---

## Features

### Blockchain
- SHA-256 Proof-of-Work with low difficulty (fast block production)
- EC secp256k1 signatures for transactions
- Halving every 210,000 blocks (like Bitcoin)
- Full chain validation
- Persistent storage via SQLite

### Web Wallet
- Create multiple wallets per account
- Send CC to any address
- QR code generation for receiving
- Real-time balance from blockchain
- Fiat display (USD / GBP)
- Buy/Sell CC using exchange rates
- Load fiat into account

### Blockchain Explorer
- Live transaction and block feed (auto-refreshes every 3s)
- Search by block hash, transaction ID, or address
- Address detail with QR code
- Full transaction and block detail pages

### Payment Gateway
- Merchant registration with API key
- Create payment requests (30-minute expiry)
- Three integration methods:
  - **iframe** – embed `/pay/:id` directly
  - **JavaScript widget** – include `cc-pay.js` script tag
  - **REST API** – direct API calls with API key header
- Webhook notifications on payment confirmation
- Merchant dashboard with stats and payment history

### Admin Panel
- Super admin dashboard (first registered user becomes admin)
- User management (ban/unban)
- Merchant management
- Transaction and block history
- Exchange rate management

---

## API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user |

### Wallet
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/wallet` | List user's wallets |
| POST | `/api/wallet/create` | Create new wallet |
| GET | `/api/wallet/:address/balance` | Get CC balance |
| GET | `/api/wallet/:address/transactions` | Transaction history |
| POST | `/api/wallet/send` | Send CC |
| GET | `/api/wallet/:address/qr` | QR code (base64) |
| GET | `/api/wallet/rates` | Exchange rates |
| POST | `/api/wallet/exchange` | Buy/sell CC |
| POST | `/api/wallet/load` | Load fiat |

### Payment Gateway
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/gateway/payment` | Create payment (API key) |
| GET | `/api/gateway/payment/:id` | Payment status |
| GET | `/api/gateway/payment/:id/qr` | Payment QR code |
| POST | `/api/gateway/register` | Register merchant |
| GET | `/api/gateway/merchant` | Merchant info |
| GET | `/api/gateway/merchant/payments` | All payments |
| GET | `/api/gateway/merchant/stats` | Merchant stats |

### Blockchain Explorer
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/blockchain/info` | Chain stats |
| GET | `/api/blockchain/blocks` | Recent blocks |
| GET | `/api/blockchain/blocks/:hash` | Block detail |
| GET | `/api/blockchain/transactions/:id` | Transaction detail |
| GET | `/api/blockchain/address/:address` | Address info |
| GET | `/api/blockchain/mempool` | Pending transactions |

---

## Payment Gateway Integration

### Option 1: JavaScript Widget

```html
<script
  src="https://your-domain.com/cc-pay.js"
  data-payment-id="PAYMENT_ID">
</script>
```

### Option 2: Iframe

```html
<iframe
  src="https://your-domain.com/pay/PAYMENT_ID"
  width="420"
  height="600"
  frameborder="0">
</iframe>
```

### Option 3: REST API

```bash
# Create a payment
curl -X POST https://your-domain.com/api/gateway/payment \
  -H "X-API-Key: YOUR_MERCHANT_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"amount_cc": 10, "order_id": "ORDER-123", "fiat_currency": "USD"}'

# Check payment status
curl https://your-domain.com/api/gateway/payment/PAYMENT_ID
```

---

## Testing

```bash
cd backend && npm test
```

20 tests covering Block, Transaction, Wallet, and Blockchain classes.

---

## CC Address Format

Addresses are derived as:
```
CC + SHA-256(publicKey).substring(0, 40)
```

Example: `CC1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b`

