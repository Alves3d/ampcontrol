import { useState } from 'react'
import { useClientes } from '../hooks/useClientes'
import { useVendas } from '../hooks/useVendas'
import { useProdutos } from '../hooks/useProdutos'
import Modal from '../components/UI/Modal'
import Badge from '../components/UI/Badge'
import { useToast } from '../contexts/ToastContext'
import { formatCurrency, formatDate } from '../utils/helpers'

const emptyForm = { nome: '', telefone: '', email: '', observacoes: '' }

export default function Clientes() {
  const toast = useToast()
  const { clientes, loading, addCliente, updateCliente, deleteCliente } = useClientes()
  const { vendas }   = useVendas()
  const { produtos } = useProdutos()

  const [search,   setSearch]   = useState('')
  const [modal,    setModal]    = useState(null) // null | 'add' | 'edit' | 'history'
  const [editing,  setEditing]  = useState(null)
  const [form,     setForm]     = useState(emptyForm)
  const [saving,   setSaving]   = useState(false)
  const [error,    setError]    = useState('')
  const [confirm,  setConfirm]  = useState(null)
  const [histCliente, setHist]  = useState(null)

  const prodMap = Object.fromEntries(produtos.map(p => [p.id, p]))

  const filtered = clientes.filter(c => {
    const q = search.toLowerCase()
    return !q || c.nome?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || c.telefone?.includes(q)
  })

  function field(k) {
    return { value: form[k], onChange: e => setForm(f => ({ ...f, [k]: e.target.value })) }
  }

  function openAdd() {
    setForm(emptyForm); setEditing(null); setError(''); setModal('add')
  }
  function openEdit(c) {
    setForm({ nome: c.nome ?? '', telefone: c.telefone ?? '', email: c.email ?? '', observacoes: c.observacoes ?? '' })
    setEditing(c); setError(''); setModal('edit')
  }
  function openHistory(c) {
    setHist(c); setModal('history')
  }
  function closeModal() {
    setModal(null); setEditing(null); setSaving(false); setError(''); setHist(null)
  }

  async function handleSave() {
    if (!form.nome.trim()) { setError('Nome é obrigatório.'); return }
    setSaving(true); setError('')
    try {
      if (modal === 'add') {
        await addCliente(form)
        toast('Cliente cadastrado com sucesso!')
      } else {
        await updateCliente(editing.id, form)
        toast('Cliente atualizado com sucesso!')
      }
      closeModal()
    } catch {
      setError('Erro ao salvar. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    try {
      await deleteCliente(id)
      toast('Cliente removido.')
    } catch {
      toast('Erro ao remover cliente.', 'error')
    } finally {
      setConfirm(null)
    }
  }

  function getVendasCliente(nome) {
    return vendas.filter(v => v.cliente?.toLowerCase() === nome?.toLowerCase())
  }

  function getTotalCliente(nome) {
    return getVendasCliente(nome).reduce((s, v) => s + (v.total ?? 0), 0)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input className="input-base pl-9" placeholder="Buscar clientes..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={openAdd} className="btn-primary whitespace-nowrap">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Novo cliente
        </button>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-gray-700">
              <tr>
                <th className="table-th">Nome</th>
                <th className="table-th">Telefone</th>
                <th className="table-th">E-mail</th>
                <th className="table-th">Compras</th>
                <th className="table-th">Total gasto</th>
                <th className="table-th"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="table-td text-center text-gray-500 py-8">Carregando...</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={6} className="table-td text-center text-gray-500 py-8">Nenhum cliente encontrado.</td></tr>
              )}
              {filtered.map(c => {
                const vendasC = getVendasCliente(c.nome)
                const total   = getTotalCliente(c.nome)
                return (
                  <tr key={c.id} className="table-row">
                    <td className="table-td">
                      <p className="font-medium text-gray-100">{c.nome}</p>
                      {c.observacoes && <p className="text-xs text-gray-500 truncate max-w-xs">{c.observacoes}</p>}
                    </td>
                    <td className="table-td text-gray-400">{c.telefone || '—'}</td>
                    <td className="table-td text-gray-400">{c.email || '—'}</td>
                    <td className="table-td">
                      <Badge color={vendasC.length > 0 ? 'cyan' : 'gray'}>{vendasC.length} compra{vendasC.length !== 1 ? 's' : ''}</Badge>
                    </td>
                    <td className="table-td font-medium text-green-400">{formatCurrency(total)}</td>
                    <td className="table-td">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openHistory(c)} className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-gray-700 rounded-lg transition-colors" title="Histórico">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </button>
                        <button onClick={() => openEdit(c)} className="p-1.5 text-gray-400 hover:text-cyan-400 hover:bg-gray-700 rounded-lg transition-colors" title="Editar">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button onClick={() => setConfirm(c)} className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded-lg transition-colors" title="Excluir">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit modal */}
      <Modal open={modal === 'add' || modal === 'edit'} onClose={closeModal} title={modal === 'add' ? 'Novo Cliente' : 'Editar Cliente'}>
        {error && <div className="mb-4 text-red-300 text-sm bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="label-base">Nome *</label>
            <input className="input-base" placeholder="Maria da Silva" {...field('nome')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-base">Telefone</label>
              <input className="input-base" placeholder="(11) 99999-9999" {...field('telefone')} />
            </div>
            <div>
              <label className="label-base">E-mail</label>
              <input type="email" className="input-base" placeholder="email@exemplo.com" {...field('email')} />
            </div>
          </div>
          <div>
            <label className="label-base">Observações</label>
            <textarea className="input-base resize-none h-20" placeholder="Alergias, preferências, histórico..." {...field('observacoes')} />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={closeModal} className="btn-secondary">Cancelar</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </Modal>

      {/* History modal */}
      <Modal open={modal === 'history'} onClose={closeModal} title={`Histórico — ${histCliente?.nome}`} size="lg">
        {histCliente && (() => {
          const vendasC = getVendasCliente(histCliente.nome)
          return vendasC.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-6">Nenhuma compra registrada.</p>
          ) : (
            <div className="space-y-2">
              {vendasC.sort((a, b) => {
                const da = a.createdAt?.toDate?.() ?? new Date(0)
                const db2 = b.createdAt?.toDate?.() ?? new Date(0)
                return db2 - da
              }).map(v => {
                const prod = prodMap[v.produtoId]
                return (
                  <div key={v.id} className="flex items-center justify-between py-3 border-t border-gray-700 first:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-200">{prod?.nome ?? '—'}</p>
                      <p className="text-xs text-gray-500">{formatDate(v.createdAt)} · {v.quantidade} {prod?.unidade} × {formatCurrency(v.precoUnitario)}</p>
                    </div>
                    <span className="font-semibold text-green-400">{formatCurrency(v.total)}</span>
                  </div>
                )
              })}
              <div className="flex justify-between pt-3 border-t border-gray-600">
                <span className="text-sm font-semibold text-gray-300">Total gasto</span>
                <span className="font-bold text-green-400">{formatCurrency(getTotalCliente(histCliente.nome))}</span>
              </div>
            </div>
          )
        })()}
      </Modal>

      {/* Confirm delete */}
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Excluir cliente" size="sm">
        <p className="text-gray-300 text-sm mb-5">
          Tem certeza que deseja excluir <strong className="text-gray-100">{confirm?.nome}</strong>?
          O histórico de vendas não será afetado.
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setConfirm(null)} className="btn-secondary">Cancelar</button>
          <button onClick={() => handleDelete(confirm.id)} className="btn-danger">Excluir</button>
        </div>
      </Modal>
    </div>
  )
}
