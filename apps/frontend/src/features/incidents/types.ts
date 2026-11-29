// Tipe data halaman Insiden.

export interface ServiceRef {
  id: number;
  name: string;
}

// Satu titik pengecekan dari GET /services/:id/health-checks.
export interface HealthCheckPoint {
  time: string;
  status: string;
  response_time_ms: number;
}

export type IncidentStatus = "ongoing" | "resolved";

export interface Incident {
  id: string;
  serviceId: number;
  serviceName: string;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  failedChecks: number;
  status: IncidentStatus;
}

export interface IncidentSummary {
  total: number;
  ongoing: number;
  resolved: number;
  totalDowntimeSeconds: number;
}

export type RangeOption = "24h" | "7d" | "30d";

export type MutationLoadStatus = "loading" | "ready" | "error";