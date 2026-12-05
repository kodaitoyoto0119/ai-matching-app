import { mockProvider } from "./mock.js";
import { grokProviderFromEnv } from "./grok.js";
import type { AiProvider } from "./types.js";

export function createAiProvider(): AiProvider {
  const forced = process.env.AI_PROVIDER;
  const hasKey = Boolean(process.env.XAI_API_KEY);
  if (forced === "mock" || (!forced && !hasKey)) return mockProvider;
  if (forced === "grok" && !hasKey) {
    throw new Error("AI_PROVIDER=grok ですが XAI_API_KEY がありません");
  }
  return grokProviderFromEnv();
}
