import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { writeAuditLog } from '@/lib/audit'
import { getActorEmailFromHeaders, resolveActorIdFromEmail } from '@/lib/requestUser'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params

  let doc = null as any
  try {
    doc = await prisma.document.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, email: true, displayName: true } },
        versions: { orderBy: { version: 'desc' } },
        tasks: { orderBy: { createdAt: 'desc' } },
        workflows: { orderBy: { startedAt: 'desc' } },
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }

  if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(doc)
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params

  const payload = await request.json().catch(() => null)
  if (!payload) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })

  const { title, description, status } = payload as {
    title?: string
    description?: string
    status?: string
  }

  try {
    const updated = await prisma.document.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(status !== undefined ? { status: status as any } : {}),
      },
    })

    const actorId = await resolveActorIdFromEmail(getActorEmailFromHeaders(request.headers))
    await writeAuditLog({
      actorId,
      action: 'document.update',
      entityType: 'Document',
      entityId: updated.id,
      data: payload,
    })

    return NextResponse.json(updated)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params

  try {
    await prisma.document.delete({ where: { id } })

    const actorId = await resolveActorIdFromEmail(getActorEmailFromHeaders(request.headers))
    await writeAuditLog({
      actorId,
      action: 'document.delete',
      entityType: 'Document',
      entityId: id,
    })

    return new NextResponse(null, { status: 204 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }
}
