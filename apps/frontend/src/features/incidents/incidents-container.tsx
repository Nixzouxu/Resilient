"use client";

import "@/features/overview/dashboard-tokens.css";
import "@/features/overview/dashboard.css";
import "@/features/services/services.css";
import "./incidents.css";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/features/auth/use-theme";
import { DashboardShell } from "@/features/overview/dashboard-shell";
import { useAuthSession } from "@/features/overview/use-auth-session";
import { IncidentDetector } from "./incident-detector";
import { IncidentsView } from "./incidents-view";
import { useIncidents } from "./use-incidents";

// Container: menyambungkan sesi, data, dan filter ke tampilan.
export function IncidentsContainer() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { isReady, token, user, logout } = useAuthSession();
  const [serviceFilter, setServiceFilter] = useState("all");

  const leaveToLogin = useCallback(() => {
    logout();
    router.replace("/login");
  }, [logout, router]);

  useEffect(() => {
    if (isReady && !token) router.replace("/login");
  }, [isReady, token, router]);

  const { range, setRange, reload, status, error, services, incidents } = useIncidents(
    token,
    leaveToLogin
  );

  // Filter layanan dikerjakan di klien, jadi ringkasan ikut menyesuaikan.
  const visible = useMemo(
    () =>
      serviceFilter === "all"
        ? incidents
        : incidents.filter((i) => String(i.serviceId) === serviceFilter),
    [incidents, serviceFilter]
  );
  const summary = useMemo(() => IncidentDetector.summarize(visible), [visible]);

  if (!isReady || !token) {
    return <div className="rs-dash min-h-screen" data-theme={theme} />;
  }

  return (
    <DashboardShell
      title="Insiden"
      theme={theme}
      onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
      user={user}
      onLogout={leaveToLogin}
    >
      <IncidentsView
        items={visible}
        summary={summary}
        services={services}
        status={status}
        error={error}
        range={range}
        serviceFilter={serviceFilter}
        onRangeChange={setRange}
        onServiceFilterChange={setServiceFilter}
        onRetry={reload}
      />
    </DashboardShell>
  );
}