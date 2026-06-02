"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";

export default function NavBar() {
  const pathname = usePathname();
  const { t } = useLanguage();

  const NAV = [
    { href: "/transactions", label: t("nav.transactions") },
    { href: "/inventory", label: t("nav.inventory") },
    { href: "/dashboard", label: t("nav.dashboard") },
    { href: "/settings", label: t("nav.settings") },
  ];

  return (
    <header className="border-b bg-background sticky top-0 z-40">
      <div className="container max-w-3xl mx-auto px-4 flex items-center h-14 gap-6">
        <span className="font-bold text-base shrink-0">{t("nav.appName")}</span>
        <nav className="flex gap-1 overflow-x-auto">
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors",
                pathname.startsWith(href)
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
