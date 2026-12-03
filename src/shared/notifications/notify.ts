import { Prisma, type Notification } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";

export interface DispatchNotificationInput {
  userId: string;
  type: string;
  title: string;
  message: string;
  idempotencyKey?: string;
}

const DEFAULT_EMAIL_FROM = "Civic Reading Room <noreply@example.com>";
const RESEND_EMAILS_URL = "https://api.resend.com/emails";

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

async function sendResendEmail(
  to: string,
  subject: string,
  text: string,
  apiKey: string
): Promise<boolean> {
  const from = process.env.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM;

  try {
    const response = await fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text,
      }),
    });

    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Creates an in-app Notification in PostgreSQL and optionally sends a
 * transactional email via the Resend REST API when RESEND_API_KEY and the
 * recipient's email are present. Returns null when skipped due to an existing
 * idempotencyKey.
 */
export async function dispatchNotification(
  input: DispatchNotificationInput
): Promise<Notification | null> {
  const idempotencyKey = input.idempotencyKey?.trim() || undefined;

  if (idempotencyKey) {
    const existing = await prisma.notification.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });

    if (existing) {
      return null;
    }
  }

  let notification: Notification;
  try {
    notification = await prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        message: input.message,
        idempotencyKey,
      },
    });
  } catch (error) {
    if (idempotencyKey && isUniqueConstraintError(error)) {
      return null;
    }
    throw error;
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (!resendApiKey) {
    return notification;
  }

  const user = await prisma.userProfile.findUnique({
    where: { id: input.userId },
    select: { email: true },
  });

  const recipientEmail = user?.email?.trim();
  if (!recipientEmail) {
    return notification;
  }

  const sent = await sendResendEmail(
    recipientEmail,
    input.title,
    input.message,
    resendApiKey
  );

  if (!sent) {
    return notification;
  }

  return prisma.notification.update({
    where: { id: notification.id },
    data: { emailSentAt: new Date() },
  });
}
