import { NextResponse } from 'next/server'
import fs from 'node:fs/promises'

import { prisma } from '@/lib/db'
import { getDownloadUrlOrLocalPath } from '@/lib/storage'
import { writeAuditLog } from '@/lib/audit'
import { getActorEmailFromHeaders, resolveActorIdFromEmail } from '@/lib/requestUser'

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string; versionId: string }> },
) {
  const { id: documentId, versionId } = await context.params
  const { searchParams } = new URL(request.url)
  const redirect = searchParams.get('redirect') === '1'

  let version:
    | {
        id: string
        documentId: string
        storageKey: string
        fileName: string
        contentType: string
      }
    | null = null

  try {
    version = await prisma.documentVersion.findFirst({
      where: { id: versionId, documentId },
      select: {
        id: true,
        documentId: true,
        storageKey: true,
        fileName: true,
        contentType: true,
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable'
    return NextResponse.json({ error: 'Database unavailable', detail: message }, { status: 503 })
  }

  if (!version) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const download = await getDownloadUrlOrLocalPath({
    storageKey: version.storageKey,
    fileName: version.fileName,
    contentType: version.contentType,
  })

  try {
    const actorId = await resolveActorIdFromEmail(getActorEmailFromHeaders(request.headers))
    await writeAuditLog({
      actorId,
      action: 'document.version.download_url',
      entityType: 'DocumentVersion',
      entityId: version.id,
      data: { documentId, versionId: version.id },
    })
  } catch {
    // Best-effort audit log.
  }

  if (download.driver === 's3') {
    if (redirect) return NextResponse.redirect(download.getUrl)
    return NextResponse.json({
      documentId,
      versionId: version.id,
      getUrl: download.getUrl,
      expiresInSeconds: 10 * 60,
    })
  }

  const bytes = await fs.readFile(download.fullPath)
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      'content-type': version.contentType,
      'content-disposition': `attachment; filename="${encodeURIComponent(version.fileName)}"`,
      'cache-control': 'no-store',
    },
  })
}
