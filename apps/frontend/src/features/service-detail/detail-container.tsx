"use client";

import "@/features/overview/dashboard-tokens.css";
import "@/features/overview/dashboard.css";
import "@/features/services/services.css";
import "@/features/incidents/incidents.css";
import "./detail.css";

import { useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useTheme } from "@/features/auth/use-theme";
import { DashboardShell } from "@/features/overview/dashboard-shell";
import { useAuthSession } from "@/features/overview/use-auth-session";
import { DetailView } from "./detail-view";
import { useServiceDetail } from "./use-service-detail";

// Container: membaca id layanan dari alamat, lalu menyambungkan sesi dan data ke tampilan.
export function ServiceDetailContainer() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const serviceId = Number(params.id);
  const { theme, setTheme } = useTheme();
  const { isReady, token, user, logout } = useAuthSession();

  const leaveToLogin = useCallback(() => {
    logout();
    router.replace("/login");
  }, [logout, router]);

  useEffect(() => {
    if (isReady && !token) router.replace("/login");
  }, [isReady, token, router]);

  const detail = useServiceDetail(token, serviceId, leaveToLogin);

  if (!isReady || !token) {
    return <div className="rs-dash min-h-screen" data-theme={theme} />;
  }

  return (
    <DashboardShell
      title="Detail layanan"
      theme={theme}
      onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
      user={user}
      onLogout={leaveToLogin}
    >
      <DetailView
        status={Number.isInteger(serviceId) && serviceId > 0 ? detail.status : "notfound"}
        error={detail.error}
        service={detail.service}
        range={detail.range}
        buckets={detail.buckets}
        stats={detail.stats}
        incidents={detail.incidents}
        loadedAt={detail.loadedAt}
        onRangeChange={detail.setRange}
        onRetry={detail.reload}
      />
    </DashboardShell>
  );
}