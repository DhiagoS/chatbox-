import mysql from "mysql2/promise";

let pool: mysql.Pool | null = null;

const getPool = () => {
  if (pool) return pool;
  const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT } = process.env;
  if (!DB_HOST || !DB_USER || !DB_NAME) return null;
  pool = mysql.createPool({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    port: DB_PORT ? Number(DB_PORT) : 3306,
    connectionLimit: 5
  });
  return pool;
};

export const createPendingPayment = async (payload: {
  phone: string;
  amount?: number | null;
  method?: string | null;
  operation_code?: string | null;
  note?: string | null;
  state?: Record<string, unknown> | null;
}) => {
  const db = getPool();
  if (!db) return null;
  const { phone, amount, method, operation_code, note, state } = payload;
  const [result] = await db.query(
    `INSERT INTO payments (phone, amount, method, operation_code, note, state, status)
     VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
    [
      phone,
      amount ?? null,
      method ?? null,
      operation_code ?? null,
      note ?? null,
      state ? JSON.stringify(state) : null
    ]
  );
  // @ts-ignore
  return result?.insertId ?? null;
};

export const getLatestPayment = async (phone: string) => {
  const db = getPool();
  if (!db) return null;
  const [rows] = await db.query(
    `SELECT id, status FROM payments WHERE phone = ? ORDER BY id DESC LIMIT 1`,
    [phone]
  );
  // @ts-ignore
  return rows?.[0] ?? null;
};

export const getPendingPayment = async (phone: string) => {
  const db = getPool();
  if (!db) return null;
  const [rows] = await db.query(
    `SELECT id, status FROM payments WHERE phone = ? AND status = 'pending' ORDER BY id DESC LIMIT 1`,
    [phone]
  );
  // @ts-ignore
  return rows?.[0] ?? null;
};
