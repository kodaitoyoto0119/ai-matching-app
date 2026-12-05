import { describe, expect, it } from "vitest";
import {
  gendersCompatible,
  scorePair,
  selectDailyCandidates,
} from "./matching.js";
import { emptyProfile } from "./profile.js";
import type { Gender, User } from "./types.js";

function user(
  partial: Partial<User> & {
    id: string;
    gender: Gender;
    seeking: Gender[];
  },
): User {
  return {
    displayName: partial.displayName ?? partial.id,
    age: partial.age ?? 27,
    area: partial.area ?? "渋谷",
    personalityId: "concierge",
    availability: { weekdays: [6], timeBand: "evening" },
    profile: {
      ...emptyProfile(),
      hobbies: partial.profile?.hobbies ?? ["カフェ", "映画"],
      values: partial.profile?.values ?? ["誠実"],
      lookingFor: partial.profile?.lookingFor,
    },
    photoUrls: [],
    ...partial,
  };
}

describe("gendersCompatible", () => {
  it("matches opposite-sex when both seek each other", () => {
    const a = user({ id: "a", gender: "male", seeking: ["female"] });
    const b = user({ id: "b", gender: "female", seeking: ["male"] });
    expect(gendersCompatible(a, b)).toBe(true);
  });

  it("matches same-sex when both seek each other", () => {
    const a = user({ id: "a", gender: "female", seeking: ["female"] });
    const b = user({ id: "b", gender: "female", seeking: ["female"] });
    expect(gendersCompatible(a, b)).toBe(true);
  });

  it("rejects one-way interest", () => {
    const a = user({ id: "a", gender: "male", seeking: ["female"] });
    const b = user({ id: "b", gender: "female", seeking: ["female"] });
    expect(gendersCompatible(a, b)).toBe(false);
  });
});

describe("selectDailyCandidates", () => {
  const viewer = user({
    id: "me",
    gender: "male",
    seeking: ["female"],
    area: "渋谷",
    profile: {
      ...emptyProfile(),
      hobbies: ["カフェ", "映画"],
      values: ["誠実"],
      lookingFor: "真剣な交際",
    },
  });

  const pool = [
    user({
      id: "f1",
      gender: "female",
      seeking: ["male"],
      area: "渋谷",
      profile: {
        ...emptyProfile(),
        hobbies: ["カフェ", "映画"],
        values: ["誠実"],
        lookingFor: "長く付き合える人",
      },
    }),
    user({
      id: "f2",
      gender: "female",
      seeking: ["male"],
      area: "池袋",
      age: 34,
      profile: {
        ...emptyProfile(),
        hobbies: ["ゲーム"],
        values: ["挑戦"],
      },
    }),
    user({
      id: "f3",
      gender: "female",
      seeking: ["male"],
      area: "恵比寿",
      profile: {
        ...emptyProfile(),
        hobbies: ["映画"],
        values: ["誠実"],
      },
    }),
    user({
      id: "f4",
      gender: "female",
      seeking: ["male"],
      area: "表参道",
      profile: {
        ...emptyProfile(),
        hobbies: ["カフェ"],
        values: ["時間"],
      },
    }),
    user({
      id: "m1",
      gender: "male",
      seeking: ["female"],
    }),
    viewer,
  ];

  it("returns three compatible people and never the viewer", () => {
    const picked = selectDailyCandidates(viewer, pool, [], {
      today: "2026-04-01",
    });
    expect(picked).toHaveLength(3);
    expect(picked.every((p) => p.user.gender === "female")).toBe(true);
    expect(picked.some((p) => p.user.id === "me")).toBe(false);
    expect(picked.some((p) => p.user.id === "m1")).toBe(false);
  });

  it("ranks shared hobbies and area above a weak match", () => {
    const picked = selectDailyCandidates(viewer, pool, [], {
      today: "2026-04-01",
    });
    expect(picked[0]?.user.id).toBe("f1");
  });

  it("penalizes people shown in the last week", () => {
    const fresh = selectDailyCandidates(viewer, pool, [], {
      today: "2026-04-08",
    });
    const penalized = selectDailyCandidates(
      viewer,
      pool,
      [{ candidateId: "f1", shownOn: "2026-04-06" }],
      { today: "2026-04-08" },
    );
    expect(fresh[0]?.user.id).toBe("f1");
    expect(penalized[0]?.user.id).not.toBe("f1");
  });
});

describe("scorePair", () => {
  it("always supplies at least one reason", () => {
    const a = user({ id: "a", gender: "male", seeking: ["female"] });
    const b = user({
      id: "b",
      gender: "female",
      seeking: ["male"],
      area: "吉祥寺",
      profile: emptyProfile(),
    });
    const { reasons } = scorePair(a, b);
    expect(reasons.length).toBeGreaterThan(0);
  });
});
