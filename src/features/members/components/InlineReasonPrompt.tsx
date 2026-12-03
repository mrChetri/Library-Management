"use client";

interface InlineReasonPromptProps {
  inputId: string;
  label: string;
  placeholder: string;
  value: string;
  confirmLabel: string;
  isPending: boolean;
  onChange: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function InlineReasonPrompt({
  inputId,
  label,
  placeholder,
  value,
  confirmLabel,
  isPending,
  onChange,
  onConfirm,
  onCancel,
}: InlineReasonPromptProps) {
  return (
    <div className="inline-flex flex-wrap items-center justify-end gap-2">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <input
        id={inputId}
        type="text"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-2 focus:outline-[var(--border-navy)]"
      />
      <button
        type="button"
        disabled={isPending}
        onClick={onConfirm}
        className="cursor-pointer rounded-lg bg-[var(--status-danger-text)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
      >
        {confirmLabel}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
      >
        Cancel
      </button>
    </div>
  );
}
