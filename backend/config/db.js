// ── Dual-mode DB driver: PostgreSQL (Supabase) OR MySQL ──────────────────────
// Set DB_CLIENT=pg in .env for Supabase/PostgreSQL (default)
// Set DB_CLIENT=mysql for local MySQL
require('dotenv').config();

const client = process.env.DB_CLIENT || 'pg';

let pool;

if (client === 'mysql') {
  const mysql = require('mysql2/promise');
  pool = mysql.createPool({
    host:     process.env.DB_HOST || 'localhost',
    port:     parseInt(process.env.DB_PORT) || 3306,
    user:     process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'victoria_crm',
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true,
  });
} else {
  const { Pool } = require('pg');
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  });

  // pg returns rows under .rows — wrap to match mysql2's [rows] style
  const origQuery = pool.query.bind(pool);
  pool.query = async (sql, params) => {
    // Convert MySQL ? placeholders to PostgreSQL $1,$2,...
    let idx = 0;
    const pgSql = sql.replace(/\?/g, () => `$${++idx}`);
    // Also convert MySQL backtick identifiers
    const cleanSql = pgSql.replace(/`/g, '"');
    const result = await origQuery(cleanSql, params);
    // Return [[rows], fields] to match mysql2 destructuring: const [rows] = await pool.query(...)
    return [result.rows, result.fields];
  };
}

const connectDB = async () => {
  try {
    if (client === 'mysql') {
      const conn = await pool.getConnection();
      console.log(`✅ MySQL connected: ${process.env.DB_HOST}/${process.env.DB_NAME}`);
      conn.release();
    } else {
      const { Pool } = require('pg');
      const testPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      });
      await testPool.query('SELECT 1');
      await testPool.end();
      console.log('✅ Supabase PostgreSQL connected');
    }
  } catch (err) {
    console.error('❌ DB connection failed:', err.message);
    process.exit(1);
  }
};

module.exports = { pool, connectDB };
