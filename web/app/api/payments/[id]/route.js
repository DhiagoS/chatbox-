import { getPool } from "../../../../lib/db.js";
import { requireAuth } from "../../../../lib/auth.js";

const { WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID } = process.env;

const sendWhatsAppText = async (to, text) => {
  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) return;
  const url = `https://graph.facebook.com/v20.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`;
  await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: text }
    })
  });
};

export async function PUT(request, { params }) {
  const auth = requireAuth(request);
  if (!auth.ok) {
    return new Response(JSON.stringify({ error: auth.error }), { status: auth.status });
  }

  try {
    const body = await request.json();
    const { status } = body || {};
    if (!status) {
      return new Response(JSON.stringify({ error: "Missing status" }), { status: 400 });
    }
    const pool = getPool();
    if (status === "rejected" || status === "confirmed") {
      const [rows] = await pool.query(
        "SELECT id, phone, state FROM payments WHERE id = ? LIMIT 1",
        [params.id]
      );
      const payment = rows?.[0];
      if (payment?.phone) {
        if (status === "confirmed") {
          await pool.query(
            `INSERT INTO customers (phone, last_payment_id, state, confirmed_at)
             VALUES (?, ?, ?, NOW())
             ON DUPLICATE KEY UPDATE
               last_payment_id = VALUES(last_payment_id),
               state = VALUES(state),
               confirmed_at = NOW()`,
            [payment.phone, payment.id, payment.state ?? null]
          );
          await sendWhatsAppText(
            payment.phone,
            "Pago confirmado. ¿Delivery o recojo en tienda?"
          );
        } else {
          await sendWhatsAppText(
            payment.phone,
            "Tu pago fue rechazado o no se pudo procesar. ¿Quieres reintentar o usar otro método?"
          );
        }
      }
      if (status === "rejected") {
        await pool.query("DELETE FROM payments WHERE id = ?", [params.id]);
        return new Response(JSON.stringify({ ok: true, deleted: true }), { status: 200 });
      }
      await pool.query("UPDATE payments SET status = ? WHERE id = ?", [status, params.id]);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    await pool.query("UPDATE payments SET status = ? WHERE id = ?", [status, params.id]);
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (error) {
    console.error("payments put error", error);
    return new Response(JSON.stringify({ error: "Server error" }), { status: 500 });
  }
}
