import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './AuthContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Wallet from './pages/Wallet'
import Explorer from './pages/Explorer'
import BlockDetail from './pages/BlockDetail'
import TxDetail from './pages/TxDetail'
import AddressDetail from './pages/AddressDetail'
import Gateway from './pages/Gateway'
import GatewayRegister from './pages/GatewayRegister'
import Admin from './pages/Admin'
import PaymentWidget from './pages/PaymentWidget'

function ProtectedRoute({ children, requireAdmin, requireMerchant }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-slate-900">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500"></div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  if (requireAdmin && user.role !== 'admin') return <Navigate to="/" replace />
  if (requireMerchant && user.role !== 'merchant' && user.role !== 'admin') return <Navigate to="/gateway/register" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/pay/:paymentId" element={<PaymentWidget />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="explorer" element={<Explorer />} />
            <Route path="explorer/block/:hash" element={<BlockDetail />} />
            <Route path="explorer/tx/:id" element={<TxDetail />} />
            <Route path="explorer/address/:address" element={<AddressDetail />} />
            <Route path="wallet" element={
              <ProtectedRoute><Wallet /></ProtectedRoute>
            } />
            <Route path="gateway" element={
              <ProtectedRoute requireMerchant><Gateway /></ProtectedRoute>
            } />
            <Route path="gateway/register" element={
              <ProtectedRoute><GatewayRegister /></ProtectedRoute>
            } />
            <Route path="admin" element={
              <ProtectedRoute requireAdmin><Admin /></ProtectedRoute>
            } />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
