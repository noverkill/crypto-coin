import React from 'react'

const statusConfig = {
  pending: { label: 'Pending', cls: 'bg-amber-500/20 text-amber-400 border-amber-500/40' },
  confirmed: { label: 'Confirmed', cls: 'bg-green-500/20 text-green-400 border-green-500/40' },
  expired: { label: 'Expired', cls: 'bg-red-500/20 text-red-400 border-red-500/40' },
  failed: { label: 'Failed', cls: 'bg-red-500/20 text-red-400 border-red-500/40' },
  active: { label: 'Active', cls: 'bg-green-500/20 text-green-400 border-green-500/40' },
  banned: { label: 'Banned', cls: 'bg-red-500/20 text-red-400 border-red-500/40' },
  paid: { label: 'Paid', cls: 'bg-sky-500/20 text-sky-400 border-sky-500/40' },
}

export default function Badge({ status }) {
  const cfg = statusConfig[status?.toLowerCase()] || {
    label: status || 'Unknown',
    cls: 'bg-slate-500/20 text-slate-400 border-slate-500/40'
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.cls}`}>
      {cfg.label}
    </span>
  )
}
