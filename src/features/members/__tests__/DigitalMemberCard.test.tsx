import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import type { UserProfile } from "@prisma/client";
import { DigitalMemberCard } from "../components/DigitalMemberCard";

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: "prof_1",
    clerkUserId: "user_1",
    email: "asha@example.com",
    fullName: "Asha Rao",
    phoneNumber: "9876543210",
    address: "14 Heritage Lane",
    role: "MEMBER",
    membershipStatus: "APPROVED",
    membershipNumber: "LIB-2026-0001",
    rejectionReason: null,
    suspendedReason: null,
    archivedAt: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

describe("DigitalMemberCard", () => {
  it("renders membershipNumber, full name, APPROVED badge, and desk instruction for approved members", () => {
    render(<DigitalMemberCard profile={makeProfile()} />);

    expect(screen.getByText("LIB-2026-0001")).toBeInTheDocument();
    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    expect(screen.getByText("APPROVED")).toBeInTheDocument();
    expect(
      screen.getByText(/Present this card at the library desk/i)
    ).toBeInTheDocument();
  });

  it("renders unavailable notice when member is not APPROVED", () => {
    render(
      <DigitalMemberCard
        profile={makeProfile({
          membershipStatus: "PENDING",
          membershipNumber: null,
        })}
      />
    );

    expect(
      screen.getByText("Digital Member Card Unavailable")
    ).toBeInTheDocument();
  });
});
