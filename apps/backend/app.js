const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { pgPool, timescalePool, setupTimescaleDB } = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const serviceRoutes = require('./routes/service.routes');
const agentRoutes = require('./routes/agent.routes');
const overviewRoutes = require('./routes/overview.routes');
const alertRoutes = require('./routes/alert.routes');
const logsRoutes = require('./routes/logs.routes');
const logger = require('./services/logger');
const setupSwagger = require('./config/swagger');

const app = express();

// [FIX] Trust proxy untuk rate limiting di balik reverse proxy (Nginx/Cloudflare Tunnel)
app.set('trust proxy', 1);

const allowedOrigins = (process.env.FRONTEND_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

// CORS di paling atas agar preflight OPTIONS diproses lebih dulu
app.use(
    cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error(`Origin ${origin} tidak diizinkan oleh CORS.`));
        },
        credentials: true
    })
);

// [FIX] Body parser setelah CORS (urutan benar)
app.use(express.json({ limit: '2mb' }));
app.use(logger.requestMiddleware());

// Setup TimescaleDB dengan proper error handling
if (!process.env.VERCEL) {
    setupTimescaleDB()
        .then(() => logger.info('TimescaleDB setup completed'))
        .catch((err) => {
            logger.error('TimescaleDB setup failed', { error: err.message });
        });
}

setupSwagger(app);

app.get('/', (req, res) => {
    res.json({ status: 'ok', service: 'Resilient Backend API' });
});

// [FIX] Health check endpoint untuk self-monitoring (NFR-11)
app.get('/health', async (req, res) => {
    let postgresStatus = 'disconnected';
    let timescaledbStatus = 'disconnected';

    try {
        await pgPool.query('SELECT 1');
        postgresStatus = 'connected';

        await timescalePool.query('SELECT 1');
        timescaledbStatus = 'connected';

        return res.json({
            status: 'healthy',
            postgres: postgresStatus,
            timescaledb: timescaledbStatus,
            timestamp: new Date().toISOString()
        });
    } catch (err) {
        logger.error('Health check gagal', {
            postgres: postgresStatus,
            timescaledb: timescaledbStatus,
            error: err.message
        });

        return res.status(503).json({
            status: 'unhealthy',
            postgres: postgresStatus,
            timescaledb: timescaledbStatus,
            timestamp: new Date().toISOString()
        });
    }
});

// Main Routes
app.use('/auth', authRoutes);
app.use('/services', serviceRoutes);
app.use('/agent', agentRoutes);
app.use('/overview', overviewRoutes);
app.use('/alerts', alertRoutes);

app.use('/logs', logsRoutes);

// [TODO] Tambahkan route berikut saat sudah implement:
// app.use('/tenants', tenantsRoutes); // US-001 (Fase 1)

// 404 handler untuk route yang tidak ditemukan
app.use((req, res) => {
    res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
});

// Error handler terpusat (4 parameter)
app.use((err, req, res, next) => {
    logger.error('Unhandled error', {
        error: err.message,
        stack: err.stack,
        path: req.originalUrl,
        method: req.method
    });

    // Handle CORS error
    if (err.message?.includes('tidak diizinkan oleh CORS')) {
        return res.status(403).json({ message: err.message });
    }

    // Cegah double-send error
    if (res.headersSent) {
        return next(err);
    }

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Format JSON pada request body tidak valid.' });
    }
    // [FIX] Validasi err.status untuk memastikan number
    const statusCode = typeof err.status === 'number' ? err.status : 500;
    return res.status(statusCode).json({ message: 'Internal server error.' });
});

const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        logger.info(`Resilient Backend berjalan di http://localhost:${PORT}`);
        logger.info(`Swagger docs tersedia di http://localhost:${PORT}/api-docs`);
    });
}

module.exports = app;