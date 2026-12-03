"use client";

import { useState, useTransition } from "react";
import type { UserRole } from "@prisma/client";
import { ShieldCheck, UserCheck, UserMinus } from "lucide-react";
import { updateStaffRoleAction } from "../actions/staffRoleActions";
import type { StaffManagementUserRow } from "../services/staffRoleService";

interface StaffRolesManagerProps {
  initialUsers: StaffManagementUserRow[];
  currentUserId: string;
}

const ROLE_BADGE_CLASS: Record<UserRole, string> = {
  SUPER_ADMIN: "bg-[#253B49] text-white",
  LIBRARIAN: "bg-[#FEF3C7] text-[#92400E]",
  MEMBER: "bg-[#EDF1F4] text-[#475569]",
};

export function StaffRolesManager({
  initialUsers,
  currentUserId,
}: StaffRolesManagerProps) {
  const [users, setUsers] = useState<StaffManagementUserRow[]>(initialUsers);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleRoleChange(
    user: StaffManagementUserRow,
    nextRole: "MEMBER" | "LIBRARIAN"
  ) {
    setErrorMessage(null);
    setStatusMessage(null);
    setPendingUserId(user.id);

    startTransition(async () => {
      const result = await updateStaffRoleAction({
        targetUserId: user.id,
        role: nextRole,
      });

      setPendingUserId(null);

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      setUsers((prev) =>
        prev.map((row) =>
          row.id === user.id ? { ...row, role: nextRole } : row
        )
      );
      setStatusMessage(
        `${user.fullName ?? user.email ?? "User"} is now ${nextRole === "LIBRARIAN" ? "a Librarian" : "a Member"}.`
      );
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
          Staff Role Management
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Promote approved Members to Librarian or demote Librarians back to
          Member. All role changes are recorded in the Audit Log.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-[#B91C1C]/30 bg-[#FDE8E8] px-4 py-3 text-sm font-medium text-[#B91C1C]"
        >
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-lg border border-[#1F6B43]/30 bg-[#E7F4EC] px-4 py-3 text-sm font-medium text-[#1F6B43]"
        >
          {statusMessage}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
        {users.length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--text-secondary)]">
            No active user profiles found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Membership</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {users.map((user) => {
                  const isSelf = user.id === currentUserId;
                  const isSuperAdmin = user.role === "SUPER_ADMIN";
                  const isRowPending = isPending && pendingUserId === user.id;

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-[var(--bg-blush)]/30"
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium text-[var(--text-primary)]">
                          {user.fullName ?? "Unnamed User"}
                          {isSelf && (
                            <span className="ml-2 text-xs font-normal text-[var(--text-muted)]">
                              (You)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {user.email ?? user.clerkUserId}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_BADGE_CLASS[user.role]}`}
                        >
                          {isSuperAdmin && (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          )}
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-[var(--text-secondary)]">
                        {user.membershipStatus}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isSuperAdmin || isSelf ? (
                          <span className="text-xs text-[var(--text-muted)]">
                            Protected
                          </span>
                        ) : user.role === "MEMBER" ? (
                          <button
                            type="button"
                            disabled={isRowPending}
                            onClick={() => handleRoleChange(user, "LIBRARIAN")}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-terracotta)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            {isRowPending
                              ? "Updating..."
                              : "Promote to Librarian"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isRowPending}
                            onClick={() => handleRoleChange(user, "MEMBER")}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--text-primary)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-blush)] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <UserMinus className="h-3.5 w-3.5" />
                            {isRowPending
                              ? "Updating..."
                              : "Demote to Member"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
