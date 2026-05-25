import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useProdutos } from '../hooks/useProdutos'
import { useLotes } from '../hooks/useLotes'
import { useVendas } from '../hooks/useVendas'
import { StatCard } from '../components/UI/Card'
import Badge from '../components/UI/Badge'
import { formatCurrency, formatDate, getLoteStatus, daysUntilExpiry } from '../utils/helpers'

export default function Dashboard() {
  const { produtos } = useProdutos()
  const { lotes }   = useLotes()
  const { vendas }  = useVendas()

  const stats = useMemo(() => {
    const lotesAtivos   = lotes.filter(l => l.status === 'ativo' && l.quantidadeAtual > 0)
    const lotesEsgotados = lotes.filter(l => l.status === 'esgotado')

    // Valor total do estoque
    const prodMap = Object.fromEntries(produtos.map(p => [p.id, p]))
    const valorEstoque = lotesAtivos.reduce((sum, l) => {
      const p = prodMap[l.produtoId]
      return sum + (p?.precoCusto ?? 0) * l.quantidadeAtual
    }, 0)

    // Alertas
    const proxVencimento = lotes.filter(l => {
      const s = getLoteStatus(l)
      return s === 'proximo_vencimento'
    })
    const vencidos = lotes.filter(l => getLoteStatus(l) === 'vencido')

    // Estoque baixo
    const estoqueBaixo = produtos.filter(p => {
      const qtdTotal = lotesAtivos
        .filter(l => l.produtoId === p.id)
        .reduce((s, l) => s + l.quantidadeAtual, 0)
      return qtdTotal <= (p.estoqueMinimo ?? 0) && qtdTotal >= 0
    })

    // Vendas do mês
    const now       = new Date()
    const vendasMes = vendas.filter(v => {
      const d = v.createdAt?.toDate?.() ?? new Date(v.createdAt)
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
    const totalVendasMes = vendasMes.reduce((s, v) => s + (v.total ?? 0), 0)

    // Gráfico: últimas 6 semanas de vendas agrupadas por semana
    const semanas = {}
    vendas.forEach(v => {
      const d = v.createdAt?.toDate?.() ?? new Date(v.createdAt ?? 0)
      const wk = `${d.getFullYear()}-S${Math.ceil(d.getDate() / 7)}-${d.getMonth() + 1}`
      semanas[wk] = (semanas[wk] ?? 0) + (v.total ?? 0)
    })
    const chartData = Object.entries(semanas)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([k, v]) => ({ name: k.slice(-4), vendas: v }))

    return {
      totalProdutos: produtos.length,
      lotesAtivos: lotesAtivos.length,
      lotesEsgotados: lotesEsgotados.length,
      valorEstoque,
      proxVencimento,
      vencidos,
      estoqueBaixo,
      totalVendasMes,
      vendasCount: vendasMes.length,
      chartData,
    }
  }, [produtos, lotes, vendas])

  return (
    <div className="space-y-6">
      {/* Alertas críticos */}
      {(stats.vencidos.length > 0 || stats.proxVencimento.length > 0 || stats.estoqueBaixo.length > 0) && (
        <div className="space-y-2">
          {stats.vencidos.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-300 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span><strong>{stats.vencidos.length}</strong> lote(s) <strong>vencido(s)</strong> com estoque ativo — retire do uso imediatamente.</span>
            </div>
          )}
          {stats.proxVencimento.length > 0 && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span><strong>{stats.proxVencimento.length}</strong> lote(s) vencem em menos de 30 dias.</span>
            </div>
          )}
          {stats.estoqueBaixo.length > 0 && (
            <div className="bg-blue-500/10 border border-blue-500/30 text-blue-300 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              <span><strong>{stats.estoqueBaixo.length}</strong> produto(s) abaixo do estoque mínimo.</span>
            </div>
          )}
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Produtos ativos"
          value={stats.totalProdutos}
          color="cyan"
          icon={({ className }) => (
            <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
          )}
        />
        <StatCard
          label="Lotes em estoque"
          value={stats.lotesAtivos}
          color="green"
          icon={({ className }) => (
            <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
            </svg>
          )}
        />
        <StatCard
          label="Valor do estoque"
          value={formatCurrency(stats.valorEstoque)}
          color="blue"
          icon={({ className }) => (
            <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
        />
        <StatCard
          label="Vendas no mês"
          value={formatCurrency(stats.totalVendasMes)}
          sub={`${stats.vendasCount} transações`}
          color="yellow"
          icon={({ className }) => (
            <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          )}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de vendas */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Vendas por semana</h3>
          {stats.chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.chartData} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: '#1F2937', border: '1px solid #374151', borderRadius: 8, color: '#F3F4F6' }}
                  formatter={v => [formatCurrency(v), 'Vendas']}
                />
                <Bar dataKey="vendas" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-500 text-sm">Sem dados de vendas ainda.</div>
          )}
        </div>

        {/* Lotes próximos ao vencimento */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-300">Alertas de Vencimento</h3>
            <Link to="/lotes" className="text-xs text-cyan-400 hover:text-cyan-300">Ver todos</Link>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {[...stats.vencidos, ...stats.proxVencimento].length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-6">Nenhum alerta de vencimento.</p>
            ) : (
              [...stats.vencidos, ...stats.proxVencimento].map(l => {
                const dias = daysUntilExpiry(l.dataValidade)
                const isVencido = dias !== null && dias < 0
                return (
                  <div key={l.id} className="flex items-center justify-between py-2 border-t border-gray-700 first:border-0">
                    <div>
                      <p className="text-sm text-gray-200 font-medium">{l.codigoLote}</p>
                      <p className="text-xs text-gray-500">Vence em {formatDate(l.dataValidade)}</p>
                    </div>
                    <Badge color={isVencido ? 'red' : 'yellow'}>
                      {isVencido ? `${Math.abs(dias)}d vencido` : `${dias}d restantes`}
                    </Badge>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      {/* Produtos com estoque baixo */}
      {stats.estoqueBaixo.length > 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Produtos com Estoque Baixo</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.estoqueBaixo.map(p => {
              const qtd = lotes
                .filter(l => l.produtoId === p.id && l.status === 'ativo')
                .reduce((s, l) => s + l.quantidadeAtual, 0)
              return (
                <div key={p.id} className="bg-gray-700/50 border border-gray-700 rounded-lg px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-200">{p.nome}</p>
                    <p className="text-xs text-gray-500">Mín: {p.estoqueMinimo} {p.unidade}</p>
                  </div>
                  <Badge color={qtd === 0 ? 'red' : 'yellow'}>{qtd} {p.unidade}</Badge>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
