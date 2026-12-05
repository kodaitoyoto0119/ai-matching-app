import type { VenueSuggestion } from "./types.js";

export type VenueProvider = {
  id: "mock" | "hotpepper" | "google_places";
  suggest(area: string, genreHint?: string): Promise<VenueSuggestion>;
};

export const TOKYO_VENUES: Record<string, VenueSuggestion[]> = {
  渋谷: [
    {
      area: "渋谷",
      name: "代々木公園近くの落ち着いたイタリアン（モック）",
      genre: "イタリアン",
      url: "https://www.google.com/maps/search/?api=1&query=%E6%B8%8B%E8%B0%B7+%E3%82%A4%E3%82%BF%E3%83%AA%E3%82%A2%E3%83%B3",
      note: "初回の食事に選びやすい、会話がしやすい店を想定したモックです。予約はしません。",
    },
  ],
  恵比寿: [
    {
      area: "恵比寿",
      name: "恵比寿ガーデンプレイス周辺の和食（モック）",
      genre: "和食",
      url: "https://www.google.com/maps/search/?api=1&query=%E6%81%B5%E6%AF%94%E5%AF%BF+%E5%92%8C%E9%A3%9F",
      note: "少し大人な雰囲気。予約リンクではなく店舗検索です。",
    },
  ],
  中目黒: [
    {
      area: "中目黒",
      name: "川沿いのカフェ飯（モック）",
      genre: "カフェ",
      url: "https://www.google.com/maps/search/?api=1&query=%E4%B8%AD%E7%9B%AE%E9%BB%92+%E3%82%AB%E3%83%95%E3%82%A7",
      note: "昼間の候補向き。",
    },
  ],
  新宿: [
    {
      area: "新宿",
      name: "新宿御苑前の静かなダイニング（モック）",
      genre: "ダイニング",
      url: "https://www.google.com/maps/search/?api=1&query=%E6%96%B0%E5%AE%BF%E5%BE%A1%E8%8B%91+%E3%83%AC%E3%82%B9%E3%83%88%E3%83%A9%E3%83%B3",
      note: "駅の喧騒から少し離れた想定。",
    },
  ],
  吉祥寺: [
    {
      area: "吉祥寺",
      name: "ハモニカ横丁近くの居酒屋（モック）",
      genre: "居酒屋",
      url: "https://www.google.com/maps/search/?api=1&query=%E5%90%89%E7%A5%A5%E5%AF%BA+%E5%B1%85%E9%85%92%E5%B1%8B",
      note: "カジュアルな初回向け。",
    },
  ],
  表参道: [
    {
      area: "表参道",
      name: "表参道のオーガニック寄りのレストラン（モック）",
      genre: "レストラン",
      url: "https://www.google.com/maps/search/?api=1&query=%E8%A1%A8%E5%8F%82%E9%81%93+%E3%83%AC%E3%82%B9%E3%83%88%E3%83%A9%E3%83%B3",
      note: "散歩がてらの食事向き。",
    },
  ],
  目黒: [
    {
      area: "目黒",
      name: "目黒川近くのフレンチビストロ（モック）",
      genre: "フレンチ",
      url: "https://www.google.com/maps/search/?api=1&query=%E7%9B%AE%E9%BB%92+%E3%83%93%E3%82%B9%E3%83%88%E3%83%AD",
      note: "少し改まった初回向け。",
    },
  ],
  下北沢: [
    {
      area: "下北沢",
      name: "下北沢の小さなカレー店（モック）",
      genre: "カレー",
      url: "https://www.google.com/maps/search/?api=1&query=%E4%B8%8B%E5%8C%97%E6%B2%A2+%E3%82%AB%E3%83%AC%E3%83%BC",
      note: "カジュアルで話しやすい想定。",
    },
  ],
  品川: [
    {
      area: "品川",
      name: "品川駅高輪口の海鮮（モック）",
      genre: "海鮮",
      url: "https://www.google.com/maps/search/?api=1&query=%E5%93%81%E5%B7%9D+%E6%B5%B7%E9%AE%AE",
      note: "終業後に集まりやすい。",
    },
  ],
  池袋: [
    {
      area: "池袋",
      name: "池袋西口のワインバル（モック）",
      genre: "バル",
      url: "https://www.google.com/maps/search/?api=1&query=%E6%B1%A0%E8%A2%8B+%E3%83%AF%E3%82%A4%E3%83%B3%E3%83%90%E3%83%AB",
      note: "交通の便を優先したモック。",
    },
  ],
};

const FALLBACK: VenueSuggestion = {
  area: "渋谷",
  name: "渋谷の会話しやすいレストラン（モック）",
  genre: "レストラン",
  url: "https://www.google.com/maps/search/?api=1&query=%E6%B8%8B%E8%B0%B7+%E3%83%AC%E3%82%B9%E3%83%88%E3%83%A9%E3%83%B3",
  note: "エリアが未設定のときの既定候補です。予約は行いません。",
};

export function pickMeetingArea(a: string, b: string): string {
  if (a === b) return a;
  const mid: Record<string, string> = {
    "渋谷|恵比寿": "代官山",
    "渋谷|新宿": "代々木",
    "目黒|恵比寿": "中目黒",
    "吉祥寺|新宿": "中野",
  };
  return mid[`${a}|${b}`] ?? mid[`${b}|${a}`] ?? a;
}

export function suggestVenueSync(
  area: string,
  salt = 0,
): VenueSuggestion {
  const normalized = normalizeArea(area);
  const list = TOKYO_VENUES[area] ?? (normalized ? TOKYO_VENUES[normalized] : undefined);
  if (!list?.length) return { ...FALLBACK, area: area || FALLBACK.area };
  return list[salt % list.length]!;
}

function normalizeArea(area: string): string | undefined {
  return Object.keys(TOKYO_VENUES).find((k) => area.includes(k));
}
