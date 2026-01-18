import crypto from 'node:crypto'
import path from 'node:path'
import fs from 'node:fs/promises'

import { PutObjectCommand, HeadObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

import { createS3Client, getS3Config } from './s3'

export type StorageDriver = 's3' | 'local'

export function getStorageDriver(): StorageDriver {
  const raw = (process.env.STORAGE_DRIVER ?? 's3').toLowerCase()
  return raw === 'local' ? 'local' : 's3'
}

function getLocalStorageDir() {
  return process.env.LOCAL_STORAGE_DIR ?? '.data/storage'
}

function sanitizeKey(key: string) {
  // Prevent path traversal.
  return key.replace(/\\/g, '/').replace(/\.\.+/g, '.').replace(/^\/+/, '')
}

export async function createUploadIntent(input: {
  documentId: string
  version: number
  fileName: string
  contentType: string
  sizeBytes: number
}) {
  const uploadId = crypto.randomUUID()
  const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
  const storageKey = `documents/${input.documentId}/v${input.version}/${uploadId}-${safeName}`

  const driver = getStorageDriver()

  if (driver === 'local') {
    const putUrl = `/api/storage/put?key=${encodeURIComponent(storageKey)}`
    return {
      storageKey,
      putUrl,
      requiredHeaders: {
        'content-type': input.contentType,
      },
    }
  }

  const s3 = createS3Client()
  const { bucket } = getS3Config()

  const putCommand = new PutObjectCommand({
    Bucket: bucket,
    Key: storageKey,
    ContentType: input.contentType,
    ContentLength: input.sizeBytes,
  })

  const putUrl = await getSignedUrl(s3, putCommand, { expiresIn: 10 * 60 })

  return {
    storageKey,
    putUrl,
    requiredHeaders: {
      'content-type': input.contentType,
    },
  }
}

export async function assertObjectExists(storageKey: string) {
  const driver = getStorageDriver()
  const key = sanitizeKey(storageKey)

  if (driver === 'local') {
    const fullPath = path.join(process.cwd(), getLocalStorageDir(), key)
    try {
      const st = await fs.stat(fullPath)
      if (!st.isFile()) throw new Error('Not a file')
    } catch {
      throw new Error('Uploaded object not found in local storage')
    }
    return
  }

  const s3 = createS3Client()
  const { bucket } = getS3Config()

  await s3.send(
    new HeadObjectCommand({
      Bucket: bucket,
      Key: storageKey,
    }),
  )
}

export async function getDownloadUrlOrLocalPath(input: {
  storageKey: string
  fileName: string
  contentType: string
}) {
  const driver = getStorageDriver()
  const key = sanitizeKey(input.storageKey)

  if (driver === 'local') {
    const fullPath = path.join(process.cwd(), getLocalStorageDir(), key)
    return { driver: 'local' as const, fullPath }
  }

  const s3 = createS3Client()
  const { bucket } = getS3Config()

  const getCommand = new GetObjectCommand({
    Bucket: bucket,
    Key: input.storageKey,
    ResponseContentType: input.contentType,
    ResponseContentDisposition: `attachment; filename=\"${encodeURIComponent(input.fileName)}\"`,
  })

  const getUrl = await getSignedUrl(s3, getCommand, { expiresIn: 10 * 60 })
  return { driver: 's3' as const, getUrl }
}

export async function writeLocalObject(input: {
  storageKey: string
  bytes: Uint8Array
}) {
  const driver = getStorageDriver()
  if (driver !== 'local') throw new Error('Local storage is disabled')

  const key = sanitizeKey(input.storageKey)
  const fullPath = path.join(process.cwd(), getLocalStorageDir(), key)

  await fs.mkdir(path.dirname(fullPath), { recursive: true })
  await fs.writeFile(fullPath, input.bytes)
}
