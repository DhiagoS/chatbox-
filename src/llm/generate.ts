import OpenAI from "openai";
import { listCombos, listItems } from "../catalog/catalogService.js";
import { getCorrectionsMap } from "../conversation/corrections.js";
import { detectIntents, normalizeText } from "../conversation/intents.js";
import { updateState } from "../conversation/stateStore.js";
import { ConversationState, Objecion } from "../conversation/types.js";
import { routeMessage } from "../conversation/router.js";
import { SYSTEM_PROMPT } from "./prompt.js";

const { OPENAI_API_KEY, OPENAI_MODEL } = process.env;

const pickObjecion = (flags: ReturnType<typeof detectIntents>): Objecion => {
  if (flags.asksSize) return "talla";
  if (flags.asksQuality) return "calidad";
  if (flags.asksTrust) return "confianza";
  if (flags.asksPrice) return "precio";
  if (flags.asksOriginal) return "original";
  return "none";
};

const setIntencion = (flags: ReturnType<typeof detectIntents>): "baja" | "media" | "alta" => {
  if (flags.asksPrice || flags.asksSize || flags.asksPayment || flags.asksDiscount) return "alta";
  if (flags.asksWholesale) return "media";
  return "baja";
};

const buildCatalogSnapshot = async () => {
  const items = (await listItems()).map((item) => ({
    id: item.id,
    nombre: item.nombre,
    precio: item.precio,
    moneda: item.moneda,
    tallas: item.tallas,
    fit: item.fit,
    estilo: item.estilo,
    stock: item.stock,
    imagen: item.imagen || null
  }));
  const combos = (await listCombos()).map((combo) => ({
    id: combo.id,
    nombre: combo.nombre,
    incluye: combo.incluye,
    precio_mayorista: combo.precio_mayorista,
    precio_normal: combo.precio_normal,
    moneda: combo.moneda
  }));
  return JSON.stringify({ items, combos });
};

const enforceQuestion = (text: string) => {
  const trimmed = text.replace(/FREE/gi, "").replace(/\s{2,}/g, " ").trim();
  if (trimmed.endsWith("?")) return trimmed;
  return `${trimmed} ¿Algo más que quieras ver?`;
};

const pickClose = (lastClose: "yape" | "separo" | "") => {
  if (lastClose === "yape") {
    return { text: "Listo, ¿te separo la prenda ahora mismo?", next: "separo" as const };
  }
  return {
    text: "¿Pagas por Yape o transferencia para dejarlo separado?",
    next: "yape" as const
  };
};

const applyAntiRepeat = (reply: string, lastBotMessage: string) => {
  if (!lastBotMessage) return reply;
  if (reply === lastBotMessage) {
    return `${reply} ¿Quieres que te muestre otras opciones?`;
  }
  return reply;
};

const PRODUCT_KEYWORDS: Array<{ key: string; match: string[] }> = [
  { key: "hoodie", match: ["hoodie"] },
  { key: "jogger", match: ["jogger", "joggers"] },
  { key: "polera", match: ["polera", "poleras"] },
  { key: "polo", match: ["polo", "polos"] },
  { key: "chaqueta", match: ["chaqueta", "bomber", "denim"] },
  { key: "short", match: ["short", "shorts"] },
  { key: "camisa", match: ["camisa", "camisas"] }
];

const COLOR_KEYWORDS = ["negro", "blanco", "beige", "gris", "azul", "verde", "rojo"];

const pickItemsByQuery = (message: string, items: Awaited<ReturnType<typeof listItems>>) => {
  const lower = normalizeText(message);
  const key = PRODUCT_KEYWORDS.find((k) => k.match.some((m) => lower.includes(m)));
  let filtered = items;
  if (key) {
    filtered = filtered.filter((item) => item.nombre.toLowerCase().includes(key.key));
  }
  const colors = COLOR_KEYWORDS.filter((c) => lower.includes(c));
  if (colors.length > 0) {
    filtered = filtered.filter((item) => colors.some((c) => item.nombre.toLowerCase().includes(c)));
  }
  return filtered;
};

const formatItems = (items: Awaited<ReturnType<typeof listItems>>) => {
  const top = items.slice(0, 3);
  if (top.length === 0) return "";
  return top.map((item) => `${item.nombre} (S/ ${item.precio})`).join(", ");
};

