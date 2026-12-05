import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { resetPgliteForTests } from "./db.js";
import { seedDatabase } from "./seed.js";
import { SEED_USERS } from "./seed-data.js";

describe("API MVP", () => {
  const app = createApp();

  beforeAll(async () => {
    await resetPgliteForTests();
    await seedDatabase();
  });

  it("seeds about twenty demo people plus the login user", () => {
    expect(SEED_USERS.length).toBeGreaterThanOrEqual(20);
    expect(SEED_USERS.some((u) => u.gender === "female" && u.seeking.includes("female"))).toBe(
      true,
    );
    expect(SEED_USERS.some((u) => u.gender === "male" && u.seeking.includes("male"))).toBe(
      true,
    );
  });

  it("health and demo login work", async () => {
    const health = await app.request("/health");
    expect(health.status).toBe(200);
    const body = await health.json();
    expect(body.ok).toBe(true);
    expect(body.ai).toBe("mock");

    const login = await app.request("/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "user_demo" }),
    });
    expect(login.status).toBe(200);
    const logged = await login.json();
    expect(logged.user.displayName).toBe("みなと");
  });

  it("builds a profile from a pasted ChatGPT-style summary", async () => {
    const res = await app.request("/chat/profile", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Demo-User-Id": "user_demo",
      },
      body: JSON.stringify({
        importText:
          "職業：デザイナー\n出身：東京\n趣味はカフェと映画。価値観は誠実。希望：真剣な交際。",
      }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.profile.occupation).toMatch(/デザイナー/);
    expect(body.profile.hobbies).toEqual(expect.arrayContaining(["カフェ", "映画"]));
    expect(body.reply).toMatch(/./);
  });

  it("returns three gender-compatible daily candidates", async () => {
    const res = await app.request("/proposals/today", {
      headers: { "X-Demo-User-Id": "user_demo" },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items).toHaveLength(3);
    for (const item of body.items) {
      expect(item.candidate.gender).toBe("female");
      expect(item.reasons.length).toBeGreaterThan(0);
    }
  });

  it("proposes slots and a venue, and requires explicit approval", async () => {
    const today = await app.request("/proposals/today", {
      headers: { "X-Demo-User-Id": "user_demo" },
    });
    const { items } = await today.json();
    const interest = await app.request(`/proposals/${items[0].id}/interest`, {
      method: "POST",
      headers: { "X-Demo-User-Id": "user_demo" },
    });
    expect(interest.status).toBe(200);
    const { meeting } = await interest.json();
    expect(meeting.status).toBe("pending_approval");
    expect(meeting.slots.length).toBeGreaterThan(0);
    expect(meeting.venue.url).toMatch(/^https:\/\//);

    const approve = await app.request(`/meetings/${meeting.id}/approve`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Demo-User-Id": "user_demo",
      },
      body: JSON.stringify({ slotIndex: 0 }),
    });
    expect(approve.status).toBe(200);
    const done = await approve.json();
    expect(done.status).toBe("approved");
  });
});
