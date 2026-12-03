import type { Prisma } from "@prisma/client";

export interface BootstrapDb {
  librarySetting: {
    upsert: (args: Prisma.LibrarySettingUpsertArgs) => Promise<unknown>;
  };
  userProfile: {
    upsert: (args: Prisma.UserProfileUpsertArgs) => Promise<unknown>;
  };
}

/**
 * Seeds the default LibrarySetting singleton (dailyFineRate=10, holdExpiryDays=2)
 * and optionally bootstraps the initial Super Admin from INITIAL_SUPER_ADMIN_CLERK_ID.
 */
export async function bootstrapLibraryFoundation(
  db: BootstrapDb,
  initialSuperAdminClerkId?: string
): Promise<void> {
  await db.librarySetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      dailyFineRate: 10,
      holdExpiryDays: 2,
    },
  });

  const clerkUserId = initialSuperAdminClerkId?.trim();
  if (!clerkUserId) {
    return;
  }

  await db.userProfile.upsert({
    where: { clerkUserId },
    update: { role: "SUPER_ADMIN" },
    create: {
      clerkUserId,
      role: "SUPER_ADMIN",
    },
  });
}
