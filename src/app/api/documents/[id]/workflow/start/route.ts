import { NextResponse } from 'next/server'

import { prisma } from '@/lib/db'
import { writeAuditLog } from '@/lib/audit'
import { getActorEmailFromHeaders, resolveActorIdFromEmail } from '@/lib/requestUser'

type TemplateDefinition = {
  steps: Array<{
    name?: string
    assigneeEmails: string[]
    dueDays?: number
  }>
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: documentId } = await context.params

  const payload = await request.json().catch(() => ({}))
  const { templateId, assigneeEmails } = payload as {
    templateId?: string
    assigneeEmails?: string[]
  }

  try {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      select: { id: true, type: true, status: true },
    })

    if (!doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 })

    const active = await prisma.workflowInstance.findFirst({
      where: { documentId, status: 'ACTIVE' },
      select: { id: true },
    })
    if (active) return NextResponse.json({ error: 'Workflow already active' }, { status: 409 })

    let chosenTemplate = null as null | {
      id: string
      definition: TemplateDefinition
    }

    if (templateId) {
      const t = await prisma.workflowTemplate.findUnique({
        where: { id: templateId },
        select: { id: true, definition: true },
      })
      if (!t) return NextResponse.json({ error: 'Template not found' }, { status: 404 })
      chosenTemplate = { id: t.id, definition: t.definition as any }
    } else {
      // Try auto-pick by document type.
      const t = await prisma.workflowTemplate.findFirst({
        where: { documentType: doc.type },
        orderBy: { createdAt: 'desc' },
        select: { id: true, definition: true },
      })
      if (t) chosenTemplate = { id: t.id, definition: t.definition as any }
    }

    // MVP fallback: allow passing assignee emails directly.
    const stepAssignees = (chosenTemplate?.definition?.steps?.[0]?.assigneeEmails ?? assigneeEmails ?? [])
      .map(normalizeEmail)
      .filter(Boolean)

    if (stepAssignees.length === 0) {
      return NextResponse.json(
        { error: 'No assignees. Provide templateId or assigneeEmails[]' },
        { status: 400 },
      )
    }

    const actorId = await resolveActorIdFromEmail(getActorEmailFromHeaders(request.headers))

    const result = await prisma.$transaction(async (tx) => {
    const workflow = await tx.workflowInstance.create({
      data: {
        documentId,
        templateId: chosenTemplate?.id ?? null,
        status: 'ACTIVE',
        currentStep: 0,
      },
    })

    // Ensure users exist and create tasks.
    const users = await Promise.all(
      stepAssignees.map((email) =>
        tx.user.upsert({
          where: { email },
          update: {},
          create: { email },
          select: { id: true, email: true },
        }),
      ),
    )

    const now = new Date()
    const tasks = await Promise.all(
      users.map((u) =>
        tx.task.create({
          data: {
            documentId,
            workflowId: workflow.id,
            assigneeId: u.id,
            status: 'OPEN',
            createdAt: now,
            dueAt: null,
          },
        }),
      ),
    )

    const updatedDoc = await tx.document.update({
      where: { id: documentId },
      data: { status: 'IN_REVIEW' },
    })

    return { workflow, tasks, updatedDoc }
  })

    await writeAuditLog({
      actorId,
      action: 'workflow.start',
      entityType: 'WorkflowInstance',
      entityId: result.workflow.id,
      data: { documentId, templateId: chosenTemplate?.id ?? null, assignees: stepAssignees },
    })

    return NextResponse.json(
      { workflow: result.workflow, taskCount: result.tasks.length, document: result.updatedDoc },
      { status: 201 },
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }
}
