/**
 * CryptoCoin Payment Widget
 * Embeddable JavaScript payment widget for merchants.
 * 
 * Usage:
 *   <script src="https://your-domain.com/cc-pay.js" data-payment-id="PAYMENT_ID"></script>
 * 
 * Or programmatic:
 *   CCPay.init({ paymentId: 'PAYMENT_ID', containerId: 'payment-container' });
 */
(function (global) {
  'use strict';

  const BASE_URL = (function () {
    const scripts = document.getElementsByTagName('script');
    const current = scripts[scripts.length - 1];
    const src = current.src || '';
    return src.replace(/\/cc-pay\.js.*$/, '');
  })();

  const POLL_INTERVAL = 5000;

  const styles = `
    .cc-pay-widget {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 24px;
      max-width: 400px;
      color: #e2e8f0;
      box-sizing: border-box;
    }
    .cc-pay-header { display: flex; align-items: center; margin-bottom: 20px; gap: 10px; }
    .cc-pay-logo { font-size: 24px; font-weight: bold; color: #0ea5e9; }
    .cc-pay-title { font-size: 14px; color: #94a3b8; }
    .cc-pay-amount { font-size: 28px; font-weight: bold; color: #f1f5f9; margin: 12px 0 4px; }
    .cc-pay-fiat { font-size: 14px; color: #94a3b8; margin-bottom: 20px; }
    .cc-pay-qr { display: flex; justify-content: center; margin: 16px 0; }
    .cc-pay-qr img { border-radius: 8px; width: 160px; height: 160px; }
    .cc-pay-address-label { font-size: 12px; color: #64748b; margin-bottom: 6px; }
    .cc-pay-address {
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 10px;
      font-family: monospace;
      font-size: 12px;
      word-break: break-all;
      color: #94a3b8;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .cc-pay-copy-btn {
      background: #0ea5e9;
      color: white;
      border: none;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 11px;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .cc-pay-copy-btn:hover { background: #0284c7; }
    .cc-pay-timer { text-align: center; font-size: 13px; color: #f59e0b; margin: 12px 0; }
    .cc-pay-status {
      text-align: center;
      padding: 10px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      margin-top: 16px;
    }
    .cc-pay-status.pending { background: #451a03; color: #fbbf24; }
    .cc-pay-status.confirmed { background: #052e16; color: #4ade80; }
    .cc-pay-status.expired { background: #450a0a; color: #f87171; }
    .cc-pay-footer { text-align: center; margin-top: 16px; font-size: 11px; color: #475569; }
    .cc-pay-footer a { color: #0ea5e9; text-decoration: none; }
  `;

  function injectStyles() {
    if (document.getElementById('cc-pay-styles')) return;
    const el = document.createElement('style');
    el.id = 'cc-pay-styles';
    el.textContent = styles;
    document.head.appendChild(el);
  }

  function formatCountdown(expiresAt) {
    const remaining = Math.max(0, expiresAt - Date.now());
    const mins = Math.floor(remaining / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  function copyToClipboard(text, btn) {
    navigator.clipboard.writeText(text).then(() => {
      const orig = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = orig; }, 1500);
    });
  }

  async function fetchPayment(paymentId) {
    const res = await fetch(`${BASE_URL}/api/gateway/payment/${paymentId}`);
    if (!res.ok) throw new Error('Payment not found');
    return res.json();
  }

  async function fetchQR(paymentId) {
    const res = await fetch(`${BASE_URL}/api/gateway/payment/${paymentId}/qr`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.qr;
  }

  function render(container, payment, qr) {
    const status = payment.status;
    const expiresAt = payment.expires_at * 1000;

    container.innerHTML = `
      <div class="cc-pay-widget">
        <div class="cc-pay-header">
          <div class="cc-pay-logo">CC</div>
          <div class="cc-pay-title">CryptoCoin Payment</div>
        </div>
        <div class="cc-pay-amount">${payment.amount_cc} CC</div>
        ${payment.amount_fiat ? `<div class="cc-pay-fiat">≈ ${payment.amount_fiat} ${payment.fiat_currency || 'USD'}</div>` : ''}
        ${qr ? `<div class="cc-pay-qr"><img src="${qr}" alt="Payment QR Code" /></div>` : ''}
        <div class="cc-pay-address-label">Send CC to this address:</div>
        <div class="cc-pay-address" id="cc-addr-${payment.id}">
          <span>${payment.payment_address}</span>
          <button class="cc-pay-copy-btn" data-copy="${payment.payment_address}">Copy</button>
        </div>
        ${status === 'pending' ? `<div class="cc-pay-timer">Expires in <span id="cc-timer-${payment.id}">${formatCountdown(expiresAt)}</span></div>` : ''}
        <div class="cc-pay-status ${status}">
          ${status === 'pending' ? '⏳ Awaiting Payment' : ''}
          ${status === 'confirmed' ? '✅ Payment Confirmed!' : ''}
          ${status === 'expired' ? '❌ Payment Expired' : ''}
          ${status === 'refunded' ? '↩️ Refunded' : ''}
        </div>
        <div class="cc-pay-footer">Powered by <a href="${BASE_URL}" target="_blank">CryptoCoin</a></div>
      </div>
    `;

    // Copy button handler
    container.querySelectorAll('.cc-pay-copy-btn').forEach(btn => {
      btn.addEventListener('click', () => copyToClipboard(btn.dataset.copy, btn));
    });

    // Countdown timer
    if (status === 'pending') {
      const timerEl = document.getElementById(`cc-timer-${payment.id}`);
      const countdown = setInterval(() => {
        if (!timerEl || Date.now() >= expiresAt) {
          clearInterval(countdown);
          return;
        }
        timerEl.textContent = formatCountdown(expiresAt);
      }, 1000);
    }
  }

  async function init(options) {
    injectStyles();

    const paymentId = options.paymentId
      || document.currentScript && document.currentScript.dataset.paymentId;

    if (!paymentId) {
      console.error('[CCPay] No paymentId provided');
      return;
    }

    const container = options.containerId
      ? document.getElementById(options.containerId)
      : document.currentScript && document.currentScript.parentElement;

    if (!container) {
      console.error('[CCPay] Container not found');
      return;
    }

    try {
      const [payment, qr] = await Promise.all([
        fetchPayment(paymentId),
        fetchQR(paymentId)
      ]);

      render(container, payment, qr);

      // Poll for status updates if pending
      if (payment.status === 'pending') {
        const poll = setInterval(async () => {
          try {
            const updated = await fetchPayment(paymentId);
            render(container, updated, qr);
            if (updated.status !== 'pending') {
              clearInterval(poll);
              if (typeof options.onStatusChange === 'function') {
                options.onStatusChange(updated.status, updated);
              }
            }
          } catch (e) {
            clearInterval(poll);
          }
        }, POLL_INTERVAL);
      }
    } catch (e) {
      container.innerHTML = `<div class="cc-pay-widget"><div class="cc-pay-status expired">❌ Payment not found</div></div>`;
    }
  }

  // Auto-init if data-payment-id attribute is present on script tag
  function autoInit() {
    const scripts = document.getElementsByTagName('script');
    const current = scripts[scripts.length - 1];
    const paymentId = current && current.dataset && current.dataset.paymentId;
    if (paymentId) {
      init({ paymentId });
    }
  }

  global.CCPay = { init };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit);
  } else {
    autoInit();
  }
})(window);
