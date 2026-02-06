import { getPool } from "../../../../lib/db.js";
import { requireAuth } from "../../../../lib/auth.js";

export async function DELETE(request, { params }) {
  const auth = requireAuth(request);
  if (!auth.ok) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status });
  }

  try {
    const pool = getPool();
    await pool.query("DELETE FROM text_corrections WHERE id = ?", [params.id]);
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (error) {
    console.error("corrections delete error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}
