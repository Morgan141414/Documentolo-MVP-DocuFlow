import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="space-y-10">
      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="max-w-2xl space-y-3">
          <div className="text-xs font-medium uppercase tracking-widest text-slate-500">
            Document management MVP
          </div>
          <h1 className="text-4xl font-semibold tracking-tight">Documentolo</h1>
          <p className="text-slate-600">
            Документы, версии, согласование, задачи и аудит — в одном простом потоке.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              className="rounded-xl bg-black px-5 py-3 text-sm font-medium text-white hover:bg-black/90"
              href="/documents"
            >
              Открыть документы
            </Link>
            <Link
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-900 hover:bg-slate-50"
              href="/tasks"
            >
              Мои задачи
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-sm font-medium">Быстрый старт</div>
          <div className="mt-1 text-sm text-slate-600">
            Создайте документ и загрузите первую версию.
          </div>
          <div className="mt-3">
            <Link className="text-sm font-medium underline" href="/documents/new">
              Создать документ
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-sm font-medium">Согласование</div>
          <div className="mt-1 text-sm text-slate-600">
            Запускайте workflow и принимайте решения по задачам.
          </div>
          <div className="mt-3">
            <Link className="text-sm font-medium underline" href="/tasks">
              Перейти к задачам
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-sm font-medium">Ссылки</div>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <Link className="underline" href="/documents">
              /documents
            </Link>
            <Link className="underline" href="/documents/new">
              /documents/new
            </Link>
            <Link className="underline" href="/tasks">
              /tasks
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
