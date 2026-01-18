import Badge from '@/components/ui/Badge'

type Props = {
  value: string | null | undefined
  kind?: 'document' | 'workflow' | 'task' | 'decision'
}

function pickVariant(value: string, kind?: Props['kind']) {
  const v = value.toUpperCase()

  if (kind === 'document') {
    if (v === 'APPROVED') return 'success'
    if (v === 'IN_REVIEW') return 'info'
    if (v === 'NEEDS_CHANGES') return 'warning'
    if (v === 'REJECTED') return 'danger'
    if (v === 'DRAFT') return 'neutral'
    return 'neutral'
  }

  if (kind === 'workflow') {
    if (v === 'ACTIVE') return 'info'
    if (v === 'COMPLETED') return 'success'
    if (v === 'CANCELED') return 'danger'
    return 'neutral'
  }

  if (kind === 'task') {
    if (v === 'OPEN') return 'info'
    if (v === 'COMPLETED') return 'success'
    if (v === 'CANCELED') return 'danger'
    return 'neutral'
  }

  if (kind === 'decision') {
    if (v === 'APPROVE') return 'success'
    if (v === 'NEEDS_CHANGES') return 'warning'
    if (v === 'REJECT') return 'danger'
    return 'neutral'
  }

  if (v === 'APPROVED' || v === 'COMPLETED' || v === 'APPROVE') return 'success'
  if (v === 'IN_REVIEW' || v === 'ACTIVE' || v === 'OPEN') return 'info'
  if (v === 'NEEDS_CHANGES') return 'warning'
  if (v === 'REJECTED' || v === 'REJECT' || v === 'CANCELED') return 'danger'
  return 'neutral'
}

export default function StatusBadge({ value, kind }: Props) {
  const text = value ?? '—'
  return <Badge variant={pickVariant(text, kind) as any}>{text}</Badge>
}
