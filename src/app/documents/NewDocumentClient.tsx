'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'

export default function NewDocumentClient() {
  const router = useRouter()

  const [type, setType] = useState('contract')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('owner@example.com')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)

    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          type: type.trim(),
          title: title.trim(),
          description: description.trim() || undefined,
          ownerEmail: ownerEmail.trim(),
        }),
      })

      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body?.error ?? `Create failed: ${res.status}`)

      router.push(`/documents/${body.id}`)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="grid gap-1">
        <div className="text-sm font-medium">Новый документ</div>
        <div className="text-xs text-slate-600">Создаёт запись в БД через API</div>
      </div>

      <label className="grid gap-1">
        <span className="text-sm text-slate-700">Type</span>
        <Input
          value={type}
          onChange={(e) => setType(e.target.value)}
          placeholder="contract"
          required
        />
      </label>

      <label className="grid gap-1">
        <span className="text-sm text-slate-700">Title</span>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Contract #123"
          required
        />
      </label>

      <label className="grid gap-1">
        <span className="text-sm text-slate-700">Owner email</span>
        <Input
          value={ownerEmail}
          onChange={(e) => setOwnerEmail(e.target.value)}
          placeholder="owner@example.com"
          required
        />
      </label>

      <label className="grid gap-1">
        <span className="text-sm text-slate-700">Description</span>
        <Textarea
          className="min-h-28"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional"
        />
      </label>

      <Button disabled={busy} type="submit">
        {busy ? 'Создаём…' : 'Создать'}
      </Button>

      {error ? <div className="text-sm text-red-700">{error}</div> : null}
    </form>
  )
}
