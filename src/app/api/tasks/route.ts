import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { writeAuditLog } from '@/lib/audit'
import { getActorEmailFromHeaders, resolveActorIdFromEmail } from '@/lib/requestUser'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const assigneeEmail = searchParams.get('assigneeEmail')

  try {
    const tasks = await prisma.task.findMany({
      where: assigneeEmail
        ? {
            assignee: { email: assigneeEmail.trim().toLowerCase() },
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        assignee: { select: { id: true, email: true, displayName: true } },
        document: { select: { id: true, title: true, status: true, type: true } },
      },
      take: 200,
    })

    return NextResponse.json({ items: tasks })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json(
      { error: 'Database unavailable', detail: message, items: [] },
      { status: 503 },
    )
  }
}

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null)
  if (!payload) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })

  const { documentId, assigneeEmail, dueAt } = payload as {
    documentId?: string
    assigneeEmail?: string
    dueAt?: string
  }

  if (!documentId || !assigneeEmail) {
    return NextResponse.json(
      { error: 'documentId and assigneeEmail are required' },
      { status: 400 },
    )
  }

  try {
    const assignee = await prisma.user.upsert({
      where: { email: assigneeEmail.trim().toLowerCase() },
      update: {},
      create: { email: assigneeEmail.trim().toLowerCase() },
    })

    const task = await prisma.task.create({
      data: {
        documentId,
        assigneeId: assignee.id,
        dueAt: dueAt ? new Date(dueAt) : null,
      },
    })

    const actorId = await resolveActorIdFromEmail(getActorEmailFromHeaders(request.headers))
    await writeAuditLog({
      actorId,
      action: 'task.create',
      entityType: 'Task',
      entityId: task.id,
      data: { documentId, assigneeEmail: assignee.email, dueAt: task.dueAt?.toISOString() },
    })

    return NextResponse.json(task, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }
}
