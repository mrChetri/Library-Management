import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "../route";

const mockVerify = vi.fn();
const mockUpdateMany = vi.fn();

vi.mock("svix", () => ({
  Webhook: class MockWebhook {
    verify(payload: string, headers: Record<string, string>) {
      return mockVerify(payload, headers);
    }
  },
}));

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    userProfile: {
      updateMany: (...args: unknown[]) => mockUpdateMany(...args),
    },
  },
}));

function makeWebhookRequest(
  body: unknown,
  headers: Record<string, string> = {
    "svix-id": "msg_123",
    "svix-timestamp": "1700000000",
    "svix-signature": "v1,sig",
  }
) {
  return new Request("http://localhost:3000/api/webhooks/clerk", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("Clerk webhook POST /api/webhooks/clerk", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CLERK_WEBHOOK_SECRET = "whsec_test_secret";
  });

  it("returns 500 when CLERK_WEBHOOK_SECRET is not configured", async () => {
    delete process.env.CLERK_WEBHOOK_SECRET;
    const req = makeWebhookRequest({ type: "user.deleted", data: { id: "u_1" } });

    const res = await POST(req);
    expect(res.status).toBe(500);
  });

  it("returns 400 when svix headers are missing", async () => {
    const req = makeWebhookRequest({ type: "user.deleted", data: { id: "u_1" } }, {});

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 when svix signature verification fails", async () => {
    mockVerify.mockImplementation(() => {
      throw new Error("Invalid signature");
    });
    const req = makeWebhookRequest({ type: "user.deleted", data: { id: "u_1" } });

    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(mockUpdateMany).not.toHaveBeenCalled();
  });

  it("anonymizes and soft-archives UserProfile on verified user.deleted event", async () => {
    mockVerify.mockReturnValue({
      type: "user.deleted",
      data: { id: "user_deleted_1" },
    });
    mockUpdateMany.mockResolvedValue({ count: 1 });

    const req = makeWebhookRequest({
      type: "user.deleted",
      data: { id: "user_deleted_1" },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(mockUpdateMany).toHaveBeenCalledWith({
      where: {
        clerkUserId: "user_deleted_1",
        archivedAt: null,
      },
      data: {
        archivedAt: expect.any(Date),
        email: null,
        fullName: "Deleted User",
        phoneNumber: null,
        address: null,
      },
    });
  });

  it("returns 200 without modifying profiles for unhandled event types", async () => {
    mockVerify.mockReturnValue({
      type: "session.created",
      data: { id: "sess_1" },
    });

    const req = makeWebhookRequest({ type: "session.created", data: { id: "sess_1" } });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(mockUpdateMany).not.toHaveBeenCalled();
  });
});
