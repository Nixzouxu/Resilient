"use client";

import { useState } from "react";
import { ModalDialog } from "./modal-dialog";
import type { MutationResult, ServiceRecord } from "./types";

interface DeleteConfirmDialogProps {
  target: ServiceRecord;
  onConfirm: () => Promise<MutationResult>;
  onClose: () => void;
}

// Konfirmasi hapus. Tombol Batal ditaruh pertama agar itu yang terfokus lebih dulu.
export function DeleteConfirmDialog({ target, onConfirm, onClose }: DeleteConfirmDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    setServerError(null);
    const outcome = await onConfirm();
    if (outcome.ok) {
      onClose();
      return;
    }
    setServerError(outcome.message);
    setSubmitting(false);
  };

  return (
    <ModalDialog title="Hapus layanan?" titleId="svc-delete-title" busy={submitting} onClose={onClose}>
      <p className="rs-svc-dialog-text">
        Layanan <strong>{target.name}</strong> akan berhenti dipantau dan dihapus dari daftar.
        Tindakan ini tidak bisa dibatalkan.
      </p>
      {serverError ? (
        <p role="alert" className="rs-svc-error rs-svc-server-error">{serverError}</p>
      ) : null}
      <div className="rs-svc-actions">
        <button type="button" data-autofocus className="rs-svc-btn rs-svc-btn-ghost" disabled={submitting} onClick={onClose}>
          Batal
        </button>
        <button type="button" className="rs-svc-btn rs-svc-btn-danger" disabled={submitting} onClick={handleConfirm}>
          {submitting ? "Menghapus..." : "Hapus layanan"}
        </button>
      </div>
    </ModalDialog>
  );
}