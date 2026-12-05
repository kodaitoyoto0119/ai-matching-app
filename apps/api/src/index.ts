import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { getStore } from "./db.js";
import { seedDatabase } from "./seed.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = createApp();

app.get("/uploads/:file", async (c) => {
  const file = c.req.param("file");
  if (file.includes("..") || file.includes("/")) {
    return c.json({ error: "invalid" }, 400);
  }
  try {
    const buf = await readFile(path.join(here, "..", "uploads", file));
    const mime = file.endsWith(".png") ? "image/png" : "image/jpeg";
    return new Response(buf, { headers: { "Content-Type": mime } });
  } catch {
    return c.json({ error: "not found" }, 404);
  }
});

const port = Number(process.env.PORT ?? 8787);

async function main() {
  const db = await getStore();
  const rows = await db.query<{ n: number }>(`select count(*)::int as n from users`);
  if (!rows[0]?.n) {
    const n = await seedDatabase();
    console.log(`seeded ${n} users into ${db.kind}`);
  } else {
    console.log(`db ready (${db.kind}) users=${rows[0].n}`);
  }
  serve({ fetch: app.fetch, port, hostname: process.env.API_HOST ?? "0.0.0.0" }, (info) => {
    console.log(`よりそう API http://127.0.0.1:${info.port} (ai via env)`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
