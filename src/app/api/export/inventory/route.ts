import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function esc(v: string | number | null | undefined): string {
  if (v == null) return "";
  const s = String(v);
  return s.includes(",") || s.includes('"') || s.includes("\n")
    ? `"${s.replace(/"/g, '""')}"`
    : s;
}

export async function GET() {
  const products = await prisma.product.findMany({
    orderBy: { name: "asc" },
    include: { category: true },
  });

  const headers = [
    "Name", "SKU", "Category", "Sub-type",
    "Cost/Unit (THB)", "Listing Price (THB)", "Qty on Hand",
    "Low-stock Alert", "Margin %", "Notes",
  ];

  const rows = products.map((p) => {
    const margin = p.listingPrice > 0
      ? (((p.listingPrice - p.costPerUnit) / p.listingPrice) * 100).toFixed(1)
      : "0";
    return [
      p.name, p.sku ?? "", p.category.name, p.subType ?? "",
      p.costPerUnit, p.listingPrice, p.quantityOnHand,
      p.lowStockAlert, margin, p.notes ?? "",
    ];
  });

  const csv = [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="inventory.csv"',
    },
  });
}
