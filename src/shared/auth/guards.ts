import { auth } from "@clerk/nextjs/server";
import type { UserProfile } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";

export type AuthErrorCode = "UNAUTHENTICATED" | "FORBIDDEN";

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly status: 401 | 403;

  constructor(code: AuthErrorCode, message: string, status: 401 | 403) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.status = status;
  }
}

async function findOrProvisionProfile(clerkUserId: string): Promise<UserProfile> {
  const existing = await prisma.userProfile.findUnique({
    where: { clerkUserId },
  });

  if (existing) {
    return existing;
  }

  const initialSuperAdminId = process.env.INITIAL_SUPER_ADMIN_CLERK_ID?.trim();
  const role =
    initialSuperAdminId && clerkUserId === initialSuperAdminId
      ? "SUPER_ADMIN"
      : "MEMBER";

  return prisma.userProfile.create({
    data: {
      clerkUserId,
      role,
    },
  });
}

/**
 * Returns the active UserProfile for the current Clerk session, or null if
 * unauthenticated or archived.
 */
export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  try {
    return await requireUserProfile();
  } catch (error) {
    if (error instanceof AuthError) {
      return null;
    }
    throw error;
  }
}

/**
 * Requires an authenticated, non-archived UserProfile.
 */
export async function requireUserProfile(): Promise<UserProfile> {
  const { userId } = await auth();
  if (!userId) {
    throw new AuthError("UNAUTHENTICATED", "Authentication required", 401);
  }

  const profile = await findOrProvisionProfile(userId);
  if (profile.archivedAt) {
    throw new AuthError("FORBIDDEN", "Account has been archived", 403);
  }

  return profile;
}

/**
 * Requires a Librarian or Super Admin role.
 */
export async function requireStaff(): Promise<UserProfile> {
  const profile = await requireUserProfile();
  if (profile.role !== "LIBRARIAN" && profile.role !== "SUPER_ADMIN") {
    throw new AuthError("FORBIDDEN", "Staff access required", 403);
  }

  return profile;
}

/**
 * Requires a Super Admin role.
 */
export async function requireSuperAdmin(): Promise<UserProfile> {
  const profile = await requireUserProfile();
  if (profile.role !== "SUPER_ADMIN") {
    throw new AuthError("FORBIDDEN", "Super Admin access required", 403);
  }

  return profile;
}
