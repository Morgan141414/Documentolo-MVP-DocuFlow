import Link from 'next/link'

import { prisma } from '@/lib/db'
import StartWorkflowButtonClient from './StartWorkflowButtonClient'
import StatusBadge from '@/components/StatusBadge'

async function listDocuments() {
  return prisma.document.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      owner: { select: { email: true, displayName: true } },
      _count: { select: { versions: true, tasks: true } },
    },
  })
}

export default async function DocumentsPage() {
  let docs:
    | Awaited<ReturnType<typeof listDocuments>>
    | null = null
  let loadError: string | null = null

  try {
    docs = await listDocuments()
  } catch {
    loadError =
      'Cannot load documents. Ensure Postgres is running and migrations are applied.'
  }

  return (
    <main className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm text-slate-600">
            <Link className="underline" href="/">
              Home
            </Link>
            <span> / Documents</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Документы</h1>
          <p className="text-sm text-slate-600">Последние 100 документов</p>
        </div>

        <Link
          className="rounded-xl bg-black px-5 py-3 text-sm font-medium text-white hover:bg-black/90"
          href="/documents/new"
        >
          Создать документ
        </Link>
      </header>

      {loadError ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700 shadow-sm">
          {loadError}
          <div className="mt-2 text-xs text-slate-500">
            Try: <span className="font-mono">docker compose up -d</span> then{' '}
            <span className="font-mono">npm run db:migrate</span>
          </div>
        </div>
      ) : docs && docs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700 shadow-sm">
          No documents yet.
          <div className="mt-2">
            Create one via <Link className="underline" href="/documents/new">/documents/new</Link>.
          </div>
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-12 gap-2 border-b border-slate-200 bg-slate-50/60 px-5 py-3 text-xs font-medium text-slate-600">
            <div className="col-span-4">Title</div>
            <div className="col-span-2">Type</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-2">Owner</div>
            <div className="col-span-1 text-right">V/T</div>
            <div className="col-span-1 text-right">Actions</div>
          </div>

          <div className="divide-y">
            {docs?.map((d) => (
              <div
                key={d.id}
                className="grid grid-cols-12 gap-2 px-5 py-4 text-sm hover:bg-slate-50/40"
              >
                <div className="col-span-4 min-w-0">
                  <Link className="font-medium underline" href={`/documents/${d.id}`}>
                    <span className="truncate block">{d.title}</span>
                  </Link>
                  <div className="mt-1 text-xs text-slate-500 truncate">{d.id}</div>
                </div>
                <div className="col-span-2 text-slate-700">{d.type}</div>
                <div className="col-span-2 text-slate-700">
                  <StatusBadge kind="document" value={d.status} />
                </div>
                <div className="col-span-2 text-slate-700 truncate">
                  {d.owner.displayName ?? d.owner.email}
                </div>
                <div className="col-span-1 text-right text-slate-700">
                  {d._count.versions}/{d._count.tasks}
                </div>
                <div className="col-span-1 flex justify-end">
                  <StartWorkflowButtonClient documentId={d.id} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
