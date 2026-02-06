import { Request, Response } from "express";
import { logConversation } from "../analytics/logConversation.js";
import { getCorrectionsMap } from "../conversation/corrections.js";
import { detectIntents, normalizeText } from "../conversation/intents.js";
import { getState, updateState } from "../conversation/stateStore.js";
import { listItems } from "../catalog/catalogService.js";
import { generateReply } from "../llm/generate.js";
import { getLatestPayment, getPendingPayment, createPendingPayment } from "../payments/paymentService.js";
import { sendImageMessage, sendMessage } from "./sendMessage.js";

const { WEBHOOK_VERIFY_TOKEN } = process.env;

const getInboundText = (body: any) => {
  const entry = body?.entry?.[0];
  const change = entry?.changes?.[0];
  const message = change?.value?.messages?.[0];
  const from = message?.from as string | undefined;
  const text = message?.text?.body as string | undefined;

  if (!from || !text) return null;
  return { from, text };
};

export const verifyWebhook = (req: Request, res: Response) => {
  const mode = req.query["hub.mode"] as string | undefined;
  const token = req.query["hub.verify_token"] as string | undefined;
  const challenge = req.query["hub.challenge"] as string | undefined;

  if (mode === "subscribe" && token && token === WEBHOOK_VERIFY_TOKEN) {
    res.status(200).send(challenge ?? "");
    return;
  }

  res.sendStatus(403);
};

