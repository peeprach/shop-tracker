import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

export async function POST(req: Request) {
  let backup: { version: number; data: Record<string, Row[]> };
  try {
    backup = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (backup.version !== 1 || !backup.data) {
    return NextResponse.json({ error: "Unrecognised backup format" }, { status: 400 });
  }

  const d = backup.data;

  await prisma.$transaction(async (tx) => {
    // Delete in FK-safe order (children first)
    await tx.importBatchItem.deleteMany();
    await tx.importBatch.deleteMany();
    await tx.transaction.deleteMany();
    await tx.product.deleteMany();
    await tx.exchangeRateCache.deleteMany();
    await tx.currency.deleteMany();
    await tx.category.deleteMany();
    await tx.settings.deleteMany();

    // Helper to strip relation objects, keep only scalar fields
    function scalars(row: Row, omit: string[] = []): Row {
      const out: Row = {};
      for (const [k, v] of Object.entries(row)) {
        if (omit.includes(k)) continue;
        if (v === null || typeof v !== "object" || v instanceof Date) {
          out[k] = v;
        } else if (typeof v === "object" && !Array.isArray(v)) {
          // skip nested objects (relations) — keep primitive objects that are Date-like
          const str = Object.prototype.toString.call(v);
          if (str === "[object Object]") continue;
          out[k] = v;
        }
      }
      return out;
    }

    // Restore rows stripped of relation fields; cast needed since backup JSON is untyped
    /* eslint-disable @typescript-eslint/no-explicit-any */
    for (const row of (d.categories ?? [])) await tx.category.create({ data: scalars(row, ["products", "transactions"]) as any });
    for (const row of (d.currencies ?? [])) await tx.currency.create({ data: scalars(row, ["transactions", "rateCache"]) as any });
    for (const row of (d.products ?? [])) await tx.product.create({ data: scalars(row, ["category", "transactions", "importItems"]) as any });
    for (const row of (d.exchangeRateCache ?? [])) await tx.exchangeRateCache.create({ data: scalars(row, ["currency"]) as any });
    for (const row of (d.transactions ?? [])) await tx.transaction.create({ data: scalars(row, ["category", "currency", "product"]) as any });
    for (const row of (d.importBatches ?? [])) await tx.importBatch.create({ data: scalars(row, ["items"]) as any });
    for (const row of (d.importBatchItems ?? [])) await tx.importBatchItem.create({ data: scalars(row, ["importBatch", "product"]) as any });
    for (const row of (d.settings ?? [])) await tx.settings.create({ data: scalars(row) as any });
    /* eslint-enable @typescript-eslint/no-explicit-any */
  });

  return NextResponse.json({ ok: true, restoredAt: new Date().toISOString() });
}
