import { useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../contexts/AuthContext'

const DEFAULTS = ['facial', 'corporal', 'capilar', 'outro']

export function useCategorias() {
  const { user } = useAuth()
  const [categorias, setCategorias] = useState(DEFAULTS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    const ref = doc(db, 'users', user.uid, 'configuracoes', 'categorias')
    const unsub = onSnapshot(ref, (snap) => {
      setCategorias(snap.exists() ? (snap.data().lista ?? DEFAULTS) : DEFAULTS)
      setLoading(false)
    })
    return unsub
  }, [user])

  async function saveCategories(lista) {
    const ref = doc(db, 'users', user.uid, 'configuracoes', 'categorias')
    await setDoc(ref, { lista, updatedAt: serverTimestamp() })
  }

  async function addCategoria(nome) {
    const trimmed = nome.trim().toLowerCase()
    if (!trimmed || categorias.includes(trimmed)) return
    await saveCategories([...categorias, trimmed])
  }

  async function removeCategoria(nome) {
    await saveCategories(categorias.filter(c => c !== nome))
  }

  async function renameCategoria(antigo, novo) {
    const trimmed = novo.trim().toLowerCase()
    if (!trimmed) return
    await saveCategories(categorias.map(c => (c === antigo ? trimmed : c)))
  }

  return { categorias, loading, addCategoria, removeCategoria, renameCategoria }
}
