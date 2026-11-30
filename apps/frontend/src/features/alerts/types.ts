// Tipe data halaman Peringatan (Telegram).

export interface TelegramConfig {
  connected: boolean;
  chatId: string | null;
}

export type LoadStatus = "loading" | "ready" | "error";

// Hasil sebuah aksi tulis. Dibuat begini agar presenter tidak perlu try/catch.
export type MutationResult = { ok: true } | { ok: false; message: string };