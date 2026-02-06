import { listCorrections } from "../catalog/catalogService.js";

let cache: { data: Record<string, string>; expiresAt: number } = {
  data: {},
  expiresAt: 0
};

export const getCorrectionsMap = async () => {
  const now = Date.now();
  if (cache.expiresAt > now) return cache.data;
  const rows = await listCorrections();
  const map: Record<string, string> = {};
  for (const row of rows) {
    if (row.wrong_text && row.correct_text) {
      map[row.wrong_text] = row.correct_text;
    }
  }
  cache = { data: map, expiresAt: now + 60_000 };
  return map;
};
