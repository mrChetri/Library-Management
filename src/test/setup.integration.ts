import fs from "node:fs";
import path from "node:path";
import { afterAll } from "vitest";
import { prisma } from "@/shared/db/prisma";

function loadEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const parsed: Record<string, string> = {};
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    parsed[key] = value;
  }

  return parsed;
}

const rootDir = process.cwd();
const envVars = {
  ...loadEnvFile(path.join(rootDir, ".env")),
  ...loadEnvFile(path.join(rootDir, ".env.test.local")),
};

const prodDbUrl = process.env.DATABASE_URL ?? envVars.DATABASE_URL;
const testDbUrl = process.env.TEST_DATABASE_URL ?? envVars.TEST_DATABASE_URL;

if (!testDbUrl) {
  throw new Error(
    'TEST_DATABASE_URL is not set. Add TEST_DATABASE_URL="postgresql://..." (your Neon testing branch URL) to .env before running integration tests.',
  );
}

if (prodDbUrl && testDbUrl === prodDbUrl) {
  throw new Error(
    "Safety abort: TEST_DATABASE_URL matches DATABASE_URL. Point TEST_DATABASE_URL to your isolated Neon testing branch.",
  );
}

// Force PrismaClient (src/shared/db/prisma.ts) to connect to the testing branch.
process.env.DATABASE_URL = testDbUrl;

afterAll(async () => {
  await prisma.$disconnect();
});
