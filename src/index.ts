import "dotenv/config";
import express from "express";
import { webhookHandler, verifyWebhook } from "./whatsapp/webhook.js";

const app = express();
const port = Number(process.env.PORT || 3000);

app.get("/health", (_req, res) => {
  res.status(200).json({ ok: true });
});

// WhatsApp verification (GET)
app.get("/webhook", verifyWebhook);

// WhatsApp message delivery (POST)
app.post("/webhook", express.json({ limit: "2mb" }), webhookHandler);

app.listen(port, () => {
  console.log(`WhatsApp sales bot listening on :${port}`);
});
