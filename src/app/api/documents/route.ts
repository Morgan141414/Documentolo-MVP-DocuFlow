import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { writeAuditLog } from '@/lib/audit'
import { getActorEmailFromHeaders, resolveActorIdFromEmail } from '@/lib/requestUser'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)

  const type = searchParams.get('type')
  const status = searchParams.get('status')
  const ownerId = searchParams.get('ownerId')

  const take = Math.min(Number(searchParams.get('take') ?? 50) || 50, 200)
  const skip = Number(searchParams.get('skip') ?? 0) || 0

  try {
    const documents = await prisma.document.findMany({
      where: {
        ...(type ? { type } : {}),
        ...(status ? { status: status as any } : {}),
        ...(ownerId ? { ownerId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take,
      skip,
      include: {
        owner: { select: { id: true, email: true, displayName: true } },
        _count: { select: { versions: true, tasks: true } },
      },
    })

    return NextResponse.json({ items: documents, take, skip })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json(
      { error: 'Database unavailable', detail: message, items: [], take, skip },
      { status: 503 },
    )
  }
}

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null)
  if (!payload) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })

  const { type, title, description, ownerEmail } = payload as {
    type?: string
    title?: string
    description?: string
    ownerEmail?: string
  }

  if (!type || !title || !ownerEmail) {
    return NextResponse.json(
      { error: 'type, title, ownerEmail are required' },
      { status: 400 },
    )
  }

  try {
    const owner = await prisma.user.upsert({
      where: { email: ownerEmail.trim().toLowerCase() },
      update: {},
      create: { email: ownerEmail.trim().toLowerCase() },
    })

    const doc = await prisma.document.create({
      data: {
        type,
        title,
        description,
        ownerId: owner.id,
      },
    })

    const actorId = await resolveActorIdFromEmail(getActorEmailFromHeaders(request.headers))
    await writeAuditLog({
      actorId,
      action: 'document.create',
      entityType: 'Document',
      entityId: doc.id,
      data: { type: doc.type, title: doc.title },
    })

    return NextResponse.json(doc, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }
}
