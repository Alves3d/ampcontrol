import { useState } from 'react'
import { useCategorias } from '../hooks/useCategorias'
import { useToast } from '../contexts/ToastContext'
import Modal from '../components/UI/Modal'
import Badge from '../components/UI/Badge'

export default function Configuracoes() {
  const toast = useToast()
  const { categorias, loading, addCategoria, removeCategoria, renameCategoria } = useCategorias()

  const [novaCategoria, setNovaCategoria] = useState('')
  const [saving,        setSaving]        = useState(false)
  const [editModal,     setEditModal]     = useState(null) // categoria string
  const [editNome,      setEditNome]      = useState('')
  const [confirmDel,    setConfirmDel]    = useState(null)

  async function handleAdd() {
    const nome = novaCategoria.trim().toLowerCase()
    if (!nome) return
    if (categorias.includes(nome)) { toast('Categoria já existe.', 'error'); return }
    setSaving(true)
    try {
      await addCategoria(nome)
      setNovaCategoria('')
      toast(`Categoria "${nome}" adicionada!`)
    } catch {
      toast('Erro ao adicionar categoria.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleRename() {
    const novo = editNome.trim().toLowerCase()
    if (!novo || novo === editModal) { setEditModal(null); return }
    if (categorias.includes(novo)) { toast('Já existe uma categoria com esse nome.', 'error'); return }
    try {
      await renameCategoria(editModal, novo)
      toast(`Categoria renomeada para "${novo}"!`)
      setEditModal(null)
    } catch {
      toast('Erro ao renomear categoria.', 'error')
    }
  }

  async function handleDelete(cat) {
    try {
      await removeCategoria(cat)
      toast(`Categoria "${cat}" removida.`)
    } catch {
      toast('Erro ao remover categoria.', 'error')
    } finally {
      setConfirmDel(null)
    }
  }

  const catColors = {
    facial: 'cyan', corporal: 'blue', capilar: 'green', outro: 'gray',
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Categorias */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
        <h2 className="text-base font-semibold text-gray-100 mb-1">Categorias de Produtos</h2>
        <p className="text-sm text-gray-400 mb-5">
          As categorias aparecem no cadastro de produtos e nos filtros do estoque.
        </p>

        {/* Adicionar nova */}
        <div className="flex gap-3 mb-5">
          <input
            className="input-base flex-1"
            placeholder="Nova categoria (ex: injetável, dérmico...)"
            value={novaCategoria}
            onChange={e => setNovaCategoria(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
          />
          <button
            onClick={handleAdd}
            disabled={saving || !novaCategoria.trim()}
            className="btn-primary whitespace-nowrap"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Adicionar
          </button>
        </div>

        {/* Lista */}
        {loading ? (
          <p className="text-gray-500 text-sm">Carregando...</p>
        ) : (
          <div className="space-y-2">
            {categorias.map(cat => (
              <div
                key={cat}
                className="flex items-center justify-between py-3 px-4 bg-gray-700/40 rounded-lg border border-gray-700/60"
              >
                <Badge color={catColors[cat] ?? 'blue'} className="text-sm px-3 py-1">
                  {cat}
                </Badge>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => { setEditModal(cat); setEditNome(cat) }}
                    className="p-1.5 text-gray-400 hover:text-cyan-400 hover:bg-gray-600 rounded-lg transition-colors"
                    title="Renomear"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => setConfirmDel(cat)}
                    className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-600 rounded-lg transition-colors"
                    title="Remover"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
            {categorias.length === 0 && (
              <p className="text-gray-500 text-sm text-center py-4">Nenhuma categoria cadastrada.</p>
            )}
          </div>
        )}
      </div>

      {/* Rename modal */}
      <Modal open={!!editModal} onClose={() => setEditModal(null)} title="Renomear categoria" size="sm">
        <div className="space-y-4">
          <div>
            <label className="label-base">Novo nome</label>
            <input
              className="input-base"
              value={editNome}
              onChange={e => setEditNome(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleRename()}
              autoFocus
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setEditModal(null)} className="btn-secondary">Cancelar</button>
          <button onClick={handleRename} className="btn-primary">Salvar</button>
        </div>
      </Modal>

      {/* Confirm delete */}
      <Modal open={!!confirmDel} onClose={() => setConfirmDel(null)} title="Remover categoria" size="sm">
        <p className="text-gray-300 text-sm mb-5">
          Remover a categoria <strong className="text-gray-100">"{confirmDel}"</strong>?
          Produtos já cadastrados com ela não serão afetados.
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setConfirmDel(null)} className="btn-secondary">Cancelar</button>
          <button onClick={() => handleDelete(confirmDel)} className="btn-danger">Remover</button>
        </div>
      </Modal>
    </div>
  )
}
