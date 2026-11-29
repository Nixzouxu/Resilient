"use client";

import { useState, type FormEvent } from "react";
import { ModalDialog } from "./modal-dialog";
import { emptyForm, formFromService, validateForm, INTERVAL_MAX, INTERVAL_MIN } from "./validation";
import type {
  MutationResult,
  ServiceFormErrors,
  ServiceFormValues,
  ServiceInput,
  ServiceRecord,
} from "./types";

interface ServiceFormDialogProps {
  editing: ServiceRecord | null;
  existing: ServiceRecord[];
  onSubmit: (input: ServiceInput) => Promise<MutationResult>;
  onClose: () => void;
}

// Form tambah dan ubah layanan. Komponen ini dibuat ulang tiap dibuka,
// jadi isian awal cukup dihitung sekali lewat useState.
export function ServiceFormDialog({ editing, existing, onSubmit, onClose }: ServiceFormDialogProps) {
  const [values, setValues] = useState<ServiceFormValues>(() =>
    editing ? formFromService(editing) : emptyForm()
  );
  const [errors, setErrors] = useState<ServiceFormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const setField = (key: keyof ServiceFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = validateForm(values, existing, editing?.id ?? null);
    setErrors(result.errors);
    setServerError(null);
    if (!result.input) return;

    setSubmitting(true);
    const outcome = await onSubmit(result.input);
    if (outcome.ok) {
      onClose();
      return;
    }
    setServerError(outcome.message);
    setSubmitting(false);
  };

  return (
    <ModalDialog
      title={editing ? "Ubah layanan" : "Tambah layanan"}
      titleId="svc-form-title"
      busy={submitting}
      onClose={onClose}
    >
      <form noValidate onSubmit={handleSubmit} className="rs-svc-form">
        <div className="rs-svc-field">
          <label htmlFor="svc-name">Nama layanan</label>
          <input
            id="svc-name"
            data-autofocus
            className="rs-svc-input"
            type="text"
            autoComplete="off"
            value={values.name}
            onChange={(e) => setField("name", e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "svc-name-err" : undefined}
          />
          {errors.name ? <p id="svc-name-err" className="rs-svc-error">{errors.name}</p> : null}
        </div>

        <div className="rs-svc-field">
          <label htmlFor="svc-url">Alamat yang dipantau</label>
          <input
            id="svc-url"
            className="rs-svc-input"
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://contoh.go.id"
            value={values.endpoint_url}
            onChange={(e) => setField("endpoint_url", e.target.value)}
            aria-invalid={errors.endpoint_url ? true : undefined}
            aria-describedby={errors.endpoint_url ? "svc-url-err" : "svc-url-hint"}
          />
          {errors.endpoint_url ? (
            <p id="svc-url-err" className="rs-svc-error">{errors.endpoint_url}</p>
          ) : (
            <p id="svc-url-hint" className="rs-svc-hint">
              Jenis pemantauan: HTTP. Agent membuka alamat ini dan menilai layanan sehat bila menjawab.
            </p>
          )}
        </div>

        <div className="rs-svc-field">
          <label htmlFor="svc-interval">Cek tiap (detik)</label>
          <input
            id="svc-interval"
            className="rs-svc-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={values.check_interval}
            onChange={(e) => setField("check_interval", e.target.value)}
            aria-invalid={errors.check_interval ? true : undefined}
            aria-describedby={errors.check_interval ? "svc-interval-err" : "svc-interval-hint"}
          />
          {errors.check_interval ? (
            <p id="svc-interval-err" className="rs-svc-error">{errors.check_interval}</p>
          ) : (
            <p id="svc-interval-hint" className="rs-svc-hint">
              Antara {INTERVAL_MIN} dan {INTERVAL_MAX} detik.
            </p>
          )}
        </div>

        <div className="rs-svc-field">
          <label htmlFor="svc-container">Nama container (opsional)</label>
          <input
            id="svc-container"
            className="rs-svc-input"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={values.container_name}
            onChange={(e) => setField("container_name", e.target.value)}
            aria-invalid={errors.container_name ? true : undefined}
            aria-describedby={errors.container_name ? "svc-container-err" : "svc-container-hint"}
          />
          {errors.container_name ? (
            <p id="svc-container-err" className="rs-svc-error">{errors.container_name}</p>
          ) : (
            <p id="svc-container-hint" className="rs-svc-hint">
              Boleh dikosongkan. Disiapkan untuk pemulihan otomatis, belum aktif sekarang.
            </p>
          )}
        </div>

        {serverError ? (
          <p role="alert" className="rs-svc-error rs-svc-server-error">{serverError}</p>
        ) : null}

        <div className="rs-svc-actions">
          <button type="button" className="rs-svc-btn rs-svc-btn-ghost" disabled={submitting} onClick={onClose}>
            Batal
          </button>
          <button type="submit" className="rs-svc-btn rs-svc-btn-primary" disabled={submitting}>
            {submitting ? "Menyimpan..." : editing ? "Simpan perubahan" : "Tambah layanan"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}