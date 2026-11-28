const crypto = require('crypto');
const { pgPool } = require('../config/db');
const logger = require('../services/logger');

const authenticateApiKey = async (req, res, next) => {
  const rawApiKey = req.headers['x-api-key'];
  if (!rawApiKey || !String(rawApiKey).trim()) {
    return res.status(401).json({ message: 'Header X-API-KEY wajib disertakan.' });
  }

  try {
    const normalizedKey = String(rawApiKey).trim();
    const apiKeyHash = crypto.createHash('sha256').update(normalizedKey).digest('hex');

    const result = await pgPool.query(
      'SELECT id FROM tenants WHERE api_key_hash = $1',
      [apiKeyHash]
    );

    if (result.rows.length === 0) {
      logger.warn('Percobaan akses dengan API Key tidak valid', {
        path: req.originalUrl,
        ip: req.ip
      });
      return res.status(403).json({ message: 'API Key tidak valid.' });
    }

    req.tenantId = result.rows[0].id;
    return next();
  } catch (err) {
    logger.error('Server error saat validasi API Key', {
      path: req.originalUrl,
      error: err.message
    });
    return res.status(500).json({ message: 'Server error saat validasi API Key.' });
  }
};

module.exports = authenticateApiKey;