"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { IncidentDetector } from "@/features/incidents/incident-detector";
import type { RangeOption } from "@/features/incidents/types";
import { DetailApiError, serviceDetailApi } from "./detail-api";
import { HealthSeries } from "./health-series";
import type { DetailStatus, HealthPoint, ServiceInfo } from "./types";

const detector = new IncidentDetector(3);

// Hook pengelola data satu layanan: memuat riwayat lalu menghitung grafik, statistik, dan insiden.
export function useServiceDetail(
  token: string | null,
  serviceId: number,
  onUnauthorized: () => void
) {
  const [range, setRangeState] = useState<RangeOption>("24h");
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState<DetailStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [service, setService] = useState<ServiceInfo | null>(null);
  const [points, setPoints] = useState<HealthPoint[]>([]);
  const [loadedAt, setLoadedAt] = useState(0);

  useEffect(() => {
    if (!token || !Number.isInteger(serviceId) || serviceId <= 0) return;
    let cancelled = false;

    serviceDetailApi.load(token, serviceId, range).then(
      (payload) => {
        if (cancelled) return;
        setService(payload.service);
        setPoints(payload.points);
        setLoadedAt(Date.now());
        setError(null);
        setStatus(payload.service ? "ready" : "notfound");
      },
      (err: unknown) => {
        if (cancelled) return;
        if (err instanceof DetailApiError && err.status === 401) onUnauthorized();
        setError(err instanceof DetailApiError ? err.message : "Terjadi kesalahan tak terduga.");
        setStatus("error");
      }
    );
    return () => {
      cancelled = true;
    };
  }, [token, serviceId, range, reloadKey, onUnauthorized]);

  const setRange = useCallback((next: RangeOption) => {
    setStatus("loading");
    setRangeState(next);
  }, []);

  const reload = useCallback(() => {
    setStatus("loading");
    setReloadKey((key) => key + 1);
  }, []);

  const derived = useMemo(() => {
    if (!service) return { buckets: [], stats: HealthSeries.computeStats([]), incidents: [] };
    return {
      buckets: HealthSeries.buildBuckets(points),
      stats: HealthSeries.computeStats(points),
      incidents: detector.detect({ id: service.id, name: service.name }, points, loadedAt),
    };
  }, [service, points, loadedAt]);

  return { range, setRange, reload, status, error, service, loadedAt, ...derived };
}