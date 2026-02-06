import { getPool } from "../../../../lib/db.js";
import { requireAuth } from "../../../../lib/auth.js";

export async function PUT(request, { params }) {
  const auth = requireAuth(request);
  if (!auth.ok) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status });
  }

  try {
    const body = await request.json();
    const {
      codigo,
      nombre,
      precio,
      moneda,
      tallas,
      fit,
      estilo,
      stock,
      imagen,
      activo
    } = body || {};

    const pool = getPool();
    await pool.query(
      `UPDATE products SET
        codigo = ?,
        nombre = ?,
        precio = ?,
        moneda = ?,
        tallas = ?,
        fit = ?,
        estilo = ?,
        stock = ?,
        imagen = ?,
        activo = ?
      WHERE id = ?`,
      [
        codigo || null,
        nombre,
        precio,
        moneda,
        JSON.stringify(tallas || []),
        fit || "normal",
        estilo || "",
        JSON.stringify(stock || {}),
        imagen || null,
        activo ? 1 : 0,
        params.id
      ]
    );
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (error) {
    console.error("products put error", error);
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
    await pool.query("DELETE FROM products WHERE id = ?", [params.id]);
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (error) {
    console.error("products delete error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}
