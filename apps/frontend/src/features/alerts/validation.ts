// Chat ID Telegram berupa angka. Grup dan kanal diawali tanda minus (contoh -1001234567890).
// Backend hanya memeriksa "tidak kosong", jadi pemeriksaan bentuknya ada di sini.
const CHAT_ID_PATTERN = /^-?\d{5,20}$/;

export function validateChatId(raw: string): { error: string | null; value: string } {
  const value = raw.trim();
  if (!value) return { error: "Chat ID wajib diisi.", value };
  if (!CHAT_ID_PATTERN.test(value)) {
    return {
      error: "Chat ID hanya berisi angka, boleh diawali tanda minus untuk grup. Contoh: 7291736712.",
      value,
    };
  }
  return { error: null, value };
}