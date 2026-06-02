"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { InventorySkeleton } from "@/components/PageSkeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ProductForm from "@/components/inventory/ProductForm";
import ImportBatchForm from "@/components/inventory/ImportBatchForm";
import type { Category, ImportBatch, Product } from "@/lib/types";
import { formatTHB, formatDate } from "@/lib/format";

export default function InventoryPage() {
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [batches, setBatches] = useState<ImportBatch[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [addProduct, setAddProduct] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [addBatch, setAddBatch] = useState(false);
  const [expandBatch, setExpandBatch] = useState<number | null>(null);
  const [skuSearch, setSkuSearch] = useState("");
  const skuRef = useRef<HTMLInputElement>(null);

  async function load() {
    const [pRes, bRes, cRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/import-batches"),
      fetch("/api/categories"),
    ]);
    const [prods, bats, cats] = await Promise.all([pRes.json(), bRes.json(), cRes.json()]);
    setProducts(prods);
    setBatches(bats);
    setCategories(cats);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function handleProductSaved(p: Product) {
    setProducts((prev) => {
      const idx = prev.findIndex((x) => x.id === p.id);
      return idx >= 0 ? prev.map((x) => (x.id === p.id ? p : x)) : [p, ...prev];
    });
    toast.success(editProduct ? t("toast.productUpdated") : t("toast.productAdded"));
    setAddProduct(false);
    setEditProduct(null);
  }

  function handleBatchSaved(batch: ImportBatch) {
    setBatches((prev) => [batch, ...prev]);
    fetch("/api/products").then((r) => r.json()).then(setProducts);
    toast.success(`${t("toast.batchSaved")} — ${batch.items.length} ${t("inv.products")}`);
    setAddBatch(false);
  }

  const lowStock = products.filter((p) => p.quantityOnHand <= p.lowStockAlert);

  if (loading) return <InventorySkeleton />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl font-bold">{t("inv.title")}</h1>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => window.open("/api/export/inventory", "_blank")}>{t("inv.exportCsv")}</Button>
          <Button variant="outline" onClick={() => setAddBatch(true)}>{t("inv.importBatch")}</Button>
          <Button onClick={() => setAddProduct(true)}>{t("inv.addProduct")}</Button>
        </div>
      </div>

      {/* SKU quick search */}
      <div className="flex gap-2 items-center">
        <Input
          ref={skuRef}
          placeholder={t("inv.searchPlaceholder")}
          value={skuSearch}
          onChange={(e) => setSkuSearch(e.target.value)}
          className="max-w-xs"
        />
        {skuSearch && (
          <Button variant="ghost" size="sm" onClick={() => setSkuSearch("")}>{t("tx.clear")}</Button>
        )}
      </div>

      {/* Low-stock alert banner */}
      {lowStock.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700 p-3">
          <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
            {t("inv.lowStockBanner")} {lowStock.map((p) => p.name).join(", ")}
          </p>
        </div>
      )}

      <Tabs defaultValue="products">
        <TabsList>
          <TabsTrigger value="products">{t("inv.productsTab")} ({products.length})</TabsTrigger>
          <TabsTrigger value="batches">{t("inv.batchesTab")} ({batches.length})</TabsTrigger>
        </TabsList>

        {/* Products tab */}
        <TabsContent value="products" className="space-y-2 mt-4">
          {(() => {
            const filtered = skuSearch
              ? products.filter((p) =>
                  p.name.toLowerCase().includes(skuSearch.toLowerCase()) ||
                  (p.sku ?? "").toLowerCase().includes(skuSearch.toLowerCase())
                )
              : products;
            return filtered.length === 0 ? (
              <p className="text-center text-muted-foreground py-12">
                {skuSearch ? t("inv.noMatch") : t("inv.noProducts")}
              </p>
            ) : (
              filtered.map((p) => (
                <ProductRow key={p.id} product={p} onEdit={() => setEditProduct(p)} />
              ))
            );
          })()}
        </TabsContent>

        {/* Import batches tab */}
        <TabsContent value="batches" className="space-y-2 mt-4">
          {batches.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">{t("inv.noBatches")}</p>
          ) : (
            batches.map((b) => (
              <div
                key={b.id}
                className="rounded-lg border bg-card p-3 cursor-pointer hover:bg-accent/30 transition-colors"
                onClick={() => setExpandBatch(expandBatch === b.id ? null : b.id)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-sm">{b.description ?? b.supplier ?? "Import batch"}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(b.date)} · {b.supplier ?? "—"} · {b.items.length} {t("inv.items")}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-sm">{formatTHB(b.totalLandedCostTHB)}</p>
                    <p className="text-xs text-muted-foreground capitalize">{b.splitMethod} {t("inv.splitMethod")}</p>
                  </div>
                </div>

                {expandBatch === b.id && (
                  <div className="mt-3 pt-3 border-t space-y-2">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>{t("inv.itemCost")}</span><span className="text-right">{formatTHB(b.totalItemCostTHB)}</span>
                      {b.intlShippingTHB > 0 && <><span>{t("batch.intlShipping")}</span><span className="text-right">{formatTHB(b.intlShippingTHB)}</span></>}
                      {b.customsTaxTHB > 0 && <><span>{t("batch.customs")}</span><span className="text-right">{formatTHB(b.customsTaxTHB)}</span></>}
                      {b.domesticShippingTHB > 0 && <><span>{t("batch.domesticShip")}</span><span className="text-right">{formatTHB(b.domesticShippingTHB)}</span></>}
                    </div>
                    <div className="space-y-1">
                      {b.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-xs">
                          <span className="truncate">{item.product.name} × {item.quantity}</span>
                          <span className="shrink-0 ml-2 text-muted-foreground">{formatTHB(item.costPerUnitTHB)}/{t("inv.units")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Add product dialog */}
      <Dialog open={addProduct} onOpenChange={setAddProduct}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t("pf.addProduct")}</DialogTitle></DialogHeader>
          <ProductForm
            categories={categories}
            onSaved={handleProductSaved}
            onCancel={() => setAddProduct(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit product dialog */}
      <Dialog open={!!editProduct} onOpenChange={(o) => { if (!o) setEditProduct(null); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t("pf.saveChanges")}</DialogTitle></DialogHeader>
          {editProduct && (
            <ProductForm
              categories={categories}
              initial={editProduct}
              onSaved={handleProductSaved}
              onCancel={() => setEditProduct(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Import batch dialog */}
      <Dialog open={addBatch} onOpenChange={setAddBatch}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t("batch.title")}</DialogTitle></DialogHeader>
          <ImportBatchForm
            products={products}
            onSaved={handleBatchSaved}
            onCancel={() => setAddBatch(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProductRow({ product: p, onEdit }: { product: Product; onEdit: () => void }) {
  const { t } = useLanguage();
  const isLow = p.quantityOnHand <= p.lowStockAlert;
  const profit = p.listingPrice - p.costPerUnit;
  const margin = p.listingPrice > 0 ? (profit / p.listingPrice) * 100 : 0;

  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-sm">{p.name}</span>
            {p.subType && <Badge variant="outline" className="text-xs py-0">{p.subType}</Badge>}
            {p.sku && <span className="text-xs text-muted-foreground">{p.sku}</span>}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-muted-foreground">
            <span>{t("inv.cost")} <strong className="text-foreground">{formatTHB(p.costPerUnit)}</strong></span>
            <span>{t("inv.price")} <strong className="text-foreground">{formatTHB(p.listingPrice)}</strong></span>
            <span className={profit >= 0 ? "text-green-600 font-medium" : "text-red-500 font-medium"}>
              {t("inv.margin")} {margin.toFixed(1)}% ({formatTHB(profit)}/{t("inv.units")})
            </span>
          </div>
        </div>
        <div className="text-right shrink-0 space-y-1">
          <div className={`text-lg font-bold ${isLow ? "text-amber-500" : ""}`}>
            {p.quantityOnHand}
          </div>
          <div className="text-xs text-muted-foreground">{t("inv.inStock")}</div>
          {isLow && <div className="text-xs text-amber-500 font-medium">{t("inv.lowStock")}</div>}
        </div>
        <Button variant="ghost" size="sm" className="shrink-0 h-8 text-xs" onClick={onEdit}>
          {t("inv.edit")}
        </Button>
      </div>
    </div>
  );
}
