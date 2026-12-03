import type { Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";

export interface AuditLogEntryRow {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Prisma.JsonValue | null;
  createdAt: Date;
  actor: {
    id: string;
    fullName: string | null;
    email: string | null;
    role: UserRole;
  };
}

/**
 * Lists the most recent immutable AuditLog entries with actor details.
 */
export async function listRecentAuditLogs(
  limit: number = 50
): Promise<AuditLogEntryRow[]> {
  return prisma.auditLog.findMany({
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      actor: {
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
        },
      },
    },
  });
}
