import { NextResponse } from 'next/server'

import { prisma } from '@/lib/db'
import { writeAuditLog } from '@/lib/audit'
import { getActorEmailFromHeaders, resolveActorIdFromEmail } from '@/lib/requestUser'
import { assertObjectExists } from '@/lib/storage'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: documentId } = await context.params

  const payload = await request.json().catch(() => null)
  if (!payload) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })

  const { storageKey, fileName, contentType, sizeBytes, sha256 } = payload as {
    storageKey?: string
    fileName?: string
    contentType?: string
    sizeBytes?: number
    sha256?: string
  }

  if (!storageKey || !fileName || !contentType || !Number.isFinite(sizeBytes)) {
    return NextResponse.json(
      { error: 'storageKey, fileName, contentType, sizeBytes are required' },
      { status: 400 },
    )
  }

  const size = Number(sizeBytes)

  const actorEmail = getActorEmailFromHeaders(request.headers)
  if (!actorEmail) {
    return NextResponse.json(
      { error: 'Missing actor. Provide x-user-email header.' },
      { status: 401 },
    )
  }

  try {
    const actorId = await resolveActorIdFromEmail(actorEmail)
    if (!actorId) {
      return NextResponse.json(
        { error: 'Missing actor. Provide x-user-email header.' },
        { status: 401 },
      )
    }

    // Ensure doc exists.
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      select: { id: true },
    })
    if (!doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 })

  // Verify object exists in storage (best-effort).
  try {
    await assertObjectExists(storageKey)
  } catch {
    return NextResponse.json(
      { error: 'Uploaded object not found in storage' },
      { status: 400 },
    )
  }

    const latest = await prisma.documentVersion.findFirst({
      where: { documentId },
      orderBy: { version: 'desc' },
      select: { version: true },
    })
    const nextVersion = (latest?.version ?? 0) + 1

    const version = await prisma.documentVersion.create({
      data: {
        documentId,
        version: nextVersion,
        fileName,
        contentType,
        sizeBytes: size,
        storageKey,
        sha256: sha256 ?? null,
        createdById: actorId,
      },
    })

    await writeAuditLog({
      actorId,
      action: 'document.version.create',
      entityType: 'DocumentVersion',
      entityId: version.id,
      data: { documentId, version: version.version, storageKey, fileName },
    })

    return NextResponse.json(version, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: documentId } = await context.params

  try {
    const versions = await prisma.documentVersion.findMany({
      where: { documentId },
      orderBy: { version: 'desc' },
    })

    return NextResponse.json({ items: versions })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json(
      { error: 'Database unavailable', detail: message, items: [] },
      { status: 503 },
    )
  }
}
