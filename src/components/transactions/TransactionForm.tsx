"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { Category, Currency, Product, Settings, Transaction } from "@/lib/types";
import { useLanguage } from "@/contexts/LanguageContext";

type Props = {
  onSaved: (tx: Transaction, addAnother: boolean) => void;
  onCancel: () => void;
  defaultSettings: Settings;
  categories: Category[];
  currencies: Currency[];
  products: Product[];
  pastDescriptions: string[];
  templates: Transaction[];
};

const CHANNELS = ["shopee", "storefront", "other"] as const;
const SUBTYPES_GUNPLA = ["HG", "RG", "MG", "PG"];
const SUBTYPES_CARDS = ["sealed box", "per pack", "single card"];

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

export default function TransactionForm({
  onSaved,
  onCancel,
  defaultSettings,
  categories,
  currencies,
  products,
  pastDescriptions,
  templates,
}: Props) {
  // Core fields
  const [date, setDate] = useState(todayStr());
  const [type, setType] = useState<"income" | "expense">("income");
  const [categoryId, setCategoryId] = useState("");
  const [productId, setProductId] = useState("");
  const [description, setDescription] = useState("");
  const [channel, setChannel] = useState(defaultSettings.defaultChannel);
  const [notes, setNotes] = useState("");

  // Currency & amount
  const [currencyCode, setCurrencyCode] = useState(defaultSettings.defaultCurrencyCode);
  const [originalAmount, setOriginalAmount] = useState("");
  const [exchangeRate, setExchangeRate] = useState("1");
  const [rateIsManual, setRateIsManual] = useState(false);
  const [rateFetching, setRateFetching] = useState(false);
  const [rateError, setRateError] = useState("");

  // Shopee fees (income)
  const [showFees, setShowFees] = useState(channel === "shopee" && type === "income");
  const [commissionPct, setCommissionPct] = useState(String(defaultSettings.shopeeCommissionPct));
  const [txnFeePct, setTxnFeePct] = useState(String(defaultSettings.shopeeTxnFeePct));
  const [otherFeesPct, setOtherFeesPct] = useState(String(defaultSettings.shopeeOtherFeesPct));
  const [outboundShipping, setOutboundShipping] = useState("");
  const [shippingPaidBy, setShippingPaidBy] = useState("shop");

  const { t } = useLanguage();
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [descSuggestions, setDescSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [saving, setSaving] = useState(false);
  const descRef = useRef<HTMLInputElement>(null);

  function applyTemplate(tmpl: Transaction) {
    setType(tmpl.type as "income" | "expense");
    setCategoryId(String(tmpl.categoryId));
    if (tmpl.productId) setProductId(String(tmpl.productId));
    setDescription(tmpl.description);
    setChannel(tmpl.channel);
    setCurrencyCode(tmpl.currencyCode);
    setOriginalAmount(String(tmpl.originalAmount));
    if (tmpl.shopeeCommission) setCommissionPct(String(tmpl.shopeeCommission));
    if (tmpl.outboundShippingTHB) setOutboundShipping(String(tmpl.outboundShippingTHB));
    if (tmpl.shippingPaidBy) setShippingPaidBy(tmpl.shippingPaidBy);
    setNotes(tmpl.notes ?? "");
  }

  // Derived values
  const amountTHB = parseFloat(originalAmount || "0") * parseFloat(exchangeRate || "1");
  const commissionAmt = showFees ? amountTHB * (parseFloat(commissionPct || "0") / 100) : 0;
  const txnFeeAmt = showFees ? amountTHB * (parseFloat(txnFeePct || "0") / 100) : 0;
  const otherFeesAmt = showFees ? amountTHB * (parseFloat(otherFeesPct || "0") / 100) : 0;
  const shipping = parseFloat(outboundShipping || "0");
  const netAmount =
    showFees
      ? amountTHB - commissionAmt - txnFeeAmt - otherFeesAmt - (shippingPaidBy === "shop" ? shipping : 0)
      : amountTHB;

  // Fetch exchange rate when currency or date changes
  useEffect(() => {
    if (currencyCode === "THB" || rateIsManual) return;
    setRateFetching(true);
    setRateError("");
    fetch(`/api/exchange-rate?currency=${currencyCode}&date=${date}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.rate) setExchangeRate(String(d.rate));
        else setRateError(d.error ?? "Failed to fetch rate");
      })
      .catch(() => setRateError(t("form.networkError")))
      .finally(() => setRateFetching(false));
  }, [currencyCode, date, rateIsManual]);

  // Show/hide Shopee fee section
  useEffect(() => {
    setShowFees(channel === "shopee" && type === "income");
  }, [channel, type]);

  // Description autocomplete
  function onDescChange(val: string) {
    setDescription(val);
    if (val.length < 2) { setDescSuggestions([]); setShowSuggestions(false); return; }
    const filtered = pastDescriptions.filter((d) =>
      d.toLowerCase().includes(val.toLowerCase())
    ).slice(0, 6);
    setDescSuggestions(filtered);
    setShowSuggestions(filtered.length > 0);
  }

  async function submit(addAnother: boolean) {
    if (!categoryId || !description || !originalAmount) return;
    setSaving(true);
    try {
      const payload = {
        date,
        type,
        categoryId,
        productId: productId || null,
        description,
        channel,
        originalAmount,
        currencyCode,
        exchangeRate,
        rateIsManual,
        amountTHB,
        shopeeCommission: showFees ? commissionPct : null,
        shopeeCommissionAmt: showFees ? commissionAmt : null,
        shopeeTxnFee: showFees ? txnFeeAmt : null,
        shopeeOtherFees: showFees ? otherFeesAmt : null,
        netAmountTHB: showFees ? netAmount : amountTHB,
        outboundShippingTHB: outboundShipping ? parseFloat(outboundShipping) : null,
        shippingPaidBy: outboundShipping ? shippingPaidBy : null,
        notes,
        isTemplate: saveAsTemplate && !addAnother,
        templateName: saveAsTemplate && templateName ? templateName : null,
      };
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const tx = await res.json();
      onSaved(tx, addAnother);
      if (addAnother) resetForm();
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setDate(todayStr());
    setDescription("");
    setOriginalAmount("");
    setProductId("");
    setNotes("");
    setOutboundShipping("");
  }

  const filteredCategories = categories.filter((c) =>
    c.type === "both" || c.type === type
  );

  const selectedCategory = categories.find((c) => c.id === parseInt(categoryId));
  const isGunpla = selectedCategory?.name === "Gunpla";
  const isCards = selectedCategory?.name === "One Piece Cards";

  return (
    <div className="space-y-4">
      {/* Template picker */}
      {templates.length > 0 && (
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">{t("form.loadFromTemplate")}</Label>
          <div className="flex flex-wrap gap-1.5">
            {templates.map((tmpl) => (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => applyTemplate(tmpl)}
                className="text-xs px-2.5 py-1 rounded-full border bg-muted hover:bg-accent transition-colors"
              >
                {tmpl.templateName ?? tmpl.description}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Type toggle */}
      <div className="flex gap-2">
        <Button
          type="button"
          variant={type === "income" ? "default" : "outline"}
          className="flex-1"
          onClick={() => setType("income")}
        >
          {t("form.income")}
        </Button>
        <Button
          type="button"
          variant={type === "expense" ? "destructive" : "outline"}
          className="flex-1"
          onClick={() => setType("expense")}
        >
          {t("form.expense")}
        </Button>
      </div>

      {/* Date + Channel */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>{t("form.date")}</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>{t("form.channel")}</Label>
          <Select value={channel} onValueChange={(v) => setChannel(v ?? "")}>
            <SelectTrigger>
              <SelectValue><span className="capitalize">{channel}</span></SelectValue>
            </SelectTrigger>
            <SelectContent>
              {CHANNELS.map((c) => (
                <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Category */}
      <div className="space-y-1">
        <Label>{t("form.category")}</Label>
        <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? "")}>
          <SelectTrigger>
            <SelectValue placeholder={t("form.selectCategory")}>
              {categoryId ? (filteredCategories.find((c) => String(c.id) === categoryId)?.name ?? t("form.selectCategory")) : t("form.selectCategory")}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {filteredCategories.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Product (optional) */}
      <div className="space-y-1">
        <Label>{t("form.product")} <span className="text-muted-foreground text-xs">{t("form.productOptional")}</span></Label>
        <Select value={productId} onValueChange={(v) => setProductId(v ?? "")}>
          <SelectTrigger>
            <SelectValue placeholder={t("form.selectProduct")}>
              {productId
                ? (products.find((p) => String(p.id) === productId)?.name ?? t("form.selectProduct"))
                : t("form.none")}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">{t("form.none")}</SelectItem>
            {products.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>
                {p.name} {p.sku ? `(${p.sku})` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Description with autocomplete */}
      <div className="space-y-1 relative">
        <Label>{t("form.description")}</Label>
        <Input
          ref={descRef}
          value={description}
          onChange={(e) => onDescChange(e.target.value)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          placeholder={t("form.descPlaceholder")}
        />
        {showSuggestions && (
          <div className="absolute z-50 left-0 right-0 bg-background border rounded-md shadow-md mt-1 overflow-hidden">
            {descSuggestions.map((s) => (
              <button
                key={s}
                type="button"
                className="w-full text-left px-3 py-2 text-sm hover:bg-accent"
                onMouseDown={() => { setDescription(s); setShowSuggestions(false); }}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Amount + Currency */}
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2 space-y-1">
          <Label>{t("form.amount")}</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={originalAmount}
            onChange={(e) => setOriginalAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>
        <div className="space-y-1">
          <Label>{t("form.currency")}</Label>
          <Select value={currencyCode} onValueChange={(v) => { if (v) { setCurrencyCode(v); setRateIsManual(false); } }}>
            <SelectTrigger><SelectValue>{currencyCode}</SelectValue></SelectTrigger>
            <SelectContent>
              {currencies.map((c) => (
                <SelectItem key={c.code} value={c.code}>{c.code}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Exchange rate (non-THB) */}
      {currencyCode !== "THB" && (
        <div className="space-y-1 rounded-md border p-3 bg-muted/40">
          <div className="flex items-center justify-between">
            <Label>{t("form.rateLabel", { code: currencyCode })}</Label>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{t("form.manual")}</span>
              <Switch
                checked={rateIsManual}
                onCheckedChange={(v) => { setRateIsManual(v); }}
              />
            </div>
          </div>
          <Input
            type="number"
            min="0"
            step="0.0001"
            value={rateFetching ? "" : exchangeRate}
            disabled={!rateIsManual && rateFetching}
            onChange={(e) => { setExchangeRate(e.target.value); setRateIsManual(true); }}
            placeholder={rateFetching ? t("form.fetching") : ""}
          />
          {rateError && <p className="text-xs text-destructive">{rateError}</p>}
          {!rateIsManual && !rateFetching && !rateError && (
            <p className="text-xs text-muted-foreground">{t("form.autoFetched")}</p>
          )}
          {originalAmount && (
            <p className="text-sm font-medium">
              ≈ {new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(amountTHB)}
            </p>
          )}
        </div>
      )}

      {/* Shopee fees */}
      {showFees && (
        <div className="rounded-md border p-3 space-y-3 bg-muted/40">
          <p className="text-sm font-semibold">{t("form.shopeeFeesTitle")}</p>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">{t("form.commissionPct")}</Label>
              <Input type="number" min="0" step="0.1" value={commissionPct} onChange={(e) => setCommissionPct(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("form.txnFeePct")}</Label>
              <Input type="number" min="0" step="0.1" value={txnFeePct} onChange={(e) => setTxnFeePct(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t("form.otherPct")}</Label>
              <Input type="number" min="0" step="0.1" value={otherFeesPct} onChange={(e) => setOtherFeesPct(e.target.value)} />
            </div>
          </div>
          {originalAmount && (
            <div className="text-xs text-muted-foreground space-y-0.5">
              <p>{t("form.commissionAmt")} {new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(commissionAmt)}</p>
              <p>{t("form.txnFeeAmt")} {new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(txnFeeAmt)}</p>
            </div>
          )}
        </div>
      )}

      {/* Outbound shipping */}
      {type === "income" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label>{t("form.outboundShipping")}</Label>
            <Input
              type="number"
              min="0"
              step="1"
              value={outboundShipping}
              onChange={(e) => setOutboundShipping(e.target.value)}
              placeholder="0"
            />
          </div>
          {outboundShipping && (
            <div className="space-y-1">
              <Label>{t("form.paidBy")}</Label>
              <Select value={shippingPaidBy} onValueChange={(v) => setShippingPaidBy(v ?? "shop")}>
                <SelectTrigger><SelectValue>{shippingPaidBy === "shop" ? t("form.shop") : t("form.customer")}</SelectValue></SelectTrigger>
                <SelectContent>
                  <SelectItem value="shop">{t("form.shop")}</SelectItem>
                  <SelectItem value="customer">{t("form.customer")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      )}

      {/* Net amount summary */}
      {originalAmount && (
        <div className="rounded-md bg-muted p-3 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("form.amountTHB")}</span>
            <span>{new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(amountTHB)}</span>
          </div>
          {showFees && (
            <div className="flex justify-between text-destructive">
              <span>{t("form.totalFees")}</span>
              <span>−{new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(commissionAmt + txnFeeAmt + otherFeesAmt)}</span>
            </div>
          )}
          {outboundShipping && shippingPaidBy === "shop" && (
            <div className="flex justify-between text-destructive">
              <span>{t("form.shippingLabel")}</span>
              <span>−{new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(shipping)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold border-t pt-1">
            <span>{type === "income" ? t("form.netReceived") : t("form.totalExpense")}</span>
            <span className={type === "income" ? "text-green-600" : "text-red-600"}>
              {new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(netAmount)}
            </span>
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="space-y-1">
        <Label>{t("form.notesOptional")}</Label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      </div>

      {/* Save as template */}
      <div className="flex items-center gap-3 rounded-md border p-3 bg-muted/30">
        <Switch checked={saveAsTemplate} onCheckedChange={setSaveAsTemplate} id="tmpl-switch" />
        <Label htmlFor="tmpl-switch" className="text-sm cursor-pointer">{t("form.saveAsTemplate")}</Label>
        {saveAsTemplate && (
          <Input
            className="ml-auto w-40 h-7 text-xs"
            placeholder={t("form.templateName")}
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
          />
        )}
      </div>

      {/* Actions — sticky at bottom of dialog on mobile */}
      <div className="flex gap-2 pt-2 sticky bottom-0 bg-background pb-1">
        <Button variant="outline" onClick={onCancel} className="flex-1 h-11">{t("form.cancel")}</Button>
        <Button
          onClick={() => submit(false)}
          disabled={saving || !categoryId || !description || !originalAmount}
          className="flex-1 h-11"
        >
          {saving ? t("form.saving") : t("form.save")}
        </Button>
        <Button
          variant="secondary"
          onClick={() => submit(true)}
          disabled={saving || !categoryId || !description || !originalAmount}
          className="h-11 px-3"
        >
          {t("form.addAnother")}
        </Button>
      </div>
    </div>
  );
}
