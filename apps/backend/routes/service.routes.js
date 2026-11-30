const express = require('express');
const router = express.Router();
const { authenticateJWT, requireRole } = require('../middleware/auth.middleware');
const { pgPool, timescalePool } = require('../config/db');
const logger = require('../services/logger');

router.use(authenticateJWT);

const RANGE_INTERVAL_MAP = {
  '24h': '24 hours',
  '7d': '7 days',
  '30d': '30 days'
};

const ALLOWED_SERVICE_TYPES = ['HTTP', 'DOCKER'];
const MIN_CHECK_INTERVAL = 10;

function isValidUrl(str) {
  try {
    const url = new URL(str);
    return ['http:', 'https:'].includes(url.protocol);
  } catch {
    return false;
  }
}

// GET /services/:id/health-checks?range=24h
router.get('/:id/health-checks', async (req, res) => {
  const serviceId = Number(req.params.id);
  if (!Number.isInteger(serviceId) || serviceId <= 0) {
    return res.status(400).json({ message: 'ID service tidak valid.' });
  }

  const rangeParam = String(req.query.range || '24h').toLowerCase();
  const interval = RANGE_INTERVAL_MAP[rangeParam];
  if (!interval) {
    return res.status(400).json({
      message: 'Parameter range tidak valid. Gunakan salah satu dari: 24h, 7d, 30d.'
    });
  }

  try {
    const serviceRes = await pgPool.query(
      'SELECT id, name FROM services WHERE id = $1 AND tenant_id = $2',
      [serviceId, req.user.tenantId]
    );
    if (serviceRes.rows.length === 0) {
      return res.status(404).json({ message: 'Service tidak ditemukan atau akses dilarang.' });
    }

    const checksRes = await timescalePool.query(
      `SELECT time, status, response_time_ms
             FROM health_checks
             WHERE service_id = $1
               AND tenant_id = $2
               AND time >= NOW() - ($3::interval)
             ORDER BY time ASC`,
      [serviceId, req.user.tenantId, interval]
    );

    res.json({
      service_id: serviceId,
      range: rangeParam,
      data: checksRes.rows
    });
  } catch (err) {
    logger.error('Gagal mengambil riwayat health checks', {
      tenantId: req.user.tenantId,
      serviceId,
      error: err.message
    });
    res.status(500).json({ message: 'Gagal mengambil riwayat health checks.' });
  }
});

// GET /services
router.get('/', async (req, res) => {
  try {
    const services = await pgPool.query(
      'SELECT * FROM services WHERE tenant_id = $1 ORDER BY id DESC',
      [req.user.tenantId]
    );
    res.json({ data: services.rows });
  } catch (err) {
    logger.error('Gagal mengambil data service', {
      tenantId: req.user.tenantId,
      error: err.message
    });
    res.status(500).json({ message: 'Gagal mengambil data service.' });
  }
});

