"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { IncidentDetector } from "./incident-detector";
import { IncidentsApiError, incidentsApi } from "./incidents-api";
import type { Incident, MutationLoadStatus, RangeOption, ServiceRef } from "./types";

const detector = new IncidentDetector(3);

// Hook pengelola data insiden: memuat riwayat lalu menghitung insiden di klien.
export function useIncidents(token: string | null, onUnauthorized: () => void) {
  const [range, setRangeState] = useState<RangeOption>("24h");
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState<MutationLoadStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [services, setServices] = useState<ServiceRef[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loadedAt, setLoadedAt] = useState(0);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    incidentsApi.loadHistories(token, range).then(
      (histories) => {
        if (cancelled) return;
        const nowMs = Date.now();
        setServices(histories.map((h) => h.service));
        setIncidents(histories.flatMap((h) => detector.detect(h.service, h.points, nowMs)));
        setLoadedAt(nowMs);
        setError(null);
        setStatus("ready");
      },
      (err: unknown) => {
        if (cancelled) return;
        if (err instanceof IncidentsApiError && err.status === 401) onUnauthorized();
        setError(err instanceof IncidentsApiError ? err.message : "Terjadi kesalahan tak terduga.");
        setStatus("error");
      }
    );

    // Bila rentang diganti sebelum permintaan selesai, hasil lama diabaikan.
    return () => {
      cancelled = true;
    };
  }, [token, range, reloadKey, onUnauthorized]);

  const setRange = useCallback((next: RangeOption) => {
    setStatus("loading");
    setRangeState(next);
  }, []);

  const reload = useCallback(() => {
    setStatus("loading");
    setReloadKey((key) => key + 1);
  }, []);

  const sorted = useMemo(
    () => [...incidents].sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt)),
    [incidents]
  );

  return { range, setRange, reload, status, error, services, incidents: sorted, loadedAt };
}