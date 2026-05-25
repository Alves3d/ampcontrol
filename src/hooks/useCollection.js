import { useEffect, useState } from 'react'
import { collection, onSnapshot, query } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from '../contexts/AuthContext'

export function useCollection(collectionName, ...queryConstraints) {
  const { user } = useAuth()
  const [docs, setDocs]       = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    if (!user) { setDocs([]); setLoading(false); return }

    const ref = collection(db, 'users', user.uid, collectionName)
    const q   = queryConstraints.length ? query(ref, ...queryConstraints) : ref

    const unsub = onSnapshot(
      q,
      (snap) => {
        setDocs(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      (err) => {
        console.error(`useCollection(${collectionName}):`, err)
        setError(err)
        setLoading(false)
      },
    )
    return unsub
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, collectionName])

  return { docs, loading, error }
}
