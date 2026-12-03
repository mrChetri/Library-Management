import { NextResponse } from "next/server";
import { runDailyMaintenance } from "@/features/notifications/services/dailyMaintenanceService";

export const dynamic = "force-dynamic";

function extractProvidedSecret(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice("Bearer ".length).trim();
    if (token) {
      return token;
    }
  }

  const headerSecret = request.headers.get("x-cron-secret")?.trim();
  return headerSecret || null;
}

async function handleDailyMaintenance(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured" },
      { status: 500 }
    );
  }

  const providedSecret = extractProvidedSecret(request);
  if (!providedSecret || providedSecret !== cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await runDailyMaintenance();
  return NextResponse.json({ ok: true, ...summary }, { status: 200 });
}

export async function GET(request: Request) {
  return handleDailyMaintenance(request);
}

export async function POST(request: Request) {
  return handleDailyMaintenance(request);
}
