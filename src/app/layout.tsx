import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/NavBar";
import MobileNav from "@/components/MobileNav";
import { Toaster } from "@/components/ui/sonner";
import { LanguageProvider } from "@/contexts/LanguageContext";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Shop Tracker",
  description: "Income & expense tracker for collectibles shop",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Shop Tracker" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <LanguageProvider>
          <div className="hidden sm:block"><NavBar /></div>
          <main className="flex-1 container max-w-3xl mx-auto px-4 py-5 pb-24 sm:pb-6">
            {children}
          </main>
          <div className="sm:hidden"><MobileNav /></div>
          <Toaster richColors position="top-center" />
        </LanguageProvider>
      </body>
    </html>
  );
}
