import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../api'
import TxTable from '../components/TxTable'
import CopyButton from '../components/CopyButton'

export default function BlockDetail() {
  const { hash } = useParams()
  const [block, setBlock] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/blockchain/blocks/${hash}`)
      .then(r => setBlock(r.data.block || r.data))
      .catch(() => setError('Block not found'))
      .finally(() => setLoading(false))
  }, [hash])

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500" />
    </div>
  )

  if (error || !block) return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center">
      <p className="text-red-400 text-lg mb-4">{error || 'Block not found'}</p>
      <Link to="/explorer" className="text-sky-400 hover:text-sky-300">← Back to Explorer</Link>
    </div>
  )

  const fields = [
    { label: 'Height', value: `#${block.index ?? block.height ?? '-'}` },
    { label: 'Hash', value: block.hash, mono: true, copy: true },
    { label: 'Previous Hash', value: block.previousHash, mono: true, copy: true },
    { label: 'Timestamp', value: block.timestamp ? new Date(block.timestamp).toLocaleString() : '-' },
    { label: 'Nonce', value: block.nonce ?? '-' },
    { label: 'Difficulty', value: block.difficulty ?? '-' },
    { label: 'Miner', value: block.miner || block.minerAddress || 'Unknown', mono: true },
    { label: 'Transactions', value: block.transactions?.length ?? 0 },
  ]

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/explorer" className="text-slate-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <h1 className="text-2xl font-bold text-white">Block #{block.index ?? block.height}</h1>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-slate-700">
          <h2 className="font-semibold text-white">Block Details</h2>
        </div>
        <div className="divide-y divide-slate-700/50">
          {fields.map(f => (
            <div key={f.label} className="flex flex-col sm:flex-row sm:items-center gap-2 px-6 py-4">
              <span className="text-slate-400 text-sm w-40 flex-shrink-0 font-medium">{f.label}</span>
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className={`text-white break-all text-sm ${f.mono ? 'font-mono' : ''}`}>{f.value}</span>
                {f.copy && f.value && <CopyButton text={String(f.value)} />}
              </div>
            </div>
          ))}
        </div>
      </div>

      {block.transactions?.length > 0 && (
        <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-700">
            <h2 className="font-semibold text-white">Transactions ({block.transactions.length})</h2>
          </div>
          <div className="p-6">
            <TxTable transactions={block.transactions} />
          </div>
        </div>
      )}
    </div>
  )
}