const buildCatalogReply = async (message: string, sizeMentioned: boolean) => {
  const items = await listItems();
  if (items.length === 0) {
    return "Ahora mismo no tengo stock activo. ¿Qué prenda estabas buscando?";
  }
  const filtered = pickItemsByQuery(message, items);
  const list = formatItems(filtered);
  if (list) {
    if (sizeMentioned) {
      return `Tengo: ${list}. ¿Delivery o recojo en tienda?`;
    }
    return `Tengo: ${list}. ¿Cuál te gusta y en qué talla?`;
  }
  return "Tengo polos, poleras, hoodies, joggers, chaquetas y shorts. ¿Qué te interesa y en qué talla?";
};

const buildComboReply = async () => {
  const combos = await listCombos();
  if (combos.length === 0) {
    return "Por ahora no tengo combos activos. ¿Buscas por mayor o prenda individual?";
  }
  const top = combos.slice(0, 3);
  const list = top
    .map((c) => `${c.nombre} (S/ ${c.precio_mayorista} mayorista)`)
    .join(", ");
  return `Combos disponibles: ${list}. ¿Cuál te interesa?`;
};

const POLO_MEASURES: Record<string, string> = {
  S: "ancho 48 cm, largo 68 cm",
  M: "ancho 51 cm, largo 70 cm",
  L: "ancho 54 cm, largo 72 cm",
  XL: "ancho 57 cm, largo 74 cm"
};

const JOGGER_MEASURES: Record<string, string> = {
  S: "cintura 34 cm, largo 98 cm",
  M: "cintura 36 cm, largo 100 cm",
  L: "cintura 38 cm, largo 102 cm",
  XL: "cintura 40 cm, largo 104 cm"
};

const buildMeasuresReply = (message: string) => {
  const lower = normalizeText(message);
  const isPolo = lower.includes("polo") || lower.includes("polos");
  const isJogger = lower.includes("jogger") || lower.includes("joggers");

  if (!isPolo && !isJogger) {
    return "¿De qué prenda necesitas medidas: polos o joggers?";
  }

  const measures = isPolo ? POLO_MEASURES : JOGGER_MEASURES;
  const label = isPolo ? "Polos" : "Joggers";
  const lines = Object.entries(measures)
    .map(([t, m]) => `${t}: ${m}`)
    .join(". ");
  return `${label} (medidas en prenda extendida): ${lines}. ¿Qué talla te interesa?`;
};

const applyHighIntentClose = (
  reply: string,
  flags: ReturnType<typeof detectIntents>,
  lastClose: "yape" | "separo" | ""
) => {
  const alreadyClosing = reply.includes("Yape") || reply.toLowerCase().includes("separo");
  if (alreadyClosing) return { reply, nextClose: lastClose };
  if (flags.asksPayment || flags.asksBuy) {
    const { text, next } = pickClose(lastClose);
    return { reply: `${reply} ${text}`, nextClose: next };
  }
  return { reply, nextClose: lastClose };
};

