import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaSql = readFileSync(path.join(here, "schema.sql"), "utf8");

export type SqlQuery = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<Record<string, unknown>[]>;

type PgLite = PGlite;

let pglite: PgLite | undefined;
let pg: ReturnType<typeof postgres> | undefined;

export async function getStore(): Promise<{
  kind: "pglite" | "postgres";
  query: <T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ) => Promise<T[]>;
}> {
  const url = process.env.DATABASE_URL;
  if (url) {
    if (!pg) {
      pg = postgres(url, { max: 5 });
      await pg.unsafe(schemaSql);
    }
    return {
      kind: "postgres",
      query: async (text, params = []) => {
        const rows = await pg!.unsafe(text, params as never[]);
        return rows as unknown as Record<string, unknown>[] as never;
      },
    };
  }

  if (!pglite) {
    const dataDir = path.join(here, "..", "data", "yorisou");
    await mkdir(dataDir, { recursive: true });
    pglite = new PGlite(dataDir);
    await pglite.exec(schemaSql);
  }
  return {
    kind: "pglite",
    query: async (text, params = []) => {
      const result = await pglite!.query(text, params);
      return result.rows as never;
    },
  };
}

export async function resetPgliteForTests(): Promise<void> {
  pglite = new PGlite();
  await pglite.exec(schemaSql);
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}
