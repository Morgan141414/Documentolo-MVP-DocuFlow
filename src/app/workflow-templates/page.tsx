import Link from 'next/link'

import WorkflowTemplatesClient from './WorkflowTemplatesClient'

export default function WorkflowTemplatesPage() {
  return (
    <main className="space-y-8">
      <header className="space-y-2">
        <div className="text-sm text-slate-600">
          <Link className="underline" href="/">
            Home
          </Link>
          <span> / </span>
          <span className="text-slate-500">Workflow templates</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Шаблоны согласований</h1>
        <p className="text-sm text-slate-600">
          MVP UI для управления шаблонами (используются при запуске согласования).
        </p>
      </header>

      <WorkflowTemplatesClient />
    </main>
  )
}
