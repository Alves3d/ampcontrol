import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../contexts/AuthContext'
import { useCollection } from './useCollection'

export function useVendas() {
  const { user } = useAuth()
  const { docs: vendas, loading, error } = useCollection('vendas')

  const venRef  = () => collection(db, 'users', user.uid, 'vendas')
  const movRef  = () => collection(db, 'users', user.uid, 'movimentacoes')
  const loteRef = (id) => doc(db, 'users', user.uid, 'lotes', id)

  // Registra venda e dá baixa atômica no lote
  async function registrarVenda({ produtoId, loteId, quantidade, precoUnitario, cliente, loteAtual }) {
    if (quantidade > loteAtual.quantidadeAtual) throw new Error('Quantidade maior que o disponível no lote')

    const novaQtd   = loteAtual.quantidadeAtual - quantidade
    const ficouZero = novaQtd <= 0

    const batch = writeBatch(db)

    // 1. Atualiza lote — REGRA CRÍTICA: se zerou, marca como esgotado
    batch.update(loteRef(loteId), {
      quantidadeAtual: novaQtd,
      status: ficouZero ? 'esgotado' : 'ativo',
      ...(ficouZero ? { esgotadoAt: serverTimestamp() } : {}),
    })

    // 2. Cria registro de venda
    const newVenRef = doc(venRef())
    batch.set(newVenRef, {
      produtoId,
      loteId,
      quantidade,
      precoUnitario: Number(precoUnitario),
      total: Number(precoUnitario) * quantidade,
      cliente: cliente || '',
      createdAt: serverTimestamp(),
    })

    // 3. Cria movimentação de saída
    const newMovRef = doc(movRef())
    batch.set(newMovRef, {
      produtoId,
      loteId,
      tipo:       'venda',
      quantidade,
      observacao: `Venda${cliente ? ` — ${cliente}` : ''}`,
      createdAt:  serverTimestamp(),
    })

    await batch.commit()
    return ficouZero
  }

  return { vendas, loading, error, registrarVenda }
}
