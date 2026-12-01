import type { Metadata } from "next";
import Link from "next/link";
import { Callout } from "@/features/docs/doc-blocks";
import { DocsShell } from "@/features/docs/docs-shell";

export const metadata: Metadata = {
  title: "Panduan pemasangan | Resilient",
  description: "Tiga cara memasang Resilient: uji coba lokal, server institusi, dan server awan.",
};

export default function DocsIndexPage() {
  return (
    <DocsShell>
      <h1>Panduan pemasangan Resilient</h1>
      <p className="rs-doc-lead">
        Resilient dipasang sendiri oleh institusi, jadi data tetap berada di server Anda. Pilih cara
        yang sesuai dengan kebutuhan, lalu ikuti langkahnya satu per satu.
      </p>

      <h2 className="rs-doc-h3">Tiga hal yang perlu dipahami</h2>
      <p>
        <strong>Layanan</strong> adalah situs atau aplikasi milik institusi yang ingin dipantau,
        misalnya situs puskesmas. Resilient tidak menyediakan server, ia memeriksa layanan yang sudah
        Anda punya.
      </p>
      <p>
        <strong>Agent</strong> adalah program kecil yang membuka alamat layanan secara berkala dan
        melapor ke Resilient. Agent berjalan terus di server Anda tanpa perlu komputer tetap menyala.
      </p>
      <p>
        <strong>API key</strong> adalah kunci rahasia milik institusi yang dipakai Agent untuk
        melapor. Server hanya menyimpan versi acaknya (hash), jadi kunci tidak bisa ditampilkan lagi
        setelah pendaftaran. Simpan di tempat aman.
      </p>

      <div className="rs-doc-cards">
        <Link href="/docs/lokal" className="rs-doc-card">
          <strong>Uji Coba Lokal</strong>
          <span>Mencoba Resilient di komputer sendiri sebelum dipasang sungguhan. Butuh Docker Desktop dan Node.js.</span>
        </Link>
        <Link href="/docs/institusi" className="rs-doc-card">
          <strong>Server Institusi (pilihan utama)</strong>
          <span>Dipasang di server milik dinas atau puskesmas dengan Docker Compose, lengkap dengan peringatan Telegram.</span>
        </Link>
        <Link href="/docs/awan" className="rs-doc-card">
          <strong>Server Awan Publik</strong>
          <span>Dipasang di server sewaan (VPS) agar dasbor bisa dibuka dari internet.</span>
        </Link>
      </div>

      <Callout title="Catatan" tone="warn">
        <p>
          Versi saat ini berjalan lewat HTTP biasa, belum HTTPS. Jangan membuka dasbor dari jaringan
          yang tidak Anda percaya, dan batasi port server hanya untuk yang membutuhkan.
        </p>
      </Callout>
    </DocsShell>
  );
}