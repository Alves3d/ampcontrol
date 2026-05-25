import { useCollection } from './useCollection'

export function useMovimentacoes() {
  const { docs: movimentacoes, loading, error } = useCollection('movimentacoes')
  return { movimentacoes, loading, error }
}
