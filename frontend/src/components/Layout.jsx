import React, { useState } from 'react'
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
    setMenuOpen(false)
  }

  const navLink = (to, label) => (
    <Link
      to={to}
      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        location.pathname.startsWith(to) && to !== '/'
          ? 'bg-sky-600 text-white'
          : 'text-slate-300 hover:text-white hover:bg-slate-700'
      }`}
    >
      {label}
    </Link>
  )

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      <nav className="bg-slate-800 border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2 text-white font-bold text-lg">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-500 to-purple-600 flex items-center justify-center text-xs font-black">CC</div>
                <span className="hidden sm:block">CryptoCoin</span>
              </Link>
              <div className="hidden md:flex items-center gap-1">
                {navLink('/explorer', 'Explorer')}
                {navLink('/wallet', 'Wallet')}
                {navLink('/gateway', 'Gateway')}
                {user?.role === 'admin' && navLink('/admin', 'Admin')}
              </div>
            </div>

            <div className="hidden md:flex items-center gap-3">
              {user ? (
                <div className="relative">
                  <button
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="flex items-center gap-2 text-slate-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-slate-700 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-full bg-sky-600 flex items-center justify-center text-xs font-bold">
                      {user.email[0].toUpperCase()}
                    </div>
                    <span className="max-w-[120px] truncate">{user.email}</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl py-1 z-50">
                      <div className="px-4 py-2 text-xs text-slate-400 border-b border-slate-700">
                        {user.role?.toUpperCase()}
                      </div>
                      <Link
                        to="/wallet"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-700"
                      >
                        My Wallet
                      </Link>
                      {(user.role === 'merchant' || user.role === 'admin') && (
                        <Link
                          to="/gateway"
                          onClick={() => setMenuOpen(false)}
                          className="block px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-700"
                        >
                          Gateway Portal
                        </Link>
                      )}
                      <button
                        onClick={handleLogout}
                        className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-slate-700"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link to="/login" className="text-slate-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-slate-700 transition-colors">
                    Sign In
                  </Link>
                  <Link to="/register" className="bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors">
                    Get Started
                  </Link>
                </>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden text-slate-400 hover:text-white p-2"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={menuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-slate-700 py-2 px-4 space-y-1">
            <Link to="/explorer" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-slate-300 hover:text-white rounded-md">Explorer</Link>
            <Link to="/wallet" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-slate-300 hover:text-white rounded-md">Wallet</Link>
            <Link to="/gateway" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-slate-300 hover:text-white rounded-md">Gateway</Link>
            {user?.role === 'admin' && <Link to="/admin" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-slate-300 hover:text-white rounded-md">Admin</Link>}
            {user ? (
              <button onClick={handleLogout} className="block w-full text-left px-3 py-2 text-red-400 rounded-md">Sign Out</button>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-slate-300 hover:text-white rounded-md">Sign In</Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="block px-3 py-2 bg-sky-600 text-white rounded-md">Get Started</Link>
              </>
            )}
          </div>
        )}
      </nav>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-slate-800 border-t border-slate-700 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>© {new Date().getFullYear()} CryptoCoin (CC) — Fast, Low-Fee Blockchain</p>
          <p className="mt-1">Network Fee: 0.0001 CC · Block Time: ~3s</p>
        </div>
      </footer>
    </div>
  )
}
