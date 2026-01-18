import { NextResponse } from 'next/server'

import { prisma } from '@/lib/db'
import { writeAuditLog } from '@/lib/audit'
import { getActorEmailFromHeaders, resolveActorIdFromEmail } from '@/lib/requestUser'

type Decision = 'APPROVE' | 'NEEDS_CHANGES' | 'REJECT'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: taskId } = await context.params

  const payload = await request.json().catch(() => null)
  if (!payload) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })

  const { decision, comment } = payload as { decision?: Decision; comment?: string }
  if (!decision) return NextResponse.json({ error: 'decision is required' }, { status: 400 })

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

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { assignee: { select: { id: true, email: true } } },
    })

    if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    if (task.status !== 'OPEN') {
      return NextResponse.json({ error: 'Task is not open' }, { status: 409 })
    }

    // MVP rule: only assignee can decide.
    if (task.assigneeId !== actorId) {
      return NextResponse.json({ error: 'Only assignee can decide' }, { status: 403 })
    }

  const now = new Date()

    const updated = await prisma.$transaction(async (tx) => {
    const updatedTask = await tx.task.update({
      where: { id: taskId },
      data: {
        status: 'COMPLETED',
        decision,
        comment: comment ?? null,
        completedAt: now,
      },
    })

    const workflowId = updatedTask.workflowId
    if (!workflowId) {
      // Task not attached to a workflow: just return.
      return { updatedTask, workflow: null as any, document: null as any }
    }

    if (decision === 'NEEDS_CHANGES' || decision === 'REJECT') {
      // Cancel remaining open tasks in this workflow.
      await tx.task.updateMany({
        where: { workflowId, status: 'OPEN' },
        data: { status: 'CANCELED' },
      })

      const workflow = await tx.workflowInstance.update({
        where: { id: workflowId },
        data: { status: 'CANCELED', finishedAt: now },
      })

      const document = await tx.document.update({
        where: { id: updatedTask.documentId },
        data: { status: decision === 'NEEDS_CHANGES' ? 'NEEDS_CHANGES' : 'REJECTED' },
      })

      return { updatedTask, workflow, document }
    }

    // APPROVE: if all tasks in this workflow are completed with APPROVE, close workflow and approve document.
    const remaining = await tx.task.count({
      where: { workflowId, status: 'OPEN' },
    })

    if (remaining === 0) {
      const notApproved = await tx.task.count({
        where: {
          workflowId,
          status: 'COMPLETED',
          decision: { not: 'APPROVE' },
        },
      })

      if (notApproved === 0) {
        const workflow = await tx.workflowInstance.update({
          where: { id: workflowId },
          data: { status: 'COMPLETED', finishedAt: now },
        })

        const document = await tx.document.update({
          where: { id: updatedTask.documentId },
          data: { status: 'APPROVED' },
        })

        return { updatedTask, workflow, document }
      }
    }

    return { updatedTask, workflow: null as any, document: null as any }
  })

    await writeAuditLog({
      actorId,
      action: 'task.decision',
      entityType: 'Task',
      entityId: updated.updatedTask.id,
      data: { decision, comment: comment ?? null },
    })

    return NextResponse.json(updated)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }
}
