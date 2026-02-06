import { ConversationState } from "./types.js";

const stateMap = new Map<string, ConversationState>();

export const getState = (phone: string): ConversationState => {
  const existing = stateMap.get(phone);
  if (existing) {
    return existing;
  }
  const created: ConversationState = {
    phone,
    tipo_cliente: "unknown",
    etapa: "apertura",
    talla: "",
    objecion: "none",
    intencion: "baja",
    lastMessageAt: Date.now(),
    lastBotMessage: "",
    lastClose: "",
    paymentStatus: "none",
    catalogShownAt: 0,
    lastCatalogType: "",
    lastCatalogItems: []
  };
  stateMap.set(phone, created);
  return created;
};

export const updateState = (phone: string, patch: Partial<ConversationState>) => {
  const current = getState(phone);
  const next = { ...current, ...patch, lastMessageAt: Date.now() };
  stateMap.set(phone, next);
  return next;
};

export const clearState = (phone: string) => {
  stateMap.delete(phone);
};
