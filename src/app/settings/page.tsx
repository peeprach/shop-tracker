"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Settings } from "@/lib/types";
import { useLanguage } from "@/contexts/LanguageContext";

export default function SettingsPage() {
  const { t, lang, setLang } = useLanguage();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [commission, setCommission] = useState("");
  const [txnFee, setTxnFee] = useState("");
  const [otherFees, setOtherFees] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((s: Settings) => {
      setSettings(s);
      setCommission(String(s.shopeeCommissionPct));
      setTxnFee(String(s.shopeeTxnFeePct));
      setOtherFees(String(s.shopeeOtherFeesPct));
    });
  }, []);

  async function saveSettings() {
    setSaving(true);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopeeCommissionPct: parseFloat(commission),
        shopeeTxnFeePct: parseFloat(txnFee),
        shopeeOtherFeesPct: parseFloat(otherFees),
      }),
    });
    setSettings(await res.json());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    setSaving(false);
  }

  async function handleRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    setRestoreMsg("");
    try {
      const text = await file.text();
      const res = await fetch("/api/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: text,
      });
      const data = await res.json();
      if (data.ok) {
        setRestoreMsg("✓ Restore successful. Reload the page to see restored data.");
      } else {
        setRestoreMsg(`✗ Error: ${data.error}`);
      }
    } catch {
      setRestoreMsg("✗ Failed to parse backup file.");
    } finally {
      setRestoring(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  if (!settings) {
    return <div className="flex items-center justify-center h-32 text-muted-foreground">{t("dash.loading")}</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">{t("set.title")}</h1>

      {/* Language toggle */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t("set.languageTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{t("set.languageDesc")}</p>
          <div className="flex gap-2">
            <Button
              variant={lang === "en" ? "default" : "outline"}
              onClick={() => setLang("en")}
              className="w-28"
            >
              English
            </Button>
            <Button
              variant={lang === "th" ? "default" : "outline"}
              onClick={() => setLang("th")}
              className="w-28"
            >
              ภาษาไทย
            </Button>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Shopee fee defaults */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t("set.shopeeFeesTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{t("set.shopeeFeesDesc")}</p>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>{t("set.commissionPct")}</Label>
              <Input type="number" min="0" step="0.1" value={commission} onChange={(e) => setCommission(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>{t("set.txnFeePct")}</Label>
              <Input type="number" min="0" step="0.1" value={txnFee} onChange={(e) => setTxnFee(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>{t("set.otherPct")}</Label>
              <Input type="number" min="0" step="0.1" value={otherFees} onChange={(e) => setOtherFees(e.target.value)} />
            </div>
          </div>
          <Button onClick={saveSettings} disabled={saving}>
            {saving ? t("set.saving") : saved ? t("set.saved") : t("set.save")}
          </Button>
        </CardContent>
      </Card>

      <Separator />

      {/* Export */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t("set.exportTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{t("set.exportDesc")}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => window.open("/api/export/transactions", "_blank")}>
              {t("set.txCsv")}
            </Button>
            <Button variant="outline" onClick={() => window.open("/api/export/inventory", "_blank")}>
              {t("set.inventoryCsv")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Backup & Restore */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t("set.backupTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{t("set.backupDesc")}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => window.open("/api/backup", "_blank")}>
              {t("set.downloadBackup")}
            </Button>
            <Button
              variant="outline"
              className="text-destructive border-destructive hover:bg-destructive/10"
              onClick={() => fileRef.current?.click()}
              disabled={restoring}
            >
              {restoring ? t("set.restoring") : t("set.restoreBackup")}
            </Button>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleRestoreFile} />
          </div>
          {restoreMsg && (
            <p className={`text-sm font-medium ${restoreMsg.startsWith("✓") ? "text-green-600" : "text-destructive"}`}>
              {restoreMsg}
            </p>
          )}
          <p className="text-xs text-muted-foreground">{t("set.backupWarning")}</p>
        </CardContent>
      </Card>
    </div>
  );
}
