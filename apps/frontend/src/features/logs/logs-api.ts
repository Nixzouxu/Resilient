import type { LogEntry, LogFilters, LogLevel, ServiceRef } from "./types";

export class LogsApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "LogsApiError";
    this.status = status;
  }
}

const LEVELS: readonly string[] = ["info", "warn", "error"];

function toEntry(raw: unknown): LogEntry {
  const row = (raw ?? {}) as Record<string, unknown>;
  const level = String(row.level ?? "info").toLowerCase();
  const meta = row.meta && typeof row.meta === "object" && !Array.isArray(row.meta) ? row.meta : {};
  return {
    id: String(row.id),
    serviceId: row.service_id === null || row.service_id === undefined ? null : Number(row.service_id),
    serviceName: typeof row.service_name === "string" ? row.service_name : null,
    level: (LEVELS.includes(level) ? level : "info") as LogLevel,
    source: String(row.source ?? "-"),
    message: String(row.message ?? ""),
    meta: meta as Record<string, unknown>,
    createdAt: String(row.created_at ?? ""),
  };
}

// Pembungkus panggilan API halaman Log (GET /logs dan GET /services untuk filter).
export class LogsApi {
  private readonly baseUrl: string;

  constructor(baseUrl?: string) {
    const raw = baseUrl ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
    this.baseUrl = raw.replace(/\/+$/, "");
  }

  private async getJson(path: string, token: string): Promise<{ data?: unknown } | null> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        cache: "no-store",
      });
    } catch {
      throw new LogsApiError(
        "Tidak bisa terhubung ke server backend. Periksa koneksi lalu coba lagi.",
        0
      );
    }
    const json = (await response.json().catch(() => null)) as
      | { message?: unknown; data?: unknown }
      | null;
    if (!response.ok) {
      const message =
        json && typeof json.message === "string"
          ? json.message
          : `Permintaan gagal dengan kode ${response.status}.`;
      throw new LogsApiError(message, response.status);
    }
    return json;
  }

  async listLogs(token: string, filters: LogFilters): Promise<LogEntry[]> {
    const params = new URLSearchParams({ range: filters.range, limit: String(filters.limit) });
    if (filters.level !== "all") params.set("level", filters.level);
    if (filters.serviceId !== "all") params.set("serviceId", filters.serviceId);
    if (filters.search.trim()) params.set("search", filters.search.trim());
    const json = await this.getJson(`/logs?${params.toString()}`, token);
    return Array.isArray(json?.data) ? json.data.map(toEntry) : [];
  }

  async listServices(token: string): Promise<ServiceRef[]> {
    const json = await this.getJson("/services", token);
    const rows = Array.isArray(json?.data) ? (json.data as Record<string, unknown>[]) : [];
    return rows.map((row) => ({ id: Number(row.id), name: String(row.name ?? "") }));
  }
}

export const logsApi = new LogsApi();