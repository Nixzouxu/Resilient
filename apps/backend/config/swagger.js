const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const PORT = process.env.PORT || 5000;

const swaggerDefinition = {
    openapi: '3.0.0',
    info: {
        title: 'Resilient Backend API',
        version: '1.0.0',
        description: 'Dokumentasi API untuk Resilient - Self-Hosted Observability Platform',
    },
    servers: [
        {
            url: `http://localhost:${PORT}`,
            description: 'Local Development Server',
        },
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
                description: 'Masukkan token JWT untuk endpoint yang dilindungi (contoh: CRUD Services, Overview, Alerts)',
            },
            ApiKeyAuth: {
                type: 'apiKey',
                in: 'header',
                name: 'X-API-KEY',
                description: 'API Key Agent untuk ingest health check',
            },
        },
        // [FIX] Tambahkan reusable response schemas
        schemas: {
            Error: {
                type: 'object',
                properties: {
                    message: { type: 'string' },
                },
            },
            Service: {
                type: 'object',
                properties: {
                    id: { type: 'integer' },
                    tenant_id: { type: 'integer' },
                    name: { type: 'string' },
                    type: { type: 'string' },
                    endpoint_url: { type: 'string' },
                    container_name: { type: 'string' },
                    check_interval: { type: 'integer' },
                    status: { type: 'string', enum: ['HEALTHY', 'UNHEALTHY', 'UNKNOWN'] },
                    consecutive_failures: { type: 'integer' },
                    last_checked_at: { type: 'string', format: 'date-time' },
                    created_at: { type: 'string', format: 'date-time' },
                },
            },
            Log: {
                type: 'object',
                properties: {
                    id: { type: 'integer' },
                    tenant_id: { type: 'integer' },
                    service_id: { type: 'integer' },
                    level: { type: 'string', enum: ['info', 'warn', 'error'] },
                    source: { type: 'string' },
                    message: { type: 'string' },
                    meta: { type: 'object' },
                    created_at: { type: 'string', format: 'date-time' },
                },
            },
        },
    },
    paths: {
        // ---- AUTH ROUTES ----
        '/auth/register': {
            post: {
                summary: 'Register Tenant & Admin',
                tags: ['Auth'],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['tenant_name', 'email', 'password'],
                                properties: {
                                    tenant_name: { type: 'string', example: 'Gampong Laksana' },
                                    name: { type: 'string', example: 'Admin Gampong' },
                                    email: { type: 'string', example: 'admin@gampong.id' },
                                    password: { type: 'string', example: 'password123' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: {
                        description: 'Registrasi berhasil',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        message: { type: 'string' },
                                        tenant_id: { type: 'integer' },
                                        user_id: { type: 'integer' },
                                    },
                                },
                            },
                        },
                    },
                    409: { description: 'Email sudah terdaftar' },
                },
            },
        },
        '/auth/login': {
            post: {
                summary: 'Login Admin',
                tags: ['Auth'],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'password'],
                                properties: {
                                    email: { type: 'string', example: 'admin@gampong.id' },
                                    password: { type: 'string', example: 'password123' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: {
                        description: 'Login berhasil, mengembalikan JWT token',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        token: { type: 'string' },
                                        user: {
                                            type: 'object',
                                            properties: {
                                                id: { type: 'integer' },
                                                email: { type: 'string' },
                                                role: { type: 'string' },
                                                tenantId: { type: 'integer' },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                    400: { description: 'Email atau password salah' },
                    429: { description: 'Terlalu banyak percobaan login (rate limit)' },
                },
            },
        },

        // ---- HEALTH CHECK ROUTE ----
        '/health': {
            get: {
                summary: 'Health check endpoint untuk monitoring platform',
                tags: ['System'],
                responses: {
                    200: {
                        description: 'Platform healthy',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        status: { type: 'string', example: 'healthy' },
                                        postgres: { type: 'string', example: 'connected' },
                                        timescaledb: { type: 'string', example: 'connected' },
                                        timestamp: { type: 'string', format: 'date-time' },
                                    },
                                },
                            },
                        },
                    },
                    503: {
                        description: 'Platform unhealthy',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        status: { type: 'string', example: 'unhealthy' },
                                        error: { type: 'string' },
                                        timestamp: { type: 'string', format: 'date-time' },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        },

        // ---- OVERVIEW ROUTES ----
        '/overview': {
            get: {
                summary: 'Ambil ringkasan metrik tenant untuk halaman Overview',
                tags: ['Overview'],
                security: [{ bearerAuth: [] }],
                responses: {
                    200: {
                        description: 'Ringkasan total_services, down_services, uptime_24h_pct, incidents_this_week, dan overall_status',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        total_services: { type: 'integer' },
                                        healthy_services: { type: 'integer' },
                                        unhealthy_services: { type: 'integer' },
                                        unknown_services: { type: 'integer' },
                                        uptime_24h_pct: { type: 'number', format: 'float' },
                                        incidents_this_week: { type: 'integer' },
                                        overall_status: { type: 'string', enum: ['HEALTHY', 'WARNING', 'CRITICAL'] },
                                    },
                                },
                            },
                        },
                    },
                    401: { description: 'Token JWT tidak valid atau tidak disertakan' },
                },
            },
        },

        // ---- SERVICES ROUTES ----
        '/services': {
            get: {
                summary: 'Ambil daftar service tenant',
                tags: ['Services'],
                security: [{ bearerAuth: [] }],
                responses: {
                    200: {
                        description: 'Sukses mengambil data',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        data: {
                                            type: 'array',
                                            items: { $ref: '#/components/schemas/Service' },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
            post: {
                summary: 'Tambah service baru',
                tags: ['Services'],
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['name', 'type'],
                                properties: {
                                    name: { type: 'string', example: 'Web Desa' },
                                    type: { type: 'string', enum: ['HTTP', 'DOCKER'], example: 'HTTP' },
                                    endpoint_url: { type: 'string', example: 'http://gampong.id' },
                                    container_name: { type: 'string', example: 'gampong_web' },
                                    check_interval: { type: 'integer', example: 30, minimum: 10 },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: {
                        description: 'Service berhasil ditambah',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/Service' },
                            },
                        },
                    },
                    400: { description: 'Payload tidak valid' },
                },
            },
        },
        '/services/{id}': {
            patch: {
                summary: 'Ubah data service milik tenant',
                tags: ['Services'],
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        in: 'path',
                        name: 'id',
                        required: true,
                        schema: { type: 'integer', example: 1 },
                        description: 'ID service yang ingin diubah',
                    },
                ],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    name: { type: 'string', example: 'Web Desa Update' },
                                    type: { type: 'string', enum: ['HTTP', 'DOCKER'], example: 'HTTP' },
                                    endpoint_url: { type: 'string', example: 'http://localhost:5000/health' },
                                    container_name: { type: 'string', example: 'gampong_web_v2' },
                                    check_interval: { type: 'integer', example: 60, minimum: 10 },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: {
                        description: 'Service berhasil diperbarui',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/Service' },
                            },
                        },
                    },
                    400: { description: 'ID atau payload tidak valid' },
                    404: { description: 'Service tidak ditemukan atau akses dilarang' },
                },
            },
            delete: {
                summary: 'Hapus service milik tenant',
                tags: ['Services'],
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        in: 'path',
                        name: 'id',
                        required: true,
                        schema: { type: 'integer', example: 1 },
                        description: 'ID service yang ingin dihapus',
                    },
                ],
                responses: {
                    200: {
                        description: 'Service berhasil dihapus',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        message: { type: 'string' },
                                    },
                                },
                            },
                        },
                    },
                    400: { description: 'ID service tidak valid' },
                    404: { description: 'Service tidak ditemukan atau akses dilarang' },
                },
            },
        },
        '/services/{id}/health-checks': {
            get: {
                summary: 'Ambil riwayat time-series health checks untuk service',
                tags: ['Services'],
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        in: 'path',
                        name: 'id',
                        required: true,
                        schema: { type: 'integer', example: 1 },
                        description: 'ID service',
                    },
                    {
                        in: 'query',
                        name: 'range',
                        required: false,
                        schema: {
                            type: 'string',
                            enum: ['1h', '24h', '7d', '30d'],
                            default: '24h',
                        },
                        description: 'Rentang waktu riwayat (1h, 24h, 7d, atau 30d)',
                    },
                ],
                responses: {
                    200: {
                        description: 'Riwayat health check berhasil diambil',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        data: {
                                            type: 'array',
                                            items: {
                                                type: 'object',
                                                properties: {
                                                    time: { type: 'string', format: 'date-time' },
                                                    status: { type: 'string' },
                                                    response_time_ms: { type: 'integer' },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                    400: { description: 'ID service atau parameter range tidak valid' },
                    404: { description: 'Service tidak ditemukan atau akses dilarang' },
                },
            },
        },

        // ---- LOGS ROUTES ----
        '/logs/ingest': {
            post: {
                summary: 'Ingest log dari Agent (single atau batch)',
                tags: ['Logs'],
                security: [{ ApiKeyAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                oneOf: [
                                    {
                                        type: 'object',
                                        required: ['message'],
                                        properties: {
                                            serviceId: { type: 'integer', example: 1 },
                                            level: { type: 'string', enum: ['info', 'warn', 'error'], example: 'error' },
                                            source: { type: 'string', example: 'agent' },
                                            message: { type: 'string', example: 'Database connection failed' },
                                            meta: { type: 'object', example: { host: 'db.local' } },
                                        },
                                    },
                                    {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            required: ['message'],
                                            properties: {
                                                serviceId: { type: 'integer' },
                                                level: { type: 'string', enum: ['info', 'warn', 'error'] },
                                                source: { type: 'string' },
                                                message: { type: 'string' },
                                                meta: { type: 'object' },
                                            },
                                        },
                                    },
                                ],
                            },
                        },
                    },
                },
                responses: {
                    201: {
                        description: 'Log berhasil disimpan',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        message: { type: 'string' },
                                        inserted: { type: 'integer' },
                                        errors: { type: 'integer' },
                                    },
                                },
                            },
                        },
                    },
                    400: { description: 'Payload tidak valid' },
                    401: { description: 'API Key tidak valid' },
                    429: { description: 'Rate limit tercapai' },
                },
            },
        },
        '/logs': {
            get: {
                summary: 'Query log dengan filter',
                tags: ['Logs'],
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        in: 'query',
                        name: 'serviceId',
                        schema: { type: 'integer' },
                        description: 'Filter by service ID',
                    },
                    {
                        in: 'query',
                        name: 'level',
                        schema: { type: 'string', enum: ['info', 'warn', 'error'] },
                        description: 'Filter by log level',
                    },
                    {
                        in: 'query',
                        name: 'range',
                        schema: { type: 'string', enum: ['1h', '24h', '7d', '30d'], default: '24h' },
                        description: 'Rentang waktu',
                    },
                    {
                        in: 'query',
                        name: 'limit',
                        schema: { type: 'integer', default: 100, minimum: 1, maximum: 500 },
                        description: 'Jumlah log yang diambil (max 500)',
                    },
                    {
                        in: 'query',
                        name: 'search',
                        schema: { type: 'string' },
                        description: 'Keyword pencarian di message',
                    },
                ],
                responses: {
                    200: {
                        description: 'Log berhasil diambil',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        range: { type: 'string' },
                                        count: { type: 'integer' },
                                        data: {
                                            type: 'array',
                                            items: { $ref: '#/components/schemas/Log' },
                                        },
                                    },
                                },
                            },
                        },
                    },
                    400: { description: 'Parameter tidak valid' },
                    401: { description: 'Token JWT tidak valid' },
                },
            },
        },

        // ---- ALERTS ROUTES ----
        '/alerts/telegram': {
            get: {
                summary: 'Cek status koneksi Telegram chat ID milik tenant',
                tags: ['Alerts'],
                security: [{ bearerAuth: [] }],
                responses: {
                    200: {
                        description: 'Status koneksi Telegram berhasil diambil',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        connected: { type: 'boolean' },
                                        telegram_chat_id: { type: 'string', nullable: true },
                                    },
                                },
                            },
                        },
                    },
                    401: { description: 'Token JWT tidak valid atau tidak disertakan' },
                    404: { description: 'Tenant tidak ditemukan' },
                },
            },
        },
        '/alerts/telegram/connect': {
            post: {
                summary: 'Hubungkan atau perbarui Telegram chat ID tenant',
                tags: ['Alerts'],
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['telegram_chat_id'],
                                properties: {
                                    telegram_chat_id: { type: 'string', example: '987654321' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: {
                        description: 'Telegram chat ID berhasil dihubungkan',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        message: { type: 'string' },
                                    },
                                },
                            },
                        },
                    },
                    400: { description: 'telegram_chat_id wajib diisi' },
                    401: { description: 'Token JWT tidak valid atau tidak disertakan' },
                    404: { description: 'Tenant tidak ditemukan' },
                },
            },
        },

        // ---- AGENT & INGEST ROUTES ----
        '/agent/services': {
            get: {
                summary: 'Ambil daftar service untuk Agent',
                tags: ['Agent'],
                security: [{ ApiKeyAuth: [] }],
                responses: {
                    200: {
                        description: 'Daftar service milik tenant dari API Key',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        data: {
                                            type: 'array',
                                            items: { $ref: '#/components/schemas/Service' },
                                        },
                                    },
                                },
                            },
                        },
                    },
                    401: { description: 'Header X-API-KEY wajib disertakan atau tidak valid' },
                },
            },
        },
        '/agent/health-checks/ingest': {
            post: {
                summary: 'Ingest data health check dari Agent',
                tags: ['Agent'],
                security: [{ ApiKeyAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['serviceId', 'status', 'responseTimeMs'],
                                properties: {
                                    serviceId: { type: 'integer', example: 1 },
                                    // [FIX] Status harus lowercase sesuai implementasi
                                    status: { type: 'string', enum: ['up', 'down'], example: 'down' },
                                    responseTimeMs: { type: 'integer', example: 150, minimum: 0 },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: {
                        description: 'Ingest berhasil',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        message: { type: 'string' },
                                        current_status: { type: 'string' },
                                        consecutive_failures: { type: 'integer' },
                                        last_checked_at: { type: 'string', format: 'date-time' },
                                    },
                                },
                            },
                        },
                    },
                    400: { description: 'Payload tidak lengkap atau status tidak valid' },
                    401: { description: 'Header X-API-KEY wajib disertakan atau tidak valid' },
                    403: { description: 'Service tidak valid atau bukan milik tenant ini' },
                    429: { description: 'Rate limit tercapai' },
                },
            },
        },
    },
};

const swaggerOptions = {
    swaggerDefinition,
    apis: [],
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);

const setupSwagger = (app) => {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));
    console.log(`📄 Swagger API Docs tersedia di http://localhost:${PORT}/api-docs`);
};

module.exports = setupSwagger;