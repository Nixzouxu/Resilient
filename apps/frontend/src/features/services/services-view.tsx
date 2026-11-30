import Link from "next/link";
import { Pencil, Plus, RefreshCw, Server, Trash2, X } from "lucide-react";
import { formatCheckedAt, formatInterval, isStale } from "./formatters";
import { ServiceStatusBadge } from "./service-status-badge";
import type { LoadStatus } from "./use-services";
import type { ServiceRecord } from "./types";

interface ServicesViewProps {
  items: ServiceRecord[];
  status: LoadStatus;
  error: string | null;
  loadedAt: number;
  notice: string | null;
  onDismissNotice: () => void;
  onRetry: () => void;
  onAdd: () => void;
  onEdit: (service: ServiceRecord) => void;
  onDelete: (service: ServiceRecord) => void;
}

// Presenter murni: hanya menampilkan data dan memanggil callback.
export function ServicesView({
  items,
  status,
  error,
  loadedAt,
  notice,
  onDismissNotice,
  onRetry,
  onAdd,
  onEdit,
  onDelete,
}: ServicesViewProps) {
  return (
    <section aria-labelledby="svc-heading" className="rs-svc-page">
      <div className="rs-svc-head">
        <div>
          <h2 id="svc-heading">Layanan yang dipantau</h2>
          <p>
            Daftarkan situs atau aplikasi milik institusi. Agent memuat ulang daftar ini tiap satu
            menit, jadi perubahan baru dipantau dalam waktu itu.
          </p>
        </div>
        <button type="button" className="rs-svc-btn rs-svc-btn-primary" onClick={onAdd}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah layanan
        </button>
      </div>

      {notice ? (
        <div role="status" className="rs-svc-notice">
          <span>{notice}</span>
          <button type="button" className="rs-svc-icon-btn" aria-label="Tutup pemberitahuan" onClick={onDismissNotice}>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {status === "loading" ? (
        <div className="rs-svc-card" aria-busy="true" aria-label="Memuat daftar layanan">
          {[0, 1, 2].map((n) => (
            <div key={n} className="rs-svc-skeleton" />
          ))}
        </div>
      ) : null}

      {status === "error" ? (
        <div role="alert" className="rs-svc-card rs-svc-empty">
          <p className="rs-svc-empty-title">Daftar layanan belum bisa dimuat</p>
          <p>{error}</p>
          <button type="button" className="rs-svc-btn rs-svc-btn-ghost" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : null}

      {status === "ready" && items.length === 0 ? (
        <div className="rs-svc-card rs-svc-empty">
          <Server className="h-6 w-6" aria-hidden="true" />
          <p className="rs-svc-empty-title">Belum ada layanan</p>
          <p>Tambahkan layanan pertama, misalnya situs puskesmas. Agent mulai memantaunya dalam satu menit.</p>
          <button type="button" className="rs-svc-btn rs-svc-btn-primary" onClick={onAdd}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah layanan
          </button>
        </div>
      ) : null}

      {status === "ready" && items.length > 0 ? (
        <div className="rs-svc-card rs-svc-scroll">
          <table className="rs-svc-table">
            <caption className="rs-svc-sr">Daftar layanan yang dipantau</caption>
            <thead>
              <tr>
                <th scope="col">Layanan</th>
                <th scope="col">Alamat</th>
                <th scope="col">Interval</th>
                <th scope="col">Status</th>
                <th scope="col">Terakhir dicek</th>
                <th scope="col"><span className="rs-svc-sr">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((service) => (
                <tr key={service.id}>
                  <td>
                    <Link href={`/dashboard/layanan/${service.id}`} className="rs-svc-name rs-svc-link">{service.name}</Link>
                    <span className="rs-svc-sub">{service.type}</span>
                  </td>
                  <td>
                    <span className="rs-svc-url" title={service.endpoint_url ?? undefined}>
                      {service.endpoint_url ?? "-"}
                    </span>
                    {service.container_name ? (
                      <span className="rs-svc-sub">Container: {service.container_name}</span>
                    ) : null}
                  </td>
                  <td>{formatInterval(service.check_interval)}</td>
                  <td>
                    <ServiceStatusBadge status={service.status} stale={isStale(service, loadedAt)} />
                  </td>
                  <td>{formatCheckedAt(service.last_checked_at)}</td>
                  <td>
                    <div className="rs-svc-row-actions">
                      <button
                        type="button"
                        className="rs-svc-icon-btn"
                        aria-label={`Ubah ${service.name}`}
                        onClick={() => onEdit(service)}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="rs-svc-icon-btn rs-svc-icon-btn-danger"
                        aria-label={`Hapus ${service.name}`}
                        onClick={() => onDelete(service)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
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