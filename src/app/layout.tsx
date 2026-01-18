import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'

import ActorEmailClient from '@/components/ActorEmailClient'

export const metadata: Metadata = {
  title: 'Documentolo',
  description: 'Document management and approvals MVP',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ru">
      <body className="page">
        <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
          <div className="container flex items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-4">
              <Link href="/" className="text-sm font-semibold tracking-tight">
                Documentolo
              </Link>
              <nav className="hidden items-center gap-3 text-sm text-slate-600 md:flex">
                <Link className="hover:text-slate-900" href="/documents">
                  Документы
                </Link>
                <Link className="hover:text-slate-900" href="/tasks">
                  Мои задачи
                </Link>
                <Link className="hover:text-slate-900" href="/workflow-templates">
                  Шаблоны
                </Link>
              </nav>
            </div>

            <ActorEmailClient />
          </div>
        </header>

        <div className="container py-10">{children}</div>

        <footer className="border-t border-slate-200 bg-white">
          <div className="container py-6 text-xs text-slate-500">
            MVP • Next.js • Prisma • Workflow/Tasks
          </div>
        </footer>
      </body>
    </html>
  )
}
