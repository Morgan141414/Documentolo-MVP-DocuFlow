import { NextResponse } from 'next/server'

import { writeAuditLog } from '@/lib/audit'
import { getActorEmailFromHeaders, resolveActorIdFromEmail } from '@/lib/requestUser'
import { getStorageDriver, writeLocalObject } from '@/lib/storage'

export async function PUT(request: Request) {
  if (getStorageDriver() !== 'local') {
    return NextResponse.json({ error: 'Local storage is disabled' }, { status: 400 })
  }

  const { searchParams } = new URL(request.url)
  const key = searchParams.get('key')
  if (!key) return NextResponse.json({ error: 'Missing key' }, { status: 400 })

  const bytes = new Uint8Array(await request.arrayBuffer())

  await writeLocalObject({ storageKey: key, bytes })

  const actorId = await resolveActorIdFromEmail(getActorEmailFromHeaders(request.headers))
  await writeAuditLog({
    actorId,
    action: 'storage.local.put',
    entityType: 'StorageObject',
    entityId: key,
    data: { sizeBytes: bytes.byteLength },
  })

  return new NextResponse(null, { status: 204 })
}
