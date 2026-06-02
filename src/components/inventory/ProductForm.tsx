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
import type { Category, Product } from "@/lib/types";
import { useLanguage } from "@/contexts/LanguageContext";

const SUBTYPES_GUNPLA = ["HG", "RG", "MG", "PG"];
const SUBTYPES_CARDS = ["sealed box", "per pack", "single card"];

type Props = {
  categories: Category[];
  initial?: Partial<Product>;
  onSaved: (p: Product) => void;
  onCancel: () => void;
};

export default function ProductForm({ categories, initial, onSaved, onCancel }: Props) {
  const { t } = useLanguage();
  const [name, setName] = useState(initial?.name ?? "");
  const [sku, setSku] = useState(initial?.sku ?? "");
  const [categoryId, setCategoryId] = useState(String(initial?.categoryId ?? ""));
  const [subType, setSubType] = useState(initial?.subType ?? "");
  const [costPerUnit, setCostPerUnit] = useState(String(initial?.costPerUnit ?? ""));
  const [listingPrice, setListingPrice] = useState(String(initial?.listingPrice ?? ""));
  const [quantityOnHand, setQuantityOnHand] = useState(String(initial?.quantityOnHand ?? "0"));
  const [lowStockAlert, setLowStockAlert] = useState(String(initial?.lowStockAlert ?? "3"));
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saving, setSaving] = useState(false);

  const selectedCat = categories.find((c) => c.id === parseInt(categoryId));
  const isGunpla = selectedCat?.name === "Gunpla";
  const isCards = selectedCat?.name === "One Piece Cards";
  const subtypes = isGunpla ? SUBTYPES_GUNPLA : isCards ? SUBTYPES_CARDS : [];

  const profit = listingPrice && costPerUnit
    ? parseFloat(listingPrice) - parseFloat(costPerUnit)
    : null;
  const margin = profit !== null && parseFloat(listingPrice) > 0
    ? (profit / parseFloat(listingPrice)) * 100
    : null;

  async function submit() {
    if (!name || !categoryId) return;
    setSaving(true);
    try {
      const url = initial?.id ? `/api/products/${initial.id}` : "/api/products";
      const method = initial?.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, sku, categoryId, subType: subType || null,
          costPerUnit, listingPrice, quantityOnHand, lowStockAlert, notes,
        }),
      });
      onSaved(await res.json());
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <Label>{t("pf.name")}</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("pf.namePlaceholder")} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>{t("pf.skuOptional")}</Label>
          <Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder={t("pf.skuPlaceholder")} />
        </div>
        <div className="space-y-1">
          <Label>{t("pf.category")}</Label>
          <Select value={categoryId} onValueChange={(v) => { setCategoryId(v ?? ""); setSubType(""); }}>
            <SelectTrigger>
              <SelectValue placeholder={t("pf.selectCategory")}>
                {categoryId ? (categories.find((c) => String(c.id) === categoryId)?.name ?? t("pf.selectCategory")) : t("pf.selectCategory")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {categories.filter((c) => c.type === "both").map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {subtypes.length > 0 && (
        <div className="space-y-1">
          <Label>{t("pf.subtype")}</Label>
          <Select value={subType} onValueChange={(v) => setSubType(v ?? "")}>
            <SelectTrigger>
              <SelectValue placeholder={t("pf.selectSubtype")}>{subType || t("pf.subtypeNone")}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">{t("pf.subtypeNone")}</SelectItem>
              {subtypes.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>{t("pf.costPerUnit")}</Label>
          <Input type="number" min="0" step="1" value={costPerUnit} onChange={(e) => setCostPerUnit(e.target.value)} placeholder="0" />
        </div>
        <div className="space-y-1">
          <Label>{t("pf.listingPrice")}</Label>
          <Input type="number" min="0" step="1" value={listingPrice} onChange={(e) => setListingPrice(e.target.value)} placeholder="0" />
        </div>
      </div>

      {profit !== null && (
        <div className="rounded-md bg-muted p-3 text-sm flex gap-6">
          <span>{t("pf.profitPerUnit")} <strong className={profit >= 0 ? "text-green-600" : "text-red-500"}>฿{profit.toFixed(0)}</strong></span>
          {margin !== null && (
            <span>{t("pf.marginLabel")} <strong className={margin >= 0 ? "text-green-600" : "text-red-500"}>{margin.toFixed(1)}%</strong></span>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>{t("pf.qtyOnHand")}</Label>
          <Input type="number" min="0" step="1" value={quantityOnHand} onChange={(e) => setQuantityOnHand(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>{t("pf.lowStockAlert")}</Label>
          <Input type="number" min="0" step="1" value={lowStockAlert} onChange={(e) => setLowStockAlert(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1">
        <Label>{t("pf.notesOptional")}</Label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      </div>

      <div className="flex gap-2 pt-1">
        <Button variant="outline" onClick={onCancel} className="flex-1">{t("pf.cancel")}</Button>
        <Button onClick={submit} disabled={saving || !name || !categoryId} className="flex-1">
          {saving ? t("pf.saving") : initial?.id ? t("pf.saveChanges") : t("pf.addProduct")}
        </Button>
      </div>
    </div>
  );
}
