import { useState } from 'react'
import { useVendas } from '../hooks/useVendas'
import { useLotes } from '../hooks/useLotes'
import { useProdutos } from '../hooks/useProdutos'
import Modal from '../components/UI/Modal'
import { formatDate, formatDateTime, formatCurrency } from '../utils/helpers'

const emptyForm = {
  produtoId: '', loteId: '', quantidade: '', precoUnitario: '', cliente: '',
}

export default function Vendas() {
  const { vendas, loading, registrarVenda } = useVendas()
  const { lotes }   = useLotes()
  const { produtos } = useProdutos()

  const [modal,  setModal]  = useState(false)
  const [form,   setForm]   = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error,  setError]  = useState('')
  const [search, setSearch] = useState('')

  const prodMap = Object.fromEntries(produtos.map(p => [p.id, p]))
  const loteMap = Object.fromEntries(lotes.map(l => [l.id, l]))

  // Lotes disponíveis para o produto selecionado
  const lotesDisponiveis = lotes.filter(l =>
    l.produtoId === form.produtoId &&
    l.status !== 'esgotado' &&
    l.quantidadeAtual > 0
  )

  function field(k) {
    return {
      value: form[k],
      onChange: e => {
        const val = e.target.value
        setForm(f => {
          const next = { ...f, [k]: val }
          // Ao trocar produto, limpa lote
          if (k === 'produtoId') next.loteId = ''
          // Preenche preço de venda automaticamente
          if (k === 'produtoId') {
            const p = prodMap[val]
            if (p?.precoVenda) next.precoUnitario = p.precoVenda
          }
          return next
        })
      },
    }
  }

  function closeModal() {
    setModal(false)
    setForm(emptyForm)
    setError('')
    setSaving(false)
  }

  async function handleSave() {
    if (!form.produtoId) { setError('Selecione um produto.'); return }
    if (!form.loteId)    { setError('Selecione um lote.'); return }
    const qtd = Number(form.quantidade)
    if (!qtd || qtd <= 0) { setError('Quantidade inválida.'); return }
    const loteAtual = loteMap[form.loteId]
    if (!loteAtual) { setError('Lote não encontrado.'); return }

    setSaving(true)
    setError('')
    try {
      await registrarVenda({
        produtoId: form.produtoId,
        loteId:    form.loteId,
        quantidade: qtd,
        precoUnitario: Number(form.precoUnitario) || 0,
        cliente: form.cliente,
        loteAtual,
      })
      closeModal()
    } catch (e) {
      setError(e.message ?? 'Erro ao registrar venda.')
    } finally {
      setSaving(false)
    }
  }

  const filteredVendas = vendas
    .filter(v => {
      const q = search.toLowerCase()
      if (!q) return true
      const prod = prodMap[v.produtoId]
      return prod?.nome?.toLowerCase().includes(q) || v.cliente?.toLowerCase().includes(q)
    })
    .sort((a, b) => {
      const da = a.createdAt?.toDate?.() ?? new Date(a.createdAt ?? 0)
      const db = b.createdAt?.toDate?.() ?? new Date(b.createdAt ?? 0)
      return db - da
    })

  const totalGeral = vendas.reduce((s, v) => s + (v.total ?? 0), 0)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input className="input-base pl-9" placeholder="Buscar por produto ou cliente..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={() => setModal(true)} className="btn-primary whitespace-nowrap">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nova venda
        </button>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Total de vendas</p>
          <p className="text-2xl font-bold text-gray-100">{vendas.length}</p>
        </div>
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Receita total</p>
          <p className="text-2xl font-bold text-cyan-400">{formatCurrency(totalGeral)}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-gray-700">
              <tr>
                <th className="table-th">Data</th>
                <th className="table-th">Produto</th>
                <th className="table-th">Lote</th>
                <th className="table-th">Cliente</th>
                <th className="table-th">Qtd.</th>
                <th className="table-th">Preço unit.</th>
                <th className="table-th">Total</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={7} className="table-td text-center text-gray-500 py-8">Carregando...</td></tr>}
              {!loading && filteredVendas.length === 0 && (
                <tr><td colSpan={7} className="table-td text-center text-gray-500 py-8">Nenhuma venda registrada.</td></tr>
              )}
              {filteredVendas.map(v => {
                const prod = prodMap[v.produtoId]
                const lote = loteMap[v.loteId]
                return (
                  <tr key={v.id} className="table-row">
                    <td className="table-td text-gray-400 text-xs">{formatDateTime(v.createdAt)}</td>
                    <td className="table-td">
                      <p className="text-gray-200 font-medium">{prod?.nome ?? '—'}</p>
                      <p className="text-xs text-gray-500">{prod?.categoria}</p>
                    </td>
                    <td className="table-td font-mono text-xs text-cyan-400">{lote?.codigoLote ?? v.loteId?.slice(0, 8)}</td>
                    <td className="table-td text-gray-400">{v.cliente || '—'}</td>
                    <td className="table-td font-semibold">{v.quantidade} <span className="text-gray-500 font-normal text-xs">{prod?.unidade}</span></td>
                    <td className="table-td text-gray-400">{formatCurrency(v.precoUnitario)}</td>
                    <td className="table-td font-semibold text-green-400">{formatCurrency(v.total)}</td>
                  </tr>
                )
              })}
            </tbody>
            {filteredVendas.length > 0 && (
              <tfoot className="border-t border-gray-700">
                <tr>
                  <td colSpan={6} className="table-td text-right text-gray-400 font-medium">Total filtrado:</td>
                  <td className="table-td font-bold text-green-400">
                    {formatCurrency(filteredVendas.reduce((s, v) => s + (v.total ?? 0), 0))}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Nova venda modal */}
      <Modal open={modal} onClose={closeModal} title="Registrar Venda" size="md">
        {error && <div className="mb-4 text-red-300 text-sm bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="label-base">Produto *</label>
            <select className="input-base" {...field('produtoId')}>
              <option value="">Selecione...</option>
              {produtos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>

          {form.produtoId && (
            <div>
              <label className="label-base">Lote *</label>
              <select className="input-base" {...field('loteId')}>
                <option value="">Selecione o lote...</option>
                {lotesDisponiveis.map(l => (
                  <option key={l.id} value={l.id}>
                    {l.codigoLote} — {l.quantidadeAtual} disponíveis (vence {l.dataValidade ? new Date(l.dataValidade?.toDate?.() ?? l.dataValidade).toLocaleDateString('pt-BR') : '—'})
                  </option>
                ))}
              </select>
              {lotesDisponiveis.length === 0 && (
                <p className="text-xs text-yellow-400 mt-1">Sem lotes disponíveis para este produto.</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-base">Quantidade *</label>
              <input type="number" min="1"
                max={form.loteId ? (loteMap[form.loteId]?.quantidadeAtual ?? '') : ''}
                className="input-base" placeholder="1"
                {...field('quantidade')} />
              {form.loteId && loteMap[form.loteId] && (
                <p className="text-xs text-gray-500 mt-1">Máx: {loteMap[form.loteId].quantidadeAtual}</p>
              )}
            </div>
            <div>
              <label className="label-base">Preço unitário (R$)</label>
              <input type="number" min="0" step="0.01" className="input-base" placeholder="0.00"
                {...field('precoUnitario')} />
            </div>
          </div>

          <div>
            <label className="label-base">Cliente (opcional)</label>
            <input className="input-base" placeholder="Nome do cliente..." {...field('cliente')} />
          </div>

          {/* Preview total */}
          {form.quantidade && form.precoUnitario && (
            <div className="bg-gray-700/50 rounded-lg px-4 py-3 flex justify-between items-center">
              <span className="text-sm text-gray-400">Total da venda:</span>
              <span className="text-lg font-bold text-green-400">
                {formatCurrency(Number(form.quantidade) * Number(form.precoUnitario))}
              </span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button onClick={closeModal} className="btn-secondary">Cancelar</button>
          <button onClick={handleSave} disabled={saving || !form.loteId} className="btn-primary">
            {saving ? 'Registrando...' : 'Confirmar venda'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
