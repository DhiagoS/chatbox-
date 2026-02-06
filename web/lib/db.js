import mysql from "mysql2/promise";

let pool;

export const getPool = () => {
  if (pool) return pool;
  const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT, DATABASE_URL } = process.env;

  if (DATABASE_URL) {
    pool = mysql.createPool({
      uri: DATABASE_URL,
      connectionLimit: 10
    });
    return pool;
  }

  if (!DB_HOST || !DB_USER || !DB_NAME) {
    const missing = ["DB_HOST", "DB_USER", "DB_NAME"].filter((k) => !process.env[k]);
    throw new Error(`Missing DB env vars: ${missing.join(", ")}`);
  }

  pool = mysql.createPool({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    port: DB_PORT ? Number(DB_PORT) : 3306,
    connectionLimit: 10
  });
  return pool;
};
