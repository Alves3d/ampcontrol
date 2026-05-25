import { useState } from 'react'
import { useLotes } from '../hooks/useLotes'
import { useProdutos } from '../hooks/useProdutos'
import Modal from '../components/UI/Modal'
import Badge from '../components/UI/Badge'
import { useToast } from '../contexts/ToastContext'
import { formatDate, getLoteStatus, getLoteBadge, daysUntilExpiry } from '../utils/helpers'

const emptyForm = {
  produtoId: '', codigoLote: '', dataEntrada: '', dataValidade: '',
  quantidadeInicial: '', fornecedor: '',
}

const emptyEditForm = { codigoLote: '', fornecedor: '', dataEntrada: '', dataValidade: '' }

export default function Lotes() {
  const toast = useToast()
  const { lotes, loading, addLote, registrarSaida, updateLote } = useLotes()
  const { produtos } = useProdutos()

  const [statusFilter, setStatusFilter] = useState('ativo')
  const [prodFilter,   setProdFilter]   = useState('')
  const [search,       setSearch]       = useState('')
  const [modal,        setModal]        = useState(null) // null | 'add' | 'edit'
  const [editing,      setEditing]      = useState(null)
  const [form,         setForm]         = useState(emptyForm)
  const [editForm,     setEditForm]     = useState(emptyEditForm)
  const [saving,       setSaving]       = useState(false)
  const [error,        setError]        = useState('')
  const [saidaModal,   setSaidaModal]   = useState(null)
  const [saidaQtd,     setSaidaQtd]     = useState('')
  const [saidaObs,     setSaidaObs]     = useState('')

  const prodMap = Object.fromEntries(produtos.map(p => [p.id, p]))

  const filtered = lotes.filter(l => {
    const computedStatus = getLoteStatus(l)
    let matchStatus = true
    if (statusFilter === 'ativo') matchStatus = computedStatus !== 'esgotado' && l.quantidadeAtual > 0
    else if (statusFilter === 'esgotado') matchStatus = l.status === 'esgotado' || l.quantidadeAtual <= 0
    const matchProd   = !prodFilter || l.produtoId === prodFilter
    const q           = search.toLowerCase()
    const matchSearch = !q || l.codigoLote?.toLowerCase().includes(q) || l.fornecedor?.toLowerCase().includes(q)
    return matchStatus && matchProd && matchSearch
  }).sort((a, b) => {
    if (a.status === 'esgotado' && b.status !== 'esgotado') return 1
    if (a.status !== 'esgotado' && b.status === 'esgotado') return -1
    return 0
  })

  function openAdd() {
    setForm(emptyForm); setError(''); setModal('add')
  }
  function openEdit(l) {
    setEditing(l)
    setEditForm({
      codigoLote:   l.codigoLote ?? '',
      fornecedor:   l.fornecedor ?? '',
      dataEntrada:  l.dataEntrada  ? formatDateInput(l.dataEntrada)  : '',
      dataValidade: l.dataValidade ? formatDateInput(l.dataValidade) : '',
    })
    setError(''); setModal('edit')
  }
  function closeModal() {
    setModal(null); setEditing(null); setSaving(false); setError('')
  }
  function closeSaida() {
    setSaidaModal(null); setSaidaQtd(''); setSaidaObs(''); setError('')
  }

  function formatDateInput(val) {
    if (!val) return ''
    try {
      const d = val?.toDate ? val.toDate() : new Date(val)
      return d.toISOString().slice(0, 10)
    } catch { return '' }
  }

  function field(k) {
    return { value: form[k], onChange: e => setForm(f => ({ ...f, [k]: e.target.value })) }
  }
  function editField(k) {
    return { value: editForm[k], onChange: e => setEditForm(f => ({ ...f, [k]: e.target.value })) }
  }

  async function handleSave() {
    if (!form.produtoId)         { setError('Selecione um produto.'); return }
    if (!form.codigoLote.trim()) { setError('Código do lote obrigatório.'); return }
    if (!form.quantidadeInicial || Number(form.quantidadeInicial) <= 0) { setError('Quantidade inicial deve ser maior que zero.'); return }
    setSaving(true); setError('')
    try {
      await addLote({ ...form, quantidadeInicial: Number(form.quantidadeInicial) })
      toast('Lote cadastrado com sucesso!')
      closeModal()
    } catch (e) {
      setError(e.message ?? 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  async function handleEdit() {
    if (!editForm.codigoLote.trim()) { setError('Código do lote obrigatório.'); return }
    setSaving(true); setError('')
    try {
      await updateLote(editing.id, editForm)
      toast('Lote atualizado com sucesso!')
      closeModal()
    } catch {
      setError('Erro ao atualizar lote.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSaida() {
    const qtd = Number(saidaQtd)
    if (!qtd || qtd <= 0) { setError('Quantidade inválida.'); return }
    setSaving(true); setError('')
    try {
      const zerou = await registrarSaida(saidaModal.id, qtd, saidaObs)
      toast(zerou ? 'Saída registrada — lote esgotado e movido para o histórico.' : 'Saída registrada com sucesso!')
      closeSaida()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input className="input-base pl-9" placeholder="Buscar lote ou fornecedor..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-base w-auto" value={prodFilter} onChange={e => setProdFilter(e.target.value)}>
          <option value="">Todos os produtos</option>
          {produtos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
        <select className="input-base w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="ativo">Ativos</option>
          <option value="esgotado">Esgotados</option>
          <option value="todos">Todos</option>
        </select>
        <button onClick={openAdd} className="btn-primary">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Novo lote
        </button>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-gray-700">
              <tr>
                <th className="table-th">Lote</th>
                <th className="table-th">Produto</th>
                <th className="table-th">Fornecedor</th>
                <th className="table-th">Entrada</th>
                <th className="table-th">Validade</th>
                <th className="table-th">Inicial</th>
                <th className="table-th">Atual</th>
                <th className="table-th">Status</th>
                <th className="table-th"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={9} className="table-td text-center text-gray-500 py-8">Carregando...</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={9} className="table-td text-center text-gray-500 py-8">Nenhum lote encontrado.</td></tr>
              )}
              {filtered.map(l => {
                const status  = getLoteStatus(l)
                const badge   = getLoteBadge(status)
                const dias    = daysUntilExpiry(l.dataValidade)
                const prod    = prodMap[l.produtoId]
                const isAtivo = l.status !== 'esgotado' && l.quantidadeAtual > 0
                return (
                  <tr key={l.id} className={`table-row ${!isAtivo ? 'opacity-60' : ''}`}>
                    <td className="table-td font-mono text-sm text-cyan-400">{l.codigoLote}</td>
                    <td className="table-td">
                      <p className="text-gray-200">{prod?.nome ?? '—'}</p>
                      <p className="text-xs text-gray-500">{prod?.categoria}</p>
                    </td>
                    <td className="table-td text-gray-400">{l.fornecedor ?? '—'}</td>
                    <td className="table-td text-gray-400">{formatDate(l.dataEntrada)}</td>
                    <td className="table-td">
                      <span className={dias !== null && dias < 0 ? 'text-red-400' : dias !== null && dias <= 30 ? 'text-yellow-400' : 'text-gray-300'}>
                        {formatDate(l.dataValidade)}
                      </span>
                      {dias !== null && <span className="text-xs text-gray-500 ml-1">({dias < 0 ? `${Math.abs(dias)}d venc.` : `${dias}d`})</span>}
                    </td>
                    <td className="table-td text-gray-400">{l.quantidadeInicial}</td>
                    <td className="table-td font-semibold">
                      <span className={l.quantidadeAtual <= 0 ? 'text-gray-500' : 'text-gray-100'}>{l.quantidadeAtual}</span>
                    </td>
                    <td className="table-td"><Badge color={badge.color}>{badge.label}</Badge></td>
                    <td className="table-td">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(l)}
                          className="p-1.5 text-gray-400 hover:text-cyan-400 hover:bg-gray-700 rounded-lg transition-colors" title="Editar">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        {isAtivo && (
                          <button
                            onClick={() => { setSaidaModal(l); setSaidaQtd(''); setSaidaObs(''); setError('') }}
                            className="text-xs btn-secondary py-1 px-2"
                          >
                            Saída
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Novo lote modal */}
      <Modal open={modal === 'add'} onClose={closeModal} title="Novo Lote" size="lg">
        {error && <div className="mb-4 text-red-300 text-sm bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label-base">Produto *</label>
            <select className="input-base" {...field('produtoId')}>
              <option value="">Selecione um produto...</option>
              {produtos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
          <div>
            <label className="label-base">Código do lote *</label>
            <input className="input-base font-mono" placeholder="LOT-2024-001" {...field('codigoLote')} />
          </div>
          <div>
            <label className="label-base">Fornecedor</label>
            <input className="input-base" placeholder="Distribuidora Alpha" {...field('fornecedor')} />
          </div>
          <div>
            <label className="label-base">Data de entrada</label>
            <input type="date" className="input-base" {...field('dataEntrada')} />
          </div>
          <div>
            <label className="label-base">Data de validade</label>
            <input type="date" className="input-base" {...field('dataValidade')} />
          </div>
          <div className="sm:col-span-2">
            <label className="label-base">Quantidade inicial *</label>
            <input type="number" min="1" className="input-base" placeholder="50" {...field('quantidadeInicial')} />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={closeModal} className="btn-secondary">Cancelar</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? 'Salvando...' : 'Cadastrar lote'}
          </button>
        </div>
      </Modal>

      {/* Editar lote modal */}
      <Modal open={modal === 'edit'} onClose={closeModal} title="Editar Lote" size="md">
        {editing && (
          <>
            <div className="mb-4 bg-gray-700/40 rounded-lg px-4 py-3 text-sm">
              <p className="text-gray-400">Produto: <span className="text-gray-200">{prodMap[editing.produtoId]?.nome}</span></p>
              <p className="text-gray-400 mt-1">Qtd. atual: <span className="text-gray-200 font-semibold">{editing.quantidadeAtual}</span>
                <span className="text-xs text-gray-500 ml-1">(use Saída/Venda para alterar o estoque)</span>
              </p>
            </div>
            {error && <div className="mb-4 text-red-300 text-sm bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg">{error}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label-base">Código do lote *</label>
                <input className="input-base font-mono" {...editField('codigoLote')} />
              </div>
              <div className="sm:col-span-2">
                <label className="label-base">Fornecedor</label>
                <input className="input-base" {...editField('fornecedor')} />
              </div>
              <div>
                <label className="label-base">Data de entrada</label>
                <input type="date" className="input-base" {...editField('dataEntrada')} />
              </div>
              <div>
                <label className="label-base">Data de validade</label>
                <input type="date" className="input-base" {...editField('dataValidade')} />
              </div>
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

      {/* Saída modal */}
      <Modal open={!!saidaModal} onClose={closeSaida} title="Registrar Saída" size="sm">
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
                <input className="input-base" placeholder="Consumo interno, descarte..."
                  value={saidaObs} onChange={e => setSaidaObs(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={closeSaida} className="btn-secondary">Cancelar</button>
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
