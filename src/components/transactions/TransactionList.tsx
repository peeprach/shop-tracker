"use client";

import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category, Transaction } from "@/lib/types";
import { formatDate, formatTHB } from "@/lib/format";

type Props = {
  transactions: Transaction[];
  categories: Category[];
};

export default function TransactionList({ transactions, categories }: Props) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterChannel, setFilterChannel] = useState("all");

  const CHANNEL_LABELS: Record<string, string> = {
    shopee: t("txlist.shopee"),
    storefront: t("txlist.storefront"),
    other: t("txlist.other"),
  };

  const filtered = transactions.filter((tx) => {
    if (filterType !== "all" && tx.type !== filterType) return false;
    if (filterCategory !== "all" && tx.categoryId !== parseInt(filterCategory)) return false;
    if (filterChannel !== "all" && tx.channel !== filterChannel) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!tx.description.toLowerCase().includes(q) && !(tx.notes ?? "").toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const totalIncome = filtered
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + (t.netAmountTHB ?? t.amountTHB), 0);
  const totalExpense = filtered
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amountTHB, 0);

  return (
    <div className="space-y-4">
      {/* Filters — horizontally scrollable on mobile */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
        <Input
          placeholder={t("txlist.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-[120px] w-36 shrink-0"
        />
        <Select value={filterType} onValueChange={(v) => setFilterType(v ?? "all")}>
          <SelectTrigger className="w-32 shrink-0"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("txlist.allTypes")}</SelectItem>
            <SelectItem value="income">{t("txlist.income")}</SelectItem>
            <SelectItem value="expense">{t("txlist.expense")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterCategory} onValueChange={(v) => setFilterCategory(v ?? "all")}>
          <SelectTrigger className="w-40 shrink-0"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("txlist.allCategories")}</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterChannel} onValueChange={(v) => setFilterChannel(v ?? "all")}>
          <SelectTrigger className="w-36 shrink-0"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("txlist.allChannels")}</SelectItem>
            <SelectItem value="shopee">{t("txlist.shopee")}</SelectItem>
            <SelectItem value="storefront">{t("txlist.storefront")}</SelectItem>
            <SelectItem value="other">{t("txlist.other")}</SelectItem>
          </SelectContent>
        </Select>
        {(search || filterType !== "all" || filterCategory !== "all" || filterChannel !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setFilterType("all"); setFilterCategory("all"); setFilterChannel("all"); }}>
            {t("tx.clear")}
          </Button>
        )}
      </div>

      {/* Summary row */}
      <div className="rounded-lg bg-muted/60 px-3 py-2 grid grid-cols-2 sm:flex sm:gap-6 gap-y-1 text-sm">
        <div><span className="text-muted-foreground text-xs block">{t("txlist.incomeLabel")}</span><span className="text-green-600 font-semibold">{formatTHB(totalIncome)}</span></div>
        <div><span className="text-muted-foreground text-xs block">{t("txlist.expenseLabel")}</span><span className="text-red-500 font-semibold">{formatTHB(totalExpense)}</span></div>
        <div><span className="text-muted-foreground text-xs block">{t("txlist.net")}</span><span className={`font-bold ${totalIncome - totalExpense >= 0 ? "text-green-600" : "text-red-500"}`}>{formatTHB(totalIncome - totalExpense)}</span></div>
        <div className="sm:ml-auto"><span className="text-muted-foreground text-xs block">{t("txlist.records")}</span><span className="font-medium">{filtered.length}</span></div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-muted-foreground">{t("txlist.empty")}</p>
          <p className="text-sm text-muted-foreground mt-1">{t("txlist.emptyHint")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((tx) => (
            <TransactionRow key={tx.id} tx={tx} />
          ))}
        </div>
      )}
    </div>
  );
}

function TransactionRow({ tx }: { tx: Transaction }) {
  const { t } = useLanguage();
  const CHANNEL_LABELS: Record<string, string> = {
    shopee: t("txlist.shopee"),
    storefront: t("txlist.storefront"),
    other: t("txlist.other"),
  };
  const [expanded, setExpanded] = useState(false);
  const isIncome = tx.type === "income";
  const displayAmount = isIncome ? (tx.netAmountTHB ?? tx.amountTHB) : tx.amountTHB;

  return (
    <div
      className="rounded-lg border bg-card active:bg-accent/40 hover:bg-accent/20 transition-colors cursor-pointer select-none"
      onClick={() => setExpanded((v) => !v)}
    >
      <div className="flex items-stretch gap-0">
        {/* Left accent bar */}
        <div className={`w-1 rounded-l-lg shrink-0 ${isIncome ? "bg-green-500" : "bg-red-400"}`} />
        <div className="flex-1 min-w-0 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium text-sm leading-snug">{tx.description}</p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5">
                <span className="text-xs text-muted-foreground">{formatDate(tx.date)}</span>
                <Badge variant="outline" className="text-xs h-5 px-1.5">{tx.category.name}</Badge>
                <Badge variant="secondary" className="text-xs h-5 px-1.5 capitalize">{CHANNEL_LABELS[tx.channel] ?? tx.channel}</Badge>
                {tx.currencyCode !== "THB" && (
                  <span className="text-xs text-muted-foreground">{tx.originalAmount} {tx.currencyCode}</span>
                )}
              </div>
            </div>
            <span className={`text-base font-bold shrink-0 tabular-nums ${isIncome ? "text-green-600" : "text-red-500"}`}>
              {isIncome ? "+" : "−"}{formatTHB(displayAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="mt-3 pt-3 border-t text-xs text-muted-foreground space-y-1.5">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            <span>{t("txlist.grossAmount")}</span>
            <span className="text-right">{formatTHB(tx.amountTHB)}</span>
            {tx.shopeeCommissionAmt != null && (
              <>
                <span>{t("txlist.commission")} ({tx.shopeeCommission}%)</span>
                <span className="text-right text-red-400">−{formatTHB(tx.shopeeCommissionAmt)}</span>
              </>
            )}
            {tx.shopeeTxnFee != null && (
              <>
                <span>{t("txlist.txnFee")}</span>
                <span className="text-right text-red-400">−{formatTHB(tx.shopeeTxnFee)}</span>
              </>
            )}
            {tx.outboundShippingTHB != null && (
              <>
                <span>{t("txlist.shipping")} ({tx.shippingPaidBy})</span>
                <span className="text-right text-red-400">−{formatTHB(tx.outboundShippingTHB)}</span>
              </>
            )}
            {tx.netAmountTHB != null && (
              <>
                <span className="font-semibold text-foreground">{t("txlist.netReceived")}</span>
                <span className="text-right font-semibold text-green-600">{formatTHB(tx.netAmountTHB)}</span>
              </>
            )}
            {tx.product && (
              <>
                <span>{t("txlist.product")}</span>
                <span className="text-right">{tx.product.name}</span>
              </>
            )}
          </div>
          {tx.notes && <p className="italic">{tx.notes}</p>}
          {tx.rateIsManual && <p className="text-amber-500">{t("txlist.rateManual")}</p>}
        </div>
      )}
    </div>
  );
}
