import "dotenv/config";
import path from "path";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "../src/generated/prisma/client";

const rawUrl = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
const url = rawUrl.startsWith("file:./") || rawUrl.startsWith("file:../")
  ? `file:${path.resolve(rawUrl.replace("file:", ""))}`
  : rawUrl;
const adapter = new PrismaLibSql({ url });
const prisma = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  // Currencies
  await Promise.all([
    prisma.currency.upsert({ where: { code: "THB" }, update: {}, create: { code: "THB", name: "Thai Baht", symbol: "฿", isBase: true } }),
    prisma.currency.upsert({ where: { code: "JPY" }, update: {}, create: { code: "JPY", name: "Japanese Yen", symbol: "¥", isBase: false } }),
    prisma.currency.upsert({ where: { code: "USD" }, update: {}, create: { code: "USD", name: "US Dollar", symbol: "$", isBase: false } }),
    prisma.currency.upsert({ where: { code: "CNY" }, update: {}, create: { code: "CNY", name: "Chinese Yuan", symbol: "¥", isBase: false } }),
  ]);

  // Categories
  const cats = await Promise.all([
    prisma.category.upsert({ where: { name: "Gunpla" }, update: {}, create: { name: "Gunpla", type: "both" } }),
    prisma.category.upsert({ where: { name: "Model Kits" }, update: {}, create: { name: "Model Kits", type: "both" } }),
    prisma.category.upsert({ where: { name: "One Piece Cards" }, update: {}, create: { name: "One Piece Cards", type: "both" } }),
    prisma.category.upsert({ where: { name: "Import Shipping" }, update: {}, create: { name: "Import Shipping", type: "expense" } }),
    prisma.category.upsert({ where: { name: "Outbound Shipping" }, update: {}, create: { name: "Outbound Shipping", type: "expense" } }),
    prisma.category.upsert({ where: { name: "Shopee Fees" }, update: {}, create: { name: "Shopee Fees", type: "expense" } }),
    prisma.category.upsert({ where: { name: "Ads" }, update: {}, create: { name: "Ads", type: "expense" } }),
    prisma.category.upsert({ where: { name: "Packing Supplies" }, update: {}, create: { name: "Packing Supplies", type: "expense" } }),
    prisma.category.upsert({ where: { name: "Other" }, update: {}, create: { name: "Other", type: "both" } }),
  ]);

  const [gunpla, modelKits, opCards] = cats;

  // Default settings
  await prisma.settings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      shopeeCommissionPct: 3.0,
      shopeeTxnFeePct: 2.0,
      shopeeOtherFeesPct: 0.0,
      defaultCurrencyCode: "THB",
      defaultChannel: "shopee",
    },
  });

  // Sample products
  const hgZaku = await prisma.product.upsert({
    where: { sku: "HGUC-ZAKU-II" },
    update: {},
    create: {
      name: "HGUC 1/144 MS-06 Zaku II",
      sku: "HGUC-ZAKU-II",
      categoryId: gunpla.id,
      subType: "HG",
      costPerUnit: 420,
      listingPrice: 650,
      quantityOnHand: 8,
      lowStockAlert: 3,
    },
  });

  const mgWingZero = await prisma.product.upsert({
    where: { sku: "MG-WING-ZERO-EW" },
    update: {},
    create: {
      name: "MG 1/100 Wing Gundam Zero EW",
      sku: "MG-WING-ZERO-EW",
      categoryId: gunpla.id,
      subType: "MG",
      costPerUnit: 1150,
      listingPrice: 1699,
      quantityOnHand: 4,
      lowStockAlert: 2,
    },
  });

  const opBooster = await prisma.product.upsert({
    where: { sku: "OP-EB01-BOX" },
    update: {},
    create: {
      name: "One Piece Card Game EB-01 Extra Booster Box",
      sku: "OP-EB01-BOX",
      categoryId: opCards.id,
      subType: "sealed box",
      costPerUnit: 2200,
      listingPrice: 2890,
      quantityOnHand: 6,
      lowStockAlert: 2,
    },
  });

  // Sample import batch
  const batch = await prisma.importBatch.create({
    data: {
      date: new Date("2026-05-15"),
      supplier: "Yodobashi Camera",
      description: "May restock — Gunpla and cards from Tokyo",
      totalItemCostTHB: 18500,
      intlShippingTHB: 1200,
      customsTaxTHB: 450,
      domesticShippingTHB: 150,
      totalLandedCostTHB: 20300,
      splitMethod: "weighted",
      items: {
        create: [
          { productId: hgZaku.id, quantity: 10, itemPriceTHB: 4200, costPerUnitTHB: 484 },
          { productId: mgWingZero.id, quantity: 5, itemPriceTHB: 7250, costPerUnitTHB: 1676 },
          { productId: opBooster.id, quantity: 3, itemPriceTHB: 7050, costPerUnitTHB: 2302 },
        ],
      },
    },
  });

  // Sample transactions
  const today = new Date();
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 15);

  const txData = [
      // Sales
      {
        date: new Date("2026-05-20"),
        type: "income",
        categoryId: gunpla.id,
        productId: hgZaku.id,
        description: "HGUC Zaku II x2",
        channel: "shopee",
        originalAmount: 1300,
        currencyCode: "THB",
        exchangeRate: 1,
        amountTHB: 1300,
        shopeeCommission: 3,
        shopeeCommissionAmt: 39,
        shopeeTxnFee: 26,
        shopeeOtherFees: 0,
        netAmountTHB: 1235,
        outboundShippingTHB: 60,
        shippingPaidBy: "shop",
      },
      {
        date: new Date("2026-05-22"),
        type: "income",
        categoryId: opCards.id,
        productId: opBooster.id,
        description: "OP EB-01 Booster Box",
        channel: "shopee",
        originalAmount: 2890,
        currencyCode: "THB",
        exchangeRate: 1,
        amountTHB: 2890,
        shopeeCommission: 3,
        shopeeCommissionAmt: 86.7,
        shopeeTxnFee: 57.8,
        shopeeOtherFees: 0,
        netAmountTHB: 2745.5,
        outboundShippingTHB: 80,
        shippingPaidBy: "shop",
      },
      {
        date: new Date("2026-05-28"),
        type: "income",
        categoryId: gunpla.id,
        productId: mgWingZero.id,
        description: "MG Wing Gundam Zero EW",
        channel: "storefront",
        originalAmount: 1699,
        currencyCode: "THB",
        exchangeRate: 1,
        amountTHB: 1699,
        netAmountTHB: 1699,
      },
      // Expenses
      {
        date: new Date("2026-05-15"),
        type: "expense",
        categoryId: cats[3].id, // Import Shipping
        description: "DHL shipping fee — May batch",
        channel: "other",
        originalAmount: 3600,
        currencyCode: "JPY",
        exchangeRate: 0.24,
        amountTHB: 864,
      },
      {
        date: new Date("2026-05-10"),
        type: "expense",
        categoryId: cats[6].id, // Ads
        description: "Shopee Ads — May campaign",
        channel: "shopee",
        originalAmount: 500,
        currencyCode: "THB",
        exchangeRate: 1,
        amountTHB: 500,
      },
      {
        date: new Date("2026-05-05"),
        type: "expense",
        categoryId: cats[7].id, // Packing Supplies
        description: "Bubble wrap + boxes",
        channel: "other",
        originalAmount: 320,
        currencyCode: "THB",
        exchangeRate: 1,
        amountTHB: 320,
      },
  ];
  for (const tx of txData) {
    await prisma.transaction.create({ data: tx });
  }

  // Exchange rate cache samples
  await Promise.all([
    prisma.exchangeRateCache.upsert({ where: { currencyCode_date: { currencyCode: "JPY", date: "2026-05-15" } }, update: {}, create: { currencyCode: "JPY", date: "2026-05-15", rateToTHB: 0.24 } }),
    prisma.exchangeRateCache.upsert({ where: { currencyCode_date: { currencyCode: "USD", date: "2026-05-15" } }, update: {}, create: { currencyCode: "USD", date: "2026-05-15", rateToTHB: 35.5 } }),
    prisma.exchangeRateCache.upsert({ where: { currencyCode_date: { currencyCode: "CNY", date: "2026-05-15" } }, update: {}, create: { currencyCode: "CNY", date: "2026-05-15", rateToTHB: 4.9 } }),
  ]);

  console.log("✅ Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
