const TelegramNotifier = require('./notifiers/TelegramNotifier');
const logger = require('./logger');

class NotificationService {
    constructor() {
        // [FIX] Registry channel (FR-13): menambah channel baru tidak lagi mengubah kode inti
        this._channels = new Map();
        // [FIX] Cooldown US-006: maksimal 1 notif per 5 menit per service (dapat dikonfigurasi)
        this._cooldowns = new Map();
        this._cooldownMs = (Number(process.env.NOTIFICATION_COOLDOWN_MINUTES) || 5) * 60 * 1000;

        this.registerChannel('telegram', TelegramNotifier);
    }

    // [FIX] Registrasi channel: WhatsAppNotifier kelak cukup ditambah satu baris di sini
    registerChannel(name, NotifierClass) {
        this._channels.set(name, NotifierClass);
    }

    // [FIX] Key cooldown per tenant+service+jenis alert, sehingga alert UNHEALTHY dan
    // RECOVERED tidak saling menekan, tapi flapping tetap teredam
    _cooldownKey(alert) {
        return `${alert.tenantId}:${alert.serviceId ?? 'global'}:${alert.status ?? 'UNKNOWN'}`;
    }

    _isCoolingDown(alert) {
        const last = this._cooldowns.get(this._cooldownKey(alert));
        return last !== undefined && Date.now() - last < this._cooldownMs;
    }

    _markSent(alert) {
        this._cooldowns.set(this._cooldownKey(alert), Date.now());
    }

    // Polymorphism: memanggil send() tanpa peduli tipe notifier spesifik
    async dispatch(alert, tenantConfig = {}) {
        // [FIX] Resolve semua channel yang aktif untuk tenant ini lewat registry
        const activeNotifiers = [];
        for (const [name, NotifierClass] of this._channels) {
            try {
                const notifier = new NotifierClass(tenantConfig);
                if (notifier.isConfigured()) activeNotifiers.push({ name, notifier });
            } catch (err) {
                logger.warn('Gagal menginisialisasi notifier', { channel: name, error: err.message });
            }
        }

        if (activeNotifiers.length === 0) {
            logger.info('Tidak ada channel notifikasi aktif untuk tenant ini', {
                tenantId: tenantConfig.tenantId
            });
            return { sent: 0, failed: 0, skippedCooldown: false };
        }

        // [FIX] Terapkan cooldown US-006 sebelum mengirim
        if (this._isCoolingDown(alert)) {
            logger.info('Notifikasi dilewati karena cooldown', {
                tenantId: alert.tenantId,
                serviceId: alert.serviceId,
                status: alert.status
            });
            return { sent: 0, failed: 0, skippedCooldown: true };
        }

        let sent = 0;
        let failed = 0;
        for (const { name, notifier } of activeNotifiers) {
            const result = await notifier.send(alert);
            if (result && result.success) sent += 1;
            else failed += 1;
            logger.debug?.('Dispatch notifikasi', { channel: name, success: Boolean(result?.success) });
        }

        // Cooldown hanya ditandai jika ada notif yang benar-benar terkirim,
        // agar kegagalan kirim tidak "memakan" jeda cooldown
        if (sent > 0) this._markSent(alert);

        return { sent, failed, skippedCooldown: false };
    }
}

const notificationService = new NotificationService(); // Singleton

module.exports = notificationService;
// [FIX] Export class bernama agar bisa di-unit-test dengan mock
module.exports.NotificationService = NotificationService;