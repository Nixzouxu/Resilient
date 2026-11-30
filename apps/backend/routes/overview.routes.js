const express = require('express');
const router = express.Router();
const { pgPool, timescalePool } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth.middleware');
const logger = require('../services/logger');

router.use(authenticateJWT);

// GET /overview - Ringkasan dashboard tenant
router.get('/', async (req, res) => {
    const tenantId = req.user.tenantId;

    try {
        // [FIX OPTIMASI] Jalankan 3 query independen secara paralel dengan Promise.all
        // Waktu respons = Max(T_services, T_uptime, T_incidents), bukan penjumlahan ketiganya
        const [servicesStatsRes, uptimeRes, incidentsCount] = await Promise.all([
            // 1. Statistik Service
            pgPool.query(
                `SELECT
                    COUNT(*)::int AS total_services,
                    COUNT(*) FILTER (WHERE status = 'HEALTHY')::int AS healthy_services,
                    COUNT(*) FILTER (WHERE status = 'UNHEALTHY')::int AS unhealthy_services,
                    COUNT(*) FILTER (WHERE status = 'UNKNOWN')::int AS unknown_services
                 FROM services
                 WHERE tenant_id = $1`,
                [tenantId]
            ),
            // 2. Uptime 24 Jam (Sinkron dengan agent.routes.js yang menyimpan 'up'/'down')
            timescalePool.query(
                `SELECT
                    COUNT(*)::int AS total_checks,
                    COUNT(*) FILTER (WHERE LOWER(status) = 'up')::int AS up_checks
                 FROM health_checks
                 WHERE tenant_id = $1
                   AND time >= NOW() - INTERVAL '24 hours'`,
                [tenantId]
            ),
            // 3. Insiden 7 Hari Terakhir (dengan fallback aman kalau tabel belum ada/error)
            pgPool.query(
                `SELECT COUNT(*)::int AS count
                 FROM incidents
                 WHERE tenant_id = $1
                   AND started_at >= NOW() - INTERVAL '7 days'`,
                [tenantId]
            )
                .then((res) => res.rows[0].count)
                .catch((incidentErr) => {
                    logger.warn('Tabel incidents belum tersedia atau error, menggunakan fallback 0', {
                        tenantId,
                        error: incidentErr.message
                    });
                    return 0;
                })
        ]);

        const { total_services, healthy_services, unhealthy_services, unknown_services } = servicesStatsRes.rows[0];
        const { total_checks, up_checks } = uptimeRes.rows[0];

        const uptime_24h_pct =
            total_checks > 0 ? Number(((up_checks / total_checks) * 100).toFixed(2)) : null;

        // 4. Overall Status (NFR-8: Indikator visual jelas)
        let overall_status = 'HEALTHY'; // Hijau
        if (total_services === 0) {
            overall_status = 'UNKNOWN'; // Abu-abu
        } else if (unhealthy_services > 0 && unhealthy_services < total_services) {
            overall_status = 'WARNING'; // Kuning - sebagian down
        } else if (unhealthy_services === total_services && total_services > 0) {
            overall_status = 'CRITICAL'; // Merah - semua down
        }

        res.json({
            data: {
                total_services,
                healthy_services,
                unhealthy_services,
                unknown_services,
                // [FIX COMPATIBILITY] Alias untuk frontend yang mungkin masih pakai nama lama
                down_services: unhealthy_services,
                uptime_24h_pct,
                incidents_this_week: incidentsCount,
                overall_status
            }
        });
    } catch (err) {
        logger.error('Gagal mengambil ringkasan overview', {
            tenantId,
            error: err.message
        });
        res.status(500).json({ message: 'Gagal mengambil ringkasan overview.' });
    }
});

module.exports = router;