"use client";

import { useEffect, useState, useCallback } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/PageSkeleton";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { formatTHB } from "@/lib/format";

type DashData = {
  summary: {
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
    inventoryValue: number;
  };
  monthlyData: { month: string; label: string; income: number; expense: number; profit: number }[];
  categoryBreakdown: { name: string; revenue: number; count: number }[];
  topProducts: { name: string; unitsSold: number; revenue: number }[];
  expenseBreakdown: { name: string; amount: number }[];
};

const PIE_COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ec4899", "#14b8a6", "#f97316", "#8b5cf6"];

function getRange(preset: string): { from: string; to: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const pad = (n: number) => String(n).padStart(2, "0");

  if (preset === "this_month") {
    return {
      from: `${y}-${pad(m + 1)}-01`,
      to: `${y}-${pad(m + 1)}-${pad(new Date(y, m + 1, 0).getDate())}`,
    };
  }
  if (preset === "last_month") {
    const lm = m === 0 ? 11 : m - 1;
    const ly = m === 0 ? y - 1 : y;
    return {
      from: `${ly}-${pad(lm + 1)}-01`,
      to: `${ly}-${pad(lm + 1)}-${pad(new Date(ly, lm + 1, 0).getDate())}`,
    };
  }
  if (preset === "this_year") {
    return { from: `${y}-01-01`, to: `${y}-12-31` };
  }
  // "all"
  return { from: "", to: "" };
}

// PRESETS built inside component to use t()

export default function DashboardPage() {
  const { t } = useLanguage();
  const PRESETS = [
    { key: "this_month", label: t("dash.thisMonth") },
    { key: "last_month", label: t("dash.lastMonth") },
    { key: "this_year", label: t("dash.thisYear") },
    { key: "all", label: t("dash.allTime") },
    { key: "custom", label: t("dash.custom") },
  ];
  const [preset, setPreset] = useState("this_month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { from, to } = preset === "custom"
      ? { from: customFrom, to: customTo }
      : getRange(preset);
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const res = await fetch(`/api/dashboard?${params}`);
    setData(await res.json());
    setLoading(false);
  }, [preset, customFrom, customTo]);

  useEffect(() => {
    if (preset !== "custom") load();
  }, [preset, load]);

  const s = data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl font-bold">{t("dash.title")}</h1>
        {/* Range selector */}
        <div className="flex flex-wrap gap-1">
          {PRESETS.map((p) => (
            <Button
              key={p.key}
              size="sm"
              variant={preset === p.key ? "default" : "outline"}
              onClick={() => setPreset(p.key)}
            >
              {p.label}
            </Button>
          ))}
        </div>
      </div>

      {preset === "custom" && (
        <div className="flex items-center gap-2 flex-wrap">
          <Input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="w-40" />
          <span className="text-muted-foreground text-sm">{t("dash.to")}</span>
          <Input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="w-40" />
          <Button size="sm" onClick={load} disabled={!customFrom || !customTo}>{t("dash.apply")}</Button>
        </div>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : !data ? null : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SummaryCard title={t("dash.income")} value={formatTHB(s!.totalIncome)} color="text-green-600" />
            <SummaryCard title={t("dash.expenses")} value={formatTHB(s!.totalExpense)} color="text-red-500" />
            <SummaryCard
              title={t("dash.netProfit")}
              value={formatTHB(s!.netProfit)}
              color={s!.netProfit >= 0 ? "text-green-600" : "text-red-500"}
            />
            <SummaryCard title={t("dash.inventoryValue")} value={formatTHB(s!.inventoryValue)} color="text-blue-600" />
          </div>

          {/* Monthly P&L line chart */}
          {data.monthlyData.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{t("dash.monthlyChart")}</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={data.monthlyData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) =>
                        v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                      }
                    />
                    <Tooltip
                      formatter={(val) => formatTHB(Number(val ?? 0))}
                      contentStyle={{ fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="income" stroke="#22c55e" strokeWidth={2} dot={false} name={t("dash.income")} />
                    <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} dot={false} name={t("dash.expenses")} />
                    <Line type="monotone" dataKey="profit" stroke="#6366f1" strokeWidth={2} dot={false} name={t("dash.netProfit")} strokeDasharray="4 2" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Category pie */}
            {data.categoryBreakdown.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{t("dash.revenueByCategory")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={data.categoryBreakdown}
                        dataKey="revenue"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ name, percent }) =>
                          `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                        }
                        labelLine={false}
                      >
                        {data.categoryBreakdown.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => formatTHB(Number(val ?? 0))} contentStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Legend */}
                  <div className="mt-2 space-y-1">
                    {data.categoryBreakdown.map((c, i) => (
                      <div key={c.name} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-sm"
                            style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
                          />
                          <span>{c.name}</span>
                        </div>
                        <span className="text-muted-foreground">{formatTHB(c.revenue)} ({c.count})</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Expense breakdown pie */}
            {data.expenseBreakdown.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{t("dash.expensesByCategory")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={data.expenseBreakdown}
                        dataKey="amount"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ name, percent }) =>
                          `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                        }
                        labelLine={false}
                      >
                        {data.expenseBreakdown.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => formatTHB(Number(val ?? 0))} contentStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-2 space-y-1">
                    {data.expenseBreakdown.map((e, i) => (
                      <div key={e.name} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-sm"
                            style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
                          />
                          <span>{e.name}</span>
                        </div>
                        <span className="text-muted-foreground">{formatTHB(e.amount)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Top products bar chart */}
          {data.topProducts.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{t("dash.topProducts")}</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={data.topProducts.length * 36 + 40}>
                  <BarChart
                    data={data.topProducts}
                    layout="vertical"
                    margin={{ top: 0, right: 60, bottom: 0, left: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-border" />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tick={{ fontSize: 11 }}
                      width={130}
                      tickFormatter={(v: string) => v.length > 18 ? v.slice(0, 18) + "…" : v}
                    />
                    <Tooltip
                      formatter={(val, name) =>
                        name === "revenue" ? [formatTHB(Number(val ?? 0)), "Revenue"] : [val, "Units sold"]
                      }
                      contentStyle={{ fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="revenue" fill="#6366f1" name={`${t("dash.income")} (THB)`} radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>

                {/* Table below */}
                <div className="mt-3 space-y-1">
                  {data.topProducts.map((p, i) => (
                    <div key={p.name} className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{i + 1}. {p.name}</span>
                      <span>{p.unitsSold} {t("dash.sold")} · {formatTHB(p.revenue)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Empty state */}
          {data.monthlyData.length === 0 && data.topProducts.length === 0 && (
            <div className="text-center text-muted-foreground py-16">
              <p className="text-lg">{t("dash.noData")}</p>
              <p className="text-sm mt-1">{t("dash.noDataHint")}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SummaryCard({ title, value, color }: { title: string; value: string; color: string }) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <p className="text-xs text-muted-foreground">{title}</p>
        <p className={`text-lg font-bold mt-0.5 ${color}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
