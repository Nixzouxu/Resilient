"use client";

import "@/features/overview/dashboard-tokens.css";
import "@/features/overview/dashboard.css";
import "./services.css";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/features/auth/use-theme";
import { DashboardShell } from "@/features/overview/dashboard-shell";
import { useAuthSession } from "@/features/overview/use-auth-session";
import { DeleteConfirmDialog } from "./delete-confirm-dialog";
import { ServiceFormDialog } from "./service-form-dialog";
import { ServicesView } from "./services-view";
import { useServices } from "./use-services";
import type { ServiceInput, ServiceRecord } from "./types";

type DialogState =
  | { kind: "none" }
  | { kind: "form"; editing: ServiceRecord | null }
  | { kind: "delete"; target: ServiceRecord };

// Container: menyambungkan sesi, data, dan dialog ke tampilan.
export function ServicesContainer() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { isReady, token, user, logout } = useAuthSession();
  const [dialog, setDialog] = useState<DialogState>({ kind: "none" });
  const [notice, setNotice] = useState<string | null>(null);

  const leaveToLogin = useCallback(() => {
    logout();
    router.replace("/login");
  }, [logout, router]);

  useEffect(() => {
    if (isReady && !token) router.replace("/login");
  }, [isReady, token, router]);

  const { items, status, error, loadedAt, reload, create, update, remove } = useServices(
    token,
    leaveToLogin
  );

  const closeDialog = useCallback(() => setDialog({ kind: "none" }), []);

  const submitForm = async (input: ServiceInput) => {
    if (dialog.kind !== "form") return { ok: false as const, message: "Form sudah ditutup." };
    const editing = dialog.editing;
    const result = editing ? await update(editing.id, input) : await create(input);
    if (result.ok) {
      setNotice(
        editing
          ? `Perubahan "${input.name}" disimpan. Agent memakai pengaturan baru dalam waktu satu menit.`
          : `Layanan "${input.name}" ditambahkan. Agent mulai memantaunya dalam waktu satu menit.`
      );
    }
    return result;
  };

  const confirmDelete = async () => {
    if (dialog.kind !== "delete") return { ok: false as const, message: "Dialog sudah ditutup." };
    const target = dialog.target;
    const result = await remove(target.id);
    if (result.ok) {
      setNotice(`Layanan "${target.name}" dihapus. Agent berhenti memantaunya dalam waktu satu menit.`);
    }
    return result;
  };

  if (!isReady || !token) {
    return <div className="rs-dash min-h-screen" data-theme={theme} />;
  }

  return (
    <DashboardShell
      title="Layanan"
      theme={theme}
      onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
      user={user}
      onLogout={leaveToLogin}
    >
      <ServicesView
        items={items}
        status={status}
        error={error}
        loadedAt={loadedAt}
        notice={notice}
        onDismissNotice={() => setNotice(null)}
        onRetry={reload}
        onAdd={() => setDialog({ kind: "form", editing: null })}
        onEdit={(service) => setDialog({ kind: "form", editing: service })}
        onDelete={(service) => setDialog({ kind: "delete", target: service })}
      />

      {dialog.kind === "form" ? (
        <ServiceFormDialog
          editing={dialog.editing}
          existing={items}
          onSubmit={submitForm}
          onClose={closeDialog}
        />
      ) : null}

      {dialog.kind === "delete" ? (
        <DeleteConfirmDialog target={dialog.target} onConfirm={confirmDelete} onClose={closeDialog} />
      ) : null}
    </DashboardShell>
  );
}