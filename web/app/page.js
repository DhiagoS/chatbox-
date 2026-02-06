export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-4">
            <span className="inline-flex items-center rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
              PANEL ADMIN
            </span>
            <h1 className="text-3xl font-semibold tracking-tight">Chatbot Ventas WhatsApp</h1>
            <p className="text-slate-600">
              Administra productos, combos y stock con una interfaz limpia.
            </p>
            <a
              className="inline-flex items-center justify-center rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark"
              href="/admin"
            >
              Ir al panel
            </a>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h3 className="text-lg font-semibold">Resumen rápido</h3>
            <p className="mt-2 text-sm text-slate-600">
              Mantén tu catálogo actualizado para que el bot venda con información real.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
