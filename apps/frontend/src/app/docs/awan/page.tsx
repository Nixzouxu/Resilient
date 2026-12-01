import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/features/docs/code-block";
import { Callout, DocStep } from "@/features/docs/doc-blocks";
import { DocsShell } from "@/features/docs/docs-shell";

export const metadata: Metadata = {
  title: "Server Awan Publik | Resilient",
  description: "Memasang Resilient di server sewaan (VPS) agar dasbor bisa dibuka dari internet.",
};

export default function AwanPage() {
  return (
    <DocsShell>
      <h1>Server Awan Publik</h1>
      <p className="rs-doc-lead">
        Untuk institusi yang ingin dasbor bisa dibuka dari mana saja. Resilient dipasang di server
        sewaan (VPS) dengan cara yang sama seperti server institusi, dengan beberapa penyesuaian
        karena server ini terhubung ke internet.
      </p>

      <p>
        Pemasangan inti mengikuti panduan <Link href="/docs/institusi">Server Institusi</Link>.
        Aplikasi ini dijalankan dengan cara itu pada sebuah VPS Ubuntu 24.04 di Biznet Gio. Bagian di
        bawah hanya memuat hal yang berbeda.
      </p>

      <DocStep number={1} title="Pilih dan siapkan VPS">
        <p>
          Sewa VPS Ubuntu 24.04, pasang Docker dan Docker Compose, lalu masuk lewat SSH. Pastikan
          server tidak dipakai bersama layanan lain yang tidak boleh terganggu, karena Resilient
          menjalankan beberapa container dan membangun image memakai cukup banyak sumber daya.
        </p>
      </DocStep>

      <DocStep number={2} title="Atur alamat backend untuk dasbor">
        <p>
          Dasbor dibuka dari browser pengguna, sehingga browser itu sendiri yang menghubungi backend.
          Alamat backend ikut tertanam saat dasbor dibangun. Pada berkas{" "}
          <code>docker-compose.prod.yml</code>, bagian <code>frontend</code> memuat alamat itu di
          dua tempat, yaitu <code>args</code> dan <code>environment</code>. Ubah keduanya menjadi
          alamat server Anda dan port backend:
        </p>
        <CodeBlock
          label="docker-compose.prod.yml (bagian frontend)"
          code={`  frontend:
    build:
      context: ./apps/frontend
      dockerfile: Dockerfile
      args:
        NEXT_PUBLIC_API_URL: http://ALAMAT-SERVER:3101
    # ... (baris lain tidak berubah)
    environment:
      NEXT_PUBLIC_API_URL: http://ALAMAT-SERVER:3101`}
        />
        <p>
          Lalu lanjutkan langkah 2 sampai 5 pada panduan Server Institusi (berkas{" "}
          <code>.env.prod</code>, menjalankan container, mendaftarkan institusi, dan Telegram).
        </p>
      </DocStep>

      <DocStep number={3} title="Atur firewall">
        <p>
          Buka hanya port yang dibutuhkan pengguna: <code>3100</code> untuk dasbor dan{" "}
          <code>3101</code> untuk backend. Port database tidak perlu dibuka, dan memang tidak
          dibuka oleh konfigurasi Resilient. Batasi akses SSH hanya untuk yang berwenang.
        </p>
      </DocStep>

      <DocStep number={4} title="Periksa dari luar">
        <p>
          Dari komputer lain, buka <code>http://ALAMAT-SERVER:3100</code> dan pastikan halaman masuk
          tampil. Kalau halaman terbuka tetapi login gagal terhubung, hampir pasti alamat backend di
          langkah 2 belum sesuai. Bangun ulang dasbor setelah mengubahnya:
        </p>
        <CodeBlock
          label="Server (SSH)"
          code="docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build frontend"
        />
      </DocStep>

      <Callout title="Belum tersedia: HTTPS dan domain" tone="warn">
        <p>
          Versi ini belum menyediakan HTTPS. Semua lalu lintas, termasuk kata sandi login, terkirim
          tanpa enkripsi. Pemasangan domain dengan HTTPS lewat reverse proxy atau tunnel masih
          dalam rencana dan belum diuji. Sampai itu tersedia, gunakan server awan hanya untuk
          lingkungan yang risikonya dapat diterima, dan jangan memakai kata sandi yang sama dengan
          akun penting lain.
        </p>
      </Callout>
    </DocsShell>
  );
}