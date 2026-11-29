import { Check, Minus, X } from "lucide-react";
import type { ServiceStatus } from "./types";

interface ServiceStatusBadgeProps {
  status: ServiceStatus;
  stale: boolean;
}

// Status selalu memakai ikon dan teks, tidak hanya warna.
const LOOK = {
  HEALTHY: { label: "Sehat", className: "rs-svc-badge rs-svc-badge-ok", Icon: Check },
  UNHEALTHY: { label: "Bermasalah", className: "rs-svc-badge rs-svc-badge-bad", Icon: X },
  UNKNOWN: { label: "Belum ada data", className: "rs-svc-badge rs-svc-badge-unk", Icon: Minus },
} as const;

export function ServiceStatusBadge({ status, stale }: ServiceStatusBadgeProps) {
  const { label, className, Icon } = LOOK[status];
  return (
    <div className="rs-svc-status">
      <span className={className}>
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </span>
      {stale ? <span className="rs-svc-stale">Data lama, agent mungkin berhenti</span> : null}
    </div>
  );
}