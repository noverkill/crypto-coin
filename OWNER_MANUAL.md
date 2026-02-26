# CryptoCoin (CC) — Owner & Administrator Manual

> This manual is for the **blockchain owner** who wants to set up and run the CryptoCoin platform, create the first admin account, onboard initial users, and manage the system through the Admin Panel.

---

## Table of Contents

1. [System Requirements](#1-system-requirements)
2. [Installation](#2-installation)
3. [Environment Configuration](#3-environment-configuration)
4. [Starting the Applications](#4-starting-the-applications)
5. [Creating the First Admin Account](#5-creating-the-first-admin-account)
6. [Creating an Initial End User and Wallet](#6-creating-an-initial-end-user-and-wallet)
7. [The Admin Panel](#7-the-admin-panel)
   - [Overview Tab](#overview-tab)
   - [Users Tab](#users-tab)
   - [Merchants Tab](#merchants-tab)
   - [Transactions Tab](#transactions-tab)
   - [Exchange Rates Tab](#exchange-rates-tab)
8. [Managing the Blockchain](#8-managing-the-blockchain)
9. [Production Deployment Tips](#9-production-deployment-tips)

---

## 1. System Requirements

| Requirement | Version |
|-------------|---------|
| Node.js | 18 or later |
| npm | 8 or later |
| Operating System | Linux, macOS, or Windows |
| Disk Space | ~200 MB (plus blockchain data) |

---

## 2. Installation

Clone the repository and install dependencies for both the backend and frontend.

```bash
# Clone the repository
git clone https://github.com/noverkill/crypto-coin.git
cd crypto-coin

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### Build the Frontend

The frontend is a React + Vite application that must be built and copied into the backend's `public/` folder so it can be served statically.

```bash
cd frontend && npm run build
# Built files are automatically output to backend/public/
```

---

## 3. Environment Configuration

Copy the example environment file and edit it before starting the server.

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` in your editor and set the following variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | HTTP port the server listens on | `3000` |
| `JWT_SECRET` | Secret key for signing JWT tokens — **must be set in production** | *(insecure dev default)* |
| `MINER_ADDRESS` | CC address that receives block mining rewards | *(genesis address)* |
| `NODE_ENV` | Set to `production` when deploying | `development` |

**Example `backend/.env`:**

```env
PORT=3000
JWT_SECRET=change-this-to-a-long-random-secret
MINER_ADDRESS=CC<your-owner-wallet-address>
NODE_ENV=production
```

> ⚠️ **Security note:** Always set a strong `JWT_SECRET` in production. The server will refuse to start in `production` mode without it.

---

## 4. Starting the Applications

Once dependencies are installed and the environment file is configured, start the server from the `backend/` directory.

```bash
cd backend && npm start
```

The server:
- Starts on `http://localhost:3000` (or your configured `PORT`)
- Serves the frontend at `/`
- Serves the blockchain API at `/api/*`
- Auto-mines blocks every 3 seconds
- Persists blockchain state to a local SQLite database

**To verify the server is running**, open your browser and go to:

```
http://localhost:3000
```

You should see the CryptoCoin home page.

---

## 5. Creating the First Admin Account

The **first user who registers with `role: admin`** automatically becomes the super-admin. Subsequent registrations with `role: admin` are ignored (they default to `user`).

### Via the Web UI

1. Open `http://localhost:3000` in your browser.
2. Click **Register** in the top navigation.
3. Fill in your email and a password (minimum 8 characters).
4. Click **Register**.

> The first account registered on a fresh database becomes the admin automatically. No special steps are needed — the backend detects that no admin exists and assigns the role.

### Via the API (curl)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "securepassword", "role": "admin"}'
```

**Successful response:**

```json
{
  "token": "<JWT_TOKEN>",
  "user": {
    "id": "<uuid>",
    "email": "admin@example.com",
    "role": "admin"
  }
}
```

Store this token — you can use it to call any admin API endpoint with the `Authorization: Bearer <token>` header.

### Verify Admin Access

After logging in, navigate to `http://localhost:3000/admin` in the browser. You should see the **Admin Panel** dashboard. If you see an "Access Denied" error, ensure your account was the first one registered.

---

## 6. Creating an Initial End User and Wallet

After setting up your admin account, you can create an initial end user to test the platform.

### Register a New User

1. Log out of the admin account (click the account icon → **Logout**).
2. Go to `http://localhost:3000/register`.
3. Register with a different email address (e.g., `user@example.com`).
4. Log in with the new account.

### Create a Wallet for the User

Once logged in as the test user:

1. Click **Wallet** in the top navigation.
2. Click the **New Wallet** button (top right).
3. A new wallet address is created and displayed (format: `CC` followed by 40 hex characters).

> ⚠️ **Important:** The wallet creation response includes a **private key**. This is shown only once. Copy it and store it securely — it is required to sign transactions later.

**Example wallet address:**

```
CC1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b
```

### Fund the Initial Wallet (Admin Approach)

As the admin/owner, you can configure the `MINER_ADDRESS` in `.env` to point to any wallet you control. The mining rewards (block rewards) will then be sent to that wallet automatically as blocks are mined every 3 seconds.

Alternatively, use the **Load Fiat** feature (Wallet → **Load Fiat** tab) to simulate a fiat deposit, then exchange it for CC (Wallet → **Exchange** tab).

---

## 7. The Admin Panel

Navigate to `http://localhost:3000/admin` while logged in as the admin user. The panel has five tabs.

### Overview Tab

Displays a high-level summary of the network:

| Stat Card | Description |
|-----------|-------------|
| **Users** | Total number of registered accounts |
| **Merchants** | Total number of registered payment gateway merchants |
| **Blocks** | Total blocks mined on the chain |
| **Transactions** | Total confirmed transactions |
| **Volume** | Total CC transferred across all transactions |

The **Quick Stats** section also shows:
- Number of banned users
- Number of active merchants
- Current CC/USD price

The **Recent Activity** section shows the last few transactions.

### Users Tab

Lists all registered users with their email, role, status, and join date.

**Actions available:**
- **Ban** — Click the red *Ban* button next to a user to prevent them from logging in. Banned users receive a `403 Account banned` error on login.
- **Unban** — Click the green *Unban* button to restore access.

> Admin accounts cannot be banned.

### Merchants Tab

Lists all registered payment gateway merchants with:
- Business name
- Email
- Truncated API key (first 12 characters)
- Webhook URL
- Join date

Use this tab to audit which merchants have registered and are using the payment gateway.

### Transactions Tab

Shows all confirmed on-chain transactions across all blocks, sorted by newest first. Each row includes:
- Transaction ID (truncated)
- From / To addresses
- Amount (CC)
- Fee
- Status

### Exchange Rates Tab

Manage the CC exchange rates that determine how much CC users get when they buy/sell.

**To update rates:**

1. Click the **Exchange Rates** tab.
2. Edit the numeric values for each rate key (e.g., `CC_USD`, `CC_GBP`).
3. Click **Save Rates**.

Rates affect:
- The buy/sell CC feature in the Wallet
- Fiat value display in the Wallet overview
- Payment gateway fiat amounts

**Rate keys and their meaning:**

| Key | Description |
|-----|-------------|
| `CC_USD` | CC price in US dollars (e.g., `0.50` = $0.50 per CC) |
| `CC_GBP` | CC price in British pounds (e.g., `0.40` = £0.40 per CC) |

---

## 8. Managing the Blockchain

### Blockchain Auto-Mining

The server automatically mines a new block every 3 seconds when there are pending transactions in the mempool. If the mempool is empty, an empty block is mined roughly every 30 seconds to keep the chain alive.

Mining rewards go to the `MINER_ADDRESS` set in `.env`.

### Persistence

The blockchain is stored in a SQLite database file (`backend/blockchain.db` by default). This file is created automatically on first startup. Back it up regularly in production.

### Viewing Chain Stats via API

```bash
# Get blockchain information
curl http://localhost:3000/api/blockchain/info

# Get recent blocks
curl http://localhost:3000/api/blockchain/blocks

# Get mempool (pending transactions)
curl http://localhost:3000/api/blockchain/mempool
```

### Stopping the Server

Press `Ctrl+C` in the terminal. The server will perform a graceful shutdown, saving the current blockchain state before exiting.

---

## 9. Production Deployment Tips

1. **Set environment variables:** Always set `JWT_SECRET`, `PORT`, and `NODE_ENV=production`.
2. **Use a process manager:** Run the backend with [PM2](https://pm2.keymetrics.io/) to restart on crashes:
   ```bash
   npm install -g pm2
   cd backend && pm2 start npm --name cryptocoin -- start
   pm2 save
   pm2 startup
   ```
3. **Use a reverse proxy:** Put Nginx or Apache in front of Node.js for SSL termination and to serve the app on port 80/443.
4. **Back up the database:** Schedule regular backups of `backend/blockchain.db`.
5. **Monitor logs:** Use `pm2 logs cryptocoin` to monitor server output.
6. **Secure the admin panel:** The admin panel is protected by JWT role checks. Ensure your `JWT_SECRET` is long and random.

---

*For end-user instructions, see [USER_MANUAL.md](./USER_MANUAL.md).*
