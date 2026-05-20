/**
 * Runtime Prisma client only — no migrate/db push/reset here.
 * Schema changes: prisma/README.md
 */
import { PrismaClient } from "@prisma/client";
import { assertRequiredEnv } from "@/lib/env";
import { HARD_DELETE_BLOCKED_MODELS } from "@/lib/record-protection";
import { devLog } from "@/lib/dev-log";

assertRequiredEnv();

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const client = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

  client.$use(async (params, next) => {
    const model = params.model ?? "";

    if (params.action === "delete" || params.action === "deleteMany") {
      if (HARD_DELETE_BLOCKED_MODELS.has(model)) {
        devLog(`[prisma] Blocked hard delete on ${model}`);
        throw new Error(
          `Hard delete is disabled for ${model}. Use archive instead — records and audit history are retained.`
        );
      }
    }

    if (model === "AuditLog" && (params.action === "update" || params.action === "updateMany")) {
      devLog("[prisma] Blocked audit log update — append-only");
      throw new Error("Audit logs are append-only and cannot be modified.");
    }

    return next(params);
  });

  return client;
}

/** Reuse one client per runtime (dev HMR + serverless warm instances). */
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = prisma;
