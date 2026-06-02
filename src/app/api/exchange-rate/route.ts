import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Fetches THB rate for a given currency on a given date.
// Caches the result in DB so rates are stable after being fetched once.
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const currency = searchParams.get("currency")?.toUpperCase();
  const date = searchParams.get("date") ?? new Date().toISOString().split("T")[0];

  if (!currency || currency === "THB") {
    return NextResponse.json({ rate: 1, cached: true });
  }

  // Check cache first
  const cached = await prisma.exchangeRateCache.findUnique({
    where: { currencyCode_date: { currencyCode: currency, date } },
  });
  if (cached) {
    return NextResponse.json({ rate: cached.rateToTHB, cached: true });
  }

  // Fetch from frankfurter.dev: base=THB so 1 THB = X of currency
  // We want THB per 1 unit of currency, so we fetch with base=currency and amount=1
  try {
    const res = await fetch(
      `https://api.frankfurter.dev/${date}?base=${currency}&symbols=THB`,
      { next: { revalidate: 0 } }
    );
    if (res.ok) {
      const data = await res.json();
      const rate: number | undefined = data?.rates?.THB;
      if (rate) {
        await prisma.exchangeRateCache.create({
          data: { currencyCode: currency, date, rateToTHB: rate },
        });
        return NextResponse.json({ rate, cached: false });
      }
    }
  } catch {
    // fall through to fallback
  }

  // Fallback: try open.er-api.com
  try {
    const res = await fetch(
      `https://open.er-api.com/v6/latest/${currency}`,
      { next: { revalidate: 0 } }
    );
    if (res.ok) {
      const data = await res.json();
      const rate: number | undefined = data?.rates?.THB;
      if (rate) {
        await prisma.exchangeRateCache.create({
          data: { currencyCode: currency, date, rateToTHB: rate },
        });
        return NextResponse.json({ rate, cached: false });
      }
    }
  } catch {
    // fall through
  }

  return NextResponse.json(
    { error: "Could not fetch exchange rate. Enter manually." },
    { status: 503 }
  );
}
