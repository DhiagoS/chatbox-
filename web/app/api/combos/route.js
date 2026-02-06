import { getPool } from "../../../lib/db.js";
import { requireAuth } from "../../../lib/auth.js";

const parseJson = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export async function GET() {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT id, nombre, incluye, precio_mayorista, precio_normal, moneda, activo FROM combos ORDER BY id DESC"
    );
    const items = rows.map((row) => ({
      id: row.id,
      nombre: row.nombre,
      incluye: parseJson(row.incluye, []),
      precio_mayorista: Number(row.precio_mayorista),
      precio_normal: Number(row.precio_normal),
      moneda: row.moneda,
      activo: Boolean(row.activo)
    }));
    return new Response(JSON.stringify({ items }), { status: 200 });
  } catch (error) {
    console.error("combos get error", error);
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
    const { nombre, incluye, precio_mayorista, precio_normal, moneda, activo } = body || {};
    if (!nombre || !precio_mayorista || !precio_normal || !moneda) {
      return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400 });
    }

    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO combos
      (nombre, incluye, precio_mayorista, precio_normal, moneda, activo)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        nombre,
        JSON.stringify(incluye || []),
        precio_mayorista,
        precio_normal,
        moneda,
        activo ? 1 : 0
      ]
    );
    return new Response(JSON.stringify({ id: result.insertId }), { status: 201 });
  } catch (error) {
    console.error("combos post error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}
