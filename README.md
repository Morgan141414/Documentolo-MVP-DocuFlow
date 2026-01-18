# Documentolo MVP (DocuFlow)

**Documentolo MVP** — MVP системы управления документами.

**DocuFlow** — продуктовое имя этого MVP: версионирование файлов, аудит и простое согласование (workflow approvals).

Репозиторий: Next.js (App Router) + TypeScript + Tailwind + Prisma.

## GitHub description (коротко)
Documentolo MVP (DocuFlow): документы + версии файлов + согласование + задачи + аудит. Next.js/TS/Tailwind/Prisma + Postgres/SQLite + MinIO(S3)/local storage.

## GitHub About (ещё короче)
Documentolo MVP (DocuFlow): документы, версии файлов, согласование, задачи, аудит.

## Suggested topics
`nextjs` `typescript` `tailwindcss` `prisma` `postgresql` `sqlite` `minio` `s3` `workflow` `document-management` `mvp`

## Prerequisites
- Node.js 18+ (recommended 20+)
- npm

## Install
```bash
npm install
```

## Run (dev)
```bash
npm run dev
```

## Run (MVP, no Docker)
```bash
npm run dev:local
```

Open http://localhost:3000

## MVP UX: "Пользователь" (x-user-email)
В шапке приложения есть поле **Пользователь** — это email текущего актёра.
Он сохраняется в браузере и автоматически используется для действий, где требуется `x-user-email`.

## Что реализовано (MVP)
- Документы: создание, список, карточка документа.
- Версии файлов: upload intent + подтверждение версии в БД + скачивание (S3 presigned или local storage).
- Согласование: запуск workflow, создание задач согласующим, принятие решения (approve/needs changes/reject), обновление статусов.
- Мои задачи: просмотр задач по assignee email и принятие решений.
- Аудит: лог ключевых действий и отображение на карточке документа.
- Workflow templates: управление шаблонами согласования (MVP).

## Infrastructure (local)
Start Postgres + MinIO:
```bash
docker compose up -d
```

Create DB tables (requires Postgres running):
```bash
npm run db:migrate
```

## No-Docker quickstart (SQLite + local storage)
If you don't have Docker, you can still run the MVP locally:

1) Switch Prisma to SQLite:
```bash
npm run db:use:sqlite
```

2) Set env vars (in `.env`):
```dotenv
DATABASE_URL="file:./prisma/dev.db"
STORAGE_DRIVER="local"
LOCAL_STORAGE_DIR=".data/storage"
```

3) Create tables:
```bash
npm run db:push
```

4) Run:
```bash
npm run dev
```

Alternatively, use the one-command runner:
```bash
npm run dev:local
```

Environment variables:
- Copy `.env.example` to `.env` and adjust if needed.

## Scripts
- `npm run dev` — dev server
- `npm run build` — production build
- `npm run start` — run production build
- `npm run lint` — lint

## Uploading document versions (MVP)
This MVP uses S3-compatible storage via presigned URLs:

If `STORAGE_DRIVER=local`, the same flow works, but uploads go to the app itself (`/api/storage/put`) and bytes are saved on disk.

1) Create a document:
```bash
curl -X POST http://localhost:3000/api/documents \
	-H "content-type: application/json" \
	-d "{\"type\":\"contract\",\"title\":\"Test\",\"ownerEmail\":\"owner@example.com\"}"
```

2) Request an upload intent (returns `putUrl` + `storageKey` + `version`):
```bash
curl -X POST http://localhost:3000/api/documents/<DOC_ID>/upload-intent \
	-H "content-type: application/json" \
	-d "{\"fileName\":\"test.pdf\",\"contentType\":\"application/pdf\",\"sizeBytes\":1234}"
```

3) Upload bytes directly to MinIO using the returned `putUrl`.

4) Confirm the upload and create the DB record (requires actor header):
```bash
curl -X POST http://localhost:3000/api/documents/<DOC_ID>/versions \
	-H "content-type: application/json" \
	-H "x-user-email: uploader@example.com" \
	-d "{\"storageKey\":\"...\",\"fileName\":\"test.pdf\",\"contentType\":\"application/pdf\",\"sizeBytes\":1234}"
```

## Approvals / Workflow (MVP)
1) Откройте документ `http://localhost:3000/documents/<DOC_ID>`
2) В блоке **Запуск согласования** укажите emails согласующих и нажмите **Запустить согласование**
3) Перейдите на `http://localhost:3000/tasks?assignee=<EMAIL>` и примите решение

Статусы:
- `IN_REVIEW` — согласование запущено
- `APPROVED` — согласовано
- `NEEDS_CHANGES` — нужны правки
- `REJECTED` — отклонено

## Downloading a version
Get a presigned download URL as JSON:
```bash
curl http://localhost:3000/api/documents/<DOC_ID>/versions/<VERSION_ID>/download
```

Or redirect straight to the presigned URL (browser-friendly):
```text
http://localhost:3000/api/documents/<DOC_ID>/versions/<VERSION_ID>/download?redirect=1
```

## UI (MVP)
- Documents list: `http://localhost:3000/documents`
- Create document: `http://localhost:3000/documents/new`
- Document page: `http://localhost:3000/documents/<DOC_ID>`
- My tasks: `http://localhost:3000/tasks`
- Workflow templates: `http://localhost:3000/workflow-templates`

## Report
Подробный отчёт по проекту, архитектуре и статусу MVP: см. `PROJECT_REPORT.md`.
