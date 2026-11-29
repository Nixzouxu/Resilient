import type { HealthCheckPoint, Incident, IncidentSummary, ServiceRef } from "./types";

// Aturan insiden: minimal `threshold` pengecekan "down" berturut-turut.
// Insiden berakhir pada pengecekan "up" pertama sesudahnya. Kedipan 1 sampai 2
// kali tidak dihitung. Aturan ini sama dengan rencana query di backend.
export class IncidentDetector {
  private readonly threshold: number;

  constructor(threshold = 3) {
    this.threshold = threshold;
  }

  detect(service: ServiceRef, points: HealthCheckPoint[], nowMs: number): Incident[] {
    // Diurutkan dulu supaya hasil benar walau data datang acak.
    const sorted = [...points].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
    const found: Incident[] = [];
    let run: HealthCheckPoint[] = [];

    const closeRun = (endedAt: string | null) => {
      if (run.length >= this.threshold) {
        const startedAt = run[0].time;
        const startMs = Date.parse(startedAt);
        const endMs = endedAt ? Date.parse(endedAt) : nowMs;
        found.push({
          id: `${service.id}-${startMs}`,
          serviceId: service.id,
          serviceName: service.name,
          startedAt,
          endedAt,
          durationSeconds: Math.max(0, Math.floor((endMs - startMs) / 1000)),
          failedChecks: run.length,
          status: endedAt ? "resolved" : "ongoing",
        });
      }
      run = [];
    };

    for (const point of sorted) {
      if (point.status === "down") {
        run.push(point);
      } else {
        closeRun(point.time);
      }
    }
    // Rangkaian gagal yang belum diakhiri "up" berarti insiden masih berlangsung.
    closeRun(null);

    return found.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  }

  static summarize(incidents: Incident[]): IncidentSummary {
    const ongoing = incidents.filter((i) => i.status === "ongoing").length;
    return {
      total: incidents.length,
      ongoing,
      resolved: incidents.length - ongoing,
      totalDowntimeSeconds: incidents.reduce((sum, i) => sum + i.durationSeconds, 0),
    };
  }
}