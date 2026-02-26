import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import StatCard from '../components/StatCard'
import TxTable from '../components/TxTable'

function truncate(str, len = 16) {
  if (!str) return '-'
  return str.length > len ? str.slice(0, len) + '…' : str
}

export default function Explorer() {
  const [info, setInfo] = useState(null)
  const [blocks, setBlocks] = useState([])
  const [mempool, setMempool] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()
  const intervalRef = useRef(null)

  const fetchData = async () => {
    try {
      const [iRes, bRes, mRes] = await Promise.all([
        api.get('/blockchain/info'),
        api.get('/blockchain/blocks'),
        api.get('/blockchain/mempool')
      ])
      setInfo(iRes.data)
      setBlocks(bRes.data.blocks || [])
      setMempool(mRes.data.transactions || mRes.data.mempool || [])
    } catch {}
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
    intervalRef.current = setInterval(fetchData, 3000)
    return () => clearInterval(intervalRef.current)
  }, [])

  const handleSearch = e => {
    e.preventDefault()
    const q = search.trim()
    if (!q) return
    if (q.length === 64) {
      // could be block hash or tx id - try tx first
      navigate(`/explorer/tx/${q}`)
    } else if (q.startsWith('CC') || q.length > 20) {
      navigate(`/explorer/address/${q}`)
    } else {
      navigate(`/explorer/tx/${q}`)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500" />
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Blockchain Explorer</h1>
        <p className="text-slate-400 text-sm">Browse blocks, transactions, and addresses</p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-8">
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 bg-slate-800 border border-slate-700 text-white rounded-xl px-5 py-3 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 placeholder-slate-500"
            placeholder="Search by block hash, transaction ID, or wallet address…"
          />
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-500 text-white px-6 py-3 rounded-xl font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            Search
          </button>
        </div>
      </form>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard title="Block Height" value={info ? `#${(info.height || 0).toLocaleString()}` : '...'} sub="Chain tip" icon="📦" color="sky" />
        <StatCard title="Transactions" value={info ? (info.totalTransactions || 0).toLocaleString() : '...'} sub="Confirmed" icon="✅" color="green" />
        <StatCard title="Mempool" value={mempool.length} sub="Pending txs" icon="⏳" color="amber" />
        <StatCard title="CC Price" value={info?.ccPrice ? `$${Number(info.ccPrice).toFixed(4)}` : '$0.1000'} sub="USD" icon="💰" color="purple" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Blocks */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
            <h2 className="font-semibold text-white">Recent Blocks</h2>
            <span className="flex items-center gap-1.5 text-xs text-green-400">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Live
            </span>
          </div>
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-400 border-b border-slate-700">
                  <th className="px-6 py-3 font-medium">Height</th>
                  <th className="px-6 py-3 font-medium">Hash</th>
                  <th className="px-6 py-3 font-medium">Txs</th>
                  <th className="px-6 py-3 font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {blocks.slice(0, 10).map((b, i) => (
                  <tr key={b.hash || i} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-3">
                      <span className="text-sky-400 font-mono font-medium">#{b.index || b.height || 0}</span>
                    </td>
                    <td className="px-6 py-3">
                      <Link to={`/explorer/block/${b.hash}`} className="font-mono text-slate-300 hover:text-sky-400">
                        {truncate(b.hash, 14)}
                      </Link>
                    </td>
                    <td className="px-6 py-3 text-slate-400">{b.transactions?.length || b.txCount || 0}</td>
                    <td className="px-6 py-3 text-slate-400 whitespace-nowrap text-xs">
                      {b.timestamp ? new Date(b.timestamp).toLocaleTimeString() : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mempool / Recent Txs */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
            <h2 className="font-semibold text-white">Pending Transactions</h2>
            <span className="bg-amber-500/20 text-amber-400 text-xs px-2 py-0.5 rounded-full border border-amber-500/30">
              {mempool.length} pending
            </span>
          </div>
          <div className="overflow-x-auto scrollbar-thin">
            {mempool.length === 0 ? (
              <div className="text-center py-12 text-slate-500">No pending transactions</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-700">
                    <th className="px-6 py-3 font-medium">Tx ID</th>
                    <th className="px-6 py-3 font-medium">Amount</th>
                    <th className="px-6 py-3 font-medium">Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {mempool.slice(0, 10).map((tx, i) => (
                    <tr key={tx.id || tx.txId || i} className="hover:bg-slate-700/30 transition-colors">
                      <td className="px-6 py-3">
                        <Link to={`/explorer/tx/${tx.id || tx.txId}`} className="font-mono text-sky-400 hover:text-sky-300">
                          {truncate(tx.id || tx.txId, 14)}
                        </Link>
                      </td>
                      <td className="px-6 py-3 font-mono text-white">{Number(tx.amount || 0).toFixed(4)}</td>
                      <td className="px-6 py-3 font-mono text-slate-400">{Number(tx.fee || 0.0001).toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* All recent txs from last block */}
      {blocks[0]?.transactions?.length > 0 && (
        <div className="mt-6 bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-700">
            <h2 className="font-semibold text-white">Latest Block Transactions</h2>
          </div>
          <div className="p-6">
            <TxTable transactions={blocks[0].transactions.slice(0, 10)} />
          </div>
        </div>
      )}
    </div>
  )
}
