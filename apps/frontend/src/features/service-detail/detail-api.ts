import type { RangeOption } from "@/features/incidents/types";
import type { HealthPoint, ServiceInfo } from "./types";

export class DetailApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "DetailApiError";
    this.status = status;
  }
}

export interface DetailPayload {
  service: ServiceInfo | null;
  points: HealthPoint[];
}

// Pembungkus panggilan API halaman detail. Backend belum punya GET /services/:id,
// jadi layanan dicari dari daftar milik tenant.
export class ServiceDetailApi {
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
      throw new DetailApiError(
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
      throw new DetailApiError(message, response.status);
    }
    return json;
  }

  async load(token: string, serviceId: number, range: RangeOption): Promise<DetailPayload> {
    const listJson = await this.getJson("/services", token);
    const rows = Array.isArray(listJson?.data) ? (listJson.data as Record<string, unknown>[]) : [];
    const row = rows.find((r) => Number(r.id) === serviceId);
    if (!row) return { service: null, points: [] };

    const status = String(row.status ?? "").toUpperCase();
    const service: ServiceInfo = {
      id: serviceId,
      name: String(row.name ?? ""),
      type: String(row.type ?? "HTTP"),
      endpoint_url: typeof row.endpoint_url === "string" ? row.endpoint_url : null,
      container_name: typeof row.container_name === "string" ? row.container_name : null,
      check_interval: Number(row.check_interval ?? 30),
      status: status === "HEALTHY" || status === "UNHEALTHY" ? status : "UNKNOWN",
      last_checked_at: typeof row.last_checked_at === "string" ? row.last_checked_at : null,
    };

    const historyJson = await this.getJson(`/services/${serviceId}/health-checks?range=${range}`, token);
    const points = Array.isArray(historyJson?.data) ? (historyJson.data as HealthPoint[]) : [];
    return { service, points };
  }
}

export const serviceDetailApi = new ServiceDetailApi();