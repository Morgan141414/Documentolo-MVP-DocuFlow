import Link from 'next/link'

import WorkflowClient from './WorkflowClient'
import TaskDecisionClient from './TaskDecisionClient'
import UploadVersionClient from './UploadVersionClient'
import { prisma } from '@/lib/db'
import StatusBadge from '@/components/StatusBadge'
import { formatDateTime } from '@/lib/format'

async function getDocumentOrNull(id: string) {
  try {
    return await prisma.document.findUnique({
      where: { id },
      include: {
        owner: { select: { email: true, displayName: true } },
        versions: { orderBy: { version: 'desc' } },
        workflows: {
          orderBy: { startedAt: 'desc' },
          include: { template: { select: { id: true, name: true } } },
          take: 5,
        },
        tasks: {
          orderBy: { createdAt: 'desc' },
          include: { assignee: { select: { email: true, displayName: true } } },
          take: 50,
        },
      },
    })
  } catch {
    return null
  }
}

export default async function DocumentPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params
  const doc = await getDocumentOrNull(id)

  const audits = doc
    ? await prisma.auditLog.findMany({
        where: {
          OR: [
            { entityType: 'Document', entityId: doc.id },
            ...doc.workflows.map((w) => ({ entityType: 'WorkflowInstance', entityId: w.id })),
            ...doc.tasks.map((t) => ({ entityType: 'Task', entityId: t.id })),
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 30,
      })
    : []

  return (
    <main className="space-y-8">
      <header className="space-y-2">
        <div className="text-sm text-slate-600">
          <Link className="underline" href="/documents">
            Документы
          </Link>
          <span> / </span>
          <span className="text-slate-500">Карточка</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{doc?.title ?? 'Документ'}</h1>
      </header>

      {!doc ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700 shadow-sm">
          <div className="font-medium">Document not available</div>
          <div className="mt-1">
            If this is your first run, you likely need Postgres running and migrations applied
            (`docker compose up -d` and `npm run db:migrate`).
          </div>
          <div className="mt-2">Document id: {id}</div>
        </div>
      ) : (
        <>
          <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="grid gap-1">
              <div className="text-sm text-slate-600">{doc.type}</div>
              <div className="text-xl font-semibold">{doc.title}</div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
                <span>Статус:</span>
                <StatusBadge kind="document" value={doc.status} />
              </div>
            </div>
            <div className="text-sm text-slate-700">
              Владелец: {doc.owner.displayName ?? doc.owner.email}
            </div>
            {doc.description ? (
              <div className="text-sm text-slate-700">{doc.description}</div>
            ) : null}
          </section>

          <WorkflowClient documentId={doc.id} />

          <section className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-sm font-medium">Согласование</div>
            {doc.workflows.length === 0 ? (
              <div className="text-sm text-slate-700">Пока не запускалось.</div>
            ) : (
              (() => {
                const active = doc.workflows.find((w) => w.status === 'ACTIVE')
                const last = doc.workflows[0]
                const current = active ?? last

                return (
                  <div className="grid gap-1 text-sm text-slate-700">
                    <div>
                      Статус workflow: <StatusBadge kind="workflow" value={current.status} />
                    </div>
                    <div className="text-xs text-slate-600">
                      Template: {current.template?.name ?? '—'}
                    </div>
                    <div className="text-xs text-slate-600">
                      Started: {formatDateTime(current.startedAt)}
                      {current.finishedAt ? ` • Finished: ${formatDateTime(current.finishedAt)}` : ''}
                    </div>
                  </div>
                )
              })()
            )}
          </section>

          <UploadVersionClient documentId={doc.id} />

          <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-sm font-medium">Версии</div>
            {doc.versions.length === 0 ? (
              <div className="text-sm text-slate-700">No versions yet.</div>
            ) : (
              <div className="grid gap-2">
                {doc.versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">
                        v{v.version} — {v.fileName}
                      </div>
                      <div className="text-xs text-slate-600">
                        {v.contentType} • {(v.sizeBytes / 1024).toFixed(1)} KB • {formatDateTime(v.createdAt)}
                      </div>
                    </div>

                    <a
                      className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-900/90"
                      href={`/api/documents/${doc.id}/versions/${v.id}/download?redirect=1`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Download
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-sm font-medium">Задачи (последние 50)</div>
            {doc.tasks.length === 0 ? (
              <div className="text-sm text-slate-700">No tasks yet.</div>
            ) : (
              <div className="grid gap-2">
                {doc.tasks.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <StatusBadge kind="task" value={t.status} />
                        {t.decision ? <StatusBadge kind="decision" value={t.decision} /> : null}
                      </div>
                      {t.completedAt ? (
                        <div className="text-xs text-slate-500">{formatDateTime(t.completedAt)}</div>
                      ) : null}
                    </div>
                    <div className="text-xs text-slate-600">
                      Исполнитель: {t.assignee.displayName ?? t.assignee.email}
                      {t.dueAt ? ` • Due: ${formatDateTime(t.dueAt)}` : ''}
                    </div>
                    {t.comment ? <div className="mt-2 text-sm">{t.comment}</div> : null}

                    {t.status === 'OPEN' ? (
                      <div className="mt-3">
                        <TaskDecisionClient
                          taskId={t.id}
                          defaultEmail={t.assignee?.email ?? undefined}
                        />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-sm font-medium">Аудит (последние 30)</div>
            {audits.length === 0 ? (
              <div className="text-sm text-slate-700">Пока пусто.</div>
            ) : (
              <div className="grid gap-2">
                {audits.map((a) => (
                  <div key={a.id} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm font-medium">{a.action}</div>
                      <div className="text-xs text-slate-500">{formatDateTime(a.createdAt)}</div>
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {a.entityType} • {a.entityId}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  )
}
