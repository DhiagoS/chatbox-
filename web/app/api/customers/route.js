import { getPool } from "../../../lib/db.js";
import { requireAuth } from "../../../lib/auth.js";

export async function GET(request) {
  const auth = requireAuth(request);
  if (!auth.ok) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status });
  }
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT id, phone, state, confirmed_at FROM customers ORDER BY confirmed_at DESC"
    );
    return new Response(JSON.stringify({ items: rows }), { status: 200 });
  } catch (error) {
    console.error("customers get error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}
