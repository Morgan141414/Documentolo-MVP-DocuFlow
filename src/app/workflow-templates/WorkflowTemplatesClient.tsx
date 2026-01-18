'use client'

import { useEffect, useMemo, useState } from 'react'

import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import { useActorEmail } from '@/lib/useActorEmail'
import { formatDateTime } from '@/lib/formatDateTime'

type Template = {
  id: string
  name: string
  documentType: string
  createdAt: string
  definition: unknown
}

function parseAssignees(raw: string) {
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
}

export default function WorkflowTemplatesClient() {
  const actor = useActorEmail('owner@example.com')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<Template[]>([])

  const [name, setName] = useState('Согласование договора')
  const [documentType, setDocumentType] = useState('contract')
  const [assignees, setAssignees] = useState('approver@example.com')
  const [definitionJson, setDefinitionJson] = useState('')

  const derivedDefinition = useMemo(() => {
    if (definitionJson.trim()) {
      try {
        return JSON.parse(definitionJson)
      } catch {
        return null
      }
    }

    return {
      steps: [
        {
          name: 'Approval',
          assigneeEmails: parseAssignees(assignees),
        },
      ],
    }
  }, [assignees, definitionJson])

  async function reload() {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/workflow-templates')
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body?.error ?? `Load failed: ${res.status}`)
      setItems(Array.isArray(body?.items) ? body.items : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Load failed')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
  }, [])

  async function onCreate() {
    setError(null)

    if (!actor.email) {
      setError('Задайте email в шапке (Пользователь)')
      return
    }

    if (!name.trim() || !documentType.trim()) {
      setError('name и documentType обязательны')
      return
    }

    if (!derivedDefinition) {
      setError('definition JSON некорректный')
      return
    }

    const res = await fetch('/api/workflow-templates', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-user-email': actor.email,
      },
      body: JSON.stringify({
        name: name.trim(),
        documentType: documentType.trim(),
        definition: derivedDefinition,
      }),
    })

    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(body?.error ?? `Create failed: ${res.status}`)
      return
    }

    setDefinitionJson('')
    await reload()
  }

  return (
    <div className="grid gap-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Шаблоны согласований</div>
            <div className="mt-1 text-sm text-slate-600">
              MVP: один шаг, список email согласующих.
            </div>
          </div>
          <Button variant="secondary" type="button" disabled={loading} onClick={reload}>
            Обновить
          </Button>
        </div>

        {error ? <div className="mt-3 text-sm text-rose-700">{error}</div> : null}

        {loading ? (
          <div className="mt-4 text-sm text-slate-700">Загрузка…</div>
        ) : items.length === 0 ? (
          <div className="mt-4 text-sm text-slate-700">Пока нет шаблонов.</div>
        ) : (
          <div className="mt-4 grid gap-2">
            {items.map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{t.name}</div>
                    <div className="mt-1 text-xs text-slate-600">
                      Тип документа: {t.documentType} • {formatDateTime(t.createdAt)}
                    </div>
                  </div>
                  <div className="text-xs text-slate-500">{t.id}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-sm font-medium">Создать шаблон</div>
        <div className="mt-1 text-sm text-slate-600">
          Можно либо указать emails, либо вставить JSON definition.
        </div>

        <div className="mt-4 grid gap-4">
          <label className="grid gap-1">
            <span className="text-sm text-slate-700">Название</span>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </label>

          <label className="grid gap-1">
            <span className="text-sm text-slate-700">documentType</span>
            <Input value={documentType} onChange={(e) => setDocumentType(e.target.value)} />
          </label>

          <label className="grid gap-1">
            <span className="text-sm text-slate-700">Согласующие (emails через запятую)</span>
            <Input value={assignees} onChange={(e) => setAssignees(e.target.value)} />
          </label>

          <label className="grid gap-1">
            <span className="text-sm text-slate-700">definition JSON (опционально)</span>
            <Textarea
              className="min-h-32"
              value={definitionJson}
              onChange={(e) => setDefinitionJson(e.target.value)}
              placeholder='{"steps":[{"name":"Approval","assigneeEmails":["approver@example.com"]}]}'
            />
            {definitionJson.trim() && !derivedDefinition ? (
              <div className="text-xs text-rose-700">JSON некорректный</div>
            ) : null}
          </label>

          <Button type="button" onClick={onCreate}>
            Создать
          </Button>
        </div>
      </section>
    </div>
  )
}
