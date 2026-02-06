import { getPool } from "../../../lib/db.js";
import { requireAuth } from "../../../lib/auth.js";

export async function GET() {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT id, wrong_text, correct_text, active FROM text_corrections ORDER BY id DESC"
    );
    const items = rows.map((row) => ({
      id: row.id,
      wrong_text: row.wrong_text,
      correct_text: row.correct_text,
      active: Boolean(row.active)
    }));
    return new Response(JSON.stringify({ items }), { status: 200 });
  } catch (error) {
    console.error("corrections get error", error);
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
    const { wrong_text, correct_text } = body || {};
    if (!wrong_text || !correct_text) {
      return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400 });
    }
    const pool = getPool();
    const [result] = await pool.query(
      "INSERT INTO text_corrections (wrong_text, correct_text, active) VALUES (?, ?, 1)",
      [wrong_text, correct_text]
    );
    return new Response(JSON.stringify({ id: result.insertId }), { status: 201 });
  } catch (error) {
    console.error("corrections post error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}
