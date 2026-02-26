import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import QRCode from 'react-qr-code'
import api from '../api'
import TxTable from '../components/TxTable'
import CopyButton from '../components/CopyButton'

export default function AddressDetail() {
  const { address } = useParams()
  const [data, setData] = useState(null)
  const [txs, setTxs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api.get(`/blockchain/address/${address}`),
      api.get(`/wallet/${address}/transactions`).catch(() => ({ data: { transactions: [] } }))
    ])
      .then(([aRes, tRes]) => {
        setData(aRes.data)
        setTxs(tRes.data.transactions || [])
      })
      .catch(() => setError('Address not found'))
      .finally(() => setLoading(false))
  }, [address])

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500" />
    </div>
  )

  if (error) return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center">
      <p className="text-red-400 text-lg mb-4">{error}</p>
      <Link to="/explorer" className="text-sky-400 hover:text-sky-300">← Back to Explorer</Link>
    </div>
  )

  const balance = data?.balance ?? data?.address?.balance ?? 0
  const sent = data?.totalSent ?? 0
  const received = data?.totalReceived ?? 0
  const txCount = data?.txCount ?? txs.length

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/explorer" className="text-slate-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <h1 className="text-2xl font-bold text-white">Address</h1>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-6">
        <div className="md:col-span-2 space-y-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
            <p className="text-slate-400 text-xs font-medium uppercase mb-2">Address</p>
            <div className="flex items-start gap-3">
              <p className="font-mono text-sm text-white break-all flex-1">{address}</p>
              <CopyButton text={address} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-center">
              <p className="text-slate-400 text-xs uppercase mb-1">Balance</p>
              <p className="text-xl font-bold text-white">{Number(balance).toFixed(4)}</p>
              <p className="text-xs text-sky-400">CC</p>
            </div>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-center">
              <p className="text-slate-400 text-xs uppercase mb-1">Received</p>
              <p className="text-xl font-bold text-green-400">{Number(received).toFixed(4)}</p>
              <p className="text-xs text-slate-400">CC</p>
            </div>
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-center">
              <p className="text-slate-400 text-xs uppercase mb-1">Sent</p>
              <p className="text-xl font-bold text-red-400">{Number(sent).toFixed(4)}</p>
              <p className="text-xs text-slate-400">CC</p>
            </div>
          </div>
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 text-center text-sm text-slate-400">
            {txCount} transaction{txCount !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 flex flex-col items-center justify-center">
          <div className="bg-white p-3 rounded-xl mb-3">
            <QRCode value={address} size={140} />
          </div>
          <p className="text-xs text-slate-400 text-center">Scan to send CC</p>
        </div>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-700">
          <h2 className="font-semibold text-white">Transaction History</h2>
        </div>
        <div className="p-6">
          <TxTable transactions={txs} showStatus />
        </div>
      </div>
    </div>
  )
}
