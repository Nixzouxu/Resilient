const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { pgPool } = require('../config/db');
const logger = require('../services/logger');
// [FIX] Import rate limiter untuk NFR-6.2
const { loginLimiter } = require('../middleware/rateLimit.middleware');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('FATAL: Environment variable JWT_SECRET wajib diisi dan tidak boleh kosong.');
  }
  return secret;
}

// Fail Fast saat modul/aplikasi dimuat jika JWT_SECRET belum diset
getJwtSecret();

// Helper function untuk validasi email sederhana
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// [FIX] Helper untuk validasi password yang lebih ketat
function isValidPassword(password) {
  if (password.length < 8) {
    return { valid: false, message: 'Password minimal 8 karakter.' };
  }

  // Opsi 1: Minimal 12 karakter tanpa complexity (lebih mudah diingat)
  // if (password.length >= 12) return { valid: true };

  // Opsi 2: Minimal 8 karakter dengan complexity (dipakai di sini)
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  if (!(hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar)) {
    return {
      valid: false,
      message: 'Password harus mengandung huruf besar, huruf kecil, angka, dan simbol.'
    };
  }

  return { valid: true };
}

// [FIX] Helper untuk validasi dan sanitisasi tenant_name
function isValidTenantName(name) {
  if (!name || typeof name !== 'string') {
    return { valid: false, sanitized: null, message: 'Nama tenant wajib diisi.' };
  }

  const trimmed = name.trim();

  if (trimmed.length < 2 || trimmed.length > 100) {
    return { valid: false, sanitized: null, message: 'Nama tenant harus 2-100 karakter.' };
  }

  // Hanya izinkan alphanumeric, spasi, dash, underscore
  const validPattern = /^[a-zA-Z0-9\s\-_]+$/;
  if (!validPattern.test(trimmed)) {
    return {
      valid: false,
      sanitized: null,
      message: 'Nama tenant hanya boleh mengandung huruf, angka, spasi, dash (-), dan underscore (_).'
    };
  }

  return { valid: true, sanitized: trimmed };
}

// 1. Register Tenant & User
router.post('/register', async (req, res) => {
  const { tenant_name, name, email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email dan password wajib diisi.' });
  }

  // [FIX] Validasi tenant_name dengan sanitisasi
  const tenantValidation = isValidTenantName(tenant_name);
  if (!tenantValidation.valid) {
    return res.status(400).json({ message: tenantValidation.message });
  }
  const sanitizedTenantName = tenantValidation.sanitized;

  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'Format email tidak valid.' });
  }

  // [FIX] Validasi password yang lebih ketat
  const passwordValidation = isValidPassword(password);
  if (!passwordValidation.valid) {
    return res.status(400).json({ message: passwordValidation.message });
  }

  const client = await pgPool.connect();

  try {
    await client.query('BEGIN');

    // Cek apakah tenant sudah ada
    const existingTenant = await client.query(
      'SELECT id FROM tenants WHERE name = $1',
      [sanitizedTenantName]
    );

    if (existingTenant.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Nama tenant sudah digunakan.' });
    }

    // Generate API key plaintext (untuk dikembalikan ke user sekali saja)
    const apiKeyPlaintext = 'rsl_' + crypto.randomBytes(16).toString('hex');

    // [FIX] NFR-6.1: Hash API key sebelum disimpan ke database
    const apiKeyHash = crypto.createHash('sha256').update(apiKeyPlaintext).digest('hex');

    // [FIX] Insert menggunakan api_key_hash (sesuai perubahan skema database)
    const tenantRes = await client.query(
      'INSERT INTO tenants (name, api_key_hash) VALUES ($1, $2) RETURNING id, name',
      [sanitizedTenantName, apiKeyHash]
    );
    const newTenant = tenantRes.rows[0];

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const userName = name || email.split('@')[0];

    const userRes = await client.query(
      `INSERT INTO users (tenant_id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role, tenant_id`,
      [newTenant.id, userName, email, passwordHash, 'admin']
    );

    await client.query('COMMIT');

    logger.info('Tenant dan user berhasil diregistrasi', {
      tenantId: newTenant.id,
      userId: userRes.rows[0].id,
      email,
      tenantName: sanitizedTenantName
    });

    // [FIX] Return API key plaintext HANYA di response register (one-time display)
    res.status(201).json({
      message: 'Registrasi tenant berhasil.',
      api_key_warning: 'SIMPAN API KEY INI SEKARANG. Anda tidak akan bisa melihatnya lagi.',
      tenant: {
        id: newTenant.id,
        name: newTenant.name,
        api_key: apiKeyPlaintext // Satu-satunya kesempatan melihat plaintext
      },
      user: userRes.rows[0]
    });
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error('Error saat registrasi', {
      error: err.message,
      email,
      tenant_name: sanitizedTenantName || tenant_name
    });

    if (err.code === '23505') {
      return res.status(409).json({ message: 'Email sudah terdaftar.' });
    }

    res.status(500).json({ message: 'Gagal meregistrasi user/tenant.' });
  } finally {
    client.release();
  }
});

// 2. Login User
// [FIX] Tambahkan loginLimiter sesuai NFR-6.2
router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email dan password wajib diisi.' });
  }

  try {
    const jwtSecret = getJwtSecret();

    const userRes = await pgPool.query(
      'SELECT id, name, email, password_hash, role, tenant_id FROM users WHERE email = $1',
      [email]
    );

    if (userRes.rows.length === 0) {
      logger.warn('Login gagal - user tidak ditemukan', {
        email,
        reason: 'user_not_found',
        ip: req.ip
      });
      return res.status(400).json({ message: 'Email atau password salah.' });
    }

    const user = userRes.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      logger.warn('Login gagal - password salah', {
        email,
        reason: 'invalid_credentials',
        ip: req.ip
      });
      return res.status(400).json({ message: 'Email atau password salah.' });
    }

    const token = jwt.sign(
      { userId: user.id, tenantId: user.tenant_id, role: user.role },
      jwtSecret,
      { expiresIn: '24h' }
    );

    logger.info('Login berhasil', {
      userId: user.id,
      email,
      ip: req.ip
    });

    res.json({
      message: 'Login berhasil.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenant_id: user.tenant_id
      }
    });
  } catch (err) {
    logger.error('Error saat proses login', {
      email: email || 'unknown',
      error: err.message,
      stack: err.stack
    });
    res.status(500).json({ message: 'Gagal melakukan login.' });
  }
});

module.exports = router;