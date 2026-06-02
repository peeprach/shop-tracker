import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const currencies = await prisma.currency.findMany({ orderBy: { code: "asc" } });
  return NextResponse.json(currencies);
}
