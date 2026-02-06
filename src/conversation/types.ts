export type TipoCliente = "personal" | "tienda" | "unknown";
export type Etapa = "apertura" | "calificacion" | "objecion" | "cierre";
export type Objecion = "talla" | "calidad" | "confianza" | "precio" | "original" | "none";
export type Intencion = "baja" | "media" | "alta";

export interface ConversationState {
  phone: string;
  tipo_cliente: TipoCliente;
  etapa: Etapa;
  talla: "S" | "M" | "L" | "XL" | "";
  objecion: Objecion;
  intencion: Intencion;
  lastMessageAt: number;
  lastBotMessage: string;
  lastClose: "yape" | "separo" | "";
  paymentStatus: "none" | "pending" | "confirmed";
  catalogShownAt?: number;
  lastCatalogType?: "polo" | "catalog" | "";
  lastCatalogItems?: Array<{ name: string; price: number }>;
}

export interface IntentFlags {
  asksPrice: boolean;
  asksSize: boolean;
  asksPayment: boolean;
  asksQuality: boolean;
  asksTrust: boolean;
  asksOriginal: boolean;
  asksWholesale: boolean;
  asksDiscount: boolean;
  asksDelivery: boolean;
  asksStyle: boolean;
  asksBuy: boolean;
  asksCatalog: boolean;
  asksCombo: boolean;
  asksMeasures: boolean;
  asksSizeDoubt: boolean;
  saysPaid: boolean;
  greeting: boolean;
}
