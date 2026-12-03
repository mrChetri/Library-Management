import { recordAuditLog } from "@/shared/audit/auditLog";
import { prisma } from "@/shared/db/prisma";

export interface LibrarySettingsSnapshot {
  id: string;
  dailyFineRate: number;
  holdExpiryDays: number;
  updatedAt: Date;
}

/**
 * Returns the singleton LibrarySetting record, initializing defaults if absent.
 */
export async function getLibrarySettings(): Promise<LibrarySettingsSnapshot> {
  return prisma.librarySetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      dailyFineRate: 10,
      holdExpiryDays: 2,
    },
  });
}

export interface UpdateLibrarySettingsParams {
  actorId: string;
  dailyFineRate: number;
  holdExpiryDays: number;
}

/**
 * Updates LibrarySetting prospectively without altering existing Fine or
 * BorrowRequest records, and records an AuditLog entry.
 */
export async function updateLibrarySettings({
  actorId,
  dailyFineRate,
  holdExpiryDays,
}: UpdateLibrarySettingsParams) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.librarySetting.findUnique({
      where: { id: "default" },
    });

    const updated = await tx.librarySetting.upsert({
      where: { id: "default" },
      update: { dailyFineRate, holdExpiryDays },
      create: {
        id: "default",
        dailyFineRate,
        holdExpiryDays,
      },
    });

    await recordAuditLog(
      {
        actorId,
        action: "LIBRARY_SETTINGS_UPDATED",
        entityType: "LibrarySetting",
        entityId: "default",
        metadata: {
          previousDailyFineRate: existing?.dailyFineRate ?? 10,
          previousHoldExpiryDays: existing?.holdExpiryDays ?? 2,
          dailyFineRate,
          holdExpiryDays,
        },
      },
      tx
    );

    return updated;
  });
}
