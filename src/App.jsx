import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import Layout       from './components/Layout/Layout'
import Login        from './pages/Login'
import Dashboard    from './pages/Dashboard'
import Produtos     from './pages/Produtos'
import Estoque      from './pages/Estoque'
import Lotes        from './pages/Lotes'
import Vendas       from './pages/Vendas'
import Clientes     from './pages/Clientes'
import Historico    from './pages/Historico'
import Configuracoes from './pages/Configuracoes'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400 text-sm">Carregando...</p>
        </div>
      </div>
    )
  }
  return user ? children : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route path="/"              element={<Dashboard />} />
                <Route path="/produtos"      element={<Produtos />} />
                <Route path="/estoque"       element={<Estoque />} />
                <Route path="/lotes"         element={<Lotes />} />
                <Route path="/vendas"        element={<Vendas />} />
                <Route path="/clientes"      element={<Clientes />} />
                <Route path="/historico"     element={<Historico />} />
                <Route path="/configuracoes" element={<Configuracoes />} />
                <Route path="*"             element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
