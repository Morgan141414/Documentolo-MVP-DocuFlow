import type { Prisma } from '@prisma/client'
import { prisma } from './db'

export async function writeAuditLog(input: {
  actorId: string | null
  action: string
  entityType: string
  entityId: string
  data?: Prisma.InputJsonValue
}) {
  return prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      data: input.data,
    },
  })
}
