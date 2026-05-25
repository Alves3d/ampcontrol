import { useState } from 'react'
import { useProdutos } from '../hooks/useProdutos'
import { useLotes } from '../hooks/useLotes'
import { useCategorias } from '../hooks/useCategorias'
import Modal from '../components/UI/Modal'
import Badge from '../components/UI/Badge'
import { useToast } from '../contexts/ToastContext'
import { formatCurrency } from '../utils/helpers'

const UNIDADES = ['ml', 'unidades', 'frascos', 'ampolas']

const emptyForm = {
  nome: '', descricao: '', fabricante: '', unidade: 'ml',
  precoCusto: '', precoVenda: '', categoria: '', estoqueMinimo: 5,
}

export default function Produtos() {
  const toast = useToast()
  const { produtos, loading, addProduto, updateProduto, deleteProduto } = useProdutos()
  const { lotes }      = useLotes()
  const { categorias } = useCategorias()

  const [search,    setSearch]   = useState('')
  const [catFilter, setCat]      = useState('')
  const [modal,     setModal]    = useState(null)
  const [editing,   setEditing]  = useState(null)
  const [form,      setForm]     = useState({ ...emptyForm, categoria: categorias[0] ?? '' })
  const [saving,    setSaving]   = useState(false)
  const [error,     setError]    = useState('')
  const [confirmDel, setConf]    = useState(null)

  const filtered = produtos.filter(p => {
    const q = search.toLowerCase()
    return (
      (!q || p.nome?.toLowerCase().includes(q) || p.fabricante?.toLowerCase().includes(q)) &&
      (!catFilter || p.categoria === catFilter)
    )
  })

  function openAdd() {
    setForm({ ...emptyForm, categoria: categorias[0] ?? '' })
    setEditing(null); setError(''); setModal('add')
  }
  function openEdit(p) {
    setForm({
      nome:          p.nome ?? '',
      descricao:     p.descricao ?? '',
      fabricante:    p.fabricante ?? '',
      unidade:       p.unidade ?? 'ml',
      precoCusto:    p.precoCusto ?? '',
      precoVenda:    p.precoVenda ?? '',
      categoria:     p.categoria ?? categorias[0] ?? '',
      estoqueMinimo: p.estoqueMinimo ?? 5,
    })
    setEditing(p); setError(''); setModal('edit')
  }
  function closeModal() {
    setModal(null); setEditing(null); setSaving(false); setError('')
  }
  function field(k) {
    return { value: form[k], onChange: e => setForm(f => ({ ...f, [k]: e.target.value })) }
  }

  async function handleSave() {
    if (!form.nome.trim()) { setError('Nome é obrigatório.'); return }
    setSaving(true); setError('')
    try {
      const data = {
        ...form,
        precoCusto:    Number(form.precoCusto) || 0,
        precoVenda:    Number(form.precoVenda) || 0,
        estoqueMinimo: Number(form.estoqueMinimo) || 0,
      }
      if (modal === 'add') {
        await addProduto(data)
        toast('Produto cadastrado com sucesso!')
      } else {
        await updateProduto(editing.id, data)
        toast('Produto atualizado com sucesso!')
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
      await deleteProduto(id)
      toast('Produto removido.')
    } catch {
      toast('Erro ao remover produto.', 'error')
    } finally {
      setConf(null)
    }
  }

  function getEstoque(produtoId) {
    return lotes
      .filter(l => l.produtoId === produtoId && l.status === 'ativo' && l.quantidadeAtual > 0)
      .reduce((s, l) => s + l.quantidadeAtual, 0)
  }

  const catColors = ['cyan', 'blue', 'green', 'yellow', 'red', 'gray']
  const catColor  = (cat) => {
    const idx = categorias.indexOf(cat)
    return catColors[idx % catColors.length] ?? 'gray'
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input className="input-base pl-9" placeholder="Buscar produtos..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-base w-auto" value={catFilter} onChange={e => setCat(e.target.value)}>
          <option value="">Todas categorias</option>
          {categorias.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <button onClick={openAdd} className="btn-primary whitespace-nowrap">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Novo produto
        </button>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-gray-700">
              <tr>
                <th className="table-th">Produto</th>
                <th className="table-th">Categoria</th>
                <th className="table-th">Unidade</th>
                <th className="table-th">Custo</th>
                <th className="table-th">Venda</th>
                <th className="table-th">Em estoque</th>
                <th className="table-th">Estoque mín.</th>
                <th className="table-th"></th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={8} className="table-td text-center text-gray-500 py-8">Carregando...</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={8} className="table-td text-center text-gray-500 py-8">Nenhum produto encontrado.</td></tr>
              )}
              {filtered.map(p => {
                const qtd  = getEstoque(p.id)
                const baixo = qtd <= (p.estoqueMinimo ?? 0)
                return (
                  <tr key={p.id} className="table-row">
                    <td className="table-td">
                      <p className="font-medium text-gray-100">{p.nome}</p>
                      <p className="text-xs text-gray-500">{p.fabricante}</p>
                    </td>
                    <td className="table-td">
                      <Badge color={catColor(p.categoria)}>{p.categoria ?? '—'}</Badge>
                    </td>
                    <td className="table-td text-gray-400">{p.unidade}</td>
                    <td className="table-td">{formatCurrency(p.precoCusto)}</td>
                    <td className="table-td">{formatCurrency(p.precoVenda)}</td>
                    <td className="table-td">
                      <span className={qtd === 0 ? 'text-red-400' : baixo ? 'text-yellow-400' : 'text-green-400'}>
                        {qtd} {p.unidade}
                      </span>
                    </td>
                    <td className="table-td text-gray-400">{p.estoqueMinimo ?? 0} {p.unidade}</td>
                    <td className="table-td">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(p)}
                          className="p-1.5 text-gray-400 hover:text-cyan-400 hover:bg-gray-700 rounded-lg transition-colors" title="Editar">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button onClick={() => setConf(p)}
                          className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded-lg transition-colors" title="Excluir">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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

      {/* Add/Edit Modal */}
      <Modal open={!!modal} onClose={closeModal} title={modal === 'add' ? 'Novo Produto' : 'Editar Produto'} size="lg">
        {error && <div className="mb-4 text-red-300 text-sm bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-lg">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label-base">Nome *</label>
            <input className="input-base" placeholder="Vitamina C 20%" {...field('nome')} />
          </div>
          <div className="sm:col-span-2">
            <label className="label-base">Descrição</label>
            <input className="input-base" placeholder="Ácido ascórbico estabilizado" {...field('descricao')} />
          </div>
          <div>
            <label className="label-base">Fabricante</label>
            <input className="input-base" placeholder="Pharma Labs" {...field('fabricante')} />
          </div>
          <div>
            <label className="label-base">Categoria</label>
            <select className="input-base" {...field('categoria')}>
              {categorias.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label-base">Unidade de medida</label>
            <select className="input-base" {...field('unidade')}>
              {UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div>
            <label className="label-base">Estoque mínimo</label>
            <input type="number" min="0" className="input-base" {...field('estoqueMinimo')} />
          </div>
          <div>
            <label className="label-base">Preço de custo (R$)</label>
            <input type="number" min="0" step="0.01" className="input-base" placeholder="0.00" {...field('precoCusto')} />
          </div>
          <div>
            <label className="label-base">Preço de venda (R$)</label>
            <input type="number" min="0" step="0.01" className="input-base" placeholder="0.00" {...field('precoVenda')} />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={closeModal} className="btn-secondary">Cancelar</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </Modal>

      {/* Confirm delete */}
      <Modal open={!!confirmDel} onClose={() => setConf(null)} title="Excluir produto" size="sm">
        <p className="text-gray-300 text-sm mb-5">
          Tem certeza que deseja excluir <strong className="text-gray-100">{confirmDel?.nome}</strong>?
          Os lotes e histórico permanecem preservados.
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setConf(null)} className="btn-secondary">Cancelar</button>
          <button onClick={() => handleDelete(confirmDel.id)} className="btn-danger">Excluir</button>
        </div>
      </Modal>
    </div>
  )
}