export const generateReply = async (state: ConversationState, message: string) => {
  const corrections = await getCorrectionsMap();
  const flags = detectIntents(message, corrections);
  const objecion = pickObjecion(flags);
  const intencion = setIntencion(flags);
  const tipoCliente = flags.asksWholesale ? "tienda" : state.tipo_cliente;
  const etapa = intencion === "alta" ? "cierre" : state.etapa;
  const lower = normalizeText(message, corrections);
  const asksPolos = lower.includes("polo") || lower.includes("polos");
  const sizeMentioned = /\b(xxl|xl|l|m|s)\b/i.test(lower);

  updateState(state.phone, {
    objecion,
    intencion,
    etapa,
    tipo_cliente: tipoCliente
  });

  if (flags.asksDiscount) {
    const reply =
      "Para descuentos fuertes o volumen grande te atiende un asesor humano. ¿Me pasas tu nombre y cuántas unidades buscas?";
    updateState(state.phone, { lastBotMessage: reply, lastClose: state.lastClose });
    return reply;
  }

  if (flags.asksMeasures) {
    const reply = buildMeasuresReply(message);
    const antiRepeat = applyAntiRepeat(reply, state.lastBotMessage);
    updateState(state.phone, { lastBotMessage: antiRepeat, lastClose: state.lastClose });
    return antiRepeat;
  }

  if (flags.asksSizeDoubt) {
    const reply = "Dime cuánto mides y cuánto pesas y te recomiendo la talla exacta.";
    const antiRepeat = applyAntiRepeat(reply, state.lastBotMessage);
    updateState(state.phone, { lastBotMessage: antiRepeat, lastClose: state.lastClose });
    return antiRepeat;
  }

  if (flags.asksCombo) {
    const reply = await buildComboReply();
    const antiRepeat = applyAntiRepeat(reply, state.lastBotMessage);
    updateState(state.phone, { lastBotMessage: antiRepeat, lastClose: state.lastClose });
    return antiRepeat;
  }

  if (flags.asksDelivery) {
    const reply = "Hacemos delivery. ¿En qué distrito estás?";
    const antiRepeat = applyAntiRepeat(reply, state.lastBotMessage);
    updateState(state.phone, { lastBotMessage: antiRepeat, lastClose: state.lastClose });
    return antiRepeat;
  }

  if (flags.asksCatalog || asksPolos) {
    const reply = await buildCatalogReply(message, sizeMentioned);
    const antiRepeat = applyAntiRepeat(reply, state.lastBotMessage);
    updateState(state.phone, { lastBotMessage: antiRepeat, lastClose: state.lastClose });
    return antiRepeat;
  }

  if (!OPENAI_API_KEY || !OPENAI_MODEL) {
    // Fallback deterministic flow if no LLM credentials.
    const reply = await routeMessage(state, message);
    const antiRepeat = applyAntiRepeat(reply, state.lastBotMessage);
    const closed = applyHighIntentClose(antiRepeat, flags, state.lastClose);
    updateState(state.phone, { lastBotMessage: closed.reply, lastClose: closed.nextClose });
    return closed.reply;
  }

  const client = new OpenAI({ apiKey: OPENAI_API_KEY });
  const catalogSnapshot = await buildCatalogSnapshot();
  const stateSnapshot = JSON.stringify({
    phone: state.phone,
    tipo_cliente: tipoCliente,
    etapa,
    talla: state.talla,
    objecion,
    intencion
  });

  const instructions = `${SYSTEM_PROMPT}

INSTRUCCIONES EXTRA:
- Responde en español peruano neutro, mensajes cortos.
- Siempre termina con una pregunta.
- No inventes stock, precios ni detalles fuera del catálogo dado.
- Si falta info, pregunta antes de recomendar.
- Si el cliente busca descuento fuerte o volumen grande, deriva a humano.
- Respeta la moneda indicada en el catálogo y no conviertas.
- Precios en formato "S/ 59".

ESTADO:
${stateSnapshot}

CATALOGO (JSON):
${catalogSnapshot}`;

  try {
    const response = await client.responses.create({
      model: OPENAI_MODEL,
      instructions,
      input: message,
      max_output_tokens: 220
    });

    const text = response.output_text?.trim();
    if (!text) {
      const fallback = await routeMessage(state, message);
      const antiRepeat = applyAntiRepeat(fallback, state.lastBotMessage);
      const closed = applyHighIntentClose(antiRepeat, flags, state.lastClose);
      updateState(state.phone, { lastBotMessage: closed.reply, lastClose: closed.nextClose });
      return closed.reply;
    }
    const enforced = enforceQuestion(text);
    const antiRepeat = applyAntiRepeat(enforced, state.lastBotMessage);
    const closed = applyHighIntentClose(antiRepeat, flags, state.lastClose);
    updateState(state.phone, { lastBotMessage: closed.reply, lastClose: closed.nextClose });
    return closed.reply;
  } catch (error) {
    console.error("OpenAI error", error);
    const fallback = await routeMessage(state, message);
    const antiRepeat = applyAntiRepeat(fallback, state.lastBotMessage);
    const closed = applyHighIntentClose(antiRepeat, flags, state.lastClose);
    updateState(state.phone, { lastBotMessage: closed.reply, lastClose: closed.nextClose });
    return closed.reply;
  }
};
