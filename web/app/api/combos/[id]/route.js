import { getPool } from "../../../../lib/db.js";
import { requireAuth } from "../../../../lib/auth.js";

export async function PUT(request, { params }) {
  const auth = requireAuth(request);
  if (!auth.ok) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status });
  }

  try {
    const body = await request.json();
    const { nombre, incluye, precio_mayorista, precio_normal, moneda, activo } = body || {};

    const pool = getPool();
    await pool.query(
      `UPDATE combos SET
        nombre = ?,
        incluye = ?,
        precio_mayorista = ?,
        precio_normal = ?,
        moneda = ?,
        activo = ?
      WHERE id = ?`,
      [
        nombre,
        JSON.stringify(incluye || []),
        precio_mayorista,
        precio_normal,
        moneda,
        activo ? 1 : 0,
        params.id
      ]
    );
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (error) {
    console.error("combos put error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const auth = requireAuth(request);
  if (!auth.ok) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status });
  }

  try {
    const pool = getPool();
    await pool.query("DELETE FROM combos WHERE id = ?", [params.id]);
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (error) {
    console.error("combos delete error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}
