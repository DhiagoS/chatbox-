import { getPool } from "../../../lib/db.js";
import { requireAuth } from "../../../lib/auth.js";

export async function GET() {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT id, phone, amount, method, operation_code, note, status, created_at FROM payments ORDER BY id DESC"
    );
    return new Response(JSON.stringify({ items: rows }), { status: 200 });
  } catch (error) {
    console.error("payments get error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}

export async function POST(request) {
  const auth = requireAuth(request);
  if (!auth.ok) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status });
  }

  try {
    const body = await request.json();
    const { phone, amount, method, operation_code, note, status } = body || {};
    if (!phone) {
      return new Response(JSON.stringify({ error: "Missing phone" }), { status: 400 });
    }
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO payments (phone, amount, method, operation_code, note, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [phone, amount || null, method || null, operation_code || null, note || null, status || "pending"]
    );
    return new Response(JSON.stringify({ id: result.insertId }), { status: 201 });
  } catch (error) {
    console.error("payments post error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}
