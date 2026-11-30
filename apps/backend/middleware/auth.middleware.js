const jwt = require('jsonwebtoken');
const logger = require('../services/logger');

// Middleware untuk memverifikasi JWT
const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Akses ditolak. Token tidak ditemukan.' });
  }

  const token = authHeader.split(' ')[1];

  if (!process.env.JWT_SECRET) {
    logger.error('JWT_SECRET tidak diset di environment variables');
    return res.status(500).json({ message: 'Konfigurasi server tidak lengkap.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.userId || !decoded.tenantId) {
      return res.status(403).json({ message: 'Token tidak valid: struktur tidak lengkap.' });
    }

    req.user = decoded; // Berisi { userId, tenantId, role }
    next();
  } catch (err) {
    logger.error('JWT verification failed', {
      error: err.message,
      tokenPresent: !!token
    });
    return res.status(403).json({ message: 'Token tidak valid atau kedaluwarsa.' });
  }
};

// [FIX] Middleware factory untuk role enforcement (NFR-5)
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Autentikasi diperlukan.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn('Akses ditolak: role tidak sesuai', {
        userId: req.user.userId,
        tenantId: req.user.tenantId,
        requiredRole: allowedRoles,
        actualRole: req.user.role
      });
      return res.status(403).json({
        message: 'Akses ditolak. Anda tidak memiliki izin untuk melakukan aksi ini.'
      });
    }

    next();
  };
};

// [FIX] Export sebagai object supaya bisa di-destructure { authenticateJWT, requireRole }
module.exports = { authenticateJWT, requireRole };