import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../api'
import Badge from '../components/Badge'
import CopyButton from '../components/CopyButton'

export default function TxDetail() {
  const { id } = useParams()
  const [tx, setTx] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/blockchain/transactions/${id}`)
      .then(r => setTx(r.data.transaction || r.data))
      .catch(() => setError('Transaction not found'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500" />
    </div>
  )

  if (error || !tx) return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center">
      <p className="text-red-400 text-lg mb-4">{error || 'Transaction not found'}</p>
      <Link to="/explorer" className="text-sky-400 hover:text-sky-300">← Back to Explorer</Link>
    </div>
  )

  const fields = [
    { label: 'Transaction ID', value: tx.id || tx.txId, mono: true, copy: true },
    { label: 'Status', value: tx.status || 'confirmed', badge: true },
    { label: 'Block', value: tx.blockIndex != null ? `#${tx.blockIndex}` : (tx.blockHash ? tx.blockHash.slice(0, 16) + '…' : 'Pending') },
    { label: 'Timestamp', value: tx.timestamp ? new Date(tx.timestamp).toLocaleString() : '-' },
    { label: 'From', value: tx.fromAddress || 'COINBASE', mono: true, link: tx.fromAddress ? `/explorer/address/${tx.fromAddress}` : null },
    { label: 'To', value: tx.toAddress, mono: true, link: tx.toAddress ? `/explorer/address/${tx.toAddress}` : null },
    { label: 'Amount', value: `${Number(tx.amount || 0).toFixed(4)} CC` },
    { label: 'Fee', value: `${Number(tx.fee || 0).toFixed(4)} CC` },
    { label: 'Signature', value: tx.signature, mono: true, copy: !!tx.signature },
  ]

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/explorer" className="text-slate-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <h1 className="text-2xl font-bold text-white">Transaction</h1>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-700">
          <h2 className="font-semibold text-white">Transaction Details</h2>
        </div>
        <div className="divide-y divide-slate-700/50">
          {fields.map(f => (
            f.value != null ? (
              <div key={f.label} className="flex flex-col sm:flex-row sm:items-start gap-2 px-6 py-4">
                <span className="text-slate-400 text-sm w-40 flex-shrink-0 font-medium pt-0.5">{f.label}</span>
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  {f.badge ? (
                    <Badge status={String(f.value)} />
                  ) : f.link ? (
                    <Link to={f.link} className={`text-sky-400 hover:text-sky-300 break-all text-sm ${f.mono ? 'font-mono' : ''}`}>
                      {String(f.value)}
                    </Link>
                  ) : (
                    <span className={`text-white break-all text-sm ${f.mono ? 'font-mono' : ''}`}>{String(f.value)}</span>
                  )}
                  {f.copy && f.value && <CopyButton text={String(f.value)} />}
                </div>
              </div>
            ) : null
          ))}
        </div>
      </div>

      <div className="mt-6 bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
        <div className="flex items-center gap-6 text-sm">
          <div>
            <p className="text-slate-400 mb-1">Amount</p>
            <p className="text-2xl font-bold text-white">{Number(tx.amount || 0).toFixed(4)} <span className="text-sky-400">CC</span></p>
          </div>
          <svg className="w-8 h-8 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
          <div>
            <p className="text-slate-400 mb-1">Fee</p>
            <p className="text-lg font-semibold text-slate-300">{Number(tx.fee || 0).toFixed(4)} CC</p>
          </div>
        </div>
      </div>
    </div>
  )
}
