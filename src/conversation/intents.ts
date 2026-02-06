import { IntentFlags } from "./types.js";

const includesAny = (text: string, needles: string[]) => needles.some((n) => text.includes(n));

const matchesAny = (text: string, patterns: RegExp[]) => patterns.some((p) => p.test(text));

const levenshtein = (a: string, b: string) => {
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
};

const FUZZY_KEYWORDS = [
  "polo",
  "polos",
  "polera",
  "poleras",
  "hoodie",
  "jogger",
  "joggers",
  "delivery",
  "entrega",
  "talla",
  "precio",
  "stock",
  "combo",
  "combos",
  "mayorista"
];

const fuzzyNormalizeTokens = (text: string) => {
  const tokens = text.split(/\s+/).map((t) => t.trim());
  const next = tokens.map((tok) => {
    if (tok.length < 4) return tok;
    let best = tok;
    let bestScore = 99;
    for (const kw of FUZZY_KEYWORDS) {
      const score = levenshtein(tok, kw);
      if (score < bestScore) {
        bestScore = score;
        best = kw;
      }
    }
    return bestScore <= 1 ? best : tok;
  });
  return next.join(" ");
};

export const normalizeText = (input: string, dynamicCorrections?: Record<string, string>) => {
  let text = input.toLowerCase();
  const replacements: Array<[RegExp, string]> = [
    [/\bpols\b/g, "polos"],
    [/\bpoloz\b/g, "polos"],
    [/\bpreccio\b/g, "precio"],
    [/\bdeliveri\b/g, "delivery"],
    [/\bdelibery\b/g, "delivery"],
    [/\bdeliberi\b/g, "delivery"],
    [/\bentregaa\b/g, "entrega"],
    [/\btallas\b/g, "talla"]
  ];
  for (const [pattern, value] of replacements) {
    text = text.replace(pattern, value);
  }
  if (dynamicCorrections) {
    for (const [wrong, correct] of Object.entries(dynamicCorrections)) {
      if (!wrong) continue;
      const pattern = new RegExp(`\\b${wrong}\\b`, "g");
      text = text.replace(pattern, correct);
    }
  }
  return fuzzyNormalizeTokens(text);
};

export const detectIntents = (message: string, dynamicCorrections?: Record<string, string>): IntentFlags => {
  const text = normalizeText(message, dynamicCorrections);
  const sizePatterns = [
    /\b(talla|mido|peso|medida)\b/i,
    /\b(xxl|xl|l|m|s)\b/i
  ];
  const doubtPatterns = [
    /me (?:queda|quedará|quedara)\b/i,
    /me (?:ira|irá)\b/i,
    /(?:que|qué) talla (?:soy|seria|sería)\b/i,
    /\b(?:xl|l|m|s)\b.*(?:estaria|estaría) bien/i
  ];

  return {
    asksPrice: includesAny(text, ["precio", "cuesta", "costo", "cuanto", "s/"]),
    asksSize: matchesAny(text, sizePatterns),
    asksPayment: includesAny(text, ["pago", "yape", "transfer", "efectivo"]),
    asksQuality: includesAny(text, ["calidad", "tela", "costura", "material"]),
    asksTrust: includesAny(text, ["confio", "confianza", "seguro", "estafa", "tienda"]),
    asksOriginal: includesAny(text, ["original", "pirata", "imitacion", "réplica", "replica"]),
    asksWholesale: includesAny(text, ["mayorista", "por mayor", "tienda", "revender", "reventa"]),
    asksDiscount: includesAny(text, ["descuento", "rebaja", "más barato", "mas barato", "negociar", "oferta"]),
    asksDelivery: includesAny(text, [
      "envio",
      "envío",
      "delivery",
      "deliberi",
      "entrega",
      "llega",
      "llegada"
    ]),
    asksStyle: includesAny(text, ["estilo", "oversize", "normal", "fit", "slim"]),
    asksBuy: includesAny(text, ["lo llevo", "quiero comprar", "comprar", "separa", "separar", "confirmo", "listo"]),
    asksCatalog: includesAny(text, ["modelos", "productos", "tienes", "ver", "mostrar", "catalogo", "catálogo"]),
    asksCombo: includesAny(text, ["combo", "combos", "pack", "packs"]),
    asksMeasures: includesAny(text, ["medida", "medidas", "dimension", "dimensión", "tamaño", "ancho", "largo", "cintura"]),
    asksSizeDoubt: matchesAny(text, doubtPatterns),
    saysPaid: includesAny(text, ["ya pague", "ya pagué", "pague", "pagué", "pagado", "transferi", "transferí", "yapee", "yapeé"]),
    greeting: includesAny(text, ["hola", "buenas", "buenos", "hey", "que tal", "qué tal"])
  };
};
