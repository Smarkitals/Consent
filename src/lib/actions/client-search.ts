"use server";

import { prisma } from "@/lib/prisma";
import { activeClientWhere } from "@/lib/record-protection";

export async function searchClientsAction(query: string) {
  const q = query.trim();
  if (!q) {
    const rows = await prisma.client.findMany({
      where: activeClientWhere(),
      orderBy: { name: "asc" },
      take: 30,
      select: { id: true, clientCode: true, name: true, email: true, pan: true },
    });
    return { ok: true as const, clients: rows };
  }

  const clients = await prisma.client.findMany({
    where: {
      ...activeClientWhere(),
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { pan: { contains: q.toUpperCase(), mode: "insensitive" } },
        { clientCode: { contains: q.toUpperCase(), mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    },
    orderBy: { name: "asc" },
    take: 30,
    select: { id: true, clientCode: true, name: true, email: true, pan: true },
  });

  return { ok: true as const, clients };
}
