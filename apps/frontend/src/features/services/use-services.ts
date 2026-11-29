"use client";

import { useCallback, useEffect, useState } from "react";
import { ServicesApiError, servicesApi } from "./services-api";
import type { MutationResult, ServiceInput, ServiceRecord } from "./types";

export type LoadStatus = "loading" | "ready" | "error";

// Daftar diperbarui diam-diam tiap 15 detik supaya status tetap segar.
const REFRESH_MS = 15_000;

const NO_SESSION: MutationResult = {
  ok: false,
  message: "Sesi tidak ditemukan. Silakan masuk lagi.",
};

// Hook pengelola data layanan: memuat, menyegarkan, dan CRUD.
export function useServices(token: string | null, onUnauthorized: () => void) {
  const [items, setItems] = useState<ServiceRecord[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState(0);

  const describe = useCallback(
    (err: unknown): string => {
      if (err instanceof ServicesApiError) {
        if (err.status === 401) onUnauthorized();
        return err.message;
      }
      return "Terjadi kesalahan tak terduga. Coba lagi.";
    },
    [onUnauthorized]
  );

  // Pemuatan senyap tidak menimpa daftar yang sudah tampil bila gagal sebentar.
  // State hanya diubah di dalam callback promise, bukan langsung di badan effect.
  const refresh = useCallback(
    (silent: boolean): void => {
      if (!token) return;
      servicesApi.list(token).then(
        (data) => {
          setItems(data);
          setLoadedAt(Date.now());
          setError(null);
          setStatus("ready");
        },
        (err: unknown) => {
          const message = describe(err);
          if (!silent) {
            setError(message);
            setStatus("error");
          }
        }
      );
    },
    [token, describe]
  );

  useEffect(() => {
    refresh(false);
  }, [refresh]);

  useEffect(() => {
    if (!token) return;
    const timer = window.setInterval(() => refresh(true), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [token, refresh]);

  const reload = useCallback(() => {
    setStatus("loading");
    refresh(false);
  }, [refresh]);

  const create = useCallback(
    async (input: ServiceInput): Promise<MutationResult> => {
      if (!token) return NO_SESSION;
      try {
        const created = await servicesApi.create(token, input);
        setItems((prev) => [created, ...prev]);
        return { ok: true };
      } catch (err) {
        return { ok: false, message: describe(err) };
      }
    },
    [token, describe]
  );

  const update = useCallback(
    async (id: number, input: ServiceInput): Promise<MutationResult> => {
      if (!token) return NO_SESSION;
      try {
        const updated = await servicesApi.update(token, id, input);
        setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
        return { ok: true };
      } catch (err) {
        return { ok: false, message: describe(err) };
      }
    },
    [token, describe]
  );

  const remove = useCallback(
    async (id: number): Promise<MutationResult> => {
      if (!token) return NO_SESSION;
      try {
        await servicesApi.remove(token, id);
        setItems((prev) => prev.filter((item) => item.id !== id));
        return { ok: true };
      } catch (err) {
        return { ok: false, message: describe(err) };
      }
    },
    [token, describe]
  );

  return { items, status, error, loadedAt, reload, create, update, remove };
}