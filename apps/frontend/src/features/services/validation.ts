import type {
    ServiceFormErrors,
    ServiceFormValues,
    ServiceInput,
    ServiceRecord,
  } from "./types";
  
  // Batas ini mengikuti skema database baru (interval minimal 10 detik).
  export const INTERVAL_MIN = 10;
  export const INTERVAL_MAX = 3600;
  export const NAME_MAX = 100;
  
  const DOCKER_NAME = /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/;
  
  export function emptyForm(): ServiceFormValues {
    return { name: "", endpoint_url: "", check_interval: "30", container_name: "" };
  }
  
  export function formFromService(service: ServiceRecord): ServiceFormValues {
    return {
      name: service.name,
      endpoint_url: service.endpoint_url ?? "",
      check_interval: String(service.check_interval),
      container_name: service.container_name ?? "",
    };
  }
  
  function isValidHttpUrl(text: string): boolean {
    // Regex dulu agar "ftp://x" atau teks biasa langsung ditolak.
    if (!/^https?:\/\/\S+$/i.test(text)) return false;
    try {
      return new URL(text).hostname.length > 0;
    } catch {
      return false;
    }
  }
  
  // Backend belum memeriksa isian dengan ketat, jadi pemeriksaan utama ada di sini.
  export function validateForm(
    values: ServiceFormValues,
    existing: ServiceRecord[],
    editingId: number | null
  ): { errors: ServiceFormErrors; input: ServiceInput | null } {
    const errors: ServiceFormErrors = {};
  
    const name = values.name.trim();
    if (!name) {
      errors.name = "Nama layanan wajib diisi.";
    } else if (name.length > NAME_MAX) {
      errors.name = `Nama paling panjang ${NAME_MAX} karakter.`;
    } else if (
      existing.some((s) => s.id !== editingId && s.name.trim().toLowerCase() === name.toLowerCase())
    ) {
      errors.name = "Nama ini sudah dipakai layanan lain.";
    }
  
    const url = values.endpoint_url.trim();
    if (!url) {
      errors.endpoint_url = "Alamat layanan wajib diisi.";
    } else if (!isValidHttpUrl(url)) {
      errors.endpoint_url = "Isi alamat lengkap yang diawali http:// atau https://, contoh http://demo-target.";
    }
  
    const intervalText = values.check_interval.trim();
    const interval = Number(intervalText);
    if (!/^\d+$/.test(intervalText) || interval < INTERVAL_MIN || interval > INTERVAL_MAX) {
      errors.check_interval = `Isi bilangan bulat ${INTERVAL_MIN} sampai ${INTERVAL_MAX} detik.`;
    }
  
    const container = values.container_name.trim();
    if (container && (container.length > 255 || !DOCKER_NAME.test(container))) {
      errors.container_name = "Nama container hanya boleh huruf, angka, titik, garis bawah, dan strip.";
    }
  
    if (Object.keys(errors).length > 0) return { errors, input: null };
  
    return {
      errors,
      input: {
        name,
        type: "HTTP",
        endpoint_url: url,
        container_name: container || null,
        check_interval: interval,
      },
    };
  }