const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const rootEnvPath = path.resolve(__dirname, '../../../.env');
if (fs.existsSync(rootEnvPath)) {
  require('dotenv').config({ path: rootEnvPath });
} else {
  require('dotenv').config();
}

if (!process.env.DATABASE_URL) {
  console.error('FATAL: DATABASE_URL tidak diset di environment variables.');
  process.exit(1);
}

// [FIX] Improved local detection dengan regex yang lebih robust
const isLocalConnection = (connectionString) => {
  const localPatterns = [
    /localhost/i,
    /127\.0\.0\.1/,
    /::1/, // IPv6 localhost
    /@postgres:/, // Docker Compose service name
    /@db:/, // Alternative service name
  ];
  return localPatterns.some((pattern) => pattern.test(connectionString));
};

const buildPoolConfig = (connectionString) => {
  const isLocal = isLocalConnection(connectionString);

  const config = {
    connectionString,
    max: 20,
    // [FIX] Tambah timeout configuration untuk mencegah connection hang
    idleTimeoutMillis: 30000, // Close idle connections after 30s
    connectionTimeoutMillis: 5000, // Timeout after 5s if can't connect
  };

  // [FIX] SSL configuration yang lebih aman
  if (process.env.NODE_ENV === 'production' && !isLocal) {
    // Untuk production, gunakan ssl: true (akan validate certificate)
    // Atau jika pakai self-signed cert, set environment variable:
    // DB_SSL_CA=/path/to/ca.crt
    if (process.env.DB_SSL_CA) {
      config.ssl = {
        rejectUnauthorized: true,
        ca: fs.readFileSync(process.env.DB_SSL_CA).toString(),
      };
    } else {
      // Untuk managed databases (Supabase, RDS, dll)
      config.ssl = { rejectUnauthorized: true };
    }
  }

  return config;
};

const pgPool = new Pool(buildPoolConfig(process.env.DATABASE_URL));

const timescaleUrl = process.env.TIMESCALEDB_URL || process.env.DATABASE_URL;
const timescalePool = new Pool(buildPoolConfig(timescaleUrl));

console.log('Database pools initialized (URLs redacted for security)');

// [FIX] Graceful shutdown handler
const gracefulShutdown = async () => {
  console.log('Closing database pools...');
  try {
    await Promise.all([pgPool.end(), timescalePool.end()]);
    console.log('Database pools closed successfully');
    process.exit(0);
  } catch (err) {
    console.error('Error closing database pools:', err.message);
    process.exit(1);
  }
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

const setupTimescaleDB = async (retries = 5, delayMs = 2000) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await timescalePool.query(`CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;`);

      await timescalePool.query(`
        CREATE TABLE IF NOT EXISTS health_checks (
          time TIMESTAMPTZ NOT NULL,
          service_id INT NOT NULL,
          tenant_id INT NOT NULL,
          status VARCHAR(50) NOT NULL,
          response_time_ms INT NOT NULL
        );
      `);

      await timescalePool.query(`
        SELECT create_hypertable('health_checks', 'time', if_not_exists => TRUE);
      `);

      console.log('TimescaleDB Hypertable berhasil dikonfigurasi.');
      return;
    } catch (err) {
      console.error(
        `Gagal merancang TimescaleDB hypertable (percobaan ${attempt}/${retries}):`,
        err.message || err
      );
      if (attempt === retries) {
        throw new Error('TimescaleDB setup gagal setelah semua percobaan');
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
};

module.exports = { pgPool, timescalePool, setupTimescaleDB };