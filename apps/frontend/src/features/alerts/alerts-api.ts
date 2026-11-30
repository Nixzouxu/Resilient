import type { TelegramConfig } from "./types";

export class AlertsApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AlertsApiError";
    this.status = status;
  }
}

function toConfig(json: { data?: unknown; connected?: unknown } | null): TelegramConfig {
  const data = (json?.data ?? {}) as Record<string, unknown>;
  const chatId =
    typeof data.telegram_chat_id === "string" && data.telegram_chat_id.trim()
      ? data.telegram_chat_id.trim()
      : null;
  return { connected: chatId !== null, chatId };
}

// Pembungkus panggilan API /alerts. Backend baru menyediakan baca status dan simpan chat ID.
export class AlertsApi {
  private readonly baseUrl: string;

  constructor(baseUrl?: string) {
    const raw = baseUrl ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
    this.baseUrl = raw.replace(/\/+$/, "");
  }

  private async request(
    method: "GET" | "POST",
    path: string,
    token: string,
    body?: unknown
  ): Promise<{ data?: unknown; connected?: unknown } | null> {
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
      throw new AlertsApiError(
        "Tidak bisa terhubung ke server backend. Periksa koneksi lalu coba lagi.",
        0
      );
    }

    const json = (await response.json().catch(() => null)) as
      | { message?: unknown; data?: unknown; connected?: unknown }
      | null;

    if (!response.ok) {
      const message =
        json && typeof json.message === "string"
          ? json.message
          : `Permintaan gagal dengan kode ${response.status}.`;
      throw new AlertsApiError(message, response.status);
    }
    return json;
  }

  async getTelegram(token: string): Promise<TelegramConfig> {
    return toConfig(await this.request("GET", "/alerts/telegram", token));
  }

  async connectTelegram(token: string, chatId: string): Promise<TelegramConfig> {
    return toConfig(
      await this.request("POST", "/alerts/telegram/connect", token, { telegram_chat_id: chatId })
    );
  }
}

export const alertsApi = new AlertsApi();