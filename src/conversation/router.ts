import { listItems } from "../catalog/catalogService.js";
import { detectIntents } from "./intents.js";
import { updateState } from "./stateStore.js";
import { ConversationState, Objecion } from "./types.js";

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

export const routeMessage = async (state: ConversationState, message: string): Promise<string> => {
  const flags = detectIntents(message);
  const objecion = pickObjecion(flags);
  const intencion = setIntencion(flags);

  const tipoCliente = flags.asksWholesale ? "tienda" : state.tipo_cliente;
  const etapa = intencion === "alta" ? "cierre" : state.etapa;

  updateState(state.phone, {
    objecion,
    intencion,
    etapa,
    tipo_cliente: tipoCliente
  });

  if (flags.greeting) {
    return "Hola 👋 ¿Buscas algo para ti o para tu tienda?";
  }

  if (flags.asksDiscount) {
    return "Para descuentos fuertes o volumen grande te atiende un asesor humano. ¿Me pasas tu nombre y cuántas unidades buscas?";
  }

  if (flags.asksWholesale || tipoCliente === "tienda") {
    return "Para tienda manejamos precios especiales por cantidad. ¿Cuántas unidades buscas?";
  }

  if (flags.asksDelivery) {
    return "Hacemos entregas coordinadas según zona y horario. ¿En qué distrito estás?";
  }

  if (flags.asksStyle) {
    return "Manejamos oversize y fit normal. ¿Cuál prefieres y en qué talla?";
  }

  if (flags.asksSize) {
    return "Dime cuánto mides y cuánto pesas y te recomiendo la talla exacta, ¿cuánto mides y pesas?";
  }

  if (flags.asksQuality) {
    return "Es ropa urbana para uso diario, tela firme y costuras bien hechas. ¿Qué tipo de prenda te interesa?";
  }

  if (flags.asksTrust) {
    return "Trabajamos como tienda local y aceptamos Yape, transferencia o efectivo. ¿Qué prenda buscas?";
  }

  if (flags.asksOriginal) {
    return "Trabajamos como tienda local y cuidamos la calidad de las prendas. ¿Qué modelo estás buscando?";
  }

  if (flags.asksPrice) {
    const lower = message.toLowerCase();
    if (lower.includes("hoodie")) {
      const items = await listItems();
      const hoodies = items.filter((item) => item.nombre.toLowerCase().includes("hoodie"));
      if (hoodies.length > 0) {
        const summary = hoodies
          .map((item) => `${item.nombre} S/ ${item.precio}`)
          .join(", ");
        return `Hoodies disponibles: ${summary}. ¿Cuál te interesa y en qué talla?`;
      }
    }
    return "Depende del modelo, también tenemos opciones desde S/ 20. ¿Qué prenda buscas y en qué talla?";
  }

  if (flags.asksPayment) {
    return "Aceptamos Yape, transferencia o efectivo. ¿Pagas por Yape o transferencia?";
  }

  return "Cuéntame qué prenda buscas (polos, joggers, casacas) y si la quieres oversize o normal, ¿qué prefieres?";
};
