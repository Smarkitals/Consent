"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { Permission } from "@/lib/auth/rbac";
import { requirePermission } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { allocateNextClientCode } from "@/lib/client-code";
import { DUPLICATE_PAN_MESSAGE, normalizePan } from "@/lib/pan";
import { Prisma } from "@prisma/client";
import { isRecordArchived } from "@/lib/record-protection";

const clientSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  pan: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
});

export async function createClientAction(input: z.infer<typeof clientSchema>) {
  const user = await requirePermission(Permission.clientsCreate);
  const parsed = clientSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid client data" };
  const h = headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  const ua = h.get("user-agent");

  const pan = normalizePan(parsed.data.pan);
  if (pan) {
    const existing = await prisma.client.findUnique({ where: { pan } });
    if (existing) return { ok: false as const, error: DUPLICATE_PAN_MESSAGE };
  }

  let client;
  try {
    client = await prisma.$transaction(async (tx) => {
      const clientCode = await allocateNextClientCode(tx);
      return tx.client.create({
        data: {
          clientCode,
          name: parsed.data.name.trim(),
          email: parsed.data.email.trim().toLowerCase(),
          phone: parsed.data.phone?.trim() || null,
          pan,
          address: parsed.data.address?.trim() || null,
        },
      });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false as const, error: DUPLICATE_PAN_MESSAGE };
    }
    throw e;
  }

  await writeAuditLog(
    {
      eventType: "CLIENT_CREATED",
      entityType: "Client",
      entityId: client.id,
      clientId: client.id,
      metadata: { email: client.email, clientCode: client.clientCode },
      performedByEmail: user.email,
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath("/admin/clients");
  revalidatePath("/admin/dashboard");
  return { ok: true as const, id: client.id, clientCode: client.clientCode };
}

export async function updateClientAction(id: string, input: z.infer<typeof clientSchema>) {
  const user = await requirePermission(Permission.clientsUpdate);
  const parsed = clientSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid client data" };
  const h = headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  const ua = h.get("user-agent");

  const existingClient = await prisma.client.findUnique({
    where: { id },
    select: { archivedAt: true },
  });
  if (!existingClient) return { ok: false as const, error: "Client not found" };
  if (isRecordArchived(existingClient)) {
    return { ok: false as const, error: "Archived clients cannot be edited." };
  }

  const pan = normalizePan(parsed.data.pan);
  if (pan) {
    const existing = await prisma.client.findFirst({
      where: { pan, id: { not: id } },
    });
    if (existing) return { ok: false as const, error: DUPLICATE_PAN_MESSAGE };
  }

  try {
    await prisma.client.update({
      where: { id },
      data: {
        name: parsed.data.name.trim(),
        email: parsed.data.email.trim().toLowerCase(),
        phone: parsed.data.phone?.trim() || null,
        pan,
        address: parsed.data.address?.trim() || null,
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false as const, error: DUPLICATE_PAN_MESSAGE };
    }
    throw e;
  }

  await writeAuditLog(
    {
      eventType: "CLIENT_UPDATED",
      entityType: "Client",
      entityId: id,
      clientId: id,
      performedByEmail: user.email,
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath("/admin/clients");
  revalidatePath(`/admin/clients/${id}`);
  revalidatePath("/admin/dashboard");
  return { ok: true as const };
}
