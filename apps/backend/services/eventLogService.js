const { pgPool } = require('../config/db');
const logger = require('./logger');

// Token bot Telegram bisa ikut muncul di pesan galat dari pustaka HTTP.
// Disamarkan sebelum disimpan agar tidak bocor lewat halaman Log.
const BOT_TOKEN_PATTERN = /bot\d+:[A-Za-z0-9_-]+/g;

function redact(text) {
    return String(text).replace(BOT_TOKEN_PATTERN, 'bot<TOKEN>');
}

// Pencatat kejadian penting ke tabel service_logs (dibaca halaman Log lewat GET /logs).
class EventLogService {
    /**
     * Mencatat satu kejadian. Gagal mencatat TIDAK boleh membuat proses utama
     * (ingest, tambah layanan, dan sebagainya) ikut gagal, jadi galatnya hanya
     * ditulis ke logger dan tidak dilempar lagi.
     */
    static async record({ tenantId, serviceId = null, level = 'info', source = 'backend', message, meta = {} }) {
        try {
            await pgPool.query(
                `INSERT INTO service_logs (tenant_id, service_id, level, source, message, meta)
                 VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
                [tenantId, serviceId, level, source, redact(message), redact(JSON.stringify(meta))]
            );
        } catch (err) {
            logger.error('Gagal mencatat event log', { tenantId, error: err.message });
        }
    }
}

module.exports = EventLogService;