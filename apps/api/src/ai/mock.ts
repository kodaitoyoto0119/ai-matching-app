import { extractProfileFromText, mergeProfile } from "@yorisou/shared";
import type { StructuredProfile } from "@yorisou/shared";
import type { AiProvider, ProfileChatInput, ProfileChatResult } from "./types.js";

const QUESTIONS: { key: keyof StructuredProfile | "hobbies" | "values"; ask: string }[] =
  [
    { key: "occupation", ask: "いまの仕事や働き方を、ざっくり教えてください。" },
    { key: "hometown", ask: "出身はどちらですか？" },
    { key: "hobbies", ask: "休日にやっていること、趣味はありますか？" },
    { key: "values", ask: "人付き合いで大事にしていることは何でしょう。" },
    { key: "lookingFor", ask: "いま探している関係性に近いものを教えてください。" },
    { key: "lifestyle", ask: "平日の夜や週末の過ごし方は、どんな感じですか？" },
  ];

export const mockProvider: AiProvider = {
  id: "mock",
  async profileChat(input: ProfileChatInput): Promise<ProfileChatResult> {
    const source = input.importText?.trim() || input.userMessage;
    const extracted = extractProfileFromText(source);
    if (input.photoNotes) {
      extracted.photoNotes = input.photoNotes;
    }
    const merged = mergeProfile(input.currentProfile, extracted);
    const next = nextQuestion(merged);
    const greeting = input.personality.id === "straight" ? "" : "了解しました。";

    if (input.importText?.trim()) {
      return {
        provider: "mock",
        profilePatch: extracted,
        reply: `${greeting}貼ってくれた文章から、職業・趣味・希望を取り込みました。\n足りないところだけ確認します。\n\n${next}`,
      };
    }

    return {
      provider: "mock",
      profilePatch: extracted,
      reply: `${summarizeHeard(input.userMessage, input.personality.id)}\n\n${next}`,
    };
  },
  async politeDecline({ candidateName, personality }) {
    if (personality.id === "straight") {
      return `${candidateName}さんとは今回見送ります。ご縁があればまた。`;
    }
    return `${candidateName}さんへのお断りは、短い丁寧な文面でお伝えします。「今回は見送らせてください。素敵な出会いがありますように」という内容です。相手にはAIから届き、あなたから直接メッセージは行きません。`;
  },
  async photoImpression(captionHint: string) {
    return captionHint
      ? `写真から、${captionHint}といった雰囲気を覚えました。`
      : "写真の雰囲気（服装・場所の傾向）をプロフィールに残しました。";
  },
};

function nextQuestion(profile: StructuredProfile): string {
  const missing = QUESTIONS.find((q) => {
    if (q.key === "hobbies") return profile.hobbies.length === 0;
    if (q.key === "values") return profile.values.length === 0;
    return !profile[q.key];
  });
  if (!missing) {
    return "一通り聞けました。今日の3人の提案はホームから見られます。写真がまだなら、最大9枚まで追加できます。";
  }
  return missing.ask;
}

function summarizeHeard(
  message: string,
  personalityId: string,
): string {
  const clipped = message.replace(/\s+/g, " ").slice(0, 60);
  if (personalityId === "playful") {
    return `メモしました。「${clipped}」ですね。`;
  }
  if (personalityId === "straight") {
    return "記録しました。";
  }
  return `ありがとうございます。「${clipped}」として覚えておきます。`;
}
