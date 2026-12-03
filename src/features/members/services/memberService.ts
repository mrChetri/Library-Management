import type { MembershipStatus, Prisma, UserProfile } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { dispatchNotification } from "@/shared/notifications/notify";
import type { MembershipApplicationInput } from "../schemas/memberSchema";

async function generateUniqueMembershipNumber(
  tx: Prisma.TransactionClient
): Promise<string> {
  const year = new Date().getFullYear();
  const existingCount = await tx.userProfile.count({
    where: { membershipNumber: { not: null } },
  });

  let sequence = existingCount + 1;
  while (true) {
    const candidate = `LIB-${year}-${String(sequence).padStart(4, "0")}`;
    const existing = await tx.userProfile.findUnique({
      where: { membershipNumber: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
    sequence += 1;
  }
}

async function requireActiveApplicantWithStatus(
  tx: Pick<Prisma.TransactionClient, "userProfile">,
  memberId: string,
  expectedStatus: MembershipStatus,
  actionLabel: string
): Promise<UserProfile> {
  const member = await tx.userProfile.findUnique({
    where: { id: memberId },
  });

  if (!member || member.archivedAt) {
    throw new Error("Member profile not found");
  }
  if (member.membershipStatus !== expectedStatus) {
    throw new Error(
      `Cannot ${actionLabel} when membership status is ${member.membershipStatus}`
    );
  }

  return member;
}

/**
 * Submits or re-submits a membership application for a user whose status is
 * NONE or REJECTED, transitioning them to PENDING.
 */
export async function submitMembershipApplication(
  profile: Pick<UserProfile, "id" | "membershipStatus">,
  input: MembershipApplicationInput
): Promise<UserProfile> {
  if (
    profile.membershipStatus !== "NONE" &&
    profile.membershipStatus !== "REJECTED"
  ) {
    throw new Error(
      `Cannot submit application while membership status is ${profile.membershipStatus}`
    );
  }

  return prisma.userProfile.update({
    where: { id: profile.id },
    data: {
      fullName: input.fullName,
      phoneNumber: input.phoneNumber,
      address: input.address,
      membershipStatus: "PENDING",
      rejectionReason: null,
    },
  });
}

export async function listPendingApplications(): Promise<UserProfile[]> {
  return prisma.userProfile.findMany({
    where: {
      membershipStatus: "PENDING",
      archivedAt: null,
    },
    orderBy: { updatedAt: "asc" },
  });
}

export async function listManagedMembers(): Promise<UserProfile[]> {
  return prisma.userProfile.findMany({
    where: {
      membershipStatus: { in: ["APPROVED", "SUSPENDED"] },
      archivedAt: null,
    },
    orderBy: [{ membershipStatus: "asc" }, { fullName: "asc" }],
  });
}

export async function approveMembershipApplication(
  memberId: string
): Promise<UserProfile> {
  const updated = await prisma.$transaction(
    async (tx) => {
      const applicant = await requireActiveApplicantWithStatus(
        tx,
        memberId,
        "PENDING",
        "approve application"
      );

      const membershipNumber =
        applicant.membershipNumber ?? (await generateUniqueMembershipNumber(tx));

      return tx.userProfile.update({
        where: { id: memberId },
        data: {
          membershipStatus: "APPROVED",
          membershipNumber,
          rejectionReason: null,
          suspendedReason: null,
        },
      });
    },
    { isolationLevel: "Serializable" }
  );

  try {
    await dispatchNotification({
      userId: updated.id,
      type: "MEMBERSHIP_APPROVED",
      title: "Membership Approved",
      message: `Your library membership (${updated.membershipNumber}) has been approved. You can now request to borrow books.`,
    });
  } catch {
    // Best-effort notification
  }

  return updated;
}

export async function rejectMembershipApplication(
  memberId: string,
  reason: string
): Promise<UserProfile> {
  await requireActiveApplicantWithStatus(
    prisma,
    memberId,
    "PENDING",
    "reject application"
  );

  const updated = await prisma.userProfile.update({
    where: { id: memberId },
    data: {
      membershipStatus: "REJECTED",
      rejectionReason: reason,
    },
  });

  try {
    await dispatchNotification({
      userId: updated.id,
      type: "MEMBERSHIP_REJECTED",
      title: "Membership Application Rejected",
      message: `Your membership application was rejected. Reason: ${reason}`,
    });
  } catch {
    // Best-effort notification
  }

  return updated;
}

export async function suspendMember(
  memberId: string,
  reason: string
): Promise<UserProfile> {
  await requireActiveApplicantWithStatus(
    prisma,
    memberId,
    "APPROVED",
    "suspend member"
  );

  return prisma.userProfile.update({
    where: { id: memberId },
    data: {
      membershipStatus: "SUSPENDED",
      suspendedReason: reason,
    },
  });
}

export async function reactivateMember(memberId: string): Promise<UserProfile> {
  await requireActiveApplicantWithStatus(
    prisma,
    memberId,
    "SUSPENDED",
    "reactivate member"
  );

  return prisma.userProfile.update({
    where: { id: memberId },
    data: {
      membershipStatus: "APPROVED",
      suspendedReason: null,
    },
  });
}
