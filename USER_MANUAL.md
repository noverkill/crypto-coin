# CryptoCoin (CC) — User Manual

> A step-by-step guide for new users: create a wallet, load fiat, exchange for CC, send to another address, and track your transactions.

---

## Table of Contents

1. [Getting Started — Creating an Account](#1-getting-started--creating-an-account)
2. [Creating a Wallet / Address](#2-creating-a-wallet--address)
3. [Loading Fiat Currency](#3-loading-fiat-currency)
4. [Exchanging Fiat for CC](#4-exchanging-fiat-for-cc)
5. [Sending CC to Another Address](#5-sending-cc-to-another-address)
6. [Receiving CC](#6-receiving-cc)
7. [Tracking Your Transactions](#7-tracking-your-transactions)
8. [Using the Blockchain Explorer](#8-using-the-blockchain-explorer)
9. [Frequently Asked Questions](#9-frequently-asked-questions)

---

## 1. Getting Started — Creating an Account

Before you can use any features, you need to create a free account.

**Steps:**

1. Open the CryptoCoin web application in your browser (e.g., `http://localhost:3000` or the URL provided by your platform host).
2. Click **Register** in the top navigation bar.
3. Enter your **email address** and a **password** (minimum 8 characters).
4. Click the **Register** button.
5. You are now logged in and can access all user features.

> If you already have an account, click **Login** instead and enter your credentials.

---

## 2. Creating a Wallet / Address

A **wallet** is your personal CC address on the blockchain. You can create multiple wallets under a single account.

**Steps:**

1. Click **Wallet** in the top navigation bar.
2. On the Wallet page, click the **New Wallet** button (top-right corner).
3. Your new wallet is created instantly. You will see:
   - Your **wallet address** — a unique identifier starting with `CC` followed by 40 characters (e.g., `CC1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b`)
   - A **private key** — shown once in the success message

> ⚠️ **CRITICAL — Save Your Private Key!**
>
> Your private key is displayed only at the time of wallet creation and is **never stored** by the platform. You must copy it and keep it somewhere safe (e.g., a password manager or written on paper stored securely).
>
> Your private key is required every time you want to **send CC** from this wallet. If you lose it, you will permanently lose access to the funds in that wallet.

**After creating your wallet:**

The **Overview** tab shows all your wallets with:
- The full wallet address
- Current CC balance
- Approximate fiat value (USD)

You can click the **Copy** button next to any address to copy it to your clipboard.

---

## 3. Loading Fiat Currency

Before you can buy CC, you need to add fiat currency (USD or GBP) to your account balance. This is a **simulated deposit** for demonstration purposes — no real money is transferred.

**Steps:**

1. Go to **Wallet** in the navigation bar.
2. Click the **Load Fiat** tab.
3. Enter the **amount** you want to deposit (e.g., `100`).
4. Select the **currency** (USD or GBP).
5. Click **Load USD** (or **Load GBP**).
6. A success message confirms the deposit. Your fiat balance is now available for exchange.

> ⚠️ This is a simulation only. No real money is moved.

---

## 4. Exchanging Fiat for CC

Once you have fiat loaded into your account, you can exchange it for CC (CryptoCoin).

**Steps:**

1. Go to **Wallet** → **Exchange** tab.
2. Make sure **Buy CC** is selected (green button at the top of the tab).
3. Enter the **amount** you want to spend in fiat (e.g., `50`).
4. Select your **currency** (USD or GBP) from the dropdown.
5. Select the **wallet** where you want to receive the CC.
6. The panel shows you the approximate amount of CC you will receive.
7. Click **Buy CC**.
8. A success message confirms the exchange. Your wallet balance updates automatically.

**Exchange rates** are shown at the top of the Exchange tab:
- CC → USD: price per 1 CC in USD
- CC → GBP: price per 1 CC in GBP

### Selling CC (Converting Back to Fiat)

1. Go to **Wallet** → **Exchange** tab.
2. Click **Sell CC** (red button).
3. Enter the **amount of CC** you want to sell.
4. Select the currency you want to receive (USD or GBP).
5. Select the **wallet** to sell from.
6. Review the approximate fiat amount shown.
7. Click **Sell CC**.

---

## 5. Sending CC to Another Address

You can send CC to any valid CC wallet address.

**Before you start, you will need:**
- The **recipient's wallet address** (starts with `CC`)
- Your **private key** for the sending wallet

**Steps:**

1. Go to **Wallet** → **Send** tab.
2. Select the **From Wallet** (the wallet you are sending from).
3. Enter the **recipient's address** in the "To Address" field.
4. Enter the **amount** of CC to send (minimum 0.0001 CC).
5. Enter your **private key** in the Private Key field.

   > Your private key is only used to sign the transaction locally and is **never stored or transmitted** to the server.

6. Review the transaction summary:
   - **Amount** — CC you are sending
   - **Network fee** — 0.0001 CC (flat fee, always the same)
   - **Total** — Amount + Fee

7. Click **Send CC**.
8. A success message confirms the transaction was submitted to the network.

**What happens next:**

Your transaction is placed in the **mempool** (a queue of pending transactions). It will be confirmed and included in a block within a few seconds (blocks are mined approximately every 3 seconds).

---

## 6. Receiving CC

To receive CC from another user, share your wallet address with them.

**Steps:**

1. Go to **Wallet** → **Receive** tab.
2. Select the wallet you want to receive funds into.
3. You will see:
   - A **QR code** that the sender can scan
   - Your full **wallet address** in text format
4. Click **Copy Address** to copy the address to your clipboard.
5. Share the address (or QR code screenshot) with the sender.

Once the sender submits a transaction and a block is mined (within ~3 seconds), your balance will update automatically.

---

## 7. Tracking Your Transactions

### Viewing Transaction History

1. Go to **Wallet** → **History** tab.
2. Select the wallet whose history you want to view.
3. A table shows all transactions for that wallet, including:
   - Transaction ID
   - Direction (sent / received)
   - Amount (CC)
   - Fee
   - Status (pending / confirmed)
   - Timestamp

Click any transaction ID to open the full transaction detail page.

### Transaction Detail Page

The transaction detail page shows:
- **Transaction ID** — unique identifier for the transaction
- **From address** — the sender's wallet
- **To address** — the recipient's wallet
- **Amount** — CC transferred
- **Fee** — network fee paid
- **Status** — `pending` (in mempool) or `confirmed` (included in a block)
- **Block** — the block number and hash where the transaction was confirmed
- **Timestamp** — when the transaction was created

---

## 8. Using the Blockchain Explorer

The **Explorer** lets you search and view all public data on the blockchain — blocks, transactions, and addresses.

**To open the Explorer**, click **Explorer** in the navigation bar.

### Searching

Use the search bar at the top to search by:
- **Block hash** — view full block details including all transactions
- **Transaction ID** — view a specific transaction
- **Wallet address** — view all transactions for an address and its current balance

### Live Feed

The Explorer home page shows a live feed of:
- **Recent Blocks** — updates every 3 seconds as new blocks are mined
- **Recent Transactions** — the latest confirmed transactions

### Address Detail Page

Searching for a wallet address opens the **Address Detail** page, which shows:
- The wallet address
- A QR code for the address
- Current CC balance
- Full transaction history for the address

This is useful for verifying that a payment you sent has been received.

---

## 9. Frequently Asked Questions

**Q: What is the transaction fee?**
A: The network fee is a flat **0.0001 CC** per transaction, regardless of the amount sent.

**Q: How long do transactions take to confirm?**
A: Transactions are confirmed when they are included in a block. New blocks are mined approximately every 3 seconds, so most transactions confirm within a few seconds.

**Q: Can I have multiple wallets?**
A: Yes. Click **New Wallet** on the Wallet page as many times as you like. Each wallet has its own address and private key.

**Q: What happens if I lose my private key?**
A: Unfortunately, your private key cannot be recovered. Without it, you cannot send funds from that wallet. Always back up your private key immediately when creating a wallet.

**Q: How do I verify a transaction was received?**
A: Open the Explorer, search for the recipient's address, and look for your transaction in their history. You can also give the recipient your transaction ID so they can look it up directly.

**Q: What currencies are supported?**
A: The platform supports **USD** (US Dollar) and **GBP** (British Pound) for fiat loading and exchange. Exchange rates are set by the platform administrator.

**Q: Is the fiat deposit real?**
A: No — fiat deposits are simulated for demonstration purposes. No real money is transferred.

---

*For administrator and owner documentation, see [OWNER_MANUAL.md](./OWNER_MANUAL.md).*
