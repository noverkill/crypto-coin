import React, { useState, useEffect } from 'react'
import api from '../api'
import StatCard from '../components/StatCard'
import Badge from '../components/Badge'
import CopyButton from '../components/CopyButton'

const TABS = ['Dashboard', 'Payments', 'API Keys', 'Integration', 'Settings']

export default function Gateway() {
  const [tab, setTab] = useState(0)
  const [merchant, setMerchant] = useState(null)
  const [payments, setPayments] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showKey, setShowKey] = useState(false)

  // Settings form
  const [webhookUrl, setWebhookUrl] = useState('')
  const [settingsMsg, setSettingsMsg] = useState('')

  useEffect(() => {
    Promise.all([
      api.get('/gateway/merchant'),
      api.get('/gateway/merchant/payments'),
      api.get('/gateway/merchant/stats')
    ])
      .then(([mRes, pRes, sRes]) => {
        const m = mRes.data.merchant || mRes.data
        setMerchant(m)
        setWebhookUrl(m.webhookUrl || '')
        setPayments(pRes.data.payments || [])
        setStats(sRes.data)
      })
      .catch(err => setError(err.response?.data?.error || 'Failed to load gateway data'))
      .finally(() => setLoading(false))
  }, [])

  const origin = window.location.origin

  const iframeCode = (paymentId) =>
    `<iframe
  src="${origin}/pay/${paymentId || 'PAYMENT_ID'}"
  width="400"
  height="500"
  frameborder="0"
  style="border-radius:12px"
></iframe>`

  const jsCode = `<script src="${origin}/widget.js"></script>
<script>
  CryptoWidget.init({
    apiKey: '${merchant?.apiKey ? merchant.apiKey.slice(0, 8) + '...' : 'YOUR_API_KEY'}',
    amount: 10.00,
    currency: 'USD',
    orderId: 'ORDER_123'
  });
</script>`

  const curlCode = `curl -X POST ${origin}/api/gateway/payment \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 10.00,
    "currency": "USD",
    "orderId": "ORDER_123",
    "description": "Product purchase"
  }'`

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500" />
    </div>
  )

  if (error) return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center">
      <p className="text-red-400 text-lg">{error}</p>
    </div>
  )

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Merchant Gateway</h1>
        <p className="text-slate-400 text-sm mt-0.5">{merchant?.businessName}</p>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
        <div className="flex border-b border-slate-700 overflow-x-auto scrollbar-thin">
          {TABS.map((t, i) => (
            <button
              key={t}
              onClick={() => setTab(i)}
              className={`px-5 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                tab === i
                  ? 'text-purple-400 border-b-2 border-purple-400 bg-purple-500/5'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* Dashboard */}
          {tab === 0 && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title="Total Payments" value={stats?.totalPayments ?? payments.length} sub="All time" icon="💳" color="sky" />
                <StatCard title="Total Volume" value={`${Number(stats?.totalVolume || 0).toFixed(2)} CC`} sub="Processed" icon="📊" color="purple" />
                <StatCard title="Pending" value={payments.filter(p => p.status === 'pending').length} sub="Awaiting payment" icon="⏳" color="amber" />
                <StatCard title="Completed" value={payments.filter(p => p.status === 'confirmed' || p.status === 'paid').length} sub="Successful" icon="✅" color="green" />
              </div>

              <div className="bg-slate-900/50 border border-slate-700 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-700">
                  <h3 className="font-medium text-white">Recent Payments</h3>
                </div>
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-slate-400 border-b border-slate-700">
                        <th className="px-5 py-3 font-medium">Payment ID</th>
                        <th className="px-5 py-3 font-medium">Amount</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                      {payments.slice(0, 5).map((p, i) => (
                        <tr key={p.id || i} className="hover:bg-slate-700/30">
                          <td className="px-5 py-3 font-mono text-sky-400 text-xs">{p.id}</td>
                          <td className="px-5 py-3 text-white">{Number(p.amount || 0).toFixed(4)} CC</td>
                          <td className="px-5 py-3"><Badge status={p.status} /></td>
                          <td className="px-5 py-3 text-slate-400 text-xs">{p.createdAt ? new Date(p.createdAt).toLocaleString() : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Payments */}
          {tab === 1 && (
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-700">
                    <th className="pb-3 pr-4 font-medium">ID</th>
                    <th className="pb-3 pr-4 font-medium">Order</th>
                    <th className="pb-3 pr-4 font-medium">Amount</th>
                    <th className="pb-3 pr-4 font-medium">Currency</th>
                    <th className="pb-3 pr-4 font-medium">Status</th>
                    <th className="pb-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {payments.map((p, i) => (
                    <tr key={p.id || i} className="hover:bg-slate-700/30 transition-colors">
                      <td className="py-3 pr-4 font-mono text-sky-400 text-xs">{(p.id || '').slice(0, 12)}…</td>
                      <td className="py-3 pr-4 text-slate-300">{p.orderId || '-'}</td>
                      <td className="py-3 pr-4 text-white">{Number(p.amount || 0).toFixed(4)}</td>
                      <td className="py-3 pr-4 text-slate-400">{p.currency || 'CC'}</td>
                      <td className="py-3 pr-4"><Badge status={p.status} /></td>
                      <td className="py-3 text-slate-400 text-xs">{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '-'}</td>
                    </tr>
                  ))}
                  {payments.length === 0 && (
                    <tr><td colSpan={6} className="py-12 text-center text-slate-500">No payments yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* API Keys */}
          {tab === 2 && (
            <div className="max-w-lg space-y-6">
              <div>
                <h3 className="text-white font-semibold mb-3">Your API Key</h3>
                <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 flex items-center gap-3">
                  <code className="flex-1 text-sm font-mono text-slate-300 break-all">
                    {showKey ? merchant?.apiKey : (merchant?.apiKey ? '•'.repeat(32) : 'No API key')}
                  </code>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => setShowKey(!showKey)}
                      className="text-slate-400 hover:text-white text-sm px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-md transition-colors"
                    >
                      {showKey ? 'Hide' : 'Show'}
                    </button>
                    {merchant?.apiKey && <CopyButton text={merchant.apiKey} />}
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-2">Keep your API key secret. Use it in the Authorization header as a Bearer token.</p>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm px-4 py-3 rounded-xl">
                ⚠️ Never expose your API key in client-side code. Only use it on your server.
              </div>
            </div>
          )}

          {/* Integration */}
          {tab === 3 && (
            <div className="space-y-8 max-w-2xl">
              <div>
                <h3 className="text-white font-semibold mb-1">Iframe Embed</h3>
                <p className="text-slate-400 text-sm mb-3">Embed the payment page directly in your website</p>
                <div className="relative">
                  <pre className="bg-slate-900 border border-slate-700 rounded-xl p-4 text-xs font-mono text-slate-300 overflow-x-auto scrollbar-thin whitespace-pre">
{iframeCode()}
                  </pre>
                  <div className="absolute top-3 right-3">
                    <CopyButton text={iframeCode()} label="Copy" />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-white font-semibold mb-1">JavaScript Widget</h3>
                <p className="text-slate-400 text-sm mb-3">Add a payment button to any page</p>
                <div className="relative">
                  <pre className="bg-slate-900 border border-slate-700 rounded-xl p-4 text-xs font-mono text-slate-300 overflow-x-auto scrollbar-thin whitespace-pre">
{jsCode}
                  </pre>
                  <div className="absolute top-3 right-3">
                    <CopyButton text={jsCode} label="Copy" />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-white font-semibold mb-1">REST API (cURL)</h3>
                <p className="text-slate-400 text-sm mb-3">Create payments programmatically from your server</p>
                <div className="relative">
                  <pre className="bg-slate-900 border border-slate-700 rounded-xl p-4 text-xs font-mono text-slate-300 overflow-x-auto scrollbar-thin whitespace-pre">
{curlCode}
                  </pre>
                  <div className="absolute top-3 right-3">
                    <CopyButton text={curlCode} label="Copy" />
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/50 border border-slate-700 rounded-xl p-5">
                <h4 className="text-white font-medium mb-2">Payment Response</h4>
                <pre className="text-xs font-mono text-slate-400 overflow-x-auto scrollbar-thin whitespace-pre">
{`{
  "payment": {
    "id": "pay_abc123",
    "address": "CC_wallet_address",
    "amount": 100,
    "ccAmount": "10.0000",
    "currency": "USD",
    "status": "pending",
    "expiresAt": "2024-01-01T00:30:00Z"
  }
}`}
                </pre>
              </div>
            </div>
          )}

          {/* Settings */}
          {tab === 4 && (
            <div className="max-w-md space-y-5">
              <div>
                <p className="text-xs text-slate-400 uppercase font-medium mb-1">Business Name</p>
                <p className="text-white font-semibold">{merchant?.businessName}</p>
              </div>
              {settingsMsg && (
                <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm px-4 py-3 rounded-lg">{settingsMsg}</div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Webhook URL</label>
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={e => setWebhookUrl(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500 placeholder-slate-500"
                  placeholder="https://yoursite.com/webhook/cc"
                />
                <p className="text-xs text-slate-500 mt-1">Payment confirmations will be POSTed to this URL</p>
              </div>
              <button
                onClick={async () => {
                  try {
                    await api.post('/gateway/embed/config', { webhookUrl })
                    setSettingsMsg('Settings saved!')
                    setTimeout(() => setSettingsMsg(''), 3000)
                  } catch {
                    setSettingsMsg('Failed to save')
                  }
                }}
                className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors"
              >
                Save Settings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
