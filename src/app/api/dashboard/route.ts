import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const dateFilter = from || to
    ? {
        date: {
          ...(from && { gte: new Date(from) }),
          ...(to && { lte: new Date(to + "T23:59:59") }),
        },
      }
    : {};

  const [transactions, products] = await Promise.all([
    prisma.transaction.findMany({
      where: dateFilter,
      include: { category: true, product: true },
      orderBy: { date: "asc" },
    }),
    prisma.product.findMany(),
  ]);

  // Summary
  const income = transactions.filter((t) => t.type === "income");
  const expenses = transactions.filter((t) => t.type === "expense");
  const totalIncome = income.reduce((s, t) => s + (t.netAmountTHB ?? t.amountTHB), 0);
  const totalExpense = expenses.reduce((s, t) => s + t.amountTHB, 0);
  const inventoryValue = products.reduce((s, p) => s + p.costPerUnit * p.quantityOnHand, 0);

  // Monthly data — group by YYYY-MM
  const monthMap: Record<string, { income: number; expense: number }> = {};
  for (const t of transactions) {
    const key = new Date(t.date).toISOString().slice(0, 7); // "YYYY-MM"
    if (!monthMap[key]) monthMap[key] = { income: 0, expense: 0 };
    if (t.type === "income") monthMap[key].income += t.netAmountTHB ?? t.amountTHB;
    else monthMap[key].expense += t.amountTHB;
  }
  const monthlyData = Object.entries(monthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({
      month,
      label: new Date(month + "-01").toLocaleDateString("en", { month: "short", year: "2-digit" }),
      income: Math.round(v.income),
      expense: Math.round(v.expense),
      profit: Math.round(v.income - v.expense),
    }));

  // Category breakdown (income only)
  const catMap: Record<string, { name: string; revenue: number; count: number }> = {};
  for (const t of income) {
    const name = t.category.name;
    if (!catMap[name]) catMap[name] = { name, revenue: 0, count: 0 };
    catMap[name].revenue += t.netAmountTHB ?? t.amountTHB;
    catMap[name].count += 1;
  }
  const categoryBreakdown = Object.values(catMap)
    .sort((a, b) => b.revenue - a.revenue)
    .map((c) => ({ ...c, revenue: Math.round(c.revenue) }));

  // Top products by revenue
  const prodMap: Record<number, { name: string; unitsSold: number; revenue: number }> = {};
  for (const t of income) {
    if (!t.productId || !t.product) continue;
    const id = t.productId;
    if (!prodMap[id]) prodMap[id] = { name: t.product.name, unitsSold: 0, revenue: 0 };
    prodMap[id].unitsSold += 1;
    prodMap[id].revenue += t.netAmountTHB ?? t.amountTHB;
  }
  const topProducts = Object.values(prodMap)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10)
    .map((p) => ({ ...p, revenue: Math.round(p.revenue) }));

  // Expense breakdown by category
  const expCatMap: Record<string, { name: string; amount: number }> = {};
  for (const t of expenses) {
    const name = t.category.name;
    if (!expCatMap[name]) expCatMap[name] = { name, amount: 0 };
    expCatMap[name].amount += t.amountTHB;
  }
  const expenseBreakdown = Object.values(expCatMap)
    .sort((a, b) => b.amount - a.amount)
    .map((e) => ({ ...e, amount: Math.round(e.amount) }));

  return NextResponse.json({
    summary: {
      totalIncome: Math.round(totalIncome),
      totalExpense: Math.round(totalExpense),
      netProfit: Math.round(totalIncome - totalExpense),
      inventoryValue: Math.round(inventoryValue),
    },
    monthlyData,
    categoryBreakdown,
    topProducts,
    expenseBreakdown,
  });
}
