const express = require('express');
const router = express.Router();
const { pgPool } = require('../config/db');
const { authenticateJWT, requireRole } = require('../middleware/auth.middleware');
const logger = require('../services/logger');

router.use(authenticateJWT);

function isValidTelegramChatId(value) {
    if (value === undefined || value === null) return false;
    const str = String(value).trim();
    return /^-?\d{5,15}$/.test(str);
}

// GET /alerts/telegram
router.get('/telegram', async (req, res) => {
    try {
        const result = await pgPool.query(
            'SELECT id, name, telegram_chat_id FROM tenants WHERE id = $1',
            [req.user.tenantId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Tenant tidak ditemukan.' });
        }

        const tenant = result.rows[0];
        return res.json({
            connected: Boolean(tenant.telegram_chat_id),
            data: {
                id: tenant.id,
                name: tenant.name,
                telegram_chat_id: tenant.telegram_chat_id || null
            }
        });
    } catch (err) {
        logger.error('Gagal mengambil konfigurasi Telegram', {
            tenantId: req.user.tenantId,
            error: err.message
        });
        return res.status(500).json({ message: 'Gagal mengambil konfigurasi Telegram.' });
    }
});

// POST /alerts/telegram/connect
router.post('/telegram/connect', requireRole('admin'), async (req, res) => {
    const { telegram_chat_id } = req.body;

    if (!telegram_chat_id || !String(telegram_chat_id).trim()) {
        return res.status(400).json({ message: 'telegram_chat_id wajib diisi.' });
    }

    if (!isValidTelegramChatId(telegram_chat_id)) {
        return res.status(400).json({
            message: 'Format telegram_chat_id tidak valid. Harus berupa angka 5-15 digit (boleh diawali minus untuk group).'
        });
    }

    try {
        const cleanChatId = String(telegram_chat_id).trim();
        const result = await pgPool.query(
            `UPDATE tenants
             SET telegram_chat_id = $1
             WHERE id = $2
             RETURNING id, name, telegram_chat_id`,
            [cleanChatId, req.user.tenantId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Tenant tidak ditemukan.' });
        }

        logger.info('Telegram chat ID berhasil diperbarui', {
            tenantId: req.user.tenantId,
            userId: req.user.userId,
            chatId: cleanChatId
        });

        return res.json({
            message: 'Telegram chat ID berhasil dihubungkan.',
            data: {
                id: result.rows[0].id,
                name: result.rows[0].name,
                telegram_chat_id: result.rows[0].telegram_chat_id
            }
        });
    } catch (err) {
        logger.error('Gagal menghubungkan Telegram chat ID', {
            tenantId: req.user.tenantId,
            error: err.message
        });
        return res.status(500).json({ message: 'Gagal menghubungkan Telegram chat ID.' });
    }
});

// DELETE /alerts/telegram/connect
router.delete('/telegram/connect', requireRole('admin'), async (req, res) => {
    try {
        const result = await pgPool.query(
            `UPDATE tenants
             SET telegram_chat_id = NULL
             WHERE id = $1
             RETURNING id, name`,
            [req.user.tenantId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Tenant tidak ditemukan.' });
        }

        logger.info('Telegram chat ID dihapus', {
            tenantId: req.user.tenantId,
            userId: req.user.userId
        });

        return res.json({
            message: 'Telegram berhasil diputus.',
            data: result.rows[0]
        });
    } catch (err) {
        logger.error('Gagal memutus Telegram', {
            tenantId: req.user.tenantId,
            error: err.message
        });
        return res.status(500).json({ message: 'Gagal memutus Telegram.' });
    }
});

module.exports = router;