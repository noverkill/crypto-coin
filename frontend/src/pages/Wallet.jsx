import React, { useState, useEffect, useCallback } from 'react'
import QRCode from 'react-qr-code'
import api from '../api'
import StatCard from '../components/StatCard'
import TxTable from '../components/TxTable'
import CopyButton from '../components/CopyButton'

const TABS = ['Overview', 'Send', 'Receive', 'History', 'Exchange', 'Load Fiat']
const FEE = 0.0001

export default function Wallet() {
  const [tab, setTab] = useState(0)
  const [wallets, setWallets] = useState([])
  const [rates, setRates] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Send form
  const [sendFrom, setSendFrom] = useState('')
  const [sendTo, setSendTo] = useState('')
  const [sendAmount, setSendAmount] = useState('')
  const [sendKey, setSendKey] = useState('')
  const [sendLoading, setSendLoading] = useState(false)

  // Receive
  const [receiveWallet, setReceiveWallet] = useState('')

  // History
  const [txHistory, setTxHistory] = useState([])
  const [historyWallet, setHistoryWallet] = useState('')

  // Exchange
  const [exAction, setExAction] = useState('buy')
  const [exAmount, setExAmount] = useState('')
  const [exCurrency, setExCurrency] = useState('USD')
  const [exWallet, setExWallet] = useState('')
  const [exLoading, setExLoading] = useState(false)

  // Load fiat
  const [loadAmount, setLoadAmount] = useState('')
  const [loadCurrency, setLoadCurrency] = useState('USD')
  const [loadLoading, setLoadLoading] = useState(false)

  const loadData = useCallback(async () => {
    try {
      const [wRes, rRes] = await Promise.all([
        api.get('/wallet'),
        api.get('/wallet/rates')
      ])
      const ws = wRes.data.wallets || []
      setWallets(ws)
      setRates(rRes.data.rates || rRes.data || {})
      setLoading(false)
      if (ws.length) {
        setSendFrom(prev => prev || ws[0].address)
        setReceiveWallet(prev => prev || ws[0].address)
        setHistoryWallet(prev => prev || ws[0].address)
        setExWallet(prev => prev || ws[0].address)
      }
    } catch {
      setError('Failed to load wallet data')
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  useEffect(() => {
    if (tab === 3 && historyWallet) {
      api.get(`/wallet/${historyWallet}/transactions`)
        .then(r => setTxHistory(r.data.transactions || []))
        .catch(() => setTxHistory([]))
    }
  }, [tab, historyWallet])

  const showMsg = (msg, isErr = false) => {
    if (isErr) setError(msg)
    else setSuccess(msg)
    setTimeout(() => { setError(''); setSuccess('') }, 4000)
  }

  const createWallet = async () => {
    try {
      const res = await api.post('/wallet/create')
      setWallets(prev => [...prev, res.data.wallet])
      showMsg(`Wallet created: ${res.data.wallet.address}`)
      if (res.data.privateKey) {
        showMsg(`⚠️ Save your private key: ${res.data.privateKey}`)
      }
    } catch (e) {
      showMsg(e.response?.data?.error || 'Failed to create wallet', true)
    }
  }

  const handleSend = async e => {
    e.preventDefault()
    setSendLoading(true)
    try {
      await api.post('/wallet/send', {
        fromAddress: sendFrom,
        toAddress: sendTo,
        amount: parseFloat(sendAmount),
        privateKey: sendKey
      })
      showMsg('Transaction submitted successfully!')
      setSendTo(''); setSendAmount(''); setSendKey('')
      loadData()
    } catch (err) {
      showMsg(err.response?.data?.error || 'Send failed', true)
    } finally {
      setSendLoading(false)
    }
  }

  const handleExchange = async e => {
    e.preventDefault()
    setExLoading(true)
    try {
      await api.post('/wallet/exchange', {
        action: exAction,
        amount: parseFloat(exAmount),
        currency: exCurrency,
        walletAddress: exWallet
      })
      showMsg(`Exchange completed!`)
      setExAmount('')
      loadData()
    } catch (err) {
      showMsg(err.response?.data?.error || 'Exchange failed', true)
    } finally {
      setExLoading(false)
    }
  }

  const handleLoadFiat = async e => {
    e.preventDefault()
    setLoadLoading(true)
    try {
      await api.post('/wallet/load', {
        amount: parseFloat(loadAmount),
        currency: loadCurrency
      })
      showMsg(`Loaded ${loadAmount} ${loadCurrency} successfully!`)
      setLoadAmount('')
      loadData()
    } catch (err) {
      showMsg(err.response?.data?.error || 'Load failed', true)
    } finally {
      setLoadLoading(false)
    }
  }

  const totalCC = wallets.reduce((sum, w) => sum + (parseFloat(w.balance) || 0), 0)
  const ccPrice = parseFloat(rates.CC_USD || rates.ccToUsd || 0.1)
  const totalUSD = totalCC * ccPrice
  const gbpRate = parseFloat(rates.CC_GBP || rates.ccToGbp || 0.08)
  const totalGBP = totalCC * gbpRate

  const receiveWalletObj = wallets.find(w => w.address === receiveWallet)

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500" />
    </div>
  )

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">My Wallet</h1>
          <p className="text-slate-400 text-sm mt-0.5">{wallets.length} wallet{wallets.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={createWallet}
          className="bg-sky-600 hover:bg-sky-500 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Wallet
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg mb-6">{error}</div>
      )}
      {success && (
        <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm px-4 py-3 rounded-lg mb-6">{success}</div>
      )}

      {/* Portfolio summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total CC" value={totalCC.toFixed(4)} sub="CryptoCoin" icon="🪙" color="sky" />
        <StatCard title="USD Value" value={`$${totalUSD.toFixed(2)}`} sub={`@ $${ccPrice}/CC`} icon="💵" color="green" />
        <StatCard title="GBP Value" value={`£${totalGBP.toFixed(2)}`} sub={`@ £${gbpRate}/CC`} icon="💷" color="purple" />
        <StatCard title="Wallets" value={wallets.length} sub="Total addresses" icon="👛" color="amber" />
      </div>

      {/* Tabs */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
        <div className="flex border-b border-slate-700 overflow-x-auto scrollbar-thin">
          {TABS.map((t, i) => (
            <button
              key={t}
              onClick={() => setTab(i)}
              className={`px-5 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                tab === i
                  ? 'text-sky-400 border-b-2 border-sky-400 bg-sky-500/5'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {tab === 0 && (
            <div className="space-y-4">
              {wallets.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <p className="text-lg mb-4">No wallets yet</p>
                  <button onClick={createWallet} className="bg-sky-600 hover:bg-sky-500 text-white px-6 py-2 rounded-lg font-medium">
                    Create Your First Wallet
                  </button>
                </div>
              ) : wallets.map(w => (
                <div key={w.address} className="bg-slate-900/50 border border-slate-700 rounded-xl p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-slate-500 uppercase font-medium">Address</span>
                      </div>
                      <p className="font-mono text-sm text-slate-300 break-all">{w.address}</p>
                    </div>
                    <div className="flex items-center gap-4 flex-shrink-0">
                      <div className="text-right">
                        <p className="text-xl font-bold text-white">{parseFloat(w.balance || 0).toFixed(4)}</p>
                        <p className="text-xs text-slate-400">CC ≈ ${(parseFloat(w.balance || 0) * ccPrice).toFixed(2)}</p>
                      </div>
                      <CopyButton text={w.address} label="Copy" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Send Tab */}
          {tab === 1 && (
            <form onSubmit={handleSend} className="max-w-lg space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">From Wallet</label>
                <select
                  value={sendFrom}
                  onChange={e => setSendFrom(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500"
                >
                  {wallets.map(w => (
                    <option key={w.address} value={w.address}>
                      {w.address.slice(0, 20)}… ({parseFloat(w.balance || 0).toFixed(4)} CC)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">To Address</label>
                <input
                  type="text"
                  value={sendTo}
                  onChange={e => setSendTo(e.target.value)}
                  required
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500 font-mono placeholder-slate-500"
                  placeholder="Recipient wallet address"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Amount (CC)</label>
                <input
                  type="number"
                  value={sendAmount}
                  onChange={e => setSendAmount(e.target.value)}
                  required
                  min="0.0001"
                  step="0.0001"
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500"
                  placeholder="0.0000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Private Key</label>
                <input
                  type="password"
                  value={sendKey}
                  onChange={e => setSendKey(e.target.value)}
                  required
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500 font-mono placeholder-slate-500"
                  placeholder="Your wallet private key"
                />
                <p className="text-xs text-slate-500 mt-1">Your private key is never stored and is only used to sign this transaction locally.</p>
              </div>

              <div className="bg-slate-900/70 border border-slate-700 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-400">
                  <span>Amount</span>
                  <span>{sendAmount || '0.0000'} CC</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Network fee</span>
                  <span>{FEE} CC</span>
                </div>
                <div className="flex justify-between text-white font-semibold border-t border-slate-700 pt-2">
                  <span>Total</span>
                  <span>{sendAmount ? (parseFloat(sendAmount) + FEE).toFixed(4) : FEE.toFixed(4)} CC</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={sendLoading}
                className="w-full bg-sky-600 hover:bg-sky-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors"
              >
                {sendLoading ? 'Sending...' : 'Send CC'}
              </button>
            </form>
          )}

          {/* Receive Tab */}
          {tab === 2 && (
            <div className="max-w-md">
              <div className="mb-5">
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Select Wallet</label>
                <select
                  value={receiveWallet}
                  onChange={e => setReceiveWallet(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500"
                >
                  {wallets.map(w => (
                    <option key={w.address} value={w.address}>{w.address.slice(0, 24)}…</option>
                  ))}
                </select>
              </div>

              {receiveWallet && (
                <div className="bg-slate-900/50 border border-slate-700 rounded-xl p-6 text-center">
                  <div className="inline-block bg-white p-4 rounded-xl mb-4">
                    <QRCode value={receiveWallet} size={180} />
                  </div>
                  <p className="font-mono text-sm text-slate-300 break-all mb-4">{receiveWallet}</p>
                  <div className="flex justify-center">
                    <CopyButton text={receiveWallet} label="Copy Address" />
                  </div>
                  {receiveWalletObj && (
                    <p className="text-slate-400 text-sm mt-4">
                      Balance: <span className="text-white font-medium">{parseFloat(receiveWalletObj.balance || 0).toFixed(4)} CC</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* History Tab */}
          {tab === 3 && (
            <div>
              <div className="mb-5">
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Wallet</label>
                <select
                  value={historyWallet}
                  onChange={e => setHistoryWallet(e.target.value)}
                  className="w-full max-w-md bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500"
                >
                  {wallets.map(w => (
                    <option key={w.address} value={w.address}>{w.address.slice(0, 24)}…</option>
                  ))}
                </select>
              </div>
              <TxTable transactions={txHistory} showStatus />
            </div>
          )}

          {/* Exchange Tab */}
          {tab === 4 && (
            <div className="max-w-lg">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <StatCard title="CC → USD" value={`$${rates.CC_USD || rates.ccToUsd || '0.1000'}`} sub="per 1 CC" icon="💵" color="green" />
                <StatCard title="CC → GBP" value={`£${rates.CC_GBP || rates.ccToGbp || '0.0800'}`} sub="per 1 CC" icon="💷" color="purple" />
              </div>

              <div className="flex gap-2 mb-6">
                <button
                  onClick={() => setExAction('buy')}
                  className={`flex-1 py-2.5 rounded-lg font-medium text-sm transition-colors ${exAction === 'buy' ? 'bg-green-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                >
                  Buy CC
                </button>
                <button
                  onClick={() => setExAction('sell')}
                  className={`flex-1 py-2.5 rounded-lg font-medium text-sm transition-colors ${exAction === 'sell' ? 'bg-red-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                >
                  Sell CC
                </button>
              </div>

              <form onSubmit={handleExchange} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    {exAction === 'buy' ? 'Amount to spend' : 'Amount of CC to sell'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={exAmount}
                      onChange={e => setExAmount(e.target.value)}
                      required
                      min="0.01"
                      step="0.01"
                      className="flex-1 bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500"
                      placeholder="0.00"
                    />
                    <select
                      value={exCurrency}
                      onChange={e => setExCurrency(e.target.value)}
                      className="bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 focus:outline-none focus:border-sky-500"
                    >
                      <option value="USD">USD</option>
                      <option value="GBP">GBP</option>
                      {exAction === 'sell' && <option value="CC">CC</option>}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Wallet</label>
                  <select
                    value={exWallet}
                    onChange={e => setExWallet(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500"
                  >
                    {wallets.map(w => (
                      <option key={w.address} value={w.address}>{w.address.slice(0, 24)}… ({parseFloat(w.balance || 0).toFixed(4)} CC)</option>
                    ))}
                  </select>
                </div>

                {exAmount && (
                  <div className="bg-slate-900/70 border border-slate-700 rounded-xl p-4 text-sm">
                    {exAction === 'buy' ? (
                      <div className="flex justify-between text-slate-300">
                        <span>You receive approximately</span>
                        <span className="text-green-400 font-semibold">
                          {exCurrency === 'USD'
                            ? (parseFloat(exAmount) / (parseFloat(rates.CC_USD || 0.1))).toFixed(4)
                            : (parseFloat(exAmount) / (parseFloat(rates.CC_GBP || 0.08))).toFixed(4)
                          } CC
                        </span>
                      </div>
                    ) : (
                      <div className="flex justify-between text-slate-300">
                        <span>You receive approximately</span>
                        <span className="text-sky-400 font-semibold">
                          {exCurrency === 'USD'
                            ? `$${(parseFloat(exAmount) * parseFloat(rates.CC_USD || 0.1)).toFixed(2)}`
                            : `£${(parseFloat(exAmount) * parseFloat(rates.CC_GBP || 0.08)).toFixed(2)}`
                          }
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={exLoading}
                  className={`w-full disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors ${exAction === 'buy' ? 'bg-green-600 hover:bg-green-500' : 'bg-red-600 hover:bg-red-500'}`}
                >
                  {exLoading ? 'Processing...' : `${exAction === 'buy' ? 'Buy' : 'Sell'} CC`}
                </button>
              </form>
            </div>
          )}

          {/* Load Fiat Tab */}
          {tab === 5 && (
            <div className="max-w-md">
              <p className="text-slate-400 mb-6 text-sm">Add fiat currency to your account to use for purchasing CC. This is a simulated deposit for demo purposes.</p>
              <form onSubmit={handleLoadFiat} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Amount</label>
                  <input
                    type="number"
                    value={loadAmount}
                    onChange={e => setLoadAmount(e.target.value)}
                    required
                    min="1"
                    step="0.01"
                    className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500"
                    placeholder="100.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Currency</label>
                  <select
                    value={loadCurrency}
                    onChange={e => setLoadCurrency(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-sky-500"
                  >
                    <option value="USD">USD — US Dollar</option>
                    <option value="GBP">GBP — British Pound</option>
                  </select>
                </div>
                <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs px-4 py-3 rounded-lg">
                  ⚠️ Simulated deposit only. No real money is transferred.
                </div>
                <button
                  type="submit"
                  disabled={loadLoading}
                  className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  {loadLoading ? 'Loading...' : `Load ${loadCurrency}`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
