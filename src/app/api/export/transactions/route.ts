import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function esc(v: string | number | null | undefined): string {
  if (v == null) return "";
  const s = String(v);
  return s.includes(",") || s.includes('"') || s.includes("\n")
    ? `"${s.replace(/"/g, '""')}"`
    : s;
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const transactions = await prisma.transaction.findMany({
    where: {
      isTemplate: false,
      ...(from || to
        ? {
            date: {
              ...(from && { gte: new Date(from) }),
              ...(to && { lte: new Date(to + "T23:59:59") }),
            },
          }
        : {}),
    },
    include: { category: true, currency: true, product: true },
    orderBy: { date: "asc" },
  });

  const headers = [
    "Date", "Type", "Category", "Product", "Description", "Channel",
    "Original Amount", "Currency", "Exchange Rate", "Amount (THB)",
    "Shopee Commission %", "Commission (THB)", "Txn Fee (THB)", "Other Fees (THB)",
    "Net Amount (THB)", "Outbound Shipping (THB)", "Shipping Paid By",
    "Rate Manual", "Notes",
  ];

  const rows = transactions.map((t) => [
    new Date(t.date).toISOString().split("T")[0],
    t.type,
    t.category.name,
    t.product?.name ?? "",
    t.description,
    t.channel,
    t.originalAmount,
    t.currencyCode,
    t.exchangeRate,
    t.amountTHB,
    t.shopeeCommission ?? "",
    t.shopeeCommissionAmt ?? "",
    t.shopeeTxnFee ?? "",
    t.shopeeOtherFees ?? "",
    t.netAmountTHB ?? t.amountTHB,
    t.outboundShippingTHB ?? "",
    t.shippingPaidBy ?? "",
    t.rateIsManual ? "yes" : "no",
    t.notes ?? "",
  ]);

  const csv = [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="transactions.csv"',
    },
  });
}
