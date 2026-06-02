import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const batches = await prisma.importBatch.findMany({
    orderBy: { date: "desc" },
    include: {
      items: { include: { product: true } },
    },
  });
  return NextResponse.json(batches);
}

export async function POST(req: Request) {
  const body = await req.json();

  const {
    date,
    supplier,
    description,
    totalItemCostTHB,
    intlShippingTHB,
    customsTaxTHB,
    domesticShippingTHB,
    splitMethod,
    notes,
    items, // [{ productId, quantity, itemPriceTHB }]
  } = body;

  const itemCost = parseFloat(totalItemCostTHB ?? 0);
  const intlShip = parseFloat(intlShippingTHB ?? 0);
  const customs = parseFloat(customsTaxTHB ?? 0);
  const domShip = parseFloat(domesticShippingTHB ?? 0);
  const totalLanded = itemCost + intlShip + customs + domShip;
  const totalUnits = items.reduce((s: number, i: { quantity: number }) => s + parseInt(String(i.quantity)), 0);

  // Calculate per-unit landed cost
  const enrichedItems = items.map((item: { productId: number; quantity: number; itemPriceTHB: number }) => {
    const qty = parseInt(String(item.quantity));
    const priceTHB = parseFloat(String(item.itemPriceTHB ?? 0));
    let costPerUnit: number;

    if (splitMethod === "weighted" && itemCost > 0) {
      // Share of overhead proportional to item's share of total item cost
      const itemShare = priceTHB / itemCost;
      const overhead = intlShip + customs + domShip;
      costPerUnit = (priceTHB + itemShare * overhead) / qty;
    } else {
      // Even split: total landed / total units
      costPerUnit = totalUnits > 0 ? totalLanded / totalUnits : 0;
    }

    return { ...item, costPerUnit };
  });

  // Create batch + items in a transaction
  const batch = await prisma.$transaction(async (tx) => {
    const created = await tx.importBatch.create({
      data: {
        date: new Date(date),
        supplier: supplier || null,
        description: description || null,
        totalItemCostTHB: itemCost,
        intlShippingTHB: intlShip,
        customsTaxTHB: customs,
        domesticShippingTHB: domShip,
        totalLandedCostTHB: totalLanded,
        splitMethod: splitMethod ?? "even",
        notes: notes || null,
        items: {
          create: enrichedItems.map((i: { productId: number; quantity: number; itemPriceTHB: number; costPerUnit: number }) => ({
            productId: parseInt(String(i.productId)),
            quantity: parseInt(String(i.quantity)),
            itemPriceTHB: parseFloat(String(i.itemPriceTHB ?? 0)),
            costPerUnitTHB: i.costPerUnit,
          })),
        },
      },
      include: { items: { include: { product: true } } },
    });

    // Update each product: increment stock and update costPerUnit
    for (const item of enrichedItems) {
      await tx.product.update({
        where: { id: parseInt(String(item.productId)) },
        data: {
          quantityOnHand: { increment: parseInt(String(item.quantity)) },
          costPerUnit: item.costPerUnit,
        },
      });
    }

    return created;
  });

  return NextResponse.json(batch, { status: 201 });
}
