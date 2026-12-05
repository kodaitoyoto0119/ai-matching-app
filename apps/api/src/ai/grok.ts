import { extractProfileFromText } from "@yorisou/shared";
import type { AiProvider, ProfileChatInput, ProfileChatResult } from "./types.js";

const DEFAULT_BASE = "https://api.x.ai/v1";
const DEFAULT_MODEL = "grok-4-1-fast-non-reasoning";

export function grokProviderFromEnv(): AiProvider {
  const apiKey = process.env.XAI_API_KEY ?? "";
  const base = (process.env.XAI_API_BASE ?? DEFAULT_BASE).replace(/\/$/, "");
  const model = process.env.XAI_MODEL ?? DEFAULT_MODEL;

  return {
    id: "grok",
    async profileChat(input: ProfileChatInput): Promise<ProfileChatResult> {
      const fallbackPatch = extractProfileFromText(
        input.importText?.trim() || input.userMessage,
      );
      const system = [
        input.personality.systemPrompt,
        "必ず日本語。プロフィール項目（職業、出身、趣味、価値観、希望する関係、生活リズム）を会話から埋める。",
        "ユーザーが長文を貼ったら抽出して確認する。一度に質問は1つ。",
        "出力の最後に JSON だけを ```json ブロックで付ける。形: {\"occupation\":\"\",\"hometown\":\"\",\"hobbies\":[],\"values\":[],\"lifestyle\":\"\",\"lookingFor\":\"\",\"selfIntro\":\"\"}",
        `現在のプロフィール: ${JSON.stringify(input.currentProfile)}`,
      ].join("\n");

      const messages = [
        { role: "system" as const, content: system },
        ...input.history.filter((m) => m.role !== "system"),
        {
          role: "user" as const,
          content: input.importText
            ? `以下の自己紹介文からプロフィールを抽出して、確認と次の質問をしてください。\n\n${input.importText}`
            : input.userMessage,
        },
      ];

      const data = await chatCompletions(base, apiKey, model, messages);
      const content = data.choices?.[0]?.message?.content ?? "うまく聞き取れませんでした。もう一度お願いします。";
      const profilePatch = {
        ...fallbackPatch,
        ...parseJsonBlock(content),
      };
      return {
        provider: "grok",
        reply: stripJsonBlock(content),
        profilePatch,
      };
    },
    async politeDecline({ candidateName, personality }) {
      const data = await chatCompletions(base, apiKey, model, [
        {
          role: "system",
          content: `${personality.systemPrompt}\n相手に直接送る短いお断り文を1つ。 conveniences や連絡先は書かない。80字以内。`,
        },
        {
          role: "user",
          content: `${candidateName}さんへの丁寧な見送り文。`,
        },
      ]);
      return (
        data.choices?.[0]?.message?.content?.trim() ??
        "今回は見送らせてください。ご縁がありますように。"
      );
    },
    async photoImpression(captionHint: string) {
      const data = await chatCompletions(base, apiKey, model, [
        {
          role: "system",
          content: "写真の印象を日本語で1文。外見を採点せず、雰囲気と好みの手がかりだけ。",
        },
        { role: "user", content: captionHint || "カジュアルな写真" },
      ]);
      return data.choices?.[0]?.message?.content?.trim() ?? captionHint;
    },
  };
}

async function chatCompletions(
  base: string,
  apiKey: string,
  model: string,
  messages: { role: "system" | "user" | "assistant"; content: string }[],
) {
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, messages, temperature: 0.6 }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`xAI API error ${res.status}: ${body.slice(0, 400)}`);
  }
  return (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
}

function parseJsonBlock(text: string): Record<string, unknown> {
  const m = text.match(/```json\s*([\s\S]*?)```/);
  if (!m?.[1]) return {};
  try {
    return JSON.parse(m[1]) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function stripJsonBlock(text: string): string {
  return text.replace(/```json\s*[\s\S]*?```/g, "").trim();
}
