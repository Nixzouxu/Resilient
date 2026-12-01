"use client";

import "@/features/overview/dashboard-tokens.css";
import "./docs.css";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useTheme } from "@/features/auth/use-theme";

const NAV = [
  { label: "Ringkasan", href: "/docs" },
  { label: "Uji Coba Lokal", href: "/docs/lokal" },
  { label: "Server Institusi", href: "/docs/institusi" },
  { label: "Server Awan", href: "/docs/awan" },
];

// Kerangka semua halaman panduan: kepala dengan menu, isi di tengah, dan penutup.
// Warna memakai token dasbor (.rs-dash) supaya dua tema tetap konsisten.
export function DocsShell({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();

  return (
    <div className="rs-dash rs-doc" data-theme={theme}>
      <header className="rs-doc-head">
        <Link href="/" className="rs-doc-brand" aria-label="Kembali ke beranda Resilient">
          <Logo size={28} withText />
        </Link>
        <nav aria-label="Menu panduan" className="rs-doc-nav">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          className="rs-doc-theme"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label={theme === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
        >
          {theme === "dark" ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
        </button>
      </header>

      <main className="rs-doc-main">{children}</main>

      <footer className="rs-doc-foot">
        <p>Resilient, platform pemantauan layanan untuk institusi kecil.</p>
        <Link href="/login">Masuk ke dasbor</Link>
      </footer>
    </div>
  );
}