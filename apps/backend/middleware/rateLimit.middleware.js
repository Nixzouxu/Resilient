const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    // Hanya percobaan gagal (>= 400) yang dihitung ke kuota; login sukses tidak menambah counter
    skipSuccessfulRequests: true,
    message: { message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' }
});

const ingestLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
        const apiKey = req.header('x-api-key');
        return apiKey ? `apikey:${apiKey.trim()}` : `ip:${req.ip}`;
    },
    message: { message: 'Terlalu banyak request ingest. Rate limit tercapai.' }
});

module.exports = { loginLimiter, ingestLimiter };