import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [
    categories, currencies, products, transactions,
    importBatches, importBatchItems, exchangeRateCache, settings,
  ] = await Promise.all([
    prisma.category.findMany(),
    prisma.currency.findMany(),
    prisma.product.findMany(),
    prisma.transaction.findMany(),
    prisma.importBatch.findMany(),
    prisma.importBatchItem.findMany(),
    prisma.exchangeRateCache.findMany(),
    prisma.settings.findMany(),
  ]);

  const backup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      categories, currencies, products, transactions,
      importBatches, importBatchItems, exchangeRateCache, settings,
    },
  };

  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="shop-tracker-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
