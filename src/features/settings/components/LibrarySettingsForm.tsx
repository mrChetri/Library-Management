"use client";

import { useState, useTransition } from "react";
import { Save } from "lucide-react";
import { updateLibrarySettingsAction } from "../actions/settingsActions";
import type { LibrarySettingsSnapshot } from "../services/settingsService";

interface LibrarySettingsFormProps {
  initialSettings: LibrarySettingsSnapshot;
}

export function LibrarySettingsForm({
  initialSettings,
}: LibrarySettingsFormProps) {
  const [dailyFineRate, setDailyFineRate] = useState(
    String(initialSettings.dailyFineRate)
  );
  const [holdExpiryDays, setHoldExpiryDays] = useState(
    String(initialSettings.holdExpiryDays)
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await updateLibrarySettingsAction({
        dailyFineRate: Number(dailyFineRate),
        holdExpiryDays: Number(holdExpiryDays),
      });

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      setStatusMessage(
        "Library settings saved. Changes apply prospectively to new holds and overdue fines."
      );
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
          Library Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Configure global fine rates and hold expiry windows. Updates apply
          prospectively without altering existing Fine or BorrowRequest records.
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

      <form
        onSubmit={handleSubmit}
        className="max-w-xl space-y-5 rounded-xl border border-[var(--border-subtle)] bg-white p-6"
      >
        <div>
          <label
            htmlFor="dailyFineRate"
            className="block text-sm font-semibold text-[var(--text-primary)]"
          >
            Daily Overdue Fine Rate (₹ / day)
          </label>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Whole rupee amount charged per overdue day (minimum 0).
          </p>
          <input
            id="dailyFineRate"
            name="dailyFineRate"
            type="number"
            min={0}
            step={1}
            required
            value={dailyFineRate}
            onChange={(event) => setDailyFineRate(event.target.value)}
            className="mt-2 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm tabular-nums text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="holdExpiryDays"
            className="block text-sm font-semibold text-[var(--text-primary)]"
          >
            Hold Expiry Window (days)
          </label>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Number of days an approved BorrowRequest hold remains valid for
            desk pickup (minimum 1).
          </p>
          <input
            id="holdExpiryDays"
            name="holdExpiryDays"
            type="number"
            min={1}
            step={1}
            required
            value={holdExpiryDays}
            onChange={(event) => setHoldExpiryDays(event.target.value)}
            className="mt-2 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm tabular-nums text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-terracotta)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {isPending ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
