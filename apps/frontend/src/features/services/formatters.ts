import type { ServiceRecord } from "./types";

// Waktu selalu ditampilkan dalam WIB, sedangkan database menyimpan UTC.
const checkedAtFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function formatCheckedAt(iso: string | null): string {
  if (!iso) return "Belum pernah";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return `${checkedAtFormat.format(date)} WIB`;
}

export function formatInterval(seconds: number): string {
  return `${seconds} detik`;
}

// Backend hanya mengubah status saat ada data masuk. Kalau agent mati, status
// terakhir bertahan, jadi kita tandai "data lama" bila sudah lewat 3 interval.
export function isStale(
  service: Pick<ServiceRecord, "last_checked_at" | "check_interval">,
  nowMs: number
): boolean {
  if (!service.last_checked_at) return false;
  const last = Date.parse(service.last_checked_at);
  if (Number.isNaN(last)) return false;
  const limitMs = Math.max(service.check_interval * 3, 60) * 1000;
  return nowMs - last > limitMs;
}