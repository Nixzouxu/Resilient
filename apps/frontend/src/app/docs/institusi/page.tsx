import type { Metadata } from "next";
import { CodeBlock } from "@/features/docs/code-block";
import { COMPOSE_PROD } from "@/features/docs/compose-prod";
import { Callout, DocStep } from "@/features/docs/doc-blocks";
import { DocsShell } from "@/features/docs/docs-shell";

export const metadata: Metadata = {
  title: "Server Institusi | Resilient",
  description: "Memasang Resilient di server milik institusi dengan Docker Compose.",
};

export default function InstitusiPage() {
  return (
    <DocsShell>
      <h1>Server Institusi</h1>
      <p className="rs-doc-lead">
        Pilihan utama untuk dinas dan puskesmas yang ingin data tetap berada di server sendiri.
        Seluruh bagian berjalan sebagai container Docker dan hidup kembali sendiri setelah server
        dinyalakan ulang.
      </p>

      <h2 className="rs-doc-h3">Yang perlu disiapkan</h2>
      <ul>
        <li>Server Linux (panduan ini memakai Ubuntu 24.04) dengan akses SSH</li>
        <li>Docker dan Docker Compose sudah terpasang</li>
        <li>Git</li>
        <li>Akun Telegram untuk menerima peringatan</li>
      </ul>

      <DocStep number={1} title="Ambil kode di server">
        <CodeBlock
          label="Server (SSH)"
          code={`git clone https://github.com/Nixzouxu/Resilient.git resilient
cd resilient`}
        />
      </DocStep>

      <DocStep number={2} title="Siapkan berkas rahasia">
        <p>
          Salin contoh konfigurasi menjadi <code>.env.prod</code>. Berkas ini hanya ada di server dan
          tidak boleh masuk Git.
        </p>
        <CodeBlock label="Server (SSH)" code="cp .env.prod.example .env.prod" />
        <p>Isi nilai berikut dengan editor, misalnya <code>nano .env.prod</code>:</p>
        <ul className="rs-doc-vars">
          <li><code>POSTGRES_USER</code><span>Nama pengguna database.</span></li>
          <li><code>POSTGRES_PASSWORD</code><span>Kata sandi database. Buat yang panjang dan acak.</span></li>
          <li><code>POSTGRES_DB</code><span>Nama database.</span></li>
          <li><code>JWT_SECRET</code><span>Kunci penanda token login. Buat yang panjang dan acak, misalnya dari <code>openssl rand -hex 32</code>.</span></li>
          <li><code>TELEGRAM_BOT_TOKEN</code><span>Token bot Telegram untuk peringatan (lihat langkah 5). Boleh dikosongkan, hanya peringatan Telegram yang tidak aktif.</span></li>
          <li><code>AGENT_API_KEY</code><span>API key institusi untuk Agent. Boleh kosong dulu, diisi di langkah 4.</span></li>
        </ul>
        <Callout title="Keamanan" tone="warn">
          <p>
            Jangan membagikan isi <code>.env.prod</code> lewat chat, email, atau repositori. Kalau
            sempat terkirim, ganti nilainya.
          </p>
        </Callout>
      </DocStep>

      <DocStep number={3} title="Jalankan database, backend, dan dasbor">
        <CodeBlock
          label="Server (SSH)"
          code="docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build db backend frontend"
        />
        <p>
          Pembangunan pertama memakan beberapa menit. Setelah selesai, cek bahwa semuanya berjalan:
        </p>
        <CodeBlock
          label="Server (SSH)"
          code={`docker compose --env-file .env.prod -f docker-compose.prod.yml ps
curl http://localhost:3101/`}
        />
        <p>
          Dasbor tersedia di port <code>3100</code> dan backend di port <code>3101</code>. Database
          tidak membuka port ke luar, hanya bisa diakses oleh container lain.
        </p>
        <details className="rs-doc-details">
          <summary>Lihat isi lengkap docker-compose.prod.yml</summary>
          <p>
            Berkas ini sudah ada di repositori. Di sana alamat backend pada bagian{" "}
            <code>frontend</code> tertulis alamat server kami, jadi ganti dengan alamat server Anda
            (dua tempat, lihat panduan Server Awan).
          </p>
          <CodeBlock label="docker-compose.prod.yml" code={COMPOSE_PROD} />
        </details>
      </DocStep>

      <DocStep number={4} title="Daftarkan institusi dan jalankan Agent">
        <p>
          Buka <code>http://ALAMAT-SERVER:3100</code>, buat akun institusi lewat halaman Daftar, dan
          simpan API key yang diberikan sistem. Kunci ini hanya tampil sekali. Tempel kunci itu ke{" "}
          <code>AGENT_API_KEY</code> di <code>.env.prod</code>, lalu jalankan Agent:
        </p>
        <CodeBlock
          label="Server (SSH)"
          code="docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build agent"
        />
        <p>
          Tambahkan layanan di menu <strong>Layanan</strong>. Agent memuat ulang daftar layanan tiap
          satu menit, jadi layanan baru mulai dipantau paling lambat satu menit kemudian. Lihat
          kerjanya:
        </p>
        <CodeBlock
          label="Server (SSH)"
          code="docker compose --env-file .env.prod -f docker-compose.prod.yml logs agent --tail 15"
        />
      </DocStep>

      <DocStep number={5} title="Hubungkan peringatan Telegram">
        <p>
          Buat bot lewat <code>@BotFather</code> di Telegram dan salin token yang diberikan ke{" "}
          <code>TELEGRAM_BOT_TOKEN</code> di <code>.env.prod</code>, lalu bangun ulang backend:
        </p>
        <CodeBlock
          label="Server (SSH)"
          code="docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build backend"
        />
        <p>
          Di Telegram, buka bot Anda dan tekan Start. Kirim pesan apa saja ke <code>@userinfobot</code>{" "}
          untuk mengetahui chat ID Anda (angka pada baris Id). Di dasbor buka menu{" "}
          <strong>Peringatan</strong>, tempel chat ID, lalu simpan.
        </p>
        <p>
          Setelah itu, satu pesan dikirim saat layanan gagal dicek tiga kali berturut-turut, dan
          satu pesan lagi saat layanan kembali sehat.
        </p>
      </DocStep>

      <DocStep number={6} title="Memperbarui dan memeriksa">
        <p>Untuk memasang versi terbaru:</p>
        <CodeBlock
          label="Server (SSH)"
          code={`cd ~/resilient
git pull origin main
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build backend frontend`}
        />
        <p>Untuk melihat log backend:</p>
        <CodeBlock label="Server (SSH)" code="docker logs resilient-backend --tail 30" />
        <Callout title="Hati-hati" tone="warn">
          <p>
            Jangan menjalankan <code>docker compose down -v</code>. Tanda <code>-v</code> menghapus
            volume, dan itu berarti seluruh data database ikut hilang.
          </p>
        </Callout>
      </DocStep>
    </DocsShell>
  );
}