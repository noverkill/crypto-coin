import React from 'react'
import { Link } from 'react-router-dom'
import Badge from './Badge'

function truncate(str, len = 16) {
  if (!str) return '-'
  return str.length > len ? str.slice(0, len) + '…' : str
}

export default function TxTable({ transactions = [], showStatus = false }) {
  if (!transactions.length) {
    return (
      <div className="text-center py-10 text-slate-500">No transactions found</div>
    )
  }

  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-400 border-b border-slate-700">
            <th className="pb-3 pr-4 font-medium">Tx ID</th>
            <th className="pb-3 pr-4 font-medium">From</th>
            <th className="pb-3 pr-4 font-medium">To</th>
            <th className="pb-3 pr-4 font-medium text-right">Amount (CC)</th>
            <th className="pb-3 pr-4 font-medium text-right">Fee</th>
            <th className="pb-3 pr-4 font-medium">Time</th>
            {showStatus && <th className="pb-3 font-medium">Status</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-700/50">
          {transactions.map((tx, i) => (
            <tr key={tx.id || tx.txId || i} className="hover:bg-slate-700/30 transition-colors">
              <td className="py-3 pr-4">
                <Link
                  to={`/explorer/tx/${tx.id || tx.txId}`}
                  className="font-mono text-sky-400 hover:text-sky-300"
                >
                  {truncate(tx.id || tx.txId, 14)}
                </Link>
              </td>
              <td className="py-3 pr-4">
                {tx.fromAddress ? (
                  <Link to={`/explorer/address/${tx.fromAddress}`} className="font-mono text-slate-300 hover:text-white">
                    {truncate(tx.fromAddress)}
                  </Link>
                ) : (
                  <span className="text-green-400 text-xs font-semibold">COINBASE</span>
                )}
              </td>
              <td className="py-3 pr-4">
                <Link to={`/explorer/address/${tx.toAddress}`} className="font-mono text-slate-300 hover:text-white">
                  {truncate(tx.toAddress)}
                </Link>
              </td>
              <td className="py-3 pr-4 text-right font-mono text-white">{Number(tx.amount).toFixed(4)}</td>
              <td className="py-3 pr-4 text-right font-mono text-slate-400">{Number(tx.fee || 0).toFixed(4)}</td>
              <td className="py-3 pr-4 text-slate-400 whitespace-nowrap">
                {tx.timestamp ? new Date(tx.timestamp).toLocaleString() : '-'}
              </td>
              {showStatus && (
                <td className="py-3">
                  <Badge status={tx.status || 'confirmed'} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
