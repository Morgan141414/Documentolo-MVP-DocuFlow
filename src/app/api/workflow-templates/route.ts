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

export async function GET() {
  try {
    const templates = await prisma.workflowTemplate.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    })

    return NextResponse.json({ items: templates })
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

  const { name, documentType, definition } = payload as {
    name?: string
    documentType?: string
    definition?: TemplateDefinition
  }

  if (!name || !documentType || !definition?.steps?.length) {
    return NextResponse.json(
      { error: 'name, documentType, definition.steps are required' },
      { status: 400 },
    )
  }

  if (definition.steps.some((s) => !Array.isArray(s.assigneeEmails) || s.assigneeEmails.length === 0)) {
    return NextResponse.json(
      { error: 'Each step must have assigneeEmails[]' },
      { status: 400 },
    )
  }

  try {
    const created = await prisma.workflowTemplate.create({
      data: {
        name,
        documentType,
        definition: definition as any,
      },
    })

    const actorId = await resolveActorIdFromEmail(getActorEmailFromHeaders(request.headers))
    await writeAuditLog({
      actorId,
      action: 'workflowTemplate.create',
      entityType: 'WorkflowTemplate',
      entityId: created.id,
      data: { name: created.name, documentType: created.documentType },
    })

    return NextResponse.json(created, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }
}
