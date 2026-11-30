// [FIX] Formatter Intl di-cache di level modul (tidak dibuat ulang tiap pemanggilan)
const WIB_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23'
});

class BaseNotifier {
  constructor(tenantConfig = {}) {
    if (new.target === BaseNotifier) {
      throw new Error('BaseNotifier adalah abstract class dan tidak bisa diinstansiasi langsung.');
    }
    if (!tenantConfig || typeof tenantConfig !== 'object') {
      throw new Error('tenantConfig harus berupa object.');
    }
    this._tenantConfig = tenantConfig;
  }

  get tenantConfig() {
    return this._tenantConfig;
  }

  // Kontrak abstract: wajib di-override child class
  async send(_alert) {
    throw new Error("Method 'send(alert)' harus diimplementasikan oleh child class.");
  }

  // [FIX] Kontrak baru: child class mendeklarasikan apakah channel ini aktif untuk tenant tersebut
  isConfigured() {
    throw new Error("Method 'isConfigured()' harus diimplementasikan oleh child class.");
  }

  // [FIX] Escape karakter spesial Markdown legacy Telegram agar nama service
  // seperti 'Web_Desa' tidak membuat pesan ditolak (HTTP 400)
  escapeMarkdown(text) {
    return String(text).replace(/([_*`\[])/g, '\\$1');
  }

  formatWaktuWIB(rawTime) {
    const date = rawTime ? new Date(rawTime) : new Date();
    if (Number.isNaN(date.getTime())) return String(rawTime || '-');
    // Catatan: id-ID memisahkan jam dengan titik (10.30.45), diganti ':' agar lazim dibaca
    return `${WIB_FORMATTER.format(date).replace(/\./g, ':')} WIB`;
  }

  formatMessage(alert = {}) {
    const serviceName = this.escapeMarkdown(alert.serviceName || `Service #${alert.serviceId ?? '-'}`);
    const status = this.escapeMarkdown(alert.status || 'UNKNOWN');
    const waktu = this.formatWaktuWIB(alert.timestamp || alert.time || new Date().toISOString());
    const tenant = this.escapeMarkdown(alert.tenantName || alert.tenant || alert.tenantId || '-');

    // [FIX] Teks profesional berbahasa Indonesia (string lama tidak layak kirim ke tenant)
    const lines = [
      `🚨 *RESILIENT — ALERT MONITORING*`,
      `• *Service:* ${serviceName}`,
      `• *Status:* ${status}`,
      `• *Waktu:* ${waktu}`,
      `• *Tenant:* ${tenant}`
    ];
    if (alert.action) {
      lines.push(`• *Detail:* ${this.escapeMarkdown(alert.action)}`);
    }
    return lines.join('\n');
  }
}

module.exports = BaseNotifier;