import { useState } from 'react'
import { useVendas } from '../hooks/useVendas'
import { useLotes } from '../hooks/useLotes'
import { useProdutos } from '../hooks/useProdutos'
import { useClientes } from '../hooks/useClientes'
import Modal from '../components/UI/Modal'
import { useToast } from '../contexts/ToastContext'
import { formatDate, formatDateTime, formatCurrency } from '../utils/helpers'
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../contexts/AuthContext'

const emptyForm = {
  produtoId: '', loteId: '', quantidade: '', precoUnitario: '', cliente: '',
}

export default function Vendas() {
  const toast = useToast()
  const { user } = useAuth()
  const { vendas, loading, registrarVenda } = useVendas()
  const { lotes }    = useLotes()
  const { produtos } = useProdutos()
  const { clientes } = useClientes()

  const [modal,    setModal]   = useState(null) // null | 'add' | 'edit'
  const [editing,  setEditing] = useState(null)
  const [form,     setForm]    = useState(emptyForm)
  const [saving,   setSaving]  = useState(false)
  const [error,    setError]   = useState('')
  const [search,   setSearch]  = useState('')

  const prodMap = Object.fromEntries(produtos.map(p => [p.id, p]))
  const loteMap = Object.fromEntries(lotes.map(l => [l.id, l]))

  const lotesDisponiveis = lotes.filter(l =>
    l.produtoId === form.produtoId && l.status !== 'esgotado' && l.quantidadeAtual > 0
  )

  // Sugestão de clientes para autocomplete
  const clienteSuggestions = clientes
    .filter(c => c.nome.toLowerCase().includes((form.cliente ?? '').toLowerCase()) && form.cliente)
    .slice(0, 5)

  function field(k) {
    return {
      value: form[k],
      onChange: e => {
        const val = e.target.value
        setForm(f => {
          const next = { ...f, [k]: val }
          if (k === 'produtoId') {
            next.loteId = ''
            const p = prodMap[val]
            if (p?.precoVenda) next.precoUnitario = p.precoVenda
          }
          return next
        })
      },
    }
  }

  function openAdd() {
    setForm(emptyForm); setEditing(null); setError(''); setModal('add')
  }
  function openEdit(v) {
    setEditing(v)
    setForm({ cliente: v.cliente ?? '', precoUnitario: v.precoUnitario ?? '' })
    setError(''); setModal('edit')
  }
  function closeModal() {
    setModal(null); setEditing(null); setForm(emptyForm); setError(''); setSaving(false)
  }

  async function handleSave() {
    if (!form.produtoId) { setError('Selecione um produto.'); return }
    if (!form.loteId)    { setError('Selecione um lote.'); return }
    const qtd = Number(form.quantidade)
    if (!qtd || qtd <= 0) { setError('Quantidade inválida.'); return }
    const loteAtual = loteMap[form.loteId]
    if (!loteAtual) { setError('Lote não encontrado.'); return }
    setSaving(true); setError('')
    try {
      await registrarVenda({
        produtoId: form.produtoId,
        loteId:    form.loteId,
        quantidade: qtd,
        precoUnitario: Number(form.precoUnitario) || 0,
        cliente: form.cliente,
        loteAtual,
      })
      toast('Venda registrada com sucesso!')
      closeModal()
    } catch (e) {
      setError(e.message ?? 'Erro ao registrar venda.')
    } finally {
      setSaving(false)
    }
  }

  async function handleEdit() {
    if (!editing) return
    setSaving(true); setError('')
    try {
      const preco = Number(form.precoUnitario) || editing.precoUnitario
      await updateDoc(doc(db, 'users', user.uid, 'vendas', editing.id), {
        cliente:      form.cliente ?? editing.cliente,
        precoUnitario: preco,
        total:        preco * editing.quantidade,
        updatedAt:    serverTimestamp(),
      })
      toast('Venda atualizada!')
      closeModal()
    } catch {
      setError('Erro ao atualizar venda.')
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
      const db2 = b.createdAt?.toDate?.() ?? new Date(b.createdAt ?? 0)
      return db2 - da
    })

  const totalGeral = vendas.reduce((s, v) => s + (v.total ?? 0), 0)

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input className="input-base pl-9" placeholder="Buscar por produto ou cliente..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={openAdd} className="btn-primary whitespace-nowrap">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nova venda
        </button>
      </div>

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
                <th className="table-th"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={8} className="table-td text-center text-gray-500 py-8">Carregando...</td></tr>}
              {!loading && filteredVendas.length === 0 && (
                <tr><td colSpan={8} className="table-td text-center text-gray-500 py-8">Nenhuma venda registrada.</td></tr>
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
                    <td className="table-td font-mono text-xs text-cyan-400">{lote?.codigoLote ?? '—'}</td>
                    <td className="table-td text-gray-400">{v.cliente || '—'}</td>
                    <td className="table-td font-semibold">{v.quantidade} <span className="text-gray-500 font-normal text-xs">{prod?.unidade}</span></td>
                    <td className="table-td text-gray-400">{formatCurrency(v.precoUnitario)}</td>
                    <td className="table-td font-semibold text-green-400">{formatCurrency(v.total)}</td>
                    <td className="table-td">
                      <button onClick={() => openEdit(v)} className="p-1.5 text-gray-400 hover:text-cyan-400 hover:bg-gray-700 rounded-lg transition-colors" title="Editar">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
            {filteredVendas.length > 0 && (
              <tfoot className="border-t border-gray-700">
                <tr>
                  <td colSpan={7} className="table-td text-right text-gray-400 font-medium">Total filtrado:</td>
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
      <Modal open={modal === 'add'} onClose={closeModal} title="Registrar Venda" size="md">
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
                    {l.codigoLote} — {l.quantidadeAtual} disponíveis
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
                className="input-base" placeholder="1" {...field('quantidade')} />
              {form.loteId && loteMap[form.loteId] && (
                <p className="text-xs text-gray-500 mt-1">Máx: {loteMap[form.loteId].quantidadeAtual}</p>
              )}
            </div>
            <div>
              <label className="label-base">Preço unitário (R$)</label>
              <input type="number" min="0" step="0.01" className="input-base" placeholder="0.00" {...field('precoUnitario')} />
            </div>
          </div>
          <div className="relative">
            <label className="label-base">Cliente (opcional)</label>
            <input className="input-base" placeholder="Nome do cliente ou busque o cadastrado..." {...field('cliente')} />
            {clienteSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-gray-700 border border-gray-600 rounded-lg shadow-xl z-10 overflow-hidden">
                {clienteSuggestions.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, cliente: c.nome }))}
                    className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-gray-600 transition-colors"
                  >
                    {c.nome} {c.telefone && <span className="text-gray-400 text-xs">· {c.telefone}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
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

      {/* Editar venda modal */}
      <Modal open={modal === 'edit'} onClose={closeModal} title="Editar Venda" size="sm">
        {editing && (
          <>
            <div className="mb-4 bg-gray-700/50 rounded-lg px-4 py-3 text-sm space-y-1">
              <p className="text-gray-400">Produto: <span className="text-gray-200">{prodMap[editing.produtoId]?.nome}</span></p>
              <p className="text-gray-400">Lote: <span className="text-cyan-400 font-mono">{loteMap[editing.loteId]?.codigoLote}</span></p>
              <p className="text-gray-400">Quantidade: <span className="text-gray-200 font-semibold">{editing.quantidade}</span>
                <span className="text-xs text-gray-500 ml-1">(não editável — afeta o estoque)</span>
              </p>
            </div>
            {error && <div className="mb-4 text-red-300 text-sm bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg">{error}</div>}
            <div className="space-y-4">
              <div>
                <label className="label-base">Cliente</label>
                <input className="input-base" value={form.cliente ?? ''} onChange={e => setForm(f => ({ ...f, cliente: e.target.value }))} />
              </div>
              <div>
                <label className="label-base">Preço unitário (R$)</label>
                <input type="number" min="0" step="0.01" className="input-base"
                  value={form.precoUnitario ?? ''} onChange={e => setForm(f => ({ ...f, precoUnitario: e.target.value }))} />
              </div>
              {form.precoUnitario && (
                <div className="bg-gray-700/50 rounded-lg px-4 py-3 flex justify-between items-center">
                  <span className="text-sm text-gray-400">Novo total:</span>
                  <span className="font-bold text-green-400">{formatCurrency(Number(form.precoUnitario) * editing.quantidade)}</span>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={closeModal} className="btn-secondary">Cancelar</button>
              <button onClick={handleEdit} disabled={saving} className="btn-primary">
                {saving ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
