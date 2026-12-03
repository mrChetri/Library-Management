import { PrismaClient } from "@prisma/client";
import { bootstrapLibraryFoundation } from "../src/features/settings/services/bootstrap";

const prisma = new PrismaClient();

async function main() {
  await bootstrapLibraryFoundation(
    prisma,
    process.env.INITIAL_SUPER_ADMIN_CLERK_ID
  );
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
