"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalDialogProps {
  title: string;
  titleId: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}

// Pembungkus dialog memakai elemen <dialog> bawaan browser, jadi fokus
// terkunci di dalam dan tombol Esc menutup tanpa kode tambahan.
export function ModalDialog({ title, titleId, busy, onClose, children }: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // Tombol Tutup ada paling atas, jadi fokus awal dipindah ke elemen
    // bertanda data-autofocus (isian pertama atau tombol Batal).
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, []);

  return (
    <dialog
      ref={ref}
      className="rs-svc-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        // Saat sedang menyimpan, Esc diabaikan agar tidak menutup di tengah proses.
        if (busy) event.preventDefault();
      }}
      onClick={(event) => {
        // Klik di area gelap luar kotak menutup dialog.
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div className="rs-svc-dialog-body">
        <div className="rs-svc-dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="rs-svc-icon-btn"
            aria-label="Tutup"
            disabled={busy}
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}