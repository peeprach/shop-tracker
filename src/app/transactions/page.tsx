"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import TransactionForm from "@/components/transactions/TransactionForm";
import TransactionList from "@/components/transactions/TransactionList";
import { TransactionsSkeleton } from "@/components/PageSkeleton";
import type { Category, Currency, Product, Settings, Transaction } from "@/lib/types";
import { useLanguage } from "@/contexts/LanguageContext";

export default function TransactionsPage() {
  const { t } = useLanguage();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [templates, setTemplates] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Date range filter (applied server-side on next load, or client-side here)
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  async function load(from?: string, to?: string) {
    setLoading(true);
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const [txRes, tmplRes, catRes, curRes, prodRes, setRes] = await Promise.all([
      fetch(`/api/transactions?${params}`),
      fetch("/api/transactions?isTemplate=true"),
      fetch("/api/categories"),
      fetch("/api/currencies"),
      fetch("/api/products"),
      fetch("/api/settings"),
    ]);
    const [txs, tmpls, cats, curs, prods, sett] = await Promise.all([
      txRes.json(), tmplRes.json(), catRes.json(),
      curRes.json(), prodRes.json(), setRes.json(),
    ]);
    setTransactions(Array.isArray(txs) ? txs.filter((t: Transaction) => !t.isTemplate) : []);
    setTemplates(Array.isArray(tmpls) ? tmpls.filter((t: Transaction) => t.isTemplate) : []);
    setCategories(cats);
    setCurrencies(curs);
    setProducts(prods);
    setSettings(sett);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function handleSaved(tx: Transaction, addAnother: boolean) {
    if (tx.isTemplate) {
      setTemplates((prev) => [tx, ...prev.filter((tmpl) => tmpl.id !== tx.id)]);
      toast.success(t("toast.savedAsTemplate"));
    } else {
      setTransactions((prev) => [tx, ...prev]);
      toast.success(tx.type === "income" ? t("toast.saleRecorded") : t("toast.expenseRecorded"));
    }
    if (!addAnother) setOpen(false);
  }

  function applyDateFilter() {
    load(fromDate || undefined, toDate || undefined);
  }

  function clearDateFilter() {
    setFromDate("");
    setToDate("");
    load();
  }

  function downloadCSV() {
    const params = new URLSearchParams();
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    window.open(`/api/export/transactions?${params}`, "_blank");
  }

  const pastDescriptions = Array.from(
    new Set(transactions.map((tx) => tx.description))
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl font-bold">{t("tx.title")}</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={downloadCSV}>{t("tx.exportCsv")}</Button>
          <Button onClick={() => setOpen(true)} size="default" className="gap-1">{t("tx.add")}</Button>
        </div>
      </div>

      {/* Date range filter */}
      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-38 h-8 text-sm" />
        <span className="text-muted-foreground text-sm">–</span>
        <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-38 h-8 text-sm" />
        <Button size="sm" variant="outline" onClick={applyDateFilter}>{t("tx.filter")}</Button>
        {(fromDate || toDate) && (
          <Button size="sm" variant="ghost" onClick={clearDateFilter}>{t("tx.clear")}</Button>
        )}
      </div>

      {loading ? (
        <TransactionsSkeleton />
      ) : (
        <TransactionList transactions={transactions} categories={categories} />
      )}

      {/* Mobile FAB */}
      <button
        onClick={() => setOpen(true)}
        className="sm:hidden fixed bottom-20 right-4 z-40 flex items-center justify-center w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg active:scale-95 transition-transform text-2xl font-light"
        aria-label="Add transaction"
      >
        +
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("tx.addTitle")}</DialogTitle>
          </DialogHeader>
          {settings && (
            <TransactionForm
              onSaved={handleSaved}
              onCancel={() => setOpen(false)}
              defaultSettings={settings}
              categories={categories}
              currencies={currencies}
              products={products}
              pastDescriptions={pastDescriptions}
              templates={templates}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
