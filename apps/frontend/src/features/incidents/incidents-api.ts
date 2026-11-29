import type { HealthCheckPoint, RangeOption, ServiceRef } from "./types";

export class IncidentsApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "IncidentsApiError";
    this.status = status;
  }
}

export interface ServiceHistory {
  service: ServiceRef;
  points: HealthCheckPoint[];
}

// Pembungkus panggilan API halaman Insiden. Hanya membaca data yang sudah ada.
export class IncidentsApi {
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
      throw new IncidentsApiError(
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
      throw new IncidentsApiError(message, response.status);
    }
    return json;
  }

  // Ambil semua layanan lalu riwayat tiap layanan secara paralel.
  async loadHistories(token: string, range: RangeOption): Promise<ServiceHistory[]> {
    const listJson = await this.getJson("/services", token);
    const rows = Array.isArray(listJson?.data) ? (listJson.data as Record<string, unknown>[]) : [];
    const services: ServiceRef[] = rows.map((row) => ({
      id: Number(row.id),
      name: String(row.name ?? ""),
    }));

    return Promise.all(
      services.map(async (service) => {
        const json = await this.getJson(`/services/${service.id}/health-checks?range=${range}`, token);
        const points = Array.isArray(json?.data) ? (json.data as HealthCheckPoint[]) : [];
        return { service, points };
      })
    );
  }
}

export const incidentsApi = new IncidentsApi();