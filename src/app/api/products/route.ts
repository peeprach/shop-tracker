import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const products = await prisma.product.findMany({
    orderBy: { name: "asc" },
    include: { category: true },
  });
  return NextResponse.json(products);
}

export async function POST(req: Request) {
  const body = await req.json();
  const product = await prisma.product.create({
    data: {
      name: body.name,
      sku: body.sku || null,
      categoryId: parseInt(body.categoryId),
      subType: body.subType || null,
      costPerUnit: parseFloat(body.costPerUnit ?? 0),
      listingPrice: parseFloat(body.listingPrice ?? 0),
      quantityOnHand: parseInt(body.quantityOnHand ?? 0),
      lowStockAlert: parseInt(body.lowStockAlert ?? 3),
      notes: body.notes || null,
    },
    include: { category: true },
  });
  return NextResponse.json(product, { status: 201 });
}
