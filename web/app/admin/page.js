"use client";

import { useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";

const emptyProduct = {
  id: null,
  codigo: "",
  nombre: "",
  precio: "",
  moneda: "PEN",
  tallas: ["S", "M", "L", "XL"],
  fit: "normal",
  estilo: "",
  stock: { S: 0, M: 0, L: 0, XL: 0 },
  imagen: "",
  activo: true
};

const emptyCombo = {
  id: null,
  nombre: "",
  incluye: [],
  precio_mayorista: "",
  precio_normal: "",
  moneda: "PEN",
  activo: true
};


export default function AdminPage() {
  const [token, setToken] = useState("");
  const [login, setLogin] = useState({ username: "", password: "" });
  const [products, setProducts] = useState([]);
  const [combos, setCombos] = useState([]);
  const [editing, setEditing] = useState(emptyProduct);
  const [editingCombo, setEditingCombo] = useState(emptyCombo);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [corrections, setCorrections] = useState([]);
  const [newCorrection, setNewCorrection] = useState({ wrong_text: "", correct_text: "" });
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [imageModal, setImageModal] = useState(null);
  const [showCorrections, setShowCorrections] = useState(false);

  const normalizeProduct = (p) => {
    const tallas = Array.isArray(p.tallas) && p.tallas.length > 0 ? p.tallas : ["S", "M", "L", "XL"];
    const stock = { ...(p.stock || {}) };
    for (const t of tallas) {
      if (stock[t] == null) stock[t] = 0;
    }
    return {
      ...emptyProduct,
      ...p,
      tallas,
      stock
    };
  };

  const isAuthed = useMemo(() => Boolean(token), [token]);

  useEffect(() => {
    const stored = localStorage.getItem("admin_token");
    if (stored) setToken(stored);
  }, []);

  const authFetch = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });
    return res;
  };

  const loadAll = async () => {
    const [p, c, t, pay, cus] = await Promise.all([
      fetch("/api/products").then((r) => r.json()),
      fetch("/api/combos").then((r) => r.json()),
      fetch("/api/corrections").then((r) => r.json()),
      fetch("/api/payments").then((r) => r.json()),
      fetch("/api/customers").then((r) => r.json())
    ]);
    setProducts(p.items || []);
    setCombos(c.items || []);
    setCorrections(t.items || []);
    setPayments(pay.items || []);
    setCustomers(cus.items || []);
  };

  useEffect(() => {
    if (isAuthed) loadAll();
  }, [isAuthed]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(login)
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "Error de login");
      return;
    }
    setToken(data.token);
    localStorage.setItem("admin_token", data.token);
  };

  const handleLogout = () => {
    setToken("");
    localStorage.removeItem("admin_token");
  };

  const saveProduct = async () => {
    const payload = {
      ...editing,
      precio: Number(editing.precio),
      tallas: (editing.tallas || []).map((t) => String(t).trim()).filter(Boolean),
      stock: Object.fromEntries(
        Object.entries(editing.stock || {}).map(([k, v]) => [String(k), Number(v || 0)])
      )
    };
    const isEdit = Boolean(editing.id);
    const res = await authFetch(
      isEdit ? `/api/products/${editing.id}` : "/api/products",
      {
        method: isEdit ? "PUT" : "POST",
        body: JSON.stringify(payload)
      }
    );
    if (!res.ok) {
      const data = await res.json();
      setMessage(data.error || "Error guardando producto");
      return;
    }
    setEditing(emptyProduct);
    loadAll();
  };

  const uploadImage = async (file) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Error subiendo imagen");
        return;
      }
      setEditing((prev) => ({ ...prev, imagen: data.url }));
    } catch (error) {
      console.error("upload error", error);
      setMessage("Error subiendo imagen");
    } finally {
      setUploading(false);
    }
  };

  const ImageDrop = ({ onFile }) => {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
      accept: { "image/*": [] },
      multiple: false,
      onDrop: (files) => {
        if (files?.[0]) onFile(files[0]);
      }
    });

    return (
      <div className="dropzone" {...getRootProps()}>
        <input {...getInputProps()} />
        <div className="muted">
          {isDragActive ? "Suelta la imagen aquí" : "Arrastra una imagen o haz click para subir"}
        </div>
      </div>
    );
  };

  const deleteProduct = async (id) => {
    const res = await authFetch(`/api/products/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setMessage(data.error || "Error eliminando producto");
      return;
    }
    loadAll();
  };

  const saveCombo = async () => {
    const payload = {
      ...editingCombo,
      precio_mayorista: Number(editingCombo.precio_mayorista),
      precio_normal: Number(editingCombo.precio_normal)
    };
    const isEdit = Boolean(editingCombo.id);
    const res = await authFetch(isEdit ? `/api/combos/${editingCombo.id}` : "/api/combos", {
      method: isEdit ? "PUT" : "POST",
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const data = await res.json();
      setMessage(data.error || "Error guardando combo");
      return;
    }
    setEditingCombo(emptyCombo);
    loadAll();
  };

  const deleteCombo = async (id) => {
    const res = await authFetch(`/api/combos/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setMessage(data.error || "Error eliminando combo");
      return;
    }
    loadAll();
  };

  const saveCorrection = async () => {
    const payload = {
      wrong_text: newCorrection.wrong_text.trim(),
      correct_text: newCorrection.correct_text.trim()
    };
    const res = await authFetch("/api/corrections", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const data = await res.json();
      setMessage(data.error || "Error guardando corrección");
      return;
    }
    setNewCorrection({ wrong_text: "", correct_text: "" });
    loadAll();
  };

  const deleteCorrection = async (id) => {
    const res = await authFetch(`/api/corrections/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setMessage(data.error || "Error eliminando corrección");
      return;
    }
    loadAll();
  };

  const updatePaymentStatus = async (id, status) => {
    const res = await authFetch(`/api/payments/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status })
    });
    if (!res.ok) {
      const data = await res.json();
      setMessage(data.error || "Error actualizando pago");
      return;
    }
    loadAll();
  };

  if (!isAuthed) {
    return (
      <main className="container">
        <section className="hero">
          <div>
            <span className="pill">ACCESO</span>
            <h2>Login admin</h2>
            <p className="muted">Ingresa para gestionar tu catálogo.</p>
            <form onSubmit={handleLogin} className="grid">
              <input
            placeholder="Usuario"
            value={login.username}
            onChange={(e) => setLogin({ ...login, username: e.target.value })}
            className="input"
              />
              <input
            type="password"
            placeholder="Clave"
            value={login.password}
            onChange={(e) => setLogin({ ...login, password: e.target.value })}
            className="input"
              />
              <button type="submit" className="btn">
                Entrar
              </button>
              {message && <p className="muted">{message}</p>}
            </form>
          </div>
          <div className="card">
            <h3>Bienvenido</h3>
            <p className="muted">
              Controla precios, stock e imágenes para ventas más rápidas.
            </p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-8 space-y-8">
      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
              ADMIN
            </span>
            <h2 className="text-2xl font-semibold">Panel admin</h2>
            <p className="text-sm text-slate-600">Gestiona productos y combos en tiempo real.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {message && <span className="text-sm text-slate-600">{message}</span>}
            <button
              onClick={handleLogout}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-brand hover:text-brand"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-semibold">Productos</h3>
          <span className="text-sm text-slate-500">Catálogo principal</span>
        </div>
        <div className="grid gap-6 md:grid-cols-[1.3fr_0.7fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="text-sm font-semibold text-slate-600">Nuevo / Editar</h4>
            <div className="mt-4 grid gap-3">
            <input
              placeholder="Codigo"
              value={editing.codigo}
              onChange={(e) => setEditing({ ...editing, codigo: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              placeholder="Nombre"
              value={editing.nombre}
              onChange={(e) => setEditing({ ...editing, nombre: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              placeholder="Tallas (ej: S,M,L,XL o 28,30,32,34)"
              value={(editing.tallas || []).join(",")}
              onChange={(e) => {
                const next = e.target.value
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean);
                const nextStock = { ...(editing.stock || {}) };
                for (const t of next) {
                  if (nextStock[t] == null) nextStock[t] = 0;
                }
                setEditing({ ...editing, tallas: next, stock: nextStock });
              }}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              placeholder="Precio"
              value={editing.precio}
              onChange={(e) => setEditing({ ...editing, precio: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              placeholder="Estilo"
              value={editing.estilo}
              onChange={(e) => setEditing({ ...editing, estilo: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={editing.fit}
              onChange={(e) => setEditing({ ...editing, fit: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="normal">Normal</option>
              <option value="oversize">Oversize</option>
            </select>
            <div className="space-y-1">
              <span className="text-xs text-slate-500">URL de imagen</span>
              <input
                placeholder="URL de imagen"
                value={editing.imagen || ""}
                onChange={(e) => setEditing({ ...editing, imagen: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            {editing.imagen && (
              <div className="grid">
                <img
                  src={editing.imagen}
                  alt="preview"
                  style={{ width: 140, height: "auto", borderRadius: 12, border: "1px solid #eee" }}
                />
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setEditing({ ...editing, imagen: "" })}
                >
                  Quitar imagen
                </button>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {(editing.tallas || []).map((t) => (
                <div key={t} className="space-y-1">
                  <span className="text-xs text-slate-500">Stock {t}</span>
                  <input
                    placeholder={`Stock ${t}`}
                    value={editing.stock?.[t] ?? 0}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        stock: { ...editing.stock, [t]: e.target.value }
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <span className="text-xs text-slate-500">Subir imagen (Cloudinary)</span>
              <ImageDrop onFile={uploadImage} />
            </div>
            {uploading && <span className="muted">Subiendo...</span>}
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={editing.activo}
                onChange={(e) => setEditing({ ...editing, activo: e.target.checked })}
              />
              Activo
            </label>
            <button
              onClick={saveProduct}
              className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
            >
              {editing.id ? "Actualizar" : "Crear"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h4 className="text-sm font-semibold text-slate-600">Tips</h4>
          <p className="mt-2 text-sm text-slate-600">
            Completa stock por talla y sube imagen para que el bot lo muestre con foto.
          </p>
        </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-semibold">Listado productos</h3>
          <span className="text-sm text-slate-500">Editar o eliminar</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {products.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <strong className="text-sm font-semibold">
                  {p.nombre} - S/ {p.precio}
                </strong>
                <span className={`rounded-full px-2 py-1 text-xs ${p.activo ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                  {p.activo ? "Activo" : "No disponible"}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  onClick={() => setEditing(normalizeProduct(p))}
                  className="rounded-xl bg-brand/10 px-3 py-1 text-xs font-semibold text-brand"
                >
                  Editar
                </button>
                <button
                  onClick={() => deleteProduct(p.id)}
                  className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  Eliminar
                </button>
              </div>
              {p.imagen && (
                <button
                  type="button"
                  className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-2"
                  onClick={() => setImageModal({ url: p.imagen, title: p.nombre })}
                >
                  <img
                    src={p.imagen}
                    alt={p.nombre}
                    className="h-36 w-full rounded-lg object-contain"
                  />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-semibold">Combos</h3>
          <span className="text-sm text-slate-500">Mayoristas y promos</span>
        </div>
        <div className="grid gap-6 md:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h4 className="text-sm font-semibold text-slate-600">Nuevo / Editar</h4>
          <div className="mt-4 grid gap-3">
          <input
            placeholder="Nombre"
            value={editingCombo.nombre}
            onChange={(e) => setEditingCombo({ ...editingCombo, nombre: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            placeholder="Incluye (una linea por item)"
            value={editingCombo.incluye.join("\n")}
            onChange={(e) =>
              setEditingCombo({ ...editingCombo, incluye: e.target.value.split("\n") })
            }
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Precio mayorista"
            value={editingCombo.precio_mayorista}
            onChange={(e) =>
              setEditingCombo({ ...editingCombo, precio_mayorista: e.target.value })
            }
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Precio normal"
            value={editingCombo.precio_normal}
            onChange={(e) =>
              setEditingCombo({ ...editingCombo, precio_normal: e.target.value })
            }
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={editingCombo.activo}
              onChange={(e) => setEditingCombo({ ...editingCombo, activo: e.target.checked })}
            />
            Activo
          </label>
          <button
            onClick={saveCombo}
            className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            {editingCombo.id ? "Actualizar" : "Crear"}
          </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h4 className="text-sm font-semibold text-slate-600">Notas</h4>
          <p className="mt-2 text-sm text-slate-600">
            Personaliza packs para mayoristas y promociones rápidas.
          </p>
        </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-semibold">Listado combos</h3>
          <span className="text-sm text-slate-500">Editar o eliminar</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {combos.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <strong className="text-sm font-semibold">
                  {c.nombre} - S/ {c.precio_mayorista}
                </strong>
                <span className={`rounded-full px-2 py-1 text-xs ${c.activo ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                  {c.activo ? "Activo" : "No disponible"}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  onClick={() => setEditingCombo({ ...c })}
                  className="rounded-xl bg-brand/10 px-3 py-1 text-xs font-semibold text-brand"
                >
                  Editar
                </button>
                <button
                  onClick={() => deleteCombo(c.id)}
                  className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-semibold">Correcciones de texto</h3>
          <button
            className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
            onClick={() => setShowCorrections((v) => !v)}
          >
            {showCorrections ? "Ocultar" : "Mostrar"}
          </button>
        </div>
        {showCorrections && (
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={newCorrection.wrong_text}
                  onChange={(e) =>
                    setNewCorrection({ ...newCorrection, wrong_text: e.target.value })
                  }
                  placeholder="Texto incorrecto (ej: deliveri)"
                />
                <input
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  value={newCorrection.correct_text}
                  onChange={(e) =>
                    setNewCorrection({ ...newCorrection, correct_text: e.target.value })
                  }
                  placeholder="Texto correcto (ej: delivery)"
                />
              </div>
              <button
                className="mt-3 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
                onClick={saveCorrection}
              >
                Guardar corrección
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {corrections.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <strong className="text-sm font-semibold">
                    {c.wrong_text} → {c.correct_text}
                  </strong>
                  <div className="mt-2">
                    <button
                      onClick={() => deleteCorrection(c.id)}
                      className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-semibold">Pagos pendientes</h3>
          <span className="text-sm text-slate-500">Confirmar o rechazar</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {payments.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <strong className="text-sm font-semibold">{p.phone}</strong>
              <div className="text-sm text-slate-600">Estado: {p.status}</div>
              {p.amount && <div className="text-sm">Monto: S/ {p.amount}</div>}
              {p.method && <div className="text-sm">Método: {p.method}</div>}
              {p.operation_code && <div className="text-sm">Operación: {p.operation_code}</div>}
              {p.note && <div className="text-sm text-slate-500">Nota: {p.note}</div>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="rounded-xl bg-brand px-3 py-1 text-xs font-semibold text-white hover:bg-brand-dark"
                  onClick={() => updatePaymentStatus(p.id, "confirmed")}
                >
                  Confirmar
                </button>
                <button
                  className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                  onClick={() => updatePaymentStatus(p.id, "rejected")}
                >
                  Rechazar
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-lg font-semibold">Clientes confirmados</h3>
          <span className="text-sm text-slate-500">Historial de pagos</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {customers.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <strong className="text-sm font-semibold">{c.phone}</strong>
              {c.confirmed_at && (
                <div className="text-sm text-slate-600">Confirmado: {c.confirmed_at}</div>
              )}
              {c.state && <div className="text-xs text-slate-500">Estado: {c.state}</div>}
            </div>
          ))}
        </div>
      </section>

      {imageModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
          onClick={() => setImageModal(null)}
        >
          <div
            className="max-w-3xl w-full rounded-2xl bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">{imageModal.title}</h4>
              <button
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                onClick={() => setImageModal(null)}
              >
                Cerrar
              </button>
            </div>
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <img
                src={imageModal.url}
                alt={imageModal.title}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
