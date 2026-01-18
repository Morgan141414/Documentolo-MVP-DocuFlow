import { S3Client } from '@aws-sdk/client-s3'

function requireEnv(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing env var: ${name}`)
  return value
}

export function getS3Config() {
  const endpoint = requireEnv('S3_ENDPOINT')
  const region = process.env.S3_REGION ?? 'us-east-1'
  const bucket = requireEnv('S3_BUCKET')

  const accessKeyId = requireEnv('S3_ACCESS_KEY')
  const secretAccessKey = requireEnv('S3_SECRET_KEY')

  // MinIO typically requires path-style addressing.
  const forcePathStyle = true

  return { endpoint, region, bucket, accessKeyId, secretAccessKey, forcePathStyle }
}

export function createS3Client() {
  const cfg = getS3Config()
  return new S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint,
    forcePathStyle: cfg.forcePathStyle,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  })
}
