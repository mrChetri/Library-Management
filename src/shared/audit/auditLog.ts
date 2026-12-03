import type { Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";

export type AuditLogDb = Pick<Prisma.TransactionClient, "auditLog">;

export interface AuditLogInput {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Prisma.InputJsonValue;
}

/**
 * Records an immutable AuditLog entry using either a transaction client or
 * the default Prisma client.
 */
export async function recordAuditLog(
  input: AuditLogInput,
  db: AuditLogDb = prisma
): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata,
    },
  });
}
