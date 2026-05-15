"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaffUser } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { allocateNextClientCode } from "@/lib/client-code";

const clientSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  pan: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
});

export async function createClientAction(input: z.infer<typeof clientSchema>) {
  const user = await requireStaffUser();
  const parsed = clientSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid client data" };
  const h = headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  const ua = h.get("user-agent");

  const client = await prisma.$transaction(async (tx) => {
    const clientCode = await allocateNextClientCode(tx);
    return tx.client.create({
      data: {
        clientCode,
        name: parsed.data.name.trim(),
        email: parsed.data.email.trim().toLowerCase(),
        phone: parsed.data.phone?.trim() || null,
        pan: parsed.data.pan?.trim().toUpperCase() || null,
        address: parsed.data.address?.trim() || null,
      },
    });
  });

  await writeAuditLog(
    {
      entityType: "Client",
      entityId: client.id,
      action: "CLIENT_CREATED",
      details: { email: client.email, clientCode: client.clientCode },
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath("/admin/clients");
  revalidatePath("/admin/dashboard");
  return { ok: true as const, id: client.id, clientCode: client.clientCode };
}

export async function updateClientAction(id: string, input: z.infer<typeof clientSchema>) {
  const user = await requireStaffUser();
  const parsed = clientSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid client data" };
  const h = headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  const ua = h.get("user-agent");

  await prisma.client.update({
    where: { id },
    data: {
      name: parsed.data.name.trim(),
      email: parsed.data.email.trim().toLowerCase(),
      phone: parsed.data.phone?.trim() || null,
      pan: parsed.data.pan?.trim().toUpperCase() || null,
      address: parsed.data.address?.trim() || null,
    },
  });

  await writeAuditLog(
    { entityType: "Client", entityId: id, action: "CLIENT_UPDATED" },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath("/admin/clients");
  revalidatePath(`/admin/clients/${id}`);
  revalidatePath("/admin/dashboard");
  return { ok: true as const };
}
