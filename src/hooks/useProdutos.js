import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../contexts/AuthContext'
import { useCollection } from './useCollection'

export function useProdutos() {
  const { user } = useAuth()
  const { docs: produtos, loading, error } = useCollection('produtos')

  const ref = () => collection(db, 'users', user.uid, 'produtos')

  async function addProduto(data) {
    return addDoc(ref(), { ...data, createdAt: serverTimestamp() })
  }

  async function updateProduto(id, data) {
    return updateDoc(doc(db, 'users', user.uid, 'produtos', id), { ...data, updatedAt: serverTimestamp() })
  }

  async function deleteProduto(id) {
    return deleteDoc(doc(db, 'users', user.uid, 'produtos', id))
  }

  return { produtos, loading, error, addProduto, updateProduto, deleteProduto }
}
