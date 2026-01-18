import { NextResponse } from 'next/server'

import { prisma } from '@/lib/db'
import { writeAuditLog } from '@/lib/audit'
import { getActorEmailFromHeaders, resolveActorIdFromEmail } from '@/lib/requestUser'
import { createUploadIntent } from '@/lib/storage'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: documentId } = await context.params

  const payload = await request.json().catch(() => null)
  if (!payload) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })

  const { fileName, contentType, sizeBytes } = payload as {
    fileName?: string
    contentType?: string
    sizeBytes?: number
  }

  if (!fileName || !contentType || !Number.isFinite(sizeBytes)) {
    return NextResponse.json(
      { error: 'fileName, contentType, sizeBytes are required' },
      { status: 400 },
    )
  }

  const size = Number(sizeBytes)

  // Basic guardrails for MVP.
  if (size <= 0 || size > 100 * 1024 * 1024) {
    return NextResponse.json(
      { error: 'sizeBytes must be between 1B and 100MB' },
      { status: 400 },
    )
  }

  try {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      select: { id: true },
    })

    if (!doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 })

    const latest = await prisma.documentVersion.findFirst({
      where: { documentId },
      orderBy: { version: 'desc' },
      select: { version: true },
    })

    const nextVersion = (latest?.version ?? 0) + 1

    const { storageKey, putUrl, requiredHeaders } = await createUploadIntent({
      documentId,
      version: nextVersion,
      fileName,
      contentType,
      sizeBytes: size,
    })

    const actorId = await resolveActorIdFromEmail(getActorEmailFromHeaders(request.headers))
    await writeAuditLog({
      actorId,
      action: 'document.upload_intent.create',
      entityType: 'Document',
      entityId: documentId,
      data: { fileName, contentType, sizeBytes, storageKey, version: nextVersion },
    })

    return NextResponse.json({
      documentId,
      version: nextVersion,
      storageKey,
      putUrl,
      requiredHeaders,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }
}
