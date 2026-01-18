'use client'

import { useMemo, useState } from 'react'

import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { useActorEmail } from '@/lib/useActorEmail'

type UploadIntentResponse = {
  documentId: string
  version: number
  storageKey: string
  putUrl: string
  requiredHeaders: Record<string, string>
}

export default function UploadVersionClient(props: { documentId: string }) {
  const actor = useActorEmail('uploader@example.com')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const canUpload = useMemo(() => Boolean(file && actor.email.trim()), [file, actor.email])

  async function onUpload() {
    if (!file) return

    setBusy(true)
    setMessage(null)

    try {
      const intentRes = await fetch(`/api/documents/${props.documentId}/upload-intent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
        }),
      })

      if (!intentRes.ok) {
        const body = await intentRes.json().catch(() => ({}))
        throw new Error(body?.error ?? `Upload intent failed: ${intentRes.status}`)
      }

      const intent = (await intentRes.json()) as UploadIntentResponse

      const putRes = await fetch(intent.putUrl, {
        method: 'PUT',
        headers: {
          'content-type': intent.requiredHeaders['content-type'] ?? (file.type || 'application/octet-stream'),
        },
        body: file,
      })

      if (!putRes.ok) {
        throw new Error(`PUT to storage failed: ${putRes.status}`)
      }

      const confirmRes = await fetch(`/api/documents/${props.documentId}/versions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-user-email': actor.email.trim(),
        },
        body: JSON.stringify({
          storageKey: intent.storageKey,
          fileName: file.name,
          contentType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
        }),
      })

      if (!confirmRes.ok) {
        const body = await confirmRes.json().catch(() => ({}))
        throw new Error(body?.error ?? `Confirm failed: ${confirmRes.status}`)
      }

      setMessage('Uploaded and version created. Refreshing…')
      // Simple approach for MVP.
      window.location.reload()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="grid gap-1">
        <div className="text-sm font-medium">Загрузить новую версию</div>
        <div className="text-xs text-slate-600">Загрузка через presigned URL (S3/MinIO) + подтверждение версии</div>
      </div>

      <label className="grid gap-1">
        <span className="text-sm text-slate-700">Пользователь (x-user-email)</span>
        <Input
          value={actor.email}
          onChange={(e) => actor.setEmail(e.target.value)}
          placeholder="uploader@example.com"
        />
      </label>

      <label className="grid gap-1">
        <span className="text-sm text-slate-700">File</span>
        <input
          className="text-sm"
          type="file"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>

      <Button disabled={!canUpload || busy} onClick={onUpload} type="button">
        {busy ? 'Загружаем…' : 'Загрузить'}
      </Button>

      {message ? <div className="text-sm text-slate-700">{message}</div> : null}
    </div>
  )
}
