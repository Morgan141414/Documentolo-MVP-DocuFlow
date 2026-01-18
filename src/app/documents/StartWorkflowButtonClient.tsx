'use client'

import { useState } from 'react'

import Button from '@/components/ui/Button'

function parseEmails(raw: string) {
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
}

export default function StartWorkflowButtonClient(props: { documentId: string }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function onStart() {
    setMessage(null)

    const raw = window.prompt(
      'Emails согласующих (через запятую):',
      'approver@example.com',
    )
    if (!raw) return

    const emails = parseEmails(raw)
    if (emails.length === 0) {
      setMessage('Не указаны email адреса')
      return
    }

    setBusy(true)
    try {
      const res = await fetch(`/api/documents/${props.documentId}/workflow/start`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ assigneeEmails: emails }),
      })

      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body?.error ?? `Start failed: ${res.status}`)

      setMessage('Запущено')
      window.location.reload()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Ошибка запуска')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="secondary" size="sm" type="button" disabled={busy} onClick={onStart}>
        {busy ? 'Запуск…' : 'Запустить'}
      </Button>
      {message ? <div className="text-[11px] text-slate-600">{message}</div> : null}
    </div>
  )
}
