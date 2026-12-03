import Link from "next/link";
import { redirect } from "next/navigation";
import { isClerkConfigured } from "@/shared/auth/clerk-config";
import { AuthError, requireStaff } from "@/shared/auth/guards";
import {
  WorkspaceShell,
  type WorkspaceNavItem,
} from "@/shared/components/WorkspaceShell";

const STAFF_NAV_ITEMS: WorkspaceNavItem[] = [
  { label: "Dashboard Reports", href: "/admin", icon: "dashboard" },
  { label: "Books & Copies", href: "/admin/books", icon: "books" },
  { label: "Borrow Requests", href: "/admin/requests", icon: "requests" },
  { label: "Active & Overdue Loans", href: "/admin/loans", icon: "loans" },
  {
    label: "Membership Applications",
    href: "/admin/applications",
    icon: "applications",
  },
  { label: "Members", href: "/admin/members", icon: "members" },
  { label: "Offline Fine Payments", href: "/admin/fines", icon: "fines" },
];

const SUPER_ADMIN_NAV_ITEMS: WorkspaceNavItem[] = [
  { label: "Categories", href: "/admin/categories", icon: "categories" },
  { label: "Staff Roles", href: "/admin/staff", icon: "staff" },
  { label: "Library Settings", href: "/admin/settings", icon: "settings" },
  { label: "Audit Log", href: "/admin/audit", icon: "audit" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isClerkEnabled = isClerkConfigured();
  if (!isClerkEnabled) {
    redirect("/sign-in");
  }

  let profile;
  try {
    profile = await requireStaff();
  } catch (error) {
    if (error instanceof AuthError && error.code === "UNAUTHENTICATED") {
      redirect("/sign-in");
    }
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-blush)] p-6">
        <div className="max-w-md rounded-2xl border border-[var(--border-subtle)] bg-white p-8 text-center">
          <h1 className="font-heading text-xl font-bold text-[var(--text-primary)]">
            Staff Access Required
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            You do not have permission to access the library staff console.
          </p>
          <Link
            href="/member"
            className="mt-5 inline-flex rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-terracotta-hover)]"
          >
            Go to Member Portal
          </Link>
        </div>
      </main>
    );
  }

  const navItems =
    profile.role === "SUPER_ADMIN"
      ? [...STAFF_NAV_ITEMS, ...SUPER_ADMIN_NAV_ITEMS]
      : STAFF_NAV_ITEMS;

  return (
    <WorkspaceShell
      workspaceTitle="Staff Console"
      workspaceSubtitle={
        profile.role === "SUPER_ADMIN" ? "Super Admin" : "Librarian"
      }
      pageTitle="Operations Console"
      navItems={navItems}
      isClerkEnabled={isClerkEnabled}
      isSignedIn={true}
      notificationsHref="/admin"
    >
      {children}
    </WorkspaceShell>
  );
}
