import type { ChartBucket, DetailStats, HealthPoint } from "./types";

// Pengolah data riwayat pengecekan: meratakan titik untuk grafik dan menghitung statistik.
export class HealthSeries {
  // Rentang 24 jam bisa berisi ribuan titik. Grafik cukup memakai ratusan titik,
  // jadi titik dikelompokkan berurutan. Satu kelompok disebut gagal bila ada
  // pengecekan gagal di dalamnya, supaya kegagalan singkat tidak hilang dari grafik.
  static buildBuckets(points: HealthPoint[], maxBuckets = 240): ChartBucket[] {
    if (points.length === 0) return [];
    const sorted = [...points].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
    const size = Math.max(1, Math.ceil(sorted.length / maxBuckets));
    const buckets: ChartBucket[] = [];

    for (let i = 0; i < sorted.length; i += size) {
      const group = sorted.slice(i, i + size);
      const ups = group.filter((p) => p.status !== "down");
      const middle = group[Math.floor(group.length / 2)];
      buckets.push({
        t: Date.parse(middle.time),
        latency: ups.length
          ? Math.round(ups.reduce((sum, p) => sum + Number(p.response_time_ms), 0) / ups.length)
          : null,
        failed: group.some((p) => p.status === "down"),
      });
    }
    return buckets;
  }

  static computeStats(points: HealthPoint[]): DetailStats {
    const total = points.length;
    const failed = points.filter((p) => p.status === "down").length;
    const ups = points.filter((p) => p.status !== "down");
    return {
      totalChecks: total,
      failedChecks: failed,
      uptimePct: total ? Math.round(((total - failed) / total) * 1000) / 10 : null,
      avgLatencyMs: ups.length
        ? Math.round(ups.reduce((sum, p) => sum + Number(p.response_time_ms), 0) / ups.length)
        : null,
    };
  }
}