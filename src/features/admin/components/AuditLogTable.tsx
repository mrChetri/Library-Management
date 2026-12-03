import type { AuditLogEntryRow } from "../services/auditQueryService";

interface AuditLogTableProps {
  logs: AuditLogEntryRow[];
}

function formatTimestamp(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function AuditLogTable({ logs }: AuditLogTableProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
          Audit Log Viewer
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Immutable record of sensitive governance, circulation, fine, and
          member status actions.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
        {logs.length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--text-secondary)]">
            No audit events recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {logs.map((entry) => (
                  <tr
                    key={entry.id}
                    className="align-top hover:bg-[var(--bg-blush)]/30"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-[var(--text-secondary)]">
                      {formatTimestamp(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--text-primary)]">
                        {entry.actor.fullName ?? entry.actor.email ?? "Staff"}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {entry.actor.role}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-[#EDF1F4] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {entry.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {entry.entityType}
                      </div>
                      <div className="font-mono text-[var(--text-muted)]">
                        {entry.entityId}
                      </div>
                    </td>
                    <td className="max-w-xs px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">
                      {entry.metadata ? JSON.stringify(entry.metadata) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
