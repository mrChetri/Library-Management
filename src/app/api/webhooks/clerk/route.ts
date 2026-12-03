import { Webhook } from "svix";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";

const clerkWebhookEventSchema = z.object({
  type: z.string(),
  data: z
    .object({
      id: z.string().optional(),
    })
    .optional(),
});

/**
 * Handles verified Clerk webhook events. On `user.deleted`, soft-archives and
 * anonymizes the local UserProfile while preserving linked relational records.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Webhook secret is not configured" },
      { status: 500 }
    );
  }

  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: "Missing svix verification headers" },
      { status: 400 }
    );
  }

  const payload = await request.text();
  const webhook = new Webhook(webhookSecret);

  let rawEvent: unknown;
  try {
    rawEvent = webhook.verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 400 }
    );
  }

  const parsedEvent = clerkWebhookEventSchema.safeParse(rawEvent);
  if (!parsedEvent.success) {
    return NextResponse.json(
      { error: "Malformed webhook payload" },
      { status: 400 }
    );
  }

  const event = parsedEvent.data;
  if (event.type === "user.deleted" && event.data?.id) {
    await prisma.userProfile.updateMany({
      where: {
        clerkUserId: event.data.id,
        archivedAt: null,
      },
      data: {
        archivedAt: new Date(),
        email: null,
        fullName: "Deleted User",
        phoneNumber: null,
        address: null,
      },
    });
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
