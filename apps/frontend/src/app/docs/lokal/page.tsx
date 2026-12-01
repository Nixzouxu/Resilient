import type { Metadata } from "next";
import { CodeBlock } from "@/features/docs/code-block";
import { Callout, DocStep } from "@/features/docs/doc-blocks";
import { DocsShell } from "@/features/docs/docs-shell";

export const metadata: Metadata = {
  title: "Uji Coba Lokal | Resilient",
  description: "Menjalankan Resilient di komputer sendiri dengan Docker Compose.",
};

export default function LokalPage() {
  return (
    <DocsShell>
      <h1>Uji Coba Lokal</h1>
      <p className="rs-doc-lead">
        Cara paling cepat untuk mencoba Resilient di komputer sendiri. Cocok untuk belajar dan
        evaluasi, bukan untuk pemantauan sungguhan.
      </p>

      <h2 className="rs-doc-h3">Yang perlu disiapkan</h2>
      <ul>
        <li>Docker Desktop (sudah dinyalakan)</li>
        <li>Node.js versi 24</li>
        <li>Git</li>
      </ul>

      <DocStep number={1} title="Ambil kode">
        <CodeBlock
          label="Terminal"
          code={`git clone https://github.com/Nixzouxu/Resilient.git
cd Resilient`}
        />
      </DocStep>

      <DocStep number={2} title="Jalankan database dan backend">
        <p>Satu perintah membangun dan menjalankan keduanya.</p>
        <CodeBlock label="Terminal" code="docker compose up -d --build" />
        <p>Setelah selesai, cek bahwa backend menjawab di port 3001.</p>
        <CodeBlock label="Terminal" code="curl http://localhost:3001/" />
        <p>
          Jawaban yang benar: <code>{`{"status":"ok","service":"Resilient Backend API"}`}</code>.
        </p>
        <Callout title="Catatan">
          <p>
            Peringatan bahwa <code>TELEGRAM_BOT_TOKEN</code> tidak diatur itu wajar. Peringatan
            Telegram tidak dibahas di panduan uji coba ini.
          </p>
        </Callout>
      </DocStep>

      <DocStep number={3} title="Jalankan dasbor">
        <p>
          Buat berkas <code>apps/frontend/.env.local</code> yang berisi satu baris ini, supaya dasbor
          tahu alamat backend:
        </p>
        <CodeBlock label="apps/frontend/.env.local" code="NEXT_PUBLIC_API_URL=http://localhost:3001" />
        <p>Lalu pasang kebutuhan dan jalankan dasbor dari folder utama.</p>
        <CodeBlock
          label="Terminal"
          code={`npm install
cd apps/frontend
npm run dev`}
        />
        <p>Buka <code>http://localhost:3000</code> di browser.</p>
      </DocStep>

      <DocStep number={4} title="Daftarkan institusi dan layanan">
        <p>
          Di halaman Daftar, buat akun institusi. Simpan API key yang diberikan sistem untuk langkah
          berikutnya, karena kunci ini tidak bisa ditampilkan lagi. Masuk, lalu buka menu{" "}
          <strong>Layanan</strong> dan tekan <strong>Tambah layanan</strong>. Isi nama, alamat yang
          bisa dibuka dari komputer Anda (diawali <code>http://</code> atau <code>https://</code>),
          dan interval pengecekan antara 10 sampai 3600 detik.
        </p>
      </DocStep>

      <DocStep number={5} title="Jalankan Agent">
        <p>
          Agent yang memeriksa layanan. Buat berkas <code>apps/agent/.env</code> berisi alamat backend
          dan API key institusi:
        </p>
        <CodeBlock
          label="apps/agent/.env"
          code={`RESILIENT_BACKEND_URL=http://localhost:3001
RESILIENT_API_KEY=isi-dengan-api-key-institusi`}
        />
        <CodeBlock
          label="Terminal"
          code={`cd apps/agent
npm run start:dev`}
        />
        <p>
          Di terminal akan muncul baris seperti <code>Mulai pantau service 1</code>, lalu{" "}
          <code>Service 1: up</code> beserta waktu responsnya setiap interval.
        </p>
        <Callout title="Penting" tone="warn">
          <p>
            Jalankan hanya satu Agent untuk satu institusi. Dua Agent dengan API key yang sama membuat
            setiap layanan diperiksa dua kali.
          </p>
        </Callout>
      </DocStep>

      <DocStep number={6} title="Lihat hasilnya">
        <p>
          Kembali ke dasbor. Halaman <strong>Ringkasan</strong> menampilkan kondisi layanan dan
          grafik waktu respons, dan halaman <strong>Log</strong> mencatat perubahan status. Untuk
          mencoba kejadian gangguan, daftarkan layanan dengan alamat yang sengaja salah, atau
          matikan layanan yang dipantau, lalu tunggu sekitar tiga kali interval sampai statusnya
          berubah menjadi bermasalah.
        </p>
      </DocStep>

      <DocStep number={7} title="Menghentikan">
        <CodeBlock label="Terminal" code="docker compose down" />
        <p>
          Perintah ini menghentikan database dan backend. Data database tetap tersimpan di volume
          Docker dan muncul lagi saat dijalankan kembali.
        </p>
      </DocStep>
    </DocsShell>
  );
}