import path from "path";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";

function resolveDbUrl(rawUrl: string) {
  if (rawUrl.startsWith("file:./") || rawUrl.startsWith("file:../")) {
    return `file:${path.resolve(rawUrl.replace("file:", ""))}`;
  }
  return rawUrl;
}

function createPrismaClient() {
  const url = resolveDbUrl(process.env.DATABASE_URL ?? "file:./prisma/dev.db");
  const adapter = new PrismaLibSql({ url });
  return new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
