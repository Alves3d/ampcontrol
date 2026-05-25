import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../contexts/AuthContext'
import { useCollection } from './useCollection'

export function useClientes() {
  const { user } = useAuth()
  const { docs: clientes, loading, error } = useCollection('clientes')

  const ref = () => collection(db, 'users', user.uid, 'clientes')

  async function addCliente(data) {
    return addDoc(ref(), { ...data, createdAt: serverTimestamp() })
  }

  async function updateCliente(id, data) {
    return updateDoc(doc(db, 'users', user.uid, 'clientes', id), {
      ...data,
      updatedAt: serverTimestamp(),
    })
  }

  async function deleteCliente(id) {
    return deleteDoc(doc(db, 'users', user.uid, 'clientes', id))
  }

  return { clientes, loading, error, addCliente, updateCliente, deleteCliente }
}
