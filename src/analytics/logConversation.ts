import { promises as fs } from "fs";
import path from "path";

const LOG_PATH = process.env.LOG_PATH || "data/conversations.jsonl";

export type ConversationLog = {
  ts: string;
  phone: string;
  inbound: string;
  reply: string;
  state: Record<string, unknown>;
  intents: Record<string, boolean>;
  resultado: "pendiente" | "humano";
};

const ensureDir = async (filePath: string) => {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
};

export const logConversation = async (entry: ConversationLog) => {
  await ensureDir(LOG_PATH);
  const line = JSON.stringify(entry);
  await fs.appendFile(LOG_PATH, `${line}\n`, "utf-8");
};
