import mysql from "mysql2/promise";
import catalog from "./catalog.json" with { type: "json" };

export type CatalogItem = {
  id: string;
  nombre: string;
  precio: number;
  moneda: "PEN";
  tallas: string[];
  fit: "oversize" | "normal";
  estilo: string;
  stock: Record<string, number>;
  imagen?: string | null;
};

export type CatalogCombo = {
  id: string;
  nombre: string;
  incluye: string[];
  precio_mayorista: number;
  precio_normal: number;
  moneda: "PEN";
};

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

const parseJson = <T,>(value: any, fallback: T): T => {
  if (!value) return fallback;
  if (typeof value === "object") return value as T;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return fallback;
};

const hasStock = (stock: Record<string, number>) => {
  const total = Object.values(stock || {}).reduce((acc, v) => acc + Number(v || 0), 0);
  return total > 0;
};

export type TextCorrection = {
  wrong_text: string;
  correct_text: string;
};

export const listItems = async (): Promise<CatalogItem[]> => {
  const db = getPool();
  if (!db) return catalog.items as CatalogItem[];
  const [rows] = await db.query(
    "SELECT id, codigo, nombre, precio, moneda, tallas, fit, estilo, stock, imagen, activo FROM products WHERE activo = 1"
  );
  return (rows as any[])
    .map((row) => ({
      id: String(row.codigo || row.id),
      nombre: row.nombre,
      precio: Number(row.precio),
      moneda: row.moneda,
      tallas: parseJson(row.tallas, []),
      fit: row.fit,
      estilo: row.estilo,
      stock: parseJson(row.stock, {}),
      imagen: row.imagen || null
    }))
    .filter((item) => hasStock(item.stock));
};

export const listCombos = async (): Promise<CatalogCombo[]> => {
  const db = getPool();
  if (!db) return (catalog as { combos?: CatalogCombo[] }).combos ?? [];
  const [rows] = await db.query(
    "SELECT id, nombre, incluye, precio_mayorista, precio_normal, moneda, activo FROM combos WHERE activo = 1"
  );
  return (rows as any[]).map((row) => ({
    id: String(row.id),
    nombre: row.nombre,
    incluye: parseJson(row.incluye, []),
    precio_mayorista: Number(row.precio_mayorista),
    precio_normal: Number(row.precio_normal),
    moneda: row.moneda
  }));
};

export const findByFit = async (fit: "oversize" | "normal") => {
  const items = await listItems();
  return items.filter((item) => item.fit === fit);
};

export const listCorrections = async (): Promise<TextCorrection[]> => {
  const db = getPool();
  if (!db) return [];
  const [rows] = await db.query(
    "SELECT wrong_text, correct_text FROM text_corrections WHERE active = 1"
  );
  return (rows as any[]).map((row) => ({
    wrong_text: String(row.wrong_text || "").toLowerCase(),
    correct_text: String(row.correct_text || "").toLowerCase()
  }));
};
