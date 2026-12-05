import { describe, expect, it } from "vitest";
import { extractProfileFromText, mergeProfile, emptyProfile } from "./profile.js";

describe("extractProfileFromText", () => {
  it("pulls hobbies, occupation, and looking-for from a pasted summary", () => {
    const text = `
職業：都内のIT企業でプロダクトマネージャー
出身：大阪
趣味はカフェ巡りと映画、週末はサウナ。
価値観は誠実さと仕事との両立。
希望：まずは食事から、真剣な交際も視野。
休日：朝はランニング、夜は読書。
`;
    const extracted = extractProfileFromText(text);
    expect(extracted.occupation).toContain("プロダクトマネージャー");
    expect(extracted.hometown).toContain("大阪");
    expect(extracted.hobbies).toEqual(
      expect.arrayContaining(["カフェ", "映画", "サウナ", "ランニング", "読書"]),
    );
    expect(extracted.values).toEqual(expect.arrayContaining(["誠実", "仕事"]));
    expect(extracted.lookingFor).toMatch(/食事/);
  });
});

describe("mergeProfile", () => {
  it("unions hobbies and keeps earlier fields unless patched", () => {
    const merged = mergeProfile(
      { ...emptyProfile(), occupation: "教師", hobbies: ["映画"] },
      { hobbies: ["カフェ"], lookingFor: "真剣な交際" },
    );
    expect(merged.occupation).toBe("教師");
    expect(merged.hobbies).toEqual(["映画", "カフェ"]);
    expect(merged.lookingFor).toBe("真剣な交際");
  });
});