// POST /services
router.post('/', requireRole('admin'), async (req, res) => {
  const { name, type, endpoint_url, container_name, check_interval } = req.body;

  if (!name || !String(name).trim()) {
    return res.status(400).json({ message: 'Field name wajib diisi.' });
  }
  if (!type) {
    return res.status(400).json({ message: 'Field type wajib diisi.' });
  }

  const normalizedType = String(type).toUpperCase();
  if (!ALLOWED_SERVICE_TYPES.includes(normalizedType)) {
    return res.status(400).json({
      message: `Type harus salah satu dari: ${ALLOWED_SERVICE_TYPES.join(', ')}`
    });
  }

  if (normalizedType === 'HTTP') {
    if (!endpoint_url) {
      return res.status(400).json({ message: 'endpoint_url wajib diisi untuk service HTTP.' });
    }
    if (!isValidUrl(endpoint_url)) {
      return res.status(400).json({ message: 'endpoint_url harus berupa URL http/https yang valid.' });
    }
  } else if (normalizedType === 'DOCKER') {
    if (!container_name || !String(container_name).trim()) {
      return res.status(400).json({ message: 'container_name wajib diisi untuk service DOCKER.' });
    }
  }

  // [FIX 2] Validasi ketat check_interval: tolak 0, negatif, atau string aneh alih-alih fallback diam-diam
  let intervalVal = 30; // Default hanya jika tidak dikirim sama sekali
  if (check_interval !== undefined) {
    intervalVal = Number(check_interval);
    if (!Number.isInteger(intervalVal) || intervalVal < MIN_CHECK_INTERVAL) {
      return res.status(400).json({
        message: `check_interval harus berupa integer minimal ${MIN_CHECK_INTERVAL} detik.`
      });
    }
  }

  try {
    const newService = await pgPool.query(
      `INSERT INTO services (tenant_id, name, type, endpoint_url, container_name, check_interval)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        req.user.tenantId,
        String(name).trim(),
        normalizedType,
        normalizedType === 'HTTP' ? endpoint_url : null,
        normalizedType === 'DOCKER' ? String(container_name).trim() : null,
        intervalVal
      ]
    );

    logger.info('Service baru ditambahkan', {
      tenantId: req.user.tenantId,
      userId: req.user.userId,
      serviceId: newService.rows[0].id,
      type: normalizedType
    });

    res.status(201).json({
      message: 'Service berhasil ditambahkan.',
      data: newService.rows[0]
    });
  } catch (err) {
    logger.error('Gagal menambahkan service', {
      tenantId: req.user.tenantId,
      error: err.message
    });
    res.status(500).json({ message: 'Gagal menambahkan service.' });
  }
});

// PATCH /services/:id
router.patch('/:id', requireRole('admin'), async (req, res) => {
  const serviceId = Number(req.params.id);
  if (!Number.isInteger(serviceId) || serviceId <= 0) {
    return res.status(400).json({ message: 'ID service tidak valid.' });
  }

  const allowedFields = ['name', 'type', 'endpoint_url', 'container_name', 'check_interval'];
  const updates = [];
  const values = [];
  let paramIndex = 1;

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field) && req.body[field] !== undefined) {
      let value = req.body[field];

      if (field === 'type') {
        const normalizedType = String(value).toUpperCase();
        if (!ALLOWED_SERVICE_TYPES.includes(normalizedType)) {
          return res.status(400).json({
            message: `Type harus salah satu dari: ${ALLOWED_SERVICE_TYPES.join(', ')}`
          });
        }
        value = normalizedType;
      } else if (field === 'endpoint_url' && value) {
        if (!isValidUrl(value)) {
          return res.status(400).json({ message: 'endpoint_url tidak valid.' });
        }
      } else if (field === 'check_interval') {
        // [FIX 2] Validasi ketat tanpa fallback diam-diam
        const intervalVal = Number(value);
        if (!Number.isInteger(intervalVal) || intervalVal < MIN_CHECK_INTERVAL) {
          return res.status(400).json({
            message: `check_interval harus berupa integer minimal ${MIN_CHECK_INTERVAL} detik.`
          });
        }
        value = intervalVal;
      } else if (field === 'name') {
        // [FIX 3] Trim nama dan tolak jika kosong setelah di-trim
        const trimmedName = String(value).trim();
        if (!trimmedName) {
          return res.status(400).json({ message: 'name tidak boleh kosong.' });
        }
        value = trimmedName;
      } else if (field === 'container_name' && value) {
        value = String(value).trim();
      }

      updates.push(`${field} = $${paramIndex}`);
      values.push(value);
      paramIndex += 1;
    }
  }

  if (updates.length === 0) {
    return res.status(400).json({ message: 'Tidak ada field valid yang dikirim untuk diperbarui.' });
  }

  // [FIX 1] Auto-cleanup field pasangan saat tipe diubah agar data tidak kotor
  const parsedType = req.body.type ? String(req.body.type).toUpperCase() : null;
  if (parsedType === 'HTTP' && !Object.prototype.hasOwnProperty.call(req.body, 'container_name')) {
    updates.push(`container_name = $${paramIndex}`);
    values.push(null);
    paramIndex += 1;
  } else if (parsedType === 'DOCKER' && !Object.prototype.hasOwnProperty.call(req.body, 'endpoint_url')) {
    updates.push(`endpoint_url = $${paramIndex}`);
    values.push(null);
    paramIndex += 1;
  }

  values.push(serviceId, req.user.tenantId);

  try {
    const updateRes = await pgPool.query(
      `UPDATE services SET ${updates.join(', ')}
             WHERE id = $${paramIndex} AND tenant_id = $${paramIndex + 1}
             RETURNING *`,
      values
    );

    if (updateRes.rows.length === 0) {
      return res.status(404).json({ message: 'Service tidak ditemukan atau akses dilarang.' });
    }

    logger.info('Service diperbarui', {
      tenantId: req.user.tenantId,
      userId: req.user.userId,
      serviceId,
      fields: updates.map(u => u.split(' ')[0])
    });

    res.json({ message: 'Service berhasil diperbarui.', data: updateRes.rows[0] });
  } catch (err) {
    logger.error('Gagal memperbarui service', {
      tenantId: req.user.tenantId,
      serviceId,
      error: err.message
    });
    res.status(500).json({ message: 'Gagal memperbarui service.' });
  }
});

// DELETE /services/:id
router.delete('/:id', requireRole('admin'), async (req, res) => {
  const serviceId = Number(req.params.id);
  if (!Number.isInteger(serviceId) || serviceId <= 0) {
    return res.status(400).json({ message: 'ID service tidak valid.' });
  }

  try {
    const deleteRes = await pgPool.query(
      'DELETE FROM services WHERE id = $1 AND tenant_id = $2 RETURNING id, name',
      [serviceId, req.user.tenantId]
    );

    if (deleteRes.rows.length === 0) {
      return res.status(404).json({ message: 'Service tidak ditemukan atau akses dilarang.' });
    }

    logger.info('Service dihapus', {
      tenantId: req.user.tenantId,
      userId: req.user.userId,
      serviceId,
      serviceName: deleteRes.rows[0].name
    });

    res.json({ message: 'Service berhasil dihapus.' });
  } catch (err) {
    logger.error('Gagal menghapus service', {
      tenantId: req.user.tenantId,
      serviceId,
      error: err.message
    });
    res.status(500).json({ message: 'Gagal menghapus service.' });
  }
});

module.exports = router;