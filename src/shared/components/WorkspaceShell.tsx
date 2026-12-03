"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Menu,
  X,
  LayoutDashboard,
  BookCopy,
  ClipboardList,
  BookMarked,
  Users,
  UserCheck,
  IndianRupee,
  FolderTree,
  ShieldCheck,
  Settings,
  ScrollText,
  IdCard,
} from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { AccountControl } from "./AccountControl";

export type WorkspaceNavIcon =
  | "dashboard"
  | "books"
  | "requests"
  | "loans"
  | "applications"
  | "members"
  | "fines"
  | "categories"
  | "staff"
  | "settings"
  | "audit"
  | "notifications"
  | "card";

export interface WorkspaceNavItem {
  label: string;
  href: string;
  icon: WorkspaceNavIcon;
}

interface WorkspaceShellProps {
  workspaceTitle: string;
  workspaceSubtitle: string;
  pageTitle: string;
  navItems: WorkspaceNavItem[];
  isClerkEnabled: boolean;
  isSignedIn: boolean;
  notificationsHref: string;
  unreadNotificationsCount?: number;
  children: React.ReactNode;
}

const ICON_MAP: Record<
  WorkspaceNavIcon,
  React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
> = {
  dashboard: LayoutDashboard,
  books: BookCopy,
  requests: ClipboardList,
  loans: BookMarked,
  applications: UserCheck,
  members: Users,
  fines: IndianRupee,
  categories: FolderTree,
  staff: ShieldCheck,
  settings: Settings,
  audit: ScrollText,
  notifications: Bell,
  card: IdCard,
};

export function WorkspaceShell({
  workspaceTitle,
  workspaceSubtitle,
  pageTitle,
  navItems,
  isClerkEnabled,
  isSignedIn,
  notificationsHref,
  unreadNotificationsCount = 0,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const renderSidebarFooter = (onNavigate?: () => void) => (
    <div className="border-t border-white/10 p-4">
      <Link
        href="/"
        onClick={onNavigate}
        className="flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Public Catalogue</span>
      </Link>
    </div>
  );

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label={workspaceTitle} className="flex-1 space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const isActive =
          pathname === item.href ||
          (item.href !== "/member" &&
            item.href !== "/admin" &&
            pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-[var(--accent-terracotta)] text-white shadow-xs"
                : "text-slate-200 hover:bg-white/10 hover:text-white"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[var(--text-primary)] text-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-terracotta)] text-white">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <p className="font-heading text-sm font-bold">{workspaceTitle}</p>
            <p className="text-xs text-slate-300">{workspaceSubtitle}</p>
          </div>
        </div>
        {renderNavLinks()}
        {renderSidebarFooter()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[var(--text-primary)] text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <div className="flex items-center gap-2.5">
                <BookOpen
                  className="h-5 w-5 text-[var(--accent-terracotta)]"
                  aria-hidden="true"
                />
                <span className="font-heading text-sm font-bold">
                  {workspaceTitle}
                </span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setIsMobileMenuOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-200 hover:bg-white/10"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavLinks(() => setIsMobileMenuOpen(false))}
            {renderSidebarFooter(() => setIsMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setIsMobileMenuOpen(true)}
              className="cursor-pointer rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-blush)] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="font-heading text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-block"
            >
              Public Catalogue
            </Link>
            <Link
              href={notificationsHref}
              aria-label={
                unreadNotificationsCount > 0
                  ? `Notifications (${unreadNotificationsCount} unread)`
                  : "Notifications"
              }
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-blush)]"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadNotificationsCount > 0 && (
                <span className="tabular-nums absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-terracotta)] px-1 text-[10px] font-bold leading-none text-white">
                  {unreadNotificationsCount > 99
                    ? "99+"
                    : unreadNotificationsCount}
                </span>
              )}
            </Link>
            <AccountControl
              isClerkEnabled={isClerkEnabled}
              isSignedIn={isSignedIn}
            />
          </div>
        </header>

        <main className="flex-1 bg-[var(--bg-canvas)] p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
