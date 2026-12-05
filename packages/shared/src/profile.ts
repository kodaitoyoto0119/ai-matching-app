import type { Gender, StructuredProfile } from "./types.js";

const HOBBY_KEYWORDS = [
  "カフェ",
  "コーヒー",
  "映画",
  "音楽",
  "ライブ",
  "ランニング",
  "ジム",
  "ヨガ",
  "登山",
  "旅行",
  "温泉",
  "料理",
  "読書",
  "美術館",
  "ゲーム",
  "サウナ",
  "キャンプ",
  "写真",
  "ワイン",
  "日本酒",
  "ラーメン",
  "サッカー",
  "野球",
  "フェス",
  "アニメ",
];

const VALUE_KEYWORDS = [
  "誠実",
  "仕事",
  "成長",
  "家族",
  "自立",
  "穏やか",
  "笑い",
  "健康",
  "丁寧",
  "時間",
  "約束",
  "好奇心",
  "安定",
  "挑戦",
];

export function emptyProfile(): StructuredProfile {
  return { hobbies: [], values: [], extra: {} };
}

export function mergeProfile(
  current: StructuredProfile,
  patch: Partial<StructuredProfile>,
): StructuredProfile {
  return {
    occupation: patch.occupation ?? current.occupation,
    hometown: patch.hometown ?? current.hometown,
    hobbies: unique([
      ...current.hobbies,
      ...(patch.hobbies ?? []),
    ]),
    values: unique([...current.values, ...(patch.values ?? [])]),
    lifestyle: patch.lifestyle ?? current.lifestyle,
    lookingFor: patch.lookingFor ?? current.lookingFor,
    selfIntro: patch.selfIntro ?? current.selfIntro,
    photoNotes: patch.photoNotes ?? current.photoNotes,
    extra: { ...current.extra, ...(patch.extra ?? {}) },
  };
}

export function extractProfileFromText(text: string): Partial<StructuredProfile> {
  const hobbies = HOBBY_KEYWORDS.filter((k) => text.includes(k));
  const values = VALUE_KEYWORDS.filter((k) => text.includes(k));
  const occupation = matchAfter(text, /(?:職業|仕事|職種)[：:\s]*([^\n。]+)/);
  const hometown = matchAfter(text, /(?:出身|地元)[：:\s]*([^\n。]+)/);
  const lookingFor = matchAfter(
    text,
    /(?:希望|相手に求めること|恋愛観)[：:\s]*([^\n]+)/,
  );
  const lifestyle = matchAfter(
    text,
    /(?:休日|ライフスタイル|生活)[：:\s]*([^\n]+)/,
  );

  return {
    occupation: occupation?.slice(0, 80),
    hometown: hometown?.slice(0, 40),
    hobbies,
    values,
    lookingFor: lookingFor?.slice(0, 200),
    lifestyle: lifestyle?.slice(0, 200),
    selfIntro: text.trim().slice(0, 1200),
  };
}

export function parseGender(raw: string | undefined): Gender | undefined {
  if (!raw) return undefined;
  if (/女|female|woman/i.test(raw)) return "female";
  if (/男|male|man/i.test(raw) && !/非|ノンバイナリ/i.test(raw)) return "male";
  if (/ノンバイナリ|non-?binary|その他/i.test(raw)) return "nonbinary";
  return undefined;
}

function matchAfter(text: string, re: RegExp): string | undefined {
  const m = text.match(re);
  const value = m?.[1]?.trim();
  return value || undefined;
}

function unique(items: string[]): string[] {
  return [...new Set(items.filter(Boolean))];
}
