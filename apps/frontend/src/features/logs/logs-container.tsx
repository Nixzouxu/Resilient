"use client";

import "@/features/overview/dashboard-tokens.css";
import "@/features/overview/dashboard.css";
import "@/features/services/services.css";
import "./logs.css";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/features/auth/use-theme";
import { DashboardShell } from "@/features/overview/dashboard-shell";
import { useAuthSession } from "@/features/overview/use-auth-session";
import { LogsView } from "./logs-view";
import { useLogs } from "./use-logs";

// Container: menyambungkan sesi, filter, dan data log ke tampilan.
export function LogsContainer() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { isReady, token, user, logout } = useAuthSession();

  const leaveToLogin = useCallback(() => {
    logout();
    router.replace("/login");
  }, [logout, router]);

  useEffect(() => {
    if (isReady && !token) router.replace("/login");
  }, [isReady, token, router]);

  const { filters, setFilters, autoRefresh, setAutoRefresh, reload, status, error, entries, services } =
    useLogs(token, leaveToLogin);

  if (!isReady || !token) {
    return <div className="rs-dash min-h-screen" data-theme={theme} />;
  }

  return (
    <DashboardShell
      title="Log"
      theme={theme}
      onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
      user={user}
      onLogout={leaveToLogin}
    >
      <LogsView
        entries={entries}
        services={services}
        filters={filters}
        status={status}
        error={error}
        autoRefresh={autoRefresh}
        onFiltersChange={setFilters}
        onAutoRefreshChange={setAutoRefresh}
        onRetry={reload}
      />
    </DashboardShell>
  );
}