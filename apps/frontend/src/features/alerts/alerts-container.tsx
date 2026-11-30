"use client";

import "@/features/overview/dashboard-tokens.css";
import "@/features/overview/dashboard.css";
import "@/features/services/services.css";
import "./alerts.css";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/features/auth/use-theme";
import { DashboardShell } from "@/features/overview/dashboard-shell";
import { useAuthSession } from "@/features/overview/use-auth-session";
import { AlertsView } from "./alerts-view";
import { useTelegram } from "./use-telegram";

// Container: menyambungkan sesi dan data Telegram ke tampilan.
export function AlertsContainer() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { isReady, token, user, logout } = useAuthSession();
  const [notice, setNotice] = useState<string | null>(null);

  const leaveToLogin = useCallback(() => {
    logout();
    router.replace("/login");
  }, [logout, router]);

  useEffect(() => {
    if (isReady && !token) router.replace("/login");
  }, [isReady, token, router]);

  const { config, status, error, reload, connect } = useTelegram(token, leaveToLogin);

  const save = async (chatId: string) => {
    const result = await connect(chatId);
    if (result.ok) setNotice("Chat ID disimpan. Peringatan berikutnya dikirim ke chat ini.");
    return result;
  };

  if (!isReady || !token) {
    return <div className="rs-dash min-h-screen" data-theme={theme} />;
  }

  return (
    <DashboardShell
      title="Peringatan"
      theme={theme}
      onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
      user={user}
      onLogout={leaveToLogin}
    >
      <AlertsView
        config={config}
        status={status}
        error={error}
        notice={notice}
        onDismissNotice={() => setNotice(null)}
        onRetry={reload}
        onSave={save}
      />
    </DashboardShell>
  );
}