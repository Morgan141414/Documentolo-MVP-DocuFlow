import { prisma } from './db'

export async function resolveActorIdFromEmail(email: string | null) {
  if (!email) return null

  const normalized = email.trim().toLowerCase()
  if (!normalized) return null

  const user = await prisma.user.upsert({
    where: { email: normalized },
    update: {},
    create: { email: normalized },
    select: { id: true },
  })

  return user.id
}

export function getActorEmailFromHeaders(headers: Headers) {
  return headers.get('x-user-email')
}