export const webhookHandler = async (req: Request, res: Response) => {
  try {
    const inbound = getInboundText(req.body);
    if (!inbound) {
      res.sendStatus(200);
      return;
    }

    const state = getState(inbound.from);
    const corrections = await getCorrectionsMap();
    const flags = detectIntents(inbound.text, corrections);

    const lower = normalizeText(inbound.text, corrections);
    const asksPolos =
      lower.includes("polo") ||
      lower.includes("polos") ||
      (flags.asksCatalog && (lower.includes("polo") || lower.includes("polos")));

    if (flags.saysPaid) {
      const existingPending = await getPendingPayment(inbound.from);
      if (!existingPending) {
        await createPendingPayment({
          phone: inbound.from,
          note: inbound.text,
          state: {
            tipo_cliente: state.tipo_cliente,
            etapa: state.etapa,
            talla: state.talla,
            objecion: state.objecion,
            intencion: state.intencion
          }
        });
      }
      updateState(inbound.from, { paymentStatus: "pending" });
      await sendMessage(
        inbound.from,
        "Perfecto, gracias. Estamos verificando tu pago y te confirmamos en breve."
      );
      res.sendStatus(200);
      return;
    }

    const latestPayment = await getLatestPayment(inbound.from);
    if (latestPayment?.status === "pending" && (flags.saysPaid || flags.asksPayment)) {
      await sendMessage(
        inbound.from,
        "Tu pago está en verificación. Apenas confirmemos, te aviso."
      );
      res.sendStatus(200);
      return;
    }
    if (latestPayment?.status === "confirmed" && state.paymentStatus !== "confirmed") {
      updateState(inbound.from, { paymentStatus: "confirmed" });
      await sendMessage(inbound.from, "Pago confirmado. ¿Delivery o recojo en tienda?");
      res.sendStatus(200);
      return;
    }

    const recentlyShown =
      state.lastCatalogType === "polo" && Date.now() - (state.catalogShownAt || 0) < 5 * 60_000;
    const asksTotal =
      lower.includes("cuanto") || lower.includes("cuánto") || lower.includes("total");
    if (recentlyShown && (asksTotal || flags.asksPrice)) {
      const items = state.lastCatalogItems || [];
      if (items.length > 0) {
        const total = items.reduce((sum, item) => sum + Number(item.price || 0), 0);
        await sendMessage(inbound.from, `En total sería S/ ${total}. ¿Confirmas esas prendas?`);
        res.sendStatus(200);
        return;
      }
    }

    if (asksPolos) {
      const sizeMentioned = /\b(xxl|xl|l|m|s)\b/i.test(lower);
      const colors = ["negro", "blanco", "beige", "gris", "azul", "verde", "rojo"];
      const wantedColors = colors.filter((c) => lower.includes(c));

      if (flags.asksMeasures) {
        await sendMessage(
          inbound.from,
          "Polos (medidas en prenda extendida): S ancho 48 cm, largo 68 cm. M ancho 51 cm, largo 70 cm. L ancho 54 cm, largo 72 cm. XL ancho 57 cm, largo 74 cm. ¿Qué talla te interesa?"
        );
        res.sendStatus(200);
        return;
      }
      const items = await listItems();
      let polos = items.filter((item) => item.nombre.toLowerCase().includes("polo"));
      if (wantedColors.length > 0) {
        polos = polos.filter((item) =>
          wantedColors.some((c) => item.nombre.toLowerCase().includes(c))
        );
      }
      if (wantedColors.length > 0) {
        const uniqueByColor: typeof polos = [];
        for (const color of wantedColors) {
          const found = polos.find((p) => p.nombre.toLowerCase().includes(color));
          if (found) uniqueByColor.push(found);
        }
        if (uniqueByColor.length > 0) polos = uniqueByColor;
      }

      if (recentlyShown) {
        const top = polos.slice(0, 3);
        const list = top.map((p) => `${p.nombre} (S/ ${p.precio})`).join(", ");
        if (list) {
          await sendMessage(inbound.from, `Perfecto. Tengo: ${list}.`);
        }
        if (flags.asksSizeDoubt) {
          await sendMessage(inbound.from, "Dime cuánto mides y cuánto pesas y te recomiendo la talla exacta.");
          res.sendStatus(200);
          return;
        }
        if (sizeMentioned) {
          await sendMessage(inbound.from, "¿Delivery o recojo en tienda?");
          res.sendStatus(200);
          return;
        }
        if (asksTotal && top.length > 1) {
          const total = top.reduce((sum, item) => sum + Number(item.precio || 0), 0);
          await sendMessage(inbound.from, `En total sería S/ ${total}. ¿Confirmas esas prendas?`);
          res.sendStatus(200);
          return;
        }
        await sendMessage(inbound.from, "¿Qué talla quieres?");
        res.sendStatus(200);
        return;
      }
      const polosWithImage = polos.filter((item) => item.imagen);
      const top = polosWithImage.slice(0, 3);
      if (top.length > 0) {
        for (const item of top) {
          await sendImageMessage(inbound.from, item.imagen as string);
          await sendMessage(
            inbound.from,
            `${item.nombre} - S/ ${item.precio}.`
          );
        }
        if (flags.asksSizeDoubt) {
          await sendMessage(inbound.from, "Dime cuánto mides y cuánto pesas y te recomiendo la talla exacta.");
          res.sendStatus(200);
          return;
        }
        if (sizeMentioned) {
          await sendMessage(inbound.from, "¿Delivery o recojo en tienda?");
          res.sendStatus(200);
          return;
        }
        await sendMessage(inbound.from, "¿Qué talla quieres?");
        updateState(inbound.from, {
          catalogShownAt: Date.now(),
          lastCatalogType: "polo",
          lastCatalogItems: top.map((p) => ({ name: p.nombre, price: p.precio }))
        });
        if (asksTotal && top.length > 1) {
          const total = top.reduce((sum, item) => sum + Number(item.precio || 0), 0);
          await sendMessage(inbound.from, `En total sería S/ ${total}. ¿Confirmas esas prendas?`);
        }
        res.sendStatus(200);
        return;
      }
      if (polos.length > 0) {
        await sendMessage(
          inbound.from,
          "Tengo polos disponibles, pero aún no tengo fotos cargadas. ¿Quieres que te pase precios o esperas fotos?"
        );
        res.sendStatus(200);
        return;
      }
    }

    const reply = await generateReply(state, inbound.text);
    await sendMessage(inbound.from, reply);

    const currentState = getState(inbound.from);
    const resultado = flags.asksDiscount ? "humano" : "pendiente";
    await logConversation({
      ts: new Date().toISOString(),
      phone: inbound.from,
      inbound: inbound.text,
      reply,
      state: currentState,
      intents: flags,
      resultado
    });

    res.sendStatus(200);
  } catch (error) {
    console.error("Webhook error", error);
    res.sendStatus(500);
  }
};
