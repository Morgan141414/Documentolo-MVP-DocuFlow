import Link from 'next/link'

import StatusBadge from '@/components/StatusBadge'
import { prisma } from '@/lib/db'
import { formatDateTime } from '@/lib/format'
import TaskDecisionClient from '../documents/[id]/TaskDecisionClient'

type SearchParams = Record<string, string | string[] | undefined>

function readString(sp: SearchParams, key: string) {
  const v = sp[key]
  return Array.isArray(v) ? v[0] : v
}

export default async function TasksPage(props: {
  searchParams?: SearchParams | Promise<SearchParams>
}) {
  const sp = (await props.searchParams) ?? {}
  const assignee = readString(sp, 'assignee')?.trim().toLowerCase()
  const status = readString(sp, 'status')?.trim().toLowerCase() ?? 'open'

  const where = assignee
    ? {
        assignee: { email: assignee },
        ...(status === 'all' ? {} : { status: 'OPEN' as const }),
      }
    : undefined

  let tasks: Array<{
    id: string
    status: string
    decision: string | null
    comment: string | null
    dueAt: Date | null
    createdAt: Date
    assignee: { email: string; displayName: string | null }
    document: { id: string; title: string; status: string; type: string }
  }> = []
  let loadError: string | null = null

  if (assignee) {
    try {
      tasks = await prisma.task.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: {
          assignee: { select: { email: true, displayName: true } },
          document: { select: { id: true, title: true, status: true, type: true } },
        },
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Database unavailable'
      loadError = `Cannot load tasks: ${message}`
    }
  }

  return (
    <main className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm text-slate-600">
            <Link className="underline" href="/">
              Home
            </Link>
            <span> / Tasks</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Мои задачи</h1>
          <p className="text-sm text-slate-600">Фильтрация по email назначенного</p>
        </div>

        <Link
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-900 hover:bg-slate-50"
          href="/documents"
        >
          Документы
        </Link>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <form className="flex flex-wrap items-end gap-3" action="/tasks" method="get">
          <label className="grid gap-1">
            <span className="text-sm text-slate-700">Assignee email</span>
            <input
              className="w-[280px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
              name="assignee"
              defaultValue={assignee ?? ''}
              placeholder="approver@example.com"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-sm text-slate-700">Статус</span>
            <select
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
              name="status"
              defaultValue={status}
            >
              <option value="open">Только OPEN</option>
              <option value="all">Все</option>
            </select>
          </label>

          <button
            className="rounded-xl bg-black px-5 py-3 text-sm font-medium text-white hover:bg-black/90"
            type="submit"
          >
            Показать
          </button>
        </form>
      </section>

      {!assignee ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700 shadow-sm">
          Укажите email — и покажу назначенные задачи.
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700 shadow-sm">
          <div className="font-medium">База данных недоступна</div>
          <div className="mt-1">{loadError}</div>
          <div className="mt-2 text-xs text-slate-500">
            Try: <span className="font-mono">docker compose up -d</span> then{' '}
            <span className="font-mono">npm run db:migrate</span>
          </div>
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700 shadow-sm">
          Задач не найдено.
        </div>
      ) : (
        <section className="grid gap-3">
          {tasks.map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge kind="task" value={t.status} />
                      {t.decision ? <StatusBadge kind="decision" value={t.decision} /> : null}
                    </div>
                    <div className="text-xs text-slate-500">{formatDateTime(t.createdAt)}</div>
                  </div>

                  <div className="mt-1 text-sm font-medium">
                    <Link className="underline" href={`/documents/${t.document.id}`}>
                      {t.document.title}
                    </Link>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span>{t.document.type}</span>
                    <span>•</span>
                    <span>Документ:</span>
                    <StatusBadge kind="document" value={t.document.status} />
                  </div>

                  <div className="mt-1 text-xs text-slate-600">
                    Assignee: {t.assignee.displayName ?? t.assignee.email}
                    {t.dueAt ? ` • Due: ${formatDateTime(t.dueAt)}` : ''}
                  </div>

                  {t.comment ? <div className="mt-2 text-sm">{t.comment}</div> : null}
                </div>

                {t.status === 'OPEN' ? (
                  <div className="w-full md:w-[320px]">
                    <TaskDecisionClient taskId={t.id} defaultEmail={assignee} />
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </section>
      )}
    </main>
  )

}
