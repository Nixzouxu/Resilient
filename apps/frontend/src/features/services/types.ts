// Tipe data halaman Layanan. Dipisah dari fitur overview supaya halaman ini berdiri sendiri.

export type ServiceStatus = "HEALTHY" | "UNHEALTHY" | "UNKNOWN";

// Satu baris layanan seperti dikembalikan backend (GET /services).
export interface ServiceRecord {
  id: number;
  name: string;
  type: string;
  endpoint_url: string | null;
  container_name: string | null;
  check_interval: number;
  status: ServiceStatus;
  consecutive_failures: number;
  last_checked_at: string | null;
}

// Data yang dikirim ke backend saat menambah atau mengubah layanan.
export interface ServiceInput {
  name: string;
  type: "HTTP";
  endpoint_url: string;
  container_name: string | null;
  check_interval: number;
}

// Nilai mentah isian form. Semua berupa teks karena itu yang diketik pengguna.
export interface ServiceFormValues {
  name: string;
  endpoint_url: string;
  check_interval: string;
  container_name: string;
}

export type ServiceFormErrors = Partial<Record<keyof ServiceFormValues, string>>;

// Hasil sebuah aksi tulis. Dibuat begini agar presenter tidak perlu try/catch.
export type MutationResult = { ok: true } | { ok: false; message: string };