export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return '—'
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('ru-RU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return '—'
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('ru-RU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

export function statusVariant(status: string): BadgeVariant {
  switch (status) {
    case 'APPROVED':
    case 'COMPLETED':
      return 'success'
    case 'IN_REVIEW':
    case 'ACTIVE':
    case 'OPEN':
      return 'info'
    case 'NEEDS_CHANGES':
      return 'warning'
    case 'REJECTED':
    case 'REJECT':
    case 'CANCELED':
      return 'danger'
    default:
      return 'neutral'
  }
}
