import { Check, RefreshCw, X } from "lucide-react";
import { formatDuration, formatTime, RANGE_LABEL } from "./formatters";
import type {
  Incident,
  IncidentSummary,
  MutationLoadStatus,
  RangeOption,
  ServiceRef,
} from "./types";

interface IncidentsViewProps {
  items: Incident[];
  summary: IncidentSummary;
  services: ServiceRef[];
  status: MutationLoadStatus;
  error: string | null;
  range: RangeOption;
  serviceFilter: string;
  onRangeChange: (range: RangeOption) => void;
  onServiceFilterChange: (value: string) => void;
  onRetry: () => void;
}

const RANGES: RangeOption[] = ["24h", "7d", "30d"];

// Presenter murni: hanya menampilkan data dan memanggil callback.
export function IncidentsView({
  items,
  summary,
  services,
  status,
  error,
  range,
  serviceFilter,
  onRangeChange,
  onServiceFilterChange,
  onRetry,
}: IncidentsViewProps) {
  return (
    <section aria-labelledby="inc-heading" className="rs-svc-page">
      <div className="rs-svc-head">
        <div>
          <h2 id="inc-heading">Riwayat insiden</h2>
          <p>
            Satu insiden berarti layanan gagal dicek minimal 3 kali berturut-turut. Kedipan singkat
            tidak dihitung. Angka dihitung di browser dari riwayat pengecekan.
          </p>
        </div>
        <div className="rs-inc-filters">
          <div className="rs-svc-field">
            <label htmlFor="inc-range">Rentang waktu</label>
            <select
              id="inc-range"
              className="rs-svc-input"
              value={range}
              onChange={(e) => onRangeChange(e.target.value as RangeOption)}
            >
              {RANGES.map((r) => (
                <option key={r} value={r}>{RANGE_LABEL[r]}</option>
              ))}
            </select>
          </div>
          <div className="rs-svc-field">
            <label htmlFor="inc-service">Layanan</label>
            <select
              id="inc-service"
              className="rs-svc-input"
              value={serviceFilter}
              onChange={(e) => onServiceFilterChange(e.target.value)}
            >
              <option value="all">Semua layanan</option>
              {services.map((s) => (
                <option key={s.id} value={String(s.id)}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {status === "ready" ? (
        <dl className="rs-inc-stats">
          <div className="rs-svc-card rs-inc-stat">
            <dt>Total insiden</dt>
            <dd>{summary.total}</dd>
          </div>
          <div className="rs-svc-card rs-inc-stat">
            <dt>Berlangsung</dt>
            <dd>{summary.ongoing}</dd>
          </div>
          <div className="rs-svc-card rs-inc-stat">
            <dt>Selesai</dt>
            <dd>{summary.resolved}</dd>
          </div>
          <div className="rs-svc-card rs-inc-stat">
            <dt>Total waktu gangguan</dt>
            <dd>{formatDuration(summary.totalDowntimeSeconds)}</dd>
          </div>
        </dl>
      ) : null}

      {status === "loading" ? (
        <div className="rs-svc-card" aria-busy="true" aria-label="Memuat riwayat insiden">
          {[0, 1, 2].map((n) => (
            <div key={n} className="rs-svc-skeleton" />
          ))}
        </div>
      ) : null}

      {status === "error" ? (
        <div role="alert" className="rs-svc-card rs-svc-empty">
          <p className="rs-svc-empty-title">Riwayat belum bisa dimuat</p>
          <p>{error}</p>
          <button type="button" className="rs-svc-btn rs-svc-btn-ghost" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : null}

      {status === "ready" && items.length === 0 ? (
        <div className="rs-svc-card rs-svc-empty">
          <p className="rs-svc-empty-title">Tidak ada insiden</p>
          <p>Tidak ada gangguan tercatat pada {RANGE_LABEL[range].toLowerCase()}.</p>
        </div>
      ) : null}

      {status === "ready" && items.length > 0 ? (
        <div className="rs-svc-card rs-svc-scroll">
          <table className="rs-svc-table">
            <caption className="rs-svc-sr">Daftar insiden</caption>
            <thead>
              <tr>
                <th scope="col">Layanan</th>
                <th scope="col">Mulai</th>
                <th scope="col">Selesai</th>
                <th scope="col">Durasi</th>
                <th scope="col">Cek gagal</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((incident) => (
                <tr key={incident.id}>
                  <td><span className="rs-svc-name">{incident.serviceName}</span></td>
                  <td>{formatTime(incident.startedAt)}</td>
                  <td>{formatTime(incident.endedAt)}</td>
                  <td>{formatDuration(incident.durationSeconds)}</td>
                  <td>{incident.failedChecks}</td>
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
      ) : null}
    </section>
  );
}