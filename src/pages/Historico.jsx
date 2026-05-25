import { useState } from 'react'
import { useLotes } from '../hooks/useLotes'
import { useProdutos } from '../hooks/useProdutos'
import { useMovimentacoes } from '../hooks/useMovimentacoes'
import Badge from '../components/UI/Badge'
import { formatDate, formatDateTime, getLoteBadge, getLoteStatus } from '../utils/helpers'

const TABS = [
  { id: 'lotes',    label: 'Lotes Esgotados' },
  { id: 'movs',     label: 'Movimentações' },
]

export default function Historico() {
  const { lotes }         = useLotes()
  const { produtos }       = useProdutos()
  const { movimentacoes }  = useMovimentacoes()

  const [tab,        setTab]        = useState('lotes')
  const [prodFilter, setProdFilter] = useState('')
  const [search,     setSearch]     = useState('')
  const [tipoFilter, setTipo]       = useState('')

  const prodMap = Object.fromEntries(produtos.map(p => [p.id, p]))

  // Lotes com histórico (esgotados + vencidos)
  const lotesHistorico = lotes
    .filter(l => {
      const s = getLoteStatus(l)
      const isHist = l.status === 'esgotado' || l.quantidadeAtual <= 0
      if (!isHist) return false
      const q = search.toLowerCase()
      const matchSearch = !q || l.codigoLote?.toLowerCase().includes(q) || l.fornecedor?.toLowerCase().includes(q)
      const matchProd = !prodFilter || l.produtoId === prodFilter
      return matchSearch && matchProd
    })
    .sort((a, b) => {
      const da = a.esgotadoAt?.toDate?.() ?? new Date(a.esgotadoAt ?? 0)
      const db = b.esgotadoAt?.toDate?.() ?? new Date(b.esgotadoAt ?? 0)
      return db - da
    })

  // Movimentações
  const movsFiltered = movimentacoes
    .filter(m => {
      const q = search.toLowerCase()
      const prod = prodMap[m.produtoId]
      const matchSearch = !q || prod?.nome?.toLowerCase().includes(q) || m.observacao?.toLowerCase().includes(q)
      const matchProd = !prodFilter || m.produtoId === prodFilter
      const matchTipo = !tipoFilter || m.tipo === tipoFilter
      return matchSearch && matchProd && matchTipo
    })
    .sort((a, b) => {
      const da = a.createdAt?.toDate?.() ?? new Date(a.createdAt ?? 0)
      const db = b.createdAt?.toDate?.() ?? new Date(b.createdAt ?? 0)
      return db - da
    })

  const tipoColor = { entrada: 'green', saida: 'red', venda: 'cyan' }
  const tipoLabel = { entrada: 'Entrada', saida: 'Saída', venda: 'Venda' }

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="flex gap-1 bg-gray-800 border border-gray-700 rounded-xl p-1 w-fit">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setSearch(''); setProdFilter(''); setTipo('') }}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors
              ${tab === t.id ? 'bg-gray-700 text-gray-100' : 'text-gray-400 hover:text-gray-200'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input className="input-base pl-9" placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-base w-auto" value={prodFilter} onChange={e => setProdFilter(e.target.value)}>
          <option value="">Todos os produtos</option>
          {produtos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
        {tab === 'movs' && (
          <select className="input-base w-auto" value={tipoFilter} onChange={e => setTipo(e.target.value)}>
            <option value="">Todos os tipos</option>
            <option value="entrada">Entrada</option>
            <option value="saida">Saída</option>
            <option value="venda">Venda</option>
          </select>
        )}
      </div>

      {/* Lotes esgotados */}
      {tab === 'lotes' && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-700 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-300">Histórico de Lotes</h3>
            <span className="text-xs text-gray-500">{lotesHistorico.length} registros</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-gray-700/50">
                <tr>
                  <th className="table-th">Lote</th>
                  <th className="table-th">Produto</th>
                  <th className="table-th">Fornecedor</th>
                  <th className="table-th">Entrada</th>
                  <th className="table-th">Validade</th>
                  <th className="table-th">Qtd. Inicial</th>
                  <th className="table-th">Esgotado em</th>
                  <th className="table-th">Consumido</th>
                  <th className="table-th">Status</th>
                </tr>
              </thead>
              <tbody>
                {lotesHistorico.length === 0 && (
                  <tr><td colSpan={9} className="table-td text-center text-gray-500 py-8">Nenhum lote no histórico.</td></tr>
                )}
                {lotesHistorico.map(l => {
                  const prod = prodMap[l.produtoId]
                  const consumido = (l.quantidadeInicial ?? 0) - (l.quantidadeAtual ?? 0)
                  const status = getLoteStatus(l)
                  const badge  = getLoteBadge(status)
                  return (
                    <tr key={l.id} className="table-row opacity-80 hover:opacity-100">
                      <td className="table-td font-mono text-xs text-gray-400">{l.codigoLote}</td>
                      <td className="table-td">
                        <p className="text-gray-300">{prod?.nome ?? '—'}</p>
                        <p className="text-xs text-gray-500">{prod?.categoria}</p>
                      </td>
                      <td className="table-td text-gray-500">{l.fornecedor ?? '—'}</td>
                      <td className="table-td text-gray-500">{formatDate(l.dataEntrada)}</td>
                      <td className="table-td text-gray-500">{formatDate(l.dataValidade)}</td>
                      <td className="table-td text-gray-500">{l.quantidadeInicial}</td>
                      <td className="table-td text-gray-500">{l.esgotadoAt ? formatDate(l.esgotadoAt) : '—'}</td>
                      <td className="table-td">
                        <span className="text-gray-400">{consumido}</span>
                        {l.quantidadeInicial > 0 && (
                          <span className="text-xs text-gray-600 ml-1">
                            ({Math.round((consumido / l.quantidadeInicial) * 100)}%)
                          </span>
                        )}
                      </td>
                      <td className="table-td"><Badge color={badge.color}>{badge.label}</Badge></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Movimentações */}
      {tab === 'movs' && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-700 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-300">Movimentações</h3>
            <span className="text-xs text-gray-500">{movsFiltered.length} registros</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-gray-700/50">
                <tr>
                  <th className="table-th">Data</th>
                  <th className="table-th">Tipo</th>
                  <th className="table-th">Produto</th>
                  <th className="table-th">Qtd.</th>
                  <th className="table-th">Observação</th>
                </tr>
              </thead>
              <tbody>
                {movsFiltered.length === 0 && (
                  <tr><td colSpan={5} className="table-td text-center text-gray-500 py-8">Nenhuma movimentação.</td></tr>
                )}
                {movsFiltered.map(m => {
                  const prod = prodMap[m.produtoId]
                  return (
                    <tr key={m.id} className="table-row">
                      <td className="table-td text-gray-400 text-xs">{formatDateTime(m.createdAt)}</td>
                      <td className="table-td">
                        <Badge color={tipoColor[m.tipo] ?? 'gray'}>{tipoLabel[m.tipo] ?? m.tipo}</Badge>
                      </td>
                      <td className="table-td text-gray-300">{prod?.nome ?? '—'}</td>
                      <td className="table-td">
                        <span className={m.tipo === 'entrada' ? 'text-green-400' : 'text-red-400'}>
                          {m.tipo === 'entrada' ? '+' : '-'}{m.quantidade}
                        </span>
                        <span className="text-xs text-gray-500 ml-1">{prod?.unidade}</span>
                      </td>
                      <td className="table-td text-gray-500">{m.observacao ?? '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
