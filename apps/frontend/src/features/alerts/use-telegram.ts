"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertsApiError, alertsApi } from "./alerts-api";
import type { LoadStatus, MutationResult, TelegramConfig } from "./types";

// Hook pengelola status Telegram: memuat dan menyimpan chat ID.
export function useTelegram(token: string | null, onUnauthorized: () => void) {
  const [config, setConfig] = useState<TelegramConfig>({ connected: false, chatId: null });
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const describe = useCallback(
    (err: unknown): string => {
      if (err instanceof AlertsApiError) {
        if (err.status === 401) onUnauthorized();
        return err.message;
      }
      return "Terjadi kesalahan tak terduga. Coba lagi.";
    },
    [onUnauthorized]
  );

  // State hanya diubah di dalam callback promise, bukan langsung di badan effect.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    alertsApi.getTelegram(token).then(
      (data) => {
        if (cancelled) return;
        setConfig(data);
        setError(null);
        setStatus("ready");
      },
      (err: unknown) => {
        if (cancelled) return;
        setError(describe(err));
        setStatus("error");
      }
    );
    return () => {
      cancelled = true;
    };
  }, [token, reloadKey, describe]);

  const reload = useCallback(() => {
    setStatus("loading");
    setReloadKey((key) => key + 1);
  }, []);

  const connect = useCallback(
    async (chatId: string): Promise<MutationResult> => {
      if (!token) return { ok: false, message: "Sesi tidak ditemukan. Silakan masuk lagi." };
      try {
        setConfig(await alertsApi.connectTelegram(token, chatId));
        return { ok: true };
      } catch (err) {
        return { ok: false, message: describe(err) };
      }
    },
    [token, describe]
  );

  return { config, status, error, reload, connect };
}