// Tipe data halaman detail layanan.

export interface ServiceInfo {
  id: number;
  name: string;
  type: string;
  endpoint_url: string | null;
  container_name: string | null;
  check_interval: number;
  status: "HEALTHY" | "UNHEALTHY" | "UNKNOWN";
  last_checked_at: string | null;
}

export interface HealthPoint {
  time: string;
  status: string;
  response_time_ms: number;
}

// Satu titik grafik hasil perataan beberapa pengecekan.
export interface ChartBucket {
  t: number;
  latency: number | null;
  failed: boolean;
}

export interface DetailStats {
  totalChecks: number;
  failedChecks: number;
  uptimePct: number | null;
  avgLatencyMs: number | null;
}

export type DetailStatus = "loading" | "ready" | "notfound" | "error";