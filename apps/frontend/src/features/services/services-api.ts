import type { ServiceInput, ServiceRecord, ServiceStatus } from "./types";

// Error khusus agar hook tahu apakah sesi habis (401) atau server bermasalah.
export class ServicesApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ServicesApiError";
    this.status = status;
  }
}

const KNOWN_STATUS: readonly string[] = ["HEALTHY", "UNHEALTHY", "UNKNOWN"];

// Status dari backend bisa saja huruf kecil atau nilai asing, jadi disamakan dulu.
function normalizeStatus(value: unknown): ServiceStatus {
  const text = String(value ?? "").toUpperCase();
  return KNOWN_STATUS.includes(text) ? (text as ServiceStatus) : "UNKNOWN";
}

function toRecord(raw: unknown): ServiceRecord {
  const row = (raw ?? {}) as Record<string, unknown>;
  return {
    id: Number(row.id),
    name: String(row.name ?? ""),
    type: String(row.type ?? "HTTP"),
    endpoint_url: typeof row.endpoint_url === "string" ? row.endpoint_url : null,
    container_name: typeof row.container_name === "string" ? row.container_name : null,
    check_interval: Number(row.check_interval ?? 30),
    status: normalizeStatus(row.status),
    consecutive_failures: Number(row.consecutive_failures ?? 0),
    last_checked_at: typeof row.last_checked_at === "string" ? row.last_checked_at : null,
  };
}

// Class pembungkus seluruh panggilan API halaman Layanan (CRUD /services).
export class ServicesApi {
  private readonly baseUrl: string;

  constructor(baseUrl?: string) {
    const raw = baseUrl ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
    this.baseUrl = raw.replace(/\/+$/, "");
  }

  private async request(
    method: "GET" | "POST" | "PATCH" | "DELETE",
    path: string,
    token: string,
    body?: unknown
  ): Promise<unknown> {
    let response: Response;

    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        cache: "no-store",
      });
    } catch {
      throw new ServicesApiError(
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
      throw new ServicesApiError(message, response.status);
    }

    return json;
  }

  async list(token: string): Promise<ServiceRecord[]> {
    const json = (await this.request("GET", "/services", token)) as { data?: unknown } | null;
    return Array.isArray(json?.data) ? json.data.map(toRecord) : [];
  }

  async create(token: string, input: ServiceInput): Promise<ServiceRecord> {
    const json = (await this.request("POST", "/services", token, input)) as { data?: unknown } | null;
    return toRecord(json?.data);
  }

  async update(token: string, id: number, input: ServiceInput): Promise<ServiceRecord> {
    const json = (await this.request("PATCH", `/services/${id}`, token, input)) as
      | { data?: unknown }
      | null;
    return toRecord(json?.data);
  }

  async remove(token: string, id: number): Promise<void> {
    await this.request("DELETE", `/services/${id}`, token);
  }
}

export const servicesApi = new ServicesApi();