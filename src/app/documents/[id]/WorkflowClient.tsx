'use client'

import { useMemo, useState } from 'react'

import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'

export default function WorkflowClient(props: { documentId: string }) {
  const [assignees, setAssignees] = useState('approver@example.com')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const emails = useMemo(
    () =>
      assignees
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [assignees],
  )

  async function onStart() {
    setBusy(true)
    setMessage(null)

    try {
      const res = await fetch(`/api/documents/${props.documentId}/workflow/start`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ assigneeEmails: emails }),
      })

      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body?.error ?? `Start failed: ${res.status}`)

      setMessage('Workflow started. Refreshing…')
      window.location.reload()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Start failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="grid gap-1">
        <div className="text-sm font-medium">Запуск согласования (MVP)</div>
        <div className="text-xs text-slate-600">
          Email согласующих через запятую. Создаст задачи и переведёт документ в статус IN_REVIEW.
        </div>
      </div>

      <label className="grid gap-1">
        <span className="text-sm text-slate-700">Согласующие</span>
        <Input
          value={assignees}
          onChange={(e) => setAssignees(e.target.value)}
          placeholder="approver@example.com, legal@example.com"
        />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={busy || emails.length === 0} onClick={onStart}>
          {busy ? 'Запускаем…' : 'Запустить согласование'}
        </Button>
        <div className="text-xs text-slate-500">Достаточно указать 1 email для демо.</div>
      </div>

      {message ? <div className="text-sm text-slate-700">{message}</div> : null}
    </div>
  )
}
