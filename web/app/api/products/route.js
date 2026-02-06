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
      "SELECT id, codigo, nombre, precio, moneda, tallas, fit, estilo, stock, imagen, activo FROM products ORDER BY id DESC"
    );
    const items = rows.map((row) => ({
      id: row.id,
      codigo: row.codigo,
      nombre: row.nombre,
      precio: Number(row.precio),
      moneda: row.moneda,
      tallas: parseJson(row.tallas, []),
      fit: row.fit,
      estilo: row.estilo,
      stock: parseJson(row.stock, {}),
      imagen: row.imagen,
      activo: Boolean(row.activo)
    }));
    return new Response(JSON.stringify({ items }), { status: 200 });
  } catch (error) {
    console.error("products get error", error);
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

    if (!nombre || !precio || !moneda) {
      return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400 });
    }

    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO products
      (codigo, nombre, precio, moneda, tallas, fit, estilo, stock, imagen, activo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        activo ? 1 : 0
      ]
    );

    return new Response(JSON.stringify({ id: result.insertId }), { status: 201 });
  } catch (error) {
    console.error("products post error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}
