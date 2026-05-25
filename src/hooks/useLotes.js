import {
  collection, addDoc, updateDoc, doc, serverTimestamp,
  writeBatch, Timestamp,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../contexts/AuthContext'
import { useCollection } from './useCollection'

export function useLotes() {
  const { user } = useAuth()
  const { docs: lotes, loading, error } = useCollection('lotes')

  const loteDoc  = (id) => doc(db, 'users', user.uid, 'lotes', id)
  const movRef   = ()   => collection(db, 'users', user.uid, 'movimentacoes')
  const loteRef  = ()   => collection(db, 'users', user.uid, 'lotes')

  async function addLote(data) {
    const batch = writeBatch(db)
    const newLoteRef = doc(loteRef())
    batch.set(newLoteRef, {
      ...data,
      quantidadeAtual: data.quantidadeInicial,
      status: 'ativo',
      createdAt: serverTimestamp(),
    })
    const newMovRef = doc(movRef())
    batch.set(newMovRef, {
      produtoId:   data.produtoId,
      loteId:      newLoteRef.id,
      tipo:        'entrada',
      quantidade:  data.quantidadeInicial,
      observacao:  `Entrada do lote ${data.codigoLote}`,
      createdAt:   serverTimestamp(),
    })
    await batch.commit()
    return newLoteRef.id
  }

  // REGRA CRÍTICA: ao zerar, status = 'esgotado' — o bug do Jarbas não acontece aqui
  async function registrarSaida(loteId, quantidade, observacao = '') {
    const lote = lotes.find(l => l.id === loteId)
    if (!lote) throw new Error('Lote não encontrado')
    if (quantidade > lote.quantidadeAtual) throw new Error('Quantidade maior que o disponível')

    const novaQtd    = lote.quantidadeAtual - quantidade
    const ficouZero  = novaQtd <= 0

    const batch = writeBatch(db)

    batch.update(loteDoc(loteId), {
      quantidadeAtual: novaQtd,
      status: ficouZero ? 'esgotado' : 'ativo',
      ...(ficouZero ? { esgotadoAt: serverTimestamp() } : {}),
    })

    const newMovRef = doc(movRef())
    batch.set(newMovRef, {
      produtoId:  lote.produtoId,
      loteId,
      tipo:       'saida',
      quantidade,
      observacao,
      createdAt:  serverTimestamp(),
    })

    await batch.commit()
    return ficouZero
  }

  async function updateLote(id, data) {
    return updateDoc(loteDoc(id), { ...data, updatedAt: serverTimestamp() })
  }

  return { lotes, loading, error, addLote, registrarSaida, updateLote }
}
