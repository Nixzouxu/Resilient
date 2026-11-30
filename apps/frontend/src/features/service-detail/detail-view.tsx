import Link from "next/link";
import { ArrowLeft, Check, RefreshCw, X } from "lucide-react";
import { formatDuration, formatTime, RANGE_LABEL } from "@/features/incidents/formatters";
import type { Incident, RangeOption } from "@/features/incidents/types";
import { formatCheckedAt, formatInterval, isStale } from "@/features/services/formatters";
import { ServiceStatusBadge } from "@/features/services/service-status-badge";
import { DetailChart } from "./detail-chart";
import type { ChartBucket, DetailStats, DetailStatus, ServiceInfo } from "./types";

interface DetailViewProps {
  status: DetailStatus;
  error: string | null;
  service: ServiceInfo | null;
  range: RangeOption;
  buckets: ChartBucket[];
  stats: DetailStats;
  incidents: Incident[];
  loadedAt: number;
  onRangeChange: (range: RangeOption) => void;
  onRetry: () => void;
}

const RANGES: RangeOption[] = ["24h", "7d", "30d"];

// Presenter murni: hanya menampilkan data dan memanggil callback.
export function DetailView({
  status,
  error,
  service,
  range,
  buckets,
  stats,
  incidents,
  loadedAt,
  onRangeChange,
  onRetry,
}: DetailViewProps) {
  return (
    <section aria-labelledby="dt-heading" className="rs-svc-page">
      <Link href="/dashboard/layanan" className="rs-dt-back">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Semua layanan
      </Link>

      {status === "loading" ? (
        <div className="rs-svc-card" aria-busy="true" aria-label="Memuat detail layanan">
          {[0, 1, 2].map((n) => (
            <div key={n} className="rs-svc-skeleton" />
          ))}
        </div>
      ) : null}

      {status === "error" ? (
        <div role="alert" className="rs-svc-card rs-svc-empty">
          <p className="rs-svc-empty-title">Detail layanan belum bisa dimuat</p>
          <p>{error}</p>
          <button type="button" className="rs-svc-btn rs-svc-btn-ghost" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : null}

      {status === "notfound" ? (
        <div className="rs-svc-card rs-svc-empty">
          <p className="rs-svc-empty-title">Layanan tidak ditemukan</p>
          <p>Layanan ini mungkin sudah dihapus, atau bukan milik institusi Anda.</p>
          <Link href="/dashboard/layanan" className="rs-svc-btn rs-svc-btn-ghost">
            Kembali ke daftar layanan
          </Link>
        </div>
      ) : null}

      {status === "ready" && service ? (
        <>
          <div className="rs-svc-head">
            <div>
              <h2 id="dt-heading">{service.name}</h2>
              <p>
                {service.endpoint_url ?? "-"}. Dicek tiap {formatInterval(service.check_interval)}, terakhir
                dicek {formatCheckedAt(service.last_checked_at)}.
              </p>
              <div className="rs-dt-status">
                <ServiceStatusBadge
                  status={service.status}
                  stale={isStale(service, loadedAt)}
                />
              </div>
            </div>
            <div className="rs-svc-field">
              <label htmlFor="dt-range">Rentang waktu</label>
              <select
                id="dt-range"
                className="rs-svc-input"
                value={range}
                onChange={(e) => onRangeChange(e.target.value as RangeOption)}
              >
                {RANGES.map((r) => (
                  <option key={r} value={r}>{RANGE_LABEL[r]}</option>
                ))}
              </select>
            </div>
          </div>

          <dl className="rs-inc-stats">
            <div className="rs-svc-card rs-inc-stat">
              <dt>Ketersediaan</dt>
              <dd>{stats.uptimePct === null ? "-" : `${String(stats.uptimePct).replace(".", ",")}%`}</dd>
            </div>
            <div className="rs-svc-card rs-inc-stat">
              <dt>Rata-rata respons</dt>
              <dd>{stats.avgLatencyMs === null ? "-" : `${stats.avgLatencyMs} ms`}</dd>
            </div>
            <div className="rs-svc-card rs-inc-stat">
              <dt>Pengecekan gagal</dt>
              <dd>{stats.failedChecks} <span className="rs-dt-of">dari {stats.totalChecks}</span></dd>
            </div>
            <div className="rs-svc-card rs-inc-stat">
              <dt>Insiden</dt>
              <dd>{incidents.length}</dd>
            </div>
          </dl>

          <div className="rs-svc-card rs-dt-panel">
            <h3>Waktu respons</h3>
            {buckets.length === 0 ? (
              <p className="rs-svc-hint">Belum ada data pengecekan pada rentang ini.</p>
            ) : (
              <>
                <DetailChart data={buckets} range={range} />
                <p className="rs-svc-hint">
                  Garis biru adalah waktu respons rata-rata. Titik merah di dasar grafik menandai
                  pengecekan yang gagal.
                </p>
              </>
            )}
          </div>

          <div className="rs-svc-card rs-dt-panel">
            <h3>Insiden layanan ini</h3>
            {incidents.length === 0 ? (
              <p className="rs-svc-hint">Tidak ada insiden pada {RANGE_LABEL[range].toLowerCase()}.</p>
            ) : (
              <div className="rs-svc-scroll">
                <table className="rs-svc-table">
                  <caption className="rs-svc-sr">Insiden layanan ini</caption>
                  <thead>
                    <tr>
                      <th scope="col">Mulai</th>
                      <th scope="col">Selesai</th>
                      <th scope="col">Durasi</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {incidents.map((incident) => (
                      <tr key={incident.id}>
                        <td>{formatTime(incident.startedAt)}</td>
                        <td>{formatTime(incident.endedAt)}</td>
                        <td>{formatDuration(incident.durationSeconds)}</td>
                        <td>
                          {incident.status === "ongoing" ? (
                            <span className="rs-svc-badge rs-svc-badge-bad">
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Berlangsung
                            </span>
                          ) : (
                            <span className="rs-svc-badge rs-svc-badge-ok">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Selesai
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </section>
  );
}