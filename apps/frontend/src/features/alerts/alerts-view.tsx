"use client";

import { useState, type FormEvent } from "react";
import { Check, Minus, RefreshCw, X } from "lucide-react";
import { validateChatId } from "./validation";
import type { LoadStatus, MutationResult, TelegramConfig } from "./types";

interface AlertsViewProps {
  config: TelegramConfig;
  status: LoadStatus;
  error: string | null;
  notice: string | null;
  onDismissNotice: () => void;
  onRetry: () => void;
  onSave: (chatId: string) => Promise<MutationResult>;
}

// Nama bot ditulis di sini karena backend belum menyediakannya lewat API.
const BOT_NAME = "@resilient_monitoring_bot";

// Presenter: menampilkan status dan form. Isian form disimpan di sini karena
// hanya dipakai di layar ini.
export function AlertsView({
  config,
  status,
  error,
  notice,
  onDismissNotice,
  onRetry,
  onSave,
}: AlertsViewProps) {
  const [chatId, setChatId] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const checked = validateChatId(chatId);
    setFieldError(checked.error);
    if (checked.error) return;

    setSaving(true);
    const result = await onSave(checked.value);
    setSaving(false);
    if (result.ok) {
      setChatId("");
    } else {
      setFieldError(result.message);
    }
  };

  return (
    <section aria-labelledby="alert-heading" className="rs-svc-page">
      <div className="rs-svc-head">
        <div>
          <h2 id="alert-heading">Peringatan Telegram</h2>
          <p>
            Resilient mengirim pesan ke Telegram saat layanan bermasalah dan saat sudah pulih,
            jadi pengurus tidak perlu memantau layar terus-menerus.
          </p>
        </div>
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
        <div className="rs-svc-card" aria-busy="true" aria-label="Memuat status Telegram">
          {[0, 1].map((n) => (
            <div key={n} className="rs-svc-skeleton" />
          ))}
        </div>
      ) : null}

      {status === "error" ? (
        <div role="alert" className="rs-svc-card rs-svc-empty">
          <p className="rs-svc-empty-title">Status Telegram belum bisa dimuat</p>
          <p>{error}</p>
          <button type="button" className="rs-svc-btn rs-svc-btn-ghost" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : null}

      {status === "ready" ? (
        <>
          <div className="rs-svc-card rs-al-card">
            <h3>Status koneksi</h3>
            {config.connected ? (
              <p className="rs-al-row">
                <span className="rs-svc-badge rs-svc-badge-ok">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Terhubung
                </span>
                <span>Chat ID: <strong>{config.chatId}</strong></span>
              </p>
            ) : (
              <p className="rs-al-row">
                <span className="rs-svc-badge rs-svc-badge-unk">
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  Belum terhubung
                </span>
                <span>Pesan peringatan belum dikirim ke mana pun.</span>
              </p>
            )}
          </div>

          <div className="rs-svc-card rs-al-card">
            <h3>{config.connected ? "Ubah chat ID" : "Hubungkan Telegram"}</h3>
            <form noValidate onSubmit={handleSubmit} className="rs-svc-form">
              <div className="rs-svc-field">
                <label htmlFor="al-chat">Chat ID Telegram</label>
                <input
                  id="al-chat"
                  className="rs-svc-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="7291736712"
                  value={chatId}
                  onChange={(e) => {
                    setChatId(e.target.value);
                    setFieldError(null);
                  }}
                  aria-invalid={fieldError ? true : undefined}
                  aria-describedby={fieldError ? "al-chat-err" : "al-chat-hint"}
                />
                {fieldError ? (
                  <p id="al-chat-err" role="alert" className="rs-svc-error">{fieldError}</p>
                ) : (
                  <p id="al-chat-hint" className="rs-svc-hint">
                    Pesan hanya sampai bila chat ini sudah menekan Start pada bot {BOT_NAME}.
                  </p>
                )}
              </div>
              <div className="rs-svc-actions">
                <button type="submit" className="rs-svc-btn rs-svc-btn-primary" disabled={saving}>
                  {saving ? "Menyimpan..." : "Simpan chat ID"}
                </button>
              </div>
            </form>
          </div>

          <div className="rs-svc-card rs-al-card">
            <h3>Cara mendapat chat ID</h3>
            <ol className="rs-al-steps">
              <li>Buka Telegram, cari {BOT_NAME}, lalu tekan Start.</li>
              <li>Cari bot @userinfobot dan kirim pesan apa saja.</li>
              <li>Salin angka pada baris Id, tempel di kolom di atas.</li>
            </ol>
            <p className="rs-svc-hint">
              Untuk grup, tambahkan bot ke grup lalu pakai chat ID grup (diawali tanda minus).
            </p>
          </div>

          <div className="rs-svc-card rs-al-card">
            <h3>Kapan pesan dikirim</h3>
            <p className="rs-al-text">
              Satu pesan dikirim saat layanan gagal dicek 3 kali berturut-turut, dan satu pesan lagi
              saat layanan kembali sehat. Selama gangguan berlanjut tidak ada pesan tambahan.
              Pesan uji dan pemutusan koneksi belum tersedia di server.
            </p>
          </div>
        </>
      ) : null}
    </section>
  );
}