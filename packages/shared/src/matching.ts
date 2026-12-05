import { DAILY_CANDIDATE_COUNT } from "./types.js";
import type { CandidateSuggestion, MatchReason, User } from "./types.js";

export type ShownRecord = {
  candidateId: string;
  shownOn: string;
};

const AREA_NEIGHBORS: Record<string, string[]> = {
  渋谷: ["恵比寿", "代官山", "表参道", "中目黒", "原宿"],
  恵比寿: ["渋谷", "代官山", "中目黒", "目黒"],
  中目黒: ["恵比寿", "目黒", "代官山"],
  目黒: ["中目黒", "恵比寿", "白金"],
  新宿: ["代々木", "高田馬場", "渋谷"],
  吉祥寺: ["三鷹", "中野"],
  下北沢: ["渋谷", "代々木", "新宿"],
  表参道: ["原宿", "渋谷", "青山"],
  品川: ["田町", "目黒"],
  池袋: ["目白", "高田馬場"],
};

export function gendersCompatible(a: User, b: User): boolean {
  return a.seeking.includes(b.gender) && b.seeking.includes(a.gender);
}

export function overlap(a: string[], b: string[]): string[] {
  const setB = new Set(b);
  return a.filter((x) => setB.has(x));
}

export function areaAffinity(a: string, b: string): number {
  if (a === b) return 24;
  const neighbors = AREA_NEIGHBORS[a] ?? [];
  if (neighbors.includes(b)) return 14;
  return 4;
}

export function scorePair(
  viewer: User,
  other: User,
): { score: number; reasons: MatchReason[] } {
  const reasons: MatchReason[] = [];
  let score = 10;

  const hobbies = overlap(viewer.profile.hobbies, other.profile.hobbies);
  if (hobbies.length) {
    score += hobbies.length * 14;
    reasons.push({
      label: "趣味が近い",
      detail: `${hobbies.slice(0, 3).join("・")}が共通`,
    });
  }

  const values = overlap(viewer.profile.values, other.profile.values);
  if (values.length) {
    score += values.length * 12;
    reasons.push({
      label: "大事にしていることが似ている",
      detail: values.slice(0, 2).join("・"),
    });
  }

  const areaScore = areaAffinity(viewer.area, other.area);
  score += areaScore;
  if (areaScore >= 24) {
    reasons.push({
      label: "同じエリア",
      detail: `${other.area}在住で、会いやすい距離`,
    });
  } else if (areaScore >= 14) {
    reasons.push({
      label: "近いエリア",
      detail: `${viewer.area}と${other.area}は移動しやすい`,
    });
  }

  const ageGap = Math.abs(viewer.age - other.age);
  if (ageGap <= 3) {
    score += 10;
    reasons.push({
      label: "年代が近い",
      detail: `${other.age}歳`,
    });
  } else if (ageGap <= 6) {
    score += 4;
  }

  if (
    viewer.profile.lookingFor &&
    other.profile.lookingFor &&
    lookingForCompatible(viewer.profile.lookingFor, other.profile.lookingFor)
  ) {
    score += 8;
    reasons.push({
      label: "交際の温度感が近い",
      detail: other.profile.lookingFor.slice(0, 40),
    });
  }

  if (reasons.length === 0) {
    reasons.push({
      label: "プロフィールの雰囲気",
      detail: `${other.area}在住の${other.age}歳。話してみると広がりそう`,
    });
  }

  return { score, reasons: reasons.slice(0, 3) };
}

export function selectDailyCandidates(
  viewer: User,
  pool: User[],
  shown: ShownRecord[],
  options?: { count?: number; today?: string },
): CandidateSuggestion[] {
  const count = options?.count ?? DAILY_CANDIDATE_COUNT;
  const today = options?.today ?? new Date().toISOString().slice(0, 10);
  const recent = new Set(
    shown
      .filter((s) => daysBetween(s.shownOn, today) <= 7)
      .map((s) => s.candidateId),
  );

  return pool
    .filter((u) => u.id !== viewer.id)
    .filter((u) => gendersCompatible(viewer, u))
    .map((user) => {
      const { score, reasons } = scorePair(viewer, user);
      const recencyPenalty = recent.has(user.id) ? 40 : 0;
      return { user, score: score - recencyPenalty, reasons };
    })
    .sort((a, b) => b.score - a.score || a.user.id.localeCompare(b.user.id))
    .slice(0, count);
}

function lookingForCompatible(a: string, b: string): boolean {
  const serious = /真剣|結婚|長く/;
  const casual = /まずは|食事|友達/;
  if (serious.test(a) && serious.test(b)) return true;
  if (casual.test(a) && casual.test(b)) return true;
  return false;
}

function daysBetween(from: string, to: string): number {
  const a = Date.parse(from);
  const b = Date.parse(to);
  return Math.abs(b - a) / 86_400_000;
}
