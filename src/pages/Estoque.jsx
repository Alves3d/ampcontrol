import { useMemo, useState } from 'react'
import { useLotes } from '../hooks/useLotes'
import { useProdutos } from '../hooks/useProdutos'
import Badge from '../components/UI/Badge'
import Modal from '../components/UI/Modal'
import { formatDate, formatCurrency, getLoteStatus, getLoteBadge, daysUntilExpiry } from '../utils/helpers'

export default function Estoque() {
  const { lotes, loading, registrarSaida } = useLotes()
  const { produtos } = useProdutos()

  const [saidaModal, setSaidaModal] = useState(null)
  const [saidaQtd,   setSaidaQtd]  = useState('')
  const [saidaObs,   setSaidaObs]  = useState('')
  const [saving,     setSaving]    = useState(false)
  const [error,      setError]     = useState('')

  const prodMap = Object.fromEntries(produtos.map(p => [p.id, p]))

  // Agrupa lotes ativos por produto
  const estoqueAgrupado = useMemo(() => {
    const lotesAtivos = lotes.filter(l => l.quantidadeAtual > 0)
    const grupos = {}
    for (const l of lotesAtivos) {
      if (!grupos[l.produtoId]) grupos[l.produtoId] = []
      grupos[l.produtoId].push(l)
    }
    return Object.entries(grupos).map(([prodId, ls]) => {
      const prod = prodMap[prodId]
      const qtdTotal = ls.reduce((s, l) => s + l.quantidadeAtual, 0)
      const valorTotal = ls.reduce((s, l) => s + l.quantidadeAtual * (prod?.precoCusto ?? 0), 0)
      const temAlerta  = ls.some(l => {
        const s = getLoteStatus(l)
        return s === 'proximo_vencimento' || s === 'vencido'
      })
      const baixo = qtdTotal <= (prod?.estoqueMinimo ?? 0)
      return { prodId, prod, lotes: ls, qtdTotal, valorTotal, temAlerta, baixo }
    }).sort((a, b) => a.prod?.nome?.localeCompare(b.prod?.nome ?? '') ?? 0)
  }, [lotes, prodMap])

  const totalValor = estoqueAgrupado.reduce((s, g) => s + g.valorTotal, 0)

  async function handleSaida() {
    const qtd = Number(saidaQtd)
    if (!qtd || qtd <= 0) { setError('Quantidade inválida.'); return }
    setSaving(true)
    setError('')
    try {
      await registrarSaida(saidaModal.id, qtd, saidaObs)
      setSaidaModal(null)
      setSaidaQtd('')
      setSaidaObs('')
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Resumo */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Produtos com estoque</p>
          <p className="text-2xl font-bold text-gray-100">{estoqueAgrupado.length}</p>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Lotes ativos</p>
          <p className="text-2xl font-bold text-gray-100">{lotes.filter(l => l.quantidadeAtual > 0).length}</p>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 col-span-2 sm:col-span-1">
          <p className="text-xs text-gray-400 mb-1">Valor total em estoque</p>
          <p className="text-2xl font-bold text-cyan-400">{formatCurrency(totalValor)}</p>
        </div>
      </div>

      {/* Visão por produto */}
      {loading && <p className="text-gray-500 text-center py-10">Carregando...</p>}

      {!loading && estoqueAgrupado.length === 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-10 text-center text-gray-500">
          Nenhum item em estoque. Cadastre produtos e lotes.
        </div>
      )}

      {estoqueAgrupado.map(({ prodId, prod, lotes: ls, qtdTotal, valorTotal, temAlerta, baixo }) => (
        <div key={prodId} className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
          {/* Produto header */}
          <div className={`px-5 py-4 border-b border-gray-700 flex flex-wrap items-center justify-between gap-3
            ${temAlerta ? 'bg-yellow-500/5' : baixo ? 'bg-blue-500/5' : ''}`}>
            <div>
              <h3 className="font-semibold text-gray-100">{prod?.nome ?? prodId}</h3>
              <p className="text-xs text-gray-500">{prod?.fabricante} · {prod?.categoria}</p>
            </div>
            <div className="flex items-center gap-4 text-right">
              <div>
                <p className="text-xs text-gray-400">Total</p>
                <p className={`text-lg font-bold ${baixo ? 'text-yellow-400' : 'text-gray-100'}`}>
                  {qtdTotal} <span className="text-sm font-normal text-gray-500">{prod?.unidade}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Valor</p>
                <p className="text-lg font-bold text-cyan-400">{formatCurrency(valorTotal)}</p>
              </div>
              {baixo && <Badge color="yellow">Estoque baixo</Badge>}
              {temAlerta && <Badge color="red">Alerta vencimento</Badge>}
            </div>
          </div>

          {/* Lotes do produto */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-gray-700/50">
                <tr>
                  <th className="table-th">Lote</th>
                  <th className="table-th">Fornecedor</th>
                  <th className="table-th">Validade</th>
                  <th className="table-th">Qtd. atual</th>
                  <th className="table-th">Valor</th>
                  <th className="table-th">Status</th>
                  <th className="table-th"></th>
                </tr>
              </thead>
              <tbody>
                {ls.map(l => {
                  const status = getLoteStatus(l)
                  const badge  = getLoteBadge(status)
                  const dias   = daysUntilExpiry(l.dataValidade)
                  return (
                    <tr key={l.id} className="table-row">
                      <td className="table-td font-mono text-cyan-400 text-xs">{l.codigoLote}</td>
                      <td className="table-td text-gray-400">{l.fornecedor ?? '—'}</td>
                      <td className="table-td">
                        <span className={dias !== null && dias < 0 ? 'text-red-400' : dias !== null && dias <= 30 ? 'text-yellow-400' : 'text-gray-300'}>
                          {formatDate(l.dataValidade)}
                        </span>
                        {dias !== null && <span className="text-xs text-gray-500 ml-1">({dias < 0 ? `${Math.abs(dias)}d venc.` : `${dias}d`})</span>}
                      </td>
                      <td className="table-td font-semibold text-gray-100">{l.quantidadeAtual}</td>
                      <td className="table-td text-gray-400">{formatCurrency(l.quantidadeAtual * (prod?.precoCusto ?? 0))}</td>
                      <td className="table-td"><Badge color={badge.color}>{badge.label}</Badge></td>
                      <td className="table-td">
                        <button
                          onClick={() => { setSaidaModal(l); setSaidaQtd(''); setSaidaObs(''); setError('') }}
                          className="text-xs btn-secondary py-1 px-2"
                        >
                          Registrar saída
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {/* Saída modal */}
      <Modal open={!!saidaModal} onClose={() => { setSaidaModal(null); setError('') }} title="Registrar Saída" size="sm">
        {saidaModal && (
          <>
            <div className="mb-4 bg-gray-700/50 rounded-lg px-4 py-3 text-sm space-y-1">
              <p className="text-gray-400">Lote: <span className="text-cyan-400 font-mono">{saidaModal.codigoLote}</span></p>
              <p className="text-gray-400">Disponível: <span className="text-gray-100 font-semibold">{saidaModal.quantidadeAtual}</span></p>
            </div>
            {error && <div className="mb-4 text-red-300 text-sm bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg">{error}</div>}
            <div className="space-y-4">
              <div>
                <label className="label-base">Quantidade *</label>
                <input type="number" min="1" max={saidaModal.quantidadeAtual} className="input-base"
                  value={saidaQtd} onChange={e => setSaidaQtd(e.target.value)} />
              </div>
              <div>
                <label className="label-base">Observação</label>
                <input className="input-base" placeholder="Consumo, descarte..."
                  value={saidaObs} onChange={e => setSaidaObs(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => { setSaidaModal(null); setError('') }} className="btn-secondary">Cancelar</button>
              <button onClick={handleSaida} disabled={saving} className="btn-primary">
                {saving ? 'Registrando...' : 'Confirmar saída'}
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
