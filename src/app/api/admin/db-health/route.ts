import { NextResponse } from "next/server";
import { checkDbHealth } from "@/lib/db-health";

export const dynamic = "force-dynamic";

export async function GET() {
  const health = await checkDbHealth();
  return NextResponse.json(health);
}
