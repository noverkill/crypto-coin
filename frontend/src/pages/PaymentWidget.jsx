import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import QRCode from 'react-qr-code'
import api from '../api'

function formatTime(seconds) {
  if (seconds <= 0) return '00:00'
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function PaymentWidget() {
  const { paymentId } = useParams()
  const [payment, setPayment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [timeLeft, setTimeLeft] = useState(0)
  const pollRef = useRef(null)
  const timerRef = useRef(null)

  const fetchPayment = useCallback(async () => {
    try {
      const res = await api.get(`/gateway/payment/${paymentId}`)
      const p = res.data.payment || res.data
      setPayment(p)
      if (p.expiresAt) {
        const remaining = Math.max(0, Math.floor((new Date(p.expiresAt) - Date.now()) / 1000))
        setTimeLeft(remaining)
      }
      if (p.status === 'confirmed' || p.status === 'expired' || p.status === 'paid') {
        clearInterval(pollRef.current)
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Payment not found')
    } finally {
      setLoading(false)
    }
  }, [paymentId])

  useEffect(() => {
    fetchPayment()
    pollRef.current = setInterval(fetchPayment, 5000)
    return () => clearInterval(pollRef.current)
  }, [fetchPayment])

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0) { clearInterval(timerRef.current); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [])

  if (loading) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sky-500" />
    </div>
  )

  if (error || !payment) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <div className="text-center">
        <div className="text-4xl mb-3">❌</div>
        <h2 className="text-white font-bold text-lg mb-2">Payment Not Found</h2>
        <p className="text-slate-400 text-sm">{error || 'This payment does not exist'}</p>
      </div>
    </div>
  )

  const isExpired = payment.status === 'expired' || timeLeft <= 0
  const isConfirmed = payment.status === 'confirmed' || payment.status === 'paid'

  const statusConfig = {
    confirmed: { bg: 'bg-green-500/10', border: 'border-green-500/30', icon: '✅', title: 'Payment Confirmed!', sub: 'Your payment has been confirmed on the blockchain.' },
    paid: { bg: 'bg-green-500/10', border: 'border-green-500/30', icon: '✅', title: 'Payment Received!', sub: 'Thank you for your payment.' },
    expired: { bg: 'bg-red-500/10', border: 'border-red-500/30', icon: '⏰', title: 'Payment Expired', sub: 'This payment request has expired. Please create a new one.' },
  }

  const statusCfg = statusConfig[payment.status]

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl">
          {/* Header */}
          <div className="bg-gradient-to-r from-sky-600 to-purple-600 p-5 text-white text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-black">CC</div>
              <span className="font-bold">CryptoCoin Payment</span>
            </div>
            {payment.description && (
              <p className="text-white/80 text-sm">{payment.description}</p>
            )}
          </div>

          {isConfirmed || (isExpired && payment.status === 'expired') ? (
            <div className={`m-4 ${statusCfg?.bg || 'bg-slate-700/50'} border ${statusCfg?.border || 'border-slate-600'} rounded-xl p-6 text-center`}>
              <div className="text-4xl mb-3">{statusCfg?.icon || '❓'}</div>
              <h3 className="text-white font-bold text-lg mb-1">{statusCfg?.title}</h3>
              <p className="text-slate-400 text-sm">{statusCfg?.sub}</p>
            </div>
          ) : (
            <div className="p-5 space-y-5">
              {/* Amount */}
              <div className="text-center">
                <p className="text-3xl font-black text-white">{Number(payment.ccAmount || payment.amount || 0).toFixed(4)} <span className="text-sky-400">CC</span></p>
                {payment.fiatAmount && payment.currency && (
                  <p className="text-slate-400 text-sm mt-1">≈ {payment.currency} {Number(payment.fiatAmount).toFixed(2)}</p>
                )}
              </div>

              {/* Timer */}
              <div className="flex items-center justify-center gap-2">
                <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
                  timeLeft < 60
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {formatTime(timeLeft)} remaining
                </div>
              </div>

              {/* QR Code */}
              {payment.address && (
                <div className="flex justify-center">
                  <div className="bg-white p-3 rounded-xl">
                    <QRCode value={payment.address} size={160} />
                  </div>
                </div>
              )}

              {/* Address */}
              {payment.address && (
                <div className="bg-slate-900/70 border border-slate-700 rounded-xl p-3">
                  <p className="text-xs text-slate-400 mb-1 text-center">Send to this address</p>
                  <p className="font-mono text-xs text-white text-center break-all leading-relaxed">{payment.address}</p>
                  <button
                    onClick={async () => {
                      try { await navigator.clipboard.writeText(payment.address) } catch {}
                    }}
                    className="w-full mt-2 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white text-xs py-1.5 rounded-lg transition-colors"
                  >
                    Copy Address
                  </button>
                </div>
              )}

              {/* Status */}
              <div className="flex items-center justify-center gap-2 text-sm text-slate-400">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                Waiting for payment…
              </div>
            </div>
          )}

          <div className="px-5 pb-4 text-center">
            <p className="text-xs text-slate-600">Powered by CryptoCoin (CC)</p>
          </div>
        </div>
      </div>
    </div>
  )
}
