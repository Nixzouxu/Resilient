const BaseNotifier = require('./BaseNotifier');
const logger = require('../logger');

// [FIX] Timeout panggilan ke Telegram API agar tidak menggantung tanpa batas
const TELEGRAM_TIMEOUT_MS = 10_000;

class TelegramNotifier extends BaseNotifier {
    #botToken; // Private field (Encapsulation, NFR-6.1)
    #chatId;   // [FIX] chatId ikut dijadikan private sesuai SDD 8.1

    constructor(tenantConfig) {
        super(tenantConfig); // Inheritance
        // [FIX] Bot token dibaca dari env di sini, bukan dari parameter tenantConfig
        this.#chatId = tenantConfig.telegram_chat_id;
        this.#botToken = process.env.TELEGRAM_BOT_TOKEN;
    }

    // [FIX] Implementasi kontrak isConfigured untuk registry/channel resolution
    isConfigured() {
        return Boolean(this.#chatId && this.#botToken);
    }

    async send(alert) {
        if (!this.isConfigured()) {
            logger.warn('Telegram notifier belum dikonfigurasi untuk tenant ini', {
                tenantId: this.tenantConfig.tenantId
            });
            return { success: false, error: 'not_configured' };
        }

        const message = this.formatMessage(alert);
        const url = `https://api.telegram.org/bot${this.#botToken}/sendMessage`;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TELEGRAM_TIMEOUT_MS);

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: this.#chatId, text: message, parse_mode: 'Markdown' }),
                signal: controller.signal // [FIX] timeout
            });

            if (!response.ok) {
                const body = await response.text().catch(() => '');
                // [FIX] Log terstruktur, bukan console; pesan tidak profesional dihapus
                logger.error('Gagal mengirim alert Telegram', {
                    tenantId: this.tenantConfig.tenantId,
                    httpStatus: response.status,
                    telegramResponse: body.slice(0, 300)
                });
                return { success: false, error: `http_${response.status}` };
            }

            logger.info('Alert Telegram berhasil dikirim', {
                tenantId: this.tenantConfig.tenantId,
                serviceId: alert.serviceId
            });
            return { success: true };
        } catch (error) {
            const isTimeout = error.name === 'AbortError';
            logger.error('Gagal mengirim alert Telegram', {
                tenantId: this.tenantConfig.tenantId,
                reason: isTimeout ? 'timeout' : error.message
            });
            return { success: false, error: isTimeout ? 'timeout' : error.message };
        } finally {
            clearTimeout(timer);
        }
    }
}

module.exports = TelegramNotifier;