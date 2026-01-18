import Link from 'next/link'
import NewDocumentClient from '../NewDocumentClient'

export default function NewDocumentPage() {
  return (
    <main className="space-y-6">
      <header className="space-y-2">
        <div className="text-sm text-slate-600">
          <Link className="underline" href="/documents">
            Documents
          </Link>
          <span> / New</span>
        </div>
        <h1 className="text-2xl font-semibold">Create document</h1>
      </header>

      <NewDocumentClient />

      <div className="text-sm text-slate-600">
        If creation fails, ensure Postgres is running and migrations are applied.
      </div>
    </main>
  )
}
