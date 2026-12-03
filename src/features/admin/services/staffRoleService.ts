import type { MembershipStatus, UserRole } from "@prisma/client";
import { recordAuditLog } from "@/shared/audit/auditLog";
import { prisma } from "@/shared/db/prisma";

export interface StaffManagementUserRow {
  id: string;
  clerkUserId: string;
  fullName: string | null;
  email: string | null;
  role: UserRole;
  membershipStatus: MembershipStatus;
  createdAt: Date;
}

export async function listUsersForStaffManagement(): Promise<
  StaffManagementUserRow[]
> {
  return prisma.userProfile.findMany({
    where: { archivedAt: null },
    orderBy: [{ role: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      clerkUserId: true,
      fullName: true,
      email: true,
      role: true,
      membershipStatus: true,
      createdAt: true,
    },
  });
}

export interface UpdateStaffRoleParams {
  actorId: string;
  targetUserId: string;
  nextRole: "MEMBER" | "LIBRARIAN";
}

/**
 * Promotes a Member to Librarian or demotes a Librarian to Member while
 * preventing self-demotion or modifying Super Admin accounts.
 */
export async function updateStaffRole({
  actorId,
  targetUserId,
  nextRole,
}: UpdateStaffRoleParams) {
  if (actorId === targetUserId) {
    throw new Error("You cannot change your own role.");
  }

  return prisma.$transaction(async (tx) => {
    const target = await tx.userProfile.findUnique({
      where: { id: targetUserId },
    });

    if (!target || target.archivedAt) {
      throw new Error("User account not found.");
    }

    if (target.role === "SUPER_ADMIN") {
      throw new Error("Super Admin accounts cannot be modified here.");
    }

    if (target.role === nextRole) {
      return target;
    }

    const updated = await tx.userProfile.update({
      where: { id: targetUserId },
      data: { role: nextRole },
    });

    await recordAuditLog(
      {
        actorId,
        action: "STAFF_ROLE_UPDATED",
        entityType: "UserProfile",
        entityId: target.id,
        metadata: {
          previousRole: target.role,
          nextRole,
        },
      },
      tx
    );

    return updated;
  });
}
