import { NextResponse } from "next/server";
import { AuthError, requireStaff } from "@/shared/auth/guards";
import { createCloudinaryUploadSignature } from "@/features/inventory/services/cloudinarySign";

export async function POST() {
  try {
    await requireStaff();
    const payload = createCloudinaryUploadSignature();
    return NextResponse.json(payload);
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unable to generate upload signature" },
      { status: 500 }
    );
  }
}
