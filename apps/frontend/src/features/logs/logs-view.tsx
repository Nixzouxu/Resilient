"use client";

import { useState, type FormEvent } from "react";
import { RefreshCw } from "lucide-react";
import { formatTime } from "@/features/incidents/formatters";
import type { LoadStatus, LogEntry, LogFilters, LogLevel, LogRange, ServiceRef } from "./types";

interface LogsViewProps {
  entries: LogEntry[];
  services: ServiceRef[];
  filters: LogFilters;
  status: LoadStatus;
  error: string | null;
  autoRefresh: boolean;
  onFiltersChange: (patch: Partial<LogFilters>) => void;
  onAutoRefreshChange: (value: boolean) => void;
  onRetry: () => void;
}

const RANGE_LABEL: Record<LogRange, string> = {
  "1h": "1 jam terakhir",
  "24h": "24 jam terakhir",
  "7d": "7 hari terakhir",
  "30d": "30 hari terakhir",
};

// Level selalu ditulis dengan teks, tidak hanya warna.
const LEVEL_LOOK: Record<LogLevel, { label: string; className: string }> = {
  info: { label: "Info", className: "rs-lg-level rs-lg-level-info" },
  warn: { label: "Peringatan", className: "rs-lg-level rs-lg-level-warn" },
  error: { label: "Galat", className: "rs-lg-level rs-lg-level-error" },
};

// Presenter: menampilkan filter dan tabel log. Isian pencarian disimpan di sini
// karena baru dipakai setelah tombol Cari ditekan.
export function LogsView({
  entries,
  services,
  filters,
  status,
  error,
  autoRefresh,
  onFiltersChange,
  onAutoRefreshChange,
  onRetry,
}: LogsViewProps) {
  const [searchText, setSearchText] = useState(filters.search);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onFiltersChange({ search: searchText });
  };

  return (
    <section aria-labelledby="lg-heading" className="rs-svc-page">
      <div className="rs-svc-head">
        <div>
          <h2 id="lg-heading">Log terpusat</h2>
          <p>
            Catatan kejadian dari seluruh layanan di satu tempat: perubahan status, peringatan yang
            gagal terkirim, dan perubahan daftar layanan.
          </p>
        </div>
        <button type="button" className="rs-svc-btn rs-svc-btn-ghost" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Muat ulang
        </button>
      </div>

      <div className="rs-svc-card rs-lg-filters">
        <div className="rs-svc-field">
          <label htmlFor="lg-range">Rentang waktu</label>
          <select
            id="lg-range"
            className="rs-svc-input"
            value={filters.range}
            onChange={(e) => onFiltersChange({ range: e.target.value as LogRange })}
          >
            {(Object.keys(RANGE_LABEL) as LogRange[]).map((r) => (
              <option key={r} value={r}>{RANGE_LABEL[r]}</option>
            ))}
          </select>
        </div>
        <div className="rs-svc-field">
          <label htmlFor="lg-level">Level</label>
          <select
            id="lg-level"
            className="rs-svc-input"
            value={filters.level}
            onChange={(e) => onFiltersChange({ level: e.target.value as LogFilters["level"] })}
          >
            <option value="all">Semua level</option>
            <option value="info">Info</option>
            <option value="warn">Peringatan</option>
            <option value="error">Galat</option>
          </select>
        </div>
        <div className="rs-svc-field">
          <label htmlFor="lg-service">Layanan</label>
          <select
            id="lg-service"
            className="rs-svc-input"
            value={filters.serviceId}
            onChange={(e) => onFiltersChange({ serviceId: e.target.value })}
          >
            <option value="all">Semua layanan</option>
            {services.map((s) => (
              <option key={s.id} value={String(s.id)}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="rs-svc-field">
          <label htmlFor="lg-limit">Jumlah baris</label>
          <select
            id="lg-limit"
            className="rs-svc-input"
            value={filters.limit}
            onChange={(e) => onFiltersChange({ limit: Number(e.target.value) as LogFilters["limit"] })}
          >
            <option value={100}>100</option>
            <option value={250}>250</option>
            <option value={500}>500</option>
          </select>
        </div>
        <form className="rs-svc-field rs-lg-search" onSubmit={handleSearch} role="search">
          <label htmlFor="lg-search">Cari pesan</label>
          <div className="rs-lg-search-row">
            <input
              id="lg-search"
              className="rs-svc-input"
              type="text"
              autoComplete="off"
              placeholder="contoh: UNHEALTHY"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            <button type="submit" className="rs-svc-btn rs-svc-btn-ghost">Cari</button>
          </div>
        </form>
        <label className="rs-lg-auto">
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => onAutoRefreshChange(e.target.checked)}
          />
          Segarkan otomatis tiap 10 detik
        </label>
      </div>

      {status === "loading" ? (
        <div className="rs-svc-card" aria-busy="true" aria-label="Memuat log">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="rs-svc-skeleton" />
          ))}
        </div>
      ) : null}

      {status === "error" ? (
        <div role="alert" className="rs-svc-card rs-svc-empty">
          <p className="rs-svc-empty-title">Log belum bisa dimuat</p>
          <p>{error}</p>
          <button type="button" className="rs-svc-btn rs-svc-btn-ghost" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : null}

      {status === "ready" && entries.length === 0 ? (
        <div className="rs-svc-card rs-svc-empty">
          <p className="rs-svc-empty-title">Tidak ada log</p>
          <p>
            Tidak ada catatan yang cocok dengan filter ini. Log tercatat saat status layanan
            berubah dan saat layanan ditambah, diubah, atau dihapus.
          </p>
        </div>
      ) : null}

      {status === "ready" && entries.length > 0 ? (
        <>
          <p className="rs-svc-hint" aria-live="polite">
            Menampilkan {entries.length} log terbaru pada {RANGE_LABEL[filters.range].toLowerCase()}.
          </p>
          <div className="rs-svc-card rs-svc-scroll">
            <table className="rs-svc-table rs-lg-table">
              <caption className="rs-svc-sr">Daftar log</caption>
              <thead>
                <tr>
                  <th scope="col">Waktu</th>
                  <th scope="col">Level</th>
                  <th scope="col">Layanan</th>
                  <th scope="col">Sumber</th>
                  <th scope="col">Pesan</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const look = LEVEL_LOOK[entry.level];
                  const hasMeta = Object.keys(entry.meta).length > 0;
                  return (
                    <tr key={entry.id}>
                      <td className="rs-lg-time">{formatTime(entry.createdAt)}</td>
                      <td><span className={look.className}>{look.label}</span></td>
                      <td>{entry.serviceName ?? <span className="rs-svc-sub">Sistem</span>}</td>
                      <td>{entry.source}</td>
                      <td>
                        <span className="rs-lg-msg">{entry.message}</span>
                        {hasMeta ? (
                          <details className="rs-lg-meta">
                            <summary>Detail</summary>
                            <pre>{JSON.stringify(entry.meta, null, 2)}</pre>
                          </details>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </section>
  );
}