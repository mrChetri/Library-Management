"use client";

import { useState, useTransition } from "react";
import { submitMembershipApplicationAction } from "../actions/memberActions";
import { membershipApplicationSchema } from "../schemas/memberSchema";

interface MembershipApplicationFormProps {
  initialFullName?: string;
  initialPhoneNumber?: string;
  initialAddress?: string;
  submitLabel?: string;
}

interface FieldErrors {
  fullName?: string;
  phoneNumber?: string;
  address?: string;
}

export function MembershipApplicationForm({
  initialFullName = "",
  initialPhoneNumber = "",
  initialAddress = "",
  submitLabel = "Submit Application",
}: MembershipApplicationFormProps) {
  const [fullName, setFullName] = useState(initialFullName);
  const [phoneNumber, setPhoneNumber] = useState(initialPhoneNumber);
  const [address, setAddress] = useState(initialAddress);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = membershipApplicationSchema.safeParse({
      fullName,
      phoneNumber,
      address,
    });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    startTransition(async () => {
      const result = await submitMembershipApplicationAction(parsed.data);
      if (!result.ok) {
        setErrorMessage(result.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
      <div>
        <label
          htmlFor="membership-full-name"
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          Full Name
        </label>
        <input
          id="membership-full-name"
          type="text"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="e.g., Asha Rao"
          aria-invalid={Boolean(fieldErrors.fullName)}
          className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none ${
            fieldErrors.fullName
              ? "border-[var(--status-danger-text)]"
              : "border-[var(--border-subtle)]"
          }`}
        />
        {fieldErrors.fullName && (
          <p className="mt-1 text-xs font-medium text-[var(--status-danger-text)]">
            {fieldErrors.fullName}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="membership-phone"
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          Phone Number
        </label>
        <input
          id="membership-phone"
          type="tel"
          value={phoneNumber}
          onChange={(event) => setPhoneNumber(event.target.value)}
          placeholder="e.g., +91 98765 43210"
          aria-invalid={Boolean(fieldErrors.phoneNumber)}
          className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none ${
            fieldErrors.phoneNumber
              ? "border-[var(--status-danger-text)]"
              : "border-[var(--border-subtle)]"
          }`}
        />
        {fieldErrors.phoneNumber && (
          <p className="mt-1 text-xs font-medium text-[var(--status-danger-text)]">
            {fieldErrors.phoneNumber}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="membership-address"
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          Residential Address
        </label>
        <textarea
          id="membership-address"
          rows={3}
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          placeholder="House/Flat no., Street, Locality"
          aria-invalid={Boolean(fieldErrors.address)}
          className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none ${
            fieldErrors.address
              ? "border-[var(--status-danger-text)]"
              : "border-[var(--border-subtle)]"
          }`}
        />
        {fieldErrors.address && (
          <p className="mt-1 text-xs font-medium text-[var(--status-danger-text)]">
            {fieldErrors.address}
          </p>
        )}
      </div>

      {errorMessage && (
        <p className="text-sm font-medium text-[var(--status-danger-text)]">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="cursor-pointer rounded-lg bg-[var(--accent-terracotta)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-60"
      >
        {isPending ? "Submitting..." : submitLabel}
      </button>
    </form>
  );
}
