import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import StatCard from '../components/StatCard'

export default function Home() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/blockchain/info').then(r => setStats(r.data)).catch(() => {})
  }, [])

  const features = [
    {
      icon: '⚡',
      title: 'Ultra-Low Fees',
      desc: 'Flat 0.0001 CC fee per transaction regardless of amount. Send $1 or $1M for the same cost.',
      color: 'amber'
    },
    {
      icon: '🚀',
      title: 'Fast Blocks',
      desc: '~3 second block times mean your transactions confirm almost instantly.',
      color: 'sky'
    },
    {
      icon: '🔒',
      title: 'Secure',
      desc: 'ECDSA signatures, SHA-256 hashing, proof-of-work consensus. Your funds are safe.',
      color: 'green'
    },
    {
      icon: '💱',
      title: 'Easy Exchange',
      desc: 'Buy or sell CC instantly with USD or GBP at competitive rates.',
      color: 'purple'
    }
  ]

  const featureColors = {
    amber: 'border-amber-500/30 from-amber-500/10',
    sky: 'border-sky-500/30 from-sky-500/10',
    green: 'border-green-500/30 from-green-500/10',
    purple: 'border-purple-500/30 from-purple-500/10',
  }

  return (
    <div className="bg-slate-900">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-sky-900/30 via-slate-900 to-purple-900/30 pointer-events-none" />
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 py-24 text-center">
          <div className="inline-flex items-center gap-2 bg-sky-500/10 border border-sky-500/30 text-sky-400 text-sm px-4 py-1.5 rounded-full mb-6 font-medium">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
            Live Network · Block ~3s
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-white mb-6 leading-tight">
            The Future of<br />
            <span className="bg-gradient-to-r from-sky-400 to-purple-400 bg-clip-text text-transparent">
              Digital Finance
            </span>
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            CryptoCoin (CC) is a fast, low-fee blockchain with a flat 0.0001 CC transaction fee.
            Send, receive, and exchange CC instantly.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/register"
              className="bg-sky-600 hover:bg-sky-500 text-white font-semibold px-8 py-3 rounded-xl transition-all shadow-lg shadow-sky-500/20 hover:shadow-sky-500/30"
            >
              Get Started Free
            </Link>
            <Link
              to="/explorer"
              className="bg-slate-700 hover:bg-slate-600 text-white font-semibold px-8 py-3 rounded-xl transition-colors border border-slate-600"
            >
              View Explorer
            </Link>
          </div>
        </div>
      </div>

      {/* Live Stats Bar */}
      <div className="bg-slate-800/50 border-y border-slate-700/50 py-6">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              title="Block Height"
              value={stats ? `#${stats.height?.toLocaleString() || 0}` : '...'}
              sub="Current chain tip"
              icon="📦"
              color="sky"
            />
            <StatCard
              title="Total Transactions"
              value={stats ? (stats.totalTransactions || 0).toLocaleString() : '...'}
              sub="All time"
              icon="💸"
              color="purple"
            />
            <StatCard
              title="CC Price"
              value={stats?.ccPrice ? `$${Number(stats.ccPrice).toFixed(4)}` : '$0.1000'}
              sub="USD equivalent"
              icon="💰"
              color="green"
            />
            <StatCard
              title="Network Fee"
              value="0.0001 CC"
              sub="Flat fee always"
              icon="⚡"
              color="amber"
            />
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-5xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-3">Why CryptoCoin?</h2>
        <p className="text-slate-400 text-center mb-12">Built for speed, affordability, and reliability</p>
        <div className="grid sm:grid-cols-2 gap-6">
          {features.map(f => (
            <div key={f.title} className={`bg-gradient-to-br ${featureColors[f.color]} to-transparent border rounded-2xl p-6 hover:border-opacity-60 transition-all group`}>
              <div className="text-4xl mb-4">{f.icon}</div>
              <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
              <p className="text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="border-t border-slate-700/50 py-20">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to get started?</h2>
          <p className="text-slate-400 mb-8">Create your wallet in seconds. No ID required.</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link
              to="/register"
              className="bg-gradient-to-r from-sky-600 to-purple-600 hover:from-sky-500 hover:to-purple-500 text-white font-semibold px-10 py-3 rounded-xl transition-all shadow-lg"
            >
              Create Account
            </Link>
            <Link
              to="/login"
              className="text-slate-300 hover:text-white font-semibold px-8 py-3 rounded-xl border border-slate-600 hover:border-slate-500 transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
