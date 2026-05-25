import { format, differenceInDays, parseISO, isValid } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export function formatDate(date) {
  if (!date) return '—'
  try {
    const d = date?.toDate ? date.toDate() : (typeof date === 'string' ? parseISO(date) : new Date(date))
    if (!isValid(d)) return '—'
    return format(d, 'dd/MM/yyyy', { locale: ptBR })
  } catch {
    return '—'
  }
}

export function formatDateTime(date) {
  if (!date) return '—'
  try {
    const d = date?.toDate ? date.toDate() : (typeof date === 'string' ? parseISO(date) : new Date(date))
    if (!isValid(d)) return '—'
    return format(d, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
  } catch {
    return '—'
  }
}

export function formatCurrency(value) {
  if (value == null || isNaN(value)) return 'R$ 0,00'
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export function daysUntilExpiry(date) {
  if (!date) return null
  try {
    const d = date?.toDate ? date.toDate() : (typeof date === 'string' ? parseISO(date) : new Date(date))
    return differenceInDays(d, new Date())
  } catch {
    return null
  }
}

export function getLoteStatus(lote) {
  if (!lote) return 'esgotado'
  if (lote.quantidadeAtual <= 0) return 'esgotado'
  const days = daysUntilExpiry(lote.dataValidade)
  if (days !== null && days < 0) return 'vencido'
  if (days !== null && days <= 30) return 'proximo_vencimento'
  return 'ativo'
}

export function getLoteBadge(status) {
  switch (status) {
    case 'ativo':               return { label: 'Ativo',             color: 'green' }
    case 'proximo_vencimento':  return { label: 'Próx. Vencimento',  color: 'yellow' }
    case 'vencido':             return { label: 'Vencido',           color: 'red' }
    case 'esgotado':            return { label: 'Esgotado',          color: 'gray' }
    default:                    return { label: status,              color: 'gray' }
  }
}

export function toDateString(firestoreTimestampOrString) {
  if (!firestoreTimestampOrString) return ''
  try {
    const d = firestoreTimestampOrString?.toDate
      ? firestoreTimestampOrString.toDate()
      : new Date(firestoreTimestampOrString)
    return format(d, 'yyyy-MM-dd')
  } catch {
    return ''
  }
}
