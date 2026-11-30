// Tipe data halaman Log.

export type LogLevel = "info" | "warn" | "error";
export type LogRange = "1h" | "24h" | "7d" | "30d";
export type LoadStatus = "loading" | "ready" | "error";

// Satu baris log seperti dikembalikan GET /logs.
export interface LogEntry {
  id: string;
  serviceId: number | null;
  serviceName: string | null;
  level: LogLevel;
  source: string;
  message: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export interface ServiceRef {
  id: number;
  name: string;
}

export interface LogFilters {
  range: LogRange;
  level: "all" | LogLevel;
  serviceId: "all" | string;
  search: string;
  limit: 100 | 250 | 500;
}

export const DEFAULT_FILTERS: LogFilters = {
  range: "24h",
  level: "all",
  serviceId: "all",
  search: "",
  limit: 100,
};