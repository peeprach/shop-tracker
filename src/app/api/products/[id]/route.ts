import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const product = await prisma.product.update({
    where: { id: parseInt(id) },
    data: {
      ...(body.name !== undefined && { name: body.name }),
      ...(body.sku !== undefined && { sku: body.sku || null }),
      ...(body.categoryId !== undefined && { categoryId: parseInt(body.categoryId) }),
      ...(body.subType !== undefined && { subType: body.subType || null }),
      ...(body.costPerUnit !== undefined && { costPerUnit: parseFloat(body.costPerUnit) }),
      ...(body.listingPrice !== undefined && { listingPrice: parseFloat(body.listingPrice) }),
      ...(body.quantityOnHand !== undefined && { quantityOnHand: parseInt(body.quantityOnHand) }),
      ...(body.lowStockAlert !== undefined && { lowStockAlert: parseInt(body.lowStockAlert) }),
      ...(body.notes !== undefined && { notes: body.notes || null }),
    },
    include: { category: true },
  });
  return NextResponse.json(product);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.product.delete({ where: { id: parseInt(id) } });
  return NextResponse.json({ ok: true });
}

// Profit stats for a single product
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const pid = parseInt(id);

  const product = await prisma.product.findUniqueOrThrow({
    where: { id: pid },
    include: { category: true },
  });

  const saleTxs = await prisma.transaction.findMany({
    where: { productId: pid, type: "income" },
    orderBy: { date: "desc" },
  });

  const totalUnits = saleTxs.length;
  const totalRevenue = saleTxs.reduce((s, t) => s + (t.netAmountTHB ?? t.amountTHB), 0);
  const avgSalePrice = totalUnits > 0 ? totalRevenue / totalUnits : product.listingPrice;
  const profitPerUnit = avgSalePrice - product.costPerUnit;
  const marginPct = avgSalePrice > 0 ? (profitPerUnit / avgSalePrice) * 100 : 0;

  return NextResponse.json({
    product,
    stats: {
      totalUnitsSold: totalUnits,
      totalRevenueTHB: totalRevenue,
      avgSalePriceTHB: avgSalePrice,
      costPerUnitTHB: product.costPerUnit,
      profitPerUnitTHB: profitPerUnit,
      marginPct,
    },
  });
}
