"use client";

import { useCallback, useEffect, useState } from "react";
import { LogsApiError, logsApi } from "./logs-api";
import { DEFAULT_FILTERS } from "./types";
import type { LoadStatus, LogEntry, LogFilters, ServiceRef } from "./types";

// Log baru diambil tiap 10 detik selama "segarkan otomatis" menyala.
const AUTO_REFRESH_MS = 10_000;

// Hook pengelola data log: memuat sesuai filter dan menyegarkan otomatis.
export function useLogs(token: string | null, onUnauthorized: () => void) {
  const [filters, setFiltersState] = useState<LogFilters>(DEFAULT_FILTERS);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [services, setServices] = useState<ServiceRef[]>([]);

  // Daftar layanan hanya dimuat sekali untuk isi pilihan filter.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    logsApi.listServices(token).then(
      (list) => {
        if (!cancelled) setServices(list);
      },
      () => {
        // Filter layanan tidak wajib, jadi galatnya tidak perlu menghentikan halaman.
      }
    );
    return () => {
      cancelled = true;
    };
  }, [token]);

  // State hanya diubah di dalam callback promise, bukan langsung di badan effect.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    logsApi.listLogs(token, filters).then(
      (list) => {
        if (cancelled) return;
        setEntries(list);
        setError(null);
        setStatus("ready");
      },
      (err: unknown) => {
        if (cancelled) return;
        if (err instanceof LogsApiError && err.status === 401) onUnauthorized();
        setError(err instanceof LogsApiError ? err.message : "Terjadi kesalahan tak terduga.");
        setStatus("error");
      }
    );
    return () => {
      cancelled = true;
    };
  }, [token, filters, reloadKey, onUnauthorized]);

  useEffect(() => {
    if (!token || !autoRefresh) return;
    const timer = window.setInterval(() => setReloadKey((key) => key + 1), AUTO_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [token, autoRefresh]);

  const setFilters = useCallback((patch: Partial<LogFilters>) => {
    setStatus("loading");
    setFiltersState((prev) => ({ ...prev, ...patch }));
  }, []);

  const reload = useCallback(() => {
    setStatus("loading");
    setReloadKey((key) => key + 1);
  }, []);

  return { filters, setFilters, autoRefresh, setAutoRefresh, reload, status, error, entries, services };
}