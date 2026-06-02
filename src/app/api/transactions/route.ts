import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const type = searchParams.get("type");
  const categoryId = searchParams.get("categoryId");
  const channel = searchParams.get("channel");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const search = searchParams.get("search");
  const isTemplate = searchParams.get("isTemplate");

  const transactions = await prisma.transaction.findMany({
    where: {
      ...(isTemplate !== null && { isTemplate: isTemplate === "true" }),
      ...(type && { type }),
      ...(categoryId && { categoryId: parseInt(categoryId) }),
      ...(channel && { channel }),
      ...(from || to
        ? {
            date: {
              ...(from && { gte: new Date(from) }),
              ...(to && { lte: new Date(to + "T23:59:59") }),
            },
          }
        : {}),
      ...(search && {
        OR: [
          { description: { contains: search } },
          { notes: { contains: search } },
        ],
      }),
    },
    include: {
      category: true,
      currency: true,
      product: true,
    },
    orderBy: { date: "desc" },
  });

  return NextResponse.json(transactions);
}

export async function POST(req: Request) {
  const body = await req.json();

  const {
    date,
    type,
    categoryId,
    productId,
    description,
    channel,
    originalAmount,
    currencyCode,
    exchangeRate,
    rateIsManual,
    amountTHB,
    shopeeCommission,
    shopeeCommissionAmt,
    shopeeTxnFee,
    shopeeOtherFees,
    netAmountTHB,
    outboundShippingTHB,
    shippingPaidBy,
    notes,
    isTemplate,
    templateName,
  } = body;

  const transaction = await prisma.transaction.create({
    data: {
      date: new Date(date),
      type,
      categoryId: parseInt(categoryId),
      productId: productId ? parseInt(productId) : null,
      description,
      channel: channel ?? "other",
      originalAmount: parseFloat(originalAmount),
      currencyCode,
      exchangeRate: parseFloat(exchangeRate),
      rateIsManual: Boolean(rateIsManual),
      amountTHB: parseFloat(amountTHB),
      shopeeCommission: shopeeCommission != null ? parseFloat(shopeeCommission) : null,
      shopeeCommissionAmt: shopeeCommissionAmt != null ? parseFloat(shopeeCommissionAmt) : null,
      shopeeTxnFee: shopeeTxnFee != null ? parseFloat(shopeeTxnFee) : null,
      shopeeOtherFees: shopeeOtherFees != null ? parseFloat(shopeeOtherFees) : null,
      netAmountTHB: netAmountTHB != null ? parseFloat(netAmountTHB) : null,
      outboundShippingTHB: outboundShippingTHB != null ? parseFloat(outboundShippingTHB) : null,
      shippingPaidBy: shippingPaidBy ?? null,
      notes: notes ?? null,
      isTemplate: Boolean(isTemplate),
      templateName: templateName ?? null,
    },
    include: { category: true, currency: true, product: true },
  });

  // Auto-decrement stock if it's an income (sale) with a product
  if (type === "income" && productId) {
    await prisma.product.update({
      where: { id: parseInt(productId) },
      data: { quantityOnHand: { decrement: 1 } },
    });
  }

  return NextResponse.json(transaction, { status: 201 });
}
