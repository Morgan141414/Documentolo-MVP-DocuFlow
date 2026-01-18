'use client'

import { useEffect, useState } from 'react'

import { useActorEmail } from '@/lib/useActorEmail'

type Decision = 'APPROVE' | 'NEEDS_CHANGES' | 'REJECT'

export default function TaskDecisionClient(props: {
  taskId: string
  defaultEmail?: string
  disabled?: boolean
}) {
  const actor = useActorEmail(props.defaultEmail)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!actor.email && props.defaultEmail) actor.setEmail(props.defaultEmail)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.defaultEmail])

  async function decide(decision: Decision) {
    setBusy(true)
    setMessage(null)

    try {
      if (!actor.email) throw new Error('Задайте email в шапке (Пользователь)')

      const res = await fetch(`/api/tasks/${props.taskId}/decision`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-user-email': actor.email.trim(),
        },
        body: JSON.stringify({ decision, comment: comment.trim() || undefined }),
      })

      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body?.error ?? `Decision failed: ${res.status}`)

      setMessage('Saved. Refreshing…')
      window.location.reload()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Decision failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-2">
      {!actor.email ? (
        <div className="text-xs text-slate-600">
          Укажите email в шапке (Пользователь), чтобы принять решение.
        </div>
      ) : (
        <div className="text-xs text-slate-600">Пользователь: {actor.email}</div>
      )}

      <label className="grid gap-1">
        <span className="text-xs text-slate-600">Comment (optional)</span>
        <input
          className="rounded border px-2 py-1 text-xs"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          disabled={busy || props.disabled}
          placeholder="Reason / notes"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
          disabled={busy || props.disabled || !actor.email}
          onClick={() => decide('APPROVE')}
        >
          Approve
        </button>
        <button
          type="button"
          className="rounded bg-amber-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
          disabled={busy || props.disabled || !actor.email}
          onClick={() => decide('NEEDS_CHANGES')}
        >
          Needs changes
        </button>
        <button
          type="button"
          className="rounded bg-rose-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
          disabled={busy || props.disabled || !actor.email}
          onClick={() => decide('REJECT')}
        >
          Reject
        </button>
      </div>

      {message ? <div className="text-xs text-slate-700">{message}</div> : null}
    </div>
  )
}
