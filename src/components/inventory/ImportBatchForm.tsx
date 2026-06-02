"use client";

import { useState } from "react";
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
import { Badge } from "@/components/ui/badge";
import type { ImportBatch, Product } from "@/lib/types";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatTHB } from "@/lib/format";

type BatchItem = {
  productId: string;
  quantity: string;
  itemPriceTHB: string;
};

type Props = {
  products: Product[];
  onSaved: (batch: ImportBatch) => void;
  onCancel: () => void;
};

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

export default function ImportBatchForm({ products, onSaved, onCancel }: Props) {
  const { t } = useLanguage();
  const [date, setDate] = useState(todayStr());
  const [supplier, setSupplier] = useState("");
  const [description, setDescription] = useState("");
  const [intlShipping, setIntlShipping] = useState("");
  const [customs, setCustoms] = useState("");
  const [domShipping, setDomShipping] = useState("");
  const [splitMethod, setSplitMethod] = useState("weighted");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<BatchItem[]>([
    { productId: "", quantity: "1", itemPriceTHB: "" },
  ]);
  const [saving, setSaving] = useState(false);

  function addItem() {
    setItems((prev) => [...prev, { productId: "", quantity: "1", itemPriceTHB: "" }]);
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateItem(idx: number, field: keyof BatchItem, value: string) {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  }

  // Derived totals
  const totalItemCost = items.reduce((s, i) => s + parseFloat(i.itemPriceTHB || "0"), 0);
  const overhead = parseFloat(intlShipping || "0") + parseFloat(customs || "0") + parseFloat(domShipping || "0");
  const totalLanded = totalItemCost + overhead;
  const totalUnits = items.reduce((s, i) => s + parseInt(i.quantity || "0"), 0);

  // Preview per-unit cost for each item
  function previewCost(item: BatchItem): number {
    const qty = parseInt(item.quantity || "0");
    if (qty === 0) return 0;
    const priceTHB = parseFloat(item.itemPriceTHB || "0");
    if (splitMethod === "weighted" && totalItemCost > 0) {
      const share = priceTHB / totalItemCost;
      return (priceTHB + share * overhead) / qty;
    }
    return totalUnits > 0 ? totalLanded / totalUnits : 0;
  }

  async function submit() {
    const validItems = items.filter((i) => i.productId && parseInt(i.quantity) > 0);
    if (validItems.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/import-batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          supplier,
          description,
          totalItemCostTHB: totalItemCost,
          intlShippingTHB: parseFloat(intlShipping || "0"),
          customsTaxTHB: parseFloat(customs || "0"),
          domesticShippingTHB: parseFloat(domShipping || "0"),
          splitMethod,
          notes,
          items: validItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            itemPriceTHB: i.itemPriceTHB,
          })),
        }),
      });
      onSaved(await res.json());
    } finally {
      setSaving(false);
    }
  }

  const canSubmit = items.some((i) => i.productId && parseInt(i.quantity) > 0);

  return (
    <div className="space-y-4">
      {/* Header fields */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>{t("batch.date")}</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>{t("batch.supplier")}</Label>
          <Input value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder={t("batch.supplierPlaceholder")} />
        </div>
      </div>
      <div className="space-y-1">
        <Label>{t("batch.description")} <span className="text-muted-foreground text-xs">{t("batch.descOptional")}</span></Label>
        <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("batch.descPlaceholder")} />
      </div>

      {/* Items */}
      <div className="space-y-2">
        <Label>{t("batch.items")}</Label>
        {items.map((item, idx) => {
          const cost = previewCost(item);
          return (
            <div key={idx} className="rounded-md border p-3 space-y-2 bg-muted/30">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{t("batch.item")} {idx + 1}</span>
                {items.length > 1 && (
                  <Button variant="ghost" size="sm" className="h-6 text-xs text-destructive" onClick={() => removeItem(idx)}>
                    {t("batch.remove")}
                  </Button>
                )}
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("batch.product")}</Label>
                <Select value={item.productId} onValueChange={(v) => updateItem(idx, "productId", v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("batch.selectProduct")}>
                      {item.productId
                        ? products.find((p) => String(p.id) === item.productId)?.name ?? t("batch.selectProduct")
                        : t("batch.selectProduct")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name} {p.sku ? `(${p.sku})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">{t("batch.quantity")}</Label>
                  <Input type="number" min="1" step="1" value={item.quantity}
                    onChange={(e) => updateItem(idx, "quantity", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t("batch.itemPrice")}</Label>
                  <Input type="number" min="0" step="1" value={item.itemPriceTHB}
                    onChange={(e) => updateItem(idx, "itemPriceTHB", e.target.value)}
                    placeholder="0" />
                </div>
              </div>
              {cost > 0 && (
                <p className="text-xs text-muted-foreground">
                  {t("batch.landedPerUnit")} <span className="font-semibold text-foreground">{formatTHB(cost)}</span>
                </p>
              )}
            </div>
          );
        })}
        <Button variant="outline" size="sm" onClick={addItem} className="w-full">
          {t("batch.addItem")}
        </Button>
      </div>

      {/* Costs */}
      <div className="space-y-2">
        <Label>{t("batch.overheadCosts")}</Label>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">{t("batch.intlShipping")}</Label>
            <Input type="number" min="0" step="1" value={intlShipping}
              onChange={(e) => setIntlShipping(e.target.value)} placeholder="0" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t("batch.customs")}</Label>
            <Input type="number" min="0" step="1" value={customs}
              onChange={(e) => setCustoms(e.target.value)} placeholder="0" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{t("batch.domesticShip")}</Label>
            <Input type="number" min="0" step="1" value={domShipping}
              onChange={(e) => setDomShipping(e.target.value)} placeholder="0" />
          </div>
        </div>
      </div>

      {/* Split method */}
      <div className="space-y-1">
        <Label>{t("batch.splitMethod")}</Label>
        <Select value={splitMethod} onValueChange={(v) => setSplitMethod(v ?? "weighted")}>
          <SelectTrigger>
            <SelectValue>{splitMethod === "weighted" ? t("batch.weighted") : t("batch.even")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="weighted">{t("batch.weighted")}</SelectItem>
            <SelectItem value="even">{t("batch.even")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary */}
      {totalItemCost > 0 && (
        <div className="rounded-md bg-muted p-3 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("batch.itemCost")}</span>
            <span>{formatTHB(totalItemCost)}</span>
          </div>
          {overhead > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("batch.overhead")}</span>
              <span>{formatTHB(overhead)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold border-t pt-1">
            <span>{t("batch.totalLanded")}</span>
            <span>{formatTHB(totalLanded)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground text-xs">
            <span>{totalUnits} {t("inv.units")}</span>
            <span>{t("batch.avgPerUnit")} {totalUnits > 0 ? formatTHB(totalLanded / totalUnits) : "—"}{t("batch.perUnit")}</span>
          </div>
        </div>
      )}

      <div className="space-y-1">
        <Label>{t("batch.notesOptional")}</Label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      </div>

      <div className="flex gap-2 pt-1">
        <Button variant="outline" onClick={onCancel} className="flex-1">{t("batch.cancel")}</Button>
        <Button onClick={submit} disabled={saving || !canSubmit} className="flex-1">
          {saving ? t("batch.saving") : t("batch.save")}
        </Button>
      </div>
    </div>
  );
}
