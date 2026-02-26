import React from 'react'

export default function StatCard({ title, value, sub, icon, color = 'sky' }) {
  const colorMap = {
    sky: 'from-sky-500/20 to-sky-600/10 border-sky-500/30 text-sky-400',
    purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/30 text-purple-400',
    green: 'from-green-500/20 to-green-600/10 border-green-500/30 text-green-400',
    amber: 'from-amber-500/20 to-amber-600/10 border-amber-500/30 text-amber-400',
    rose: 'from-rose-500/20 to-rose-600/10 border-rose-500/30 text-rose-400',
  }
  const cls = colorMap[color] || colorMap.sky

  return (
    <div className={`bg-gradient-to-br ${cls} border rounded-xl p-4 flex items-start gap-4`}>
      {icon && (
        <div className="text-2xl flex-shrink-0">{icon}</div>
      )}
      <div className="min-w-0">
        <p className="text-xs text-slate-400 uppercase tracking-wide font-medium truncate">{title}</p>
        <p className="text-xl font-bold text-white mt-0.5 truncate">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
  )
}
