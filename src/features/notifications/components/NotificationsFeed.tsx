"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck, Mail } from "lucide-react";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "../actions/notificationActions";

export interface SerializedNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  readAt: string | null;
  emailSentAt: string | null;
  createdAt: string;
}

interface NotificationsFeedProps {
  notifications: SerializedNotification[];
}

const TYPE_LABELS: Record<string, { label: string; className: string }> = {
  MEMBERSHIP_APPROVED: {
    label: "Membership",
    className: "bg-[#E7F4EC] text-[#1F6B43]",
  },
  MEMBERSHIP_REJECTED: {
    label: "Membership",
    className: "bg-[#FDE8E8] text-[#B91C1C]",
  },
  BORROW_REQUEST_APPROVED: {
    label: "Hold Ready",
    className: "bg-[#E7F4EC] text-[#1F6B43]",
  },
  BORROW_REQUEST_REJECTED: {
    label: "Request",
    className: "bg-[#FDE8E8] text-[#B91C1C]",
  },
  HOLD_EXPIRED: {
    label: "Hold Expired",
    className: "bg-[#EDF1F4] text-[#475569]",
  },
  LOAN_ISSUED: {
    label: "Loan",
    className: "bg-[#E7F4EC] text-[#1F6B43]",
  },
  LOAN_DUE_REMINDER: {
    label: "Due Soon",
    className: "bg-[#FEF3C7] text-[#92400E]",
  },
  LOAN_OVERDUE: {
    label: "Overdue",
    className: "bg-[#FDE8E8] text-[#B91C1C]",
  },
  LOAN_RETURNED: {
    label: "Returned",
    className: "bg-[#E7F4EC] text-[#1F6B43]",
  },
  FINE_PAID: {
    label: "Fine Paid",
    className: "bg-[#E7F4EC] text-[#1F6B43]",
  },
};

function formatTimestamp(isoString: string): string {
  return new Date(isoString).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function NotificationsFeed({ notifications }: NotificationsFeedProps) {
  const [items, setItems] = useState<SerializedNotification[]>(notifications);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const unreadCount = items.filter((item) => !item.readAt).length;

  function handleMarkRead(notificationId: string) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await markNotificationReadAction(notificationId);
      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }

      const nowIso = new Date().toISOString();
      setItems((prev) =>
        prev.map((item) =>
          item.id === notificationId && !item.readAt
            ? { ...item, readAt: nowIso }
            : item
        )
      );
    });
  }

  function handleMarkAllRead() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await markAllNotificationsReadAction();
      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }

      const nowIso = new Date().toISOString();
      setItems((prev) =>
        prev.map((item) => (item.readAt ? item : { ...item, readAt: nowIso }))
      );
    });
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-white p-5">
        <div>
          <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            Notifications
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
              : "You are all caught up."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleMarkAllRead}
          disabled={unreadCount === 0 || isPending}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-navy)] bg-white px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-blush)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          <span>Mark all as read</span>
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#F5C2C2] bg-[#FDE8E8] px-4 py-3 text-sm font-medium text-[#B91C1C]"
        >
          {errorMessage}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-blush)] p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-[var(--accent-terracotta)]">
            <Bell className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="font-heading mt-4 text-lg font-semibold text-[var(--text-primary)]">
            No notifications yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--text-secondary)]">
            Updates about membership applications, book holds, due-date
            reminders, and fine payments will appear here.
          </p>
          <Link
            href="/catalogue"
            className="mt-5 inline-flex items-center rounded-full bg-[var(--accent-terracotta)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)]"
          >
            Browse Catalogue
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((notification) => {
            const isUnread = !notification.readAt;
            const badge = TYPE_LABELS[notification.type] ?? {
              label: "Update",
              className: "bg-[#EDF1F4] text-[#475569]",
            };

            return (
              <li
                key={notification.id}
                className={`rounded-xl border p-5 transition-colors ${
                  isUnread
                    ? "border-[var(--accent-terracotta)]/40 bg-[var(--bg-blush)]"
                    : "border-[var(--border-subtle)] bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      {isUnread && (
                        <span className="inline-flex items-center rounded-full bg-[var(--accent-terracotta)] px-2 py-0.5 text-[11px] font-semibold text-white">
                          Unread
                        </span>
                      )}
                      {notification.emailSentAt && (
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Emailed</span>
                        </span>
                      )}
                    </div>

                    <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">
                      {notification.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {notification.message}
                    </p>
                    <p className="tabular-nums text-xs text-[var(--text-muted)]">
                      {formatTimestamp(notification.createdAt)}
                    </p>
                  </div>

                  {isUnread && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(notification.id)}
                      disabled={isPending}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-navy)] hover:bg-[var(--bg-blush)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark as read</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
