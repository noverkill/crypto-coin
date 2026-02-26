import React, { useState, useEffect } from 'react'
import api from '../api'
import StatCard from '../components/StatCard'
import Badge from '../components/Badge'
import TxTable from '../components/TxTable'

const TABS = ['Overview', 'Users', 'Merchants', 'Transactions', 'Exchange Rates']

export default function Admin() {
  const [tab, setTab] = useState(0)
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [merchants, setMerchants] = useState([])
  const [transactions, setTransactions] = useState([])
  const [blocks, setBlocks] = useState([])
  const [rates, setRates] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  // Rate editing
  const [rateForm, setRateForm] = useState({})

  useEffect(() => {
    Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/users'),
      api.get('/admin/merchants'),
      api.get('/admin/transactions'),
      api.get('/admin/exchange-rates')
    ])
      .then(([sRes, uRes, mRes, tRes, rRes]) => {
        setStats(sRes.data)
        setUsers(uRes.data.users || [])
        setMerchants(mRes.data.merchants || [])
        setTransactions(tRes.data.transactions || [])
        const r = rRes.data.rates || rRes.data || {}
        setRates(r)
        setRateForm(r)
      })
      .catch(err => setError(err.response?.data?.error || 'Failed to load admin data'))
      .finally(() => setLoading(false))
  }, [])

  const showMsg = (m, isErr = false) => {
    if (isErr) setError(m)
    else setMsg(m)
    setTimeout(() => { setError(''); setMsg('') }, 4000)
  }

  const handleBan = async (userId, banned) => {
    try {
      await api.post(`/admin/users/${userId}/ban`, { banned: !banned })
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, banned: !banned } : u))
      showMsg(`User ${!banned ? 'banned' : 'unbanned'} successfully`)
    } catch {
      showMsg('Action failed', true)
    }
  }

  const handleRateSave = async () => {
    try {
      await api.put('/admin/exchange-rates', { rates: rateForm })
      setRates(rateForm)
      showMsg('Exchange rates updated!')
    } catch {
      showMsg('Failed to update rates', true)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500" />
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
          <p className="text-slate-400 text-sm">System administration</p>
        </div>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg mb-6">{error}</div>}
      {msg && <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm px-4 py-3 rounded-lg mb-6">{msg}</div>}

      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
        <div className="flex border-b border-slate-700 overflow-x-auto scrollbar-thin">
          {TABS.map((t, i) => (
            <button
              key={t}
              onClick={() => setTab(i)}
              className={`px-5 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                tab === i
                  ? 'text-red-400 border-b-2 border-red-400 bg-red-500/5'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* Overview */}
          {tab === 0 && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                <StatCard title="Users" value={stats?.totalUsers ?? users.length} sub="Registered" icon="👥" color="sky" />
                <StatCard title="Merchants" value={stats?.totalMerchants ?? merchants.length} sub="Active" icon="🏪" color="purple" />
                <StatCard title="Blocks" value={stats?.totalBlocks ?? '-'} sub="Mined" icon="📦" color="green" />
                <StatCard title="Transactions" value={(stats?.totalTransactions ?? transactions.length).toLocaleString()} sub="All time" icon="💸" color="amber" />
                <StatCard title="Volume" value={`${Number(stats?.totalVolume || 0).toFixed(0)} CC`} sub="Total" icon="📊" color="rose" />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-slate-900/50 border border-slate-700 rounded-xl p-5">
                  <h3 className="font-medium text-white mb-3">Quick Stats</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Banned Users</span>
                      <span className="text-red-400">{users.filter(u => u.banned).length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Active Merchants</span>
                      <span className="text-green-400">{merchants.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">CC Price</span>
                      <span className="text-white">${Number(rates.CC_USD || rates.ccToUsd || 0.1).toFixed(4)}</span>
                    </div>
                  </div>
                </div>
                <div className="bg-slate-900/50 border border-slate-700 rounded-xl p-5">
                  <h3 className="font-medium text-white mb-3">Recent Activity</h3>
                  <div className="space-y-2">
                    {transactions.slice(0, 4).map((tx, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span className="font-mono text-slate-400 text-xs">{(tx.id || '').slice(0, 12)}…</span>
                        <span className="text-white">{Number(tx.amount || 0).toFixed(4)} CC</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Users */}
          {tab === 1 && (
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-700">
                    <th className="pb-3 pr-4 font-medium">Email</th>
                    <th className="pb-3 pr-4 font-medium">Role</th>
                    <th className="pb-3 pr-4 font-medium">Status</th>
                    <th className="pb-3 pr-4 font-medium">Joined</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {users.map((u, i) => (
                    <tr key={u.id || i} className="hover:bg-slate-700/30 transition-colors">
                      <td className="py-3 pr-4 text-slate-300">{u.email}</td>
                      <td className="py-3 pr-4">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          u.role === 'admin' ? 'bg-red-500/20 text-red-400' :
                          u.role === 'merchant' ? 'bg-purple-500/20 text-purple-400' :
                          'bg-slate-700 text-slate-400'
                        }`}>{u.role || 'user'}</span>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge status={u.banned ? 'banned' : 'active'} />
                      </td>
                      <td className="py-3 pr-4 text-slate-400 text-xs">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '-'}
                      </td>
                      <td className="py-3">
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleBan(u.id, u.banned)}
                            className={`text-xs px-3 py-1 rounded-md font-medium transition-colors ${
                              u.banned
                                ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                                : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                            }`}
                          >
                            {u.banned ? 'Unban' : 'Ban'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr><td colSpan={5} className="py-12 text-center text-slate-500">No users found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Merchants */}
          {tab === 2 && (
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-700">
                    <th className="pb-3 pr-4 font-medium">Business Name</th>
                    <th className="pb-3 pr-4 font-medium">Email</th>
                    <th className="pb-3 pr-4 font-medium">API Key</th>
                    <th className="pb-3 pr-4 font-medium">Webhook</th>
                    <th className="pb-3 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {merchants.map((m, i) => (
                    <tr key={m.id || i} className="hover:bg-slate-700/30 transition-colors">
                      <td className="py-3 pr-4 text-white font-medium">{m.businessName || '-'}</td>
                      <td className="py-3 pr-4 text-slate-300">{m.email || '-'}</td>
                      <td className="py-3 pr-4 font-mono text-slate-400 text-xs">{m.apiKey ? m.apiKey.slice(0, 12) + '…' : '-'}</td>
                      <td className="py-3 pr-4 text-slate-400 text-xs truncate max-w-[200px]">{m.webhookUrl || '-'}</td>
                      <td className="py-3 text-slate-400 text-xs">{m.createdAt ? new Date(m.createdAt).toLocaleDateString() : '-'}</td>
                    </tr>
                  ))}
                  {merchants.length === 0 && (
                    <tr><td colSpan={5} className="py-12 text-center text-slate-500">No merchants found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Transactions */}
          {tab === 3 && (
            <TxTable transactions={transactions} showStatus />
          )}

          {/* Exchange Rates */}
          {tab === 4 && (
            <div className="max-w-md space-y-5">
              <p className="text-slate-400 text-sm">Update the exchange rates for CC. These rates affect buying and selling CC.</p>
              {Object.entries(rateForm).map(([key, val]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">{key}</label>
                  <input
                    type="number"
                    value={val}
                    onChange={e => setRateForm(prev => ({ ...prev, [key]: e.target.value }))}
                    step="0.0001"
                    min="0"
                    className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500"
                  />
                </div>
              ))}
              <button
                onClick={handleRateSave}
                className="bg-sky-600 hover:bg-sky-500 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors"
              >
                Save Rates
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
