import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  AGENT_PERSONALITIES,
  DAILY_CANDIDATE_COUNT,
  MAX_PHOTOS,
  getPersonality,
  mergeProfile,
  proposeTimeSlots,
  selectDailyCandidates,
  suggestVenueSync,
  type ChatMessage,
  type Gender,
  type MeetingStatus,
  type ProposalStatus,
  type StructuredProfile,
  type TimeSlot,
  type VenueSuggestion,
} from "@yorisou/shared";
import { createAiProvider } from "./ai/factory.js";
import { calendarFromEnv } from "./calendar/index.js";
import { getStore, newId } from "./db.js";
import { seedDatabase } from "./seed.js";
import { pickMeetingArea } from "./venues/index.js";
import {
  getUser,
  listBlockedIds,
  listUsersExcept,
  upsertUser,
} from "./users.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(here, "..", "uploads");

type Variables = { userId: string };

export function createApp() {
  const app = new Hono<{ Variables: Variables }>();
  const ai = createAiProvider();

  app.use(
    "*",
    cors({
      origin: "*",
      allowHeaders: ["Content-Type", "X-Demo-User-Id"],
      allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    }),
  );

  app.get("/health", async (c) => {
    const db = await getStore();
    return c.json({
      ok: true,
      db: db.kind,
      ai: ai.id,
      calendar: calendarFromEnv().id,
    });
  });

  app.post("/dev/seed", async (c) => {
    const n = await seedDatabase();
    return c.json({ seeded: n });
  });

  app.get("/agent/personalities", (c) => c.json({ personalities: AGENT_PERSONALITIES }));

  app.post("/auth/demo", async (c) => {
    const body = await c.req.json<{ userId?: string }>().catch(() => ({ userId: undefined }));
    const userId = body.userId ?? "user_demo";
    const user = await getUser(userId);
    if (!user) return c.json({ error: "ユーザーが見つかりません" }, 404);
    return c.json({
      token: `demo:${user.id}`,
      user,
      note: "MVPの認証スタブです。Sign in with Apple を後で接続します。",
    });
  });

  app.use(async (c, next) => {
    c.set("userId", c.req.header("X-Demo-User-Id") ?? "user_demo");
    await next();
  });

  app.get("/me", async (c) => {
    const user = await getUser(c.get("userId"));
    if (!user) return c.json({ error: "未ログイン" }, 401);
    return c.json({ user });
  });

  app.patch("/me", async (c) => {
    const existing = await requireUser(c);
    if (!existing) return c.json({ error: "未ログイン" }, 401);
    const body = await c.req.json<Partial<{
      displayName: string;
      age: number;
      gender: Gender;
      seeking: Gender[];
      area: string;
      personalityId: string;
      availability: typeof existing.availability;
      profile: Partial<StructuredProfile>;
    }>>();
    const next = {
      ...existing,
      displayName: body.displayName ?? existing.displayName,
      age: body.age ?? existing.age,
      gender: body.gender ?? existing.gender,
      seeking: body.seeking ?? existing.seeking,
      area: body.area ?? existing.area,
      personalityId: (body.personalityId as typeof existing.personalityId) ??
        existing.personalityId,
      availability: body.availability ?? existing.availability,
      profile: body.profile
        ? mergeProfile(existing.profile, body.profile)
        : existing.profile,
    };
    await upsertUser(next);
    return c.json({ user: next });
  });

  app.get("/chat/profile", async (c) => {
    const db = await getStore();
    const rows = await db.query<{ role: string; content: string }>(
      `select role, content from chat_messages where user_id = $1 order by created_at`,
      [c.get("userId")],
    );
    return c.json({ messages: rows });
  });

  app.post("/chat/profile", async (c) => {
    const user = await requireUser(c);
    if (!user) return c.json({ error: "未ログイン" }, 401);
    const body = await c.req.json<{ message?: string; importText?: string }>();
    const message = body.message?.trim() ?? "";
    const importText = body.importText?.trim();
    if (!message && !importText) {
      return c.json({ error: "message か importText が必要です" }, 400);
    }

    const db = await getStore();
    const historyRows = await db.query<{ role: ChatMessage["role"]; content: string }>(
      `select role, content from chat_messages where user_id = $1 order by created_at`,
      [user.id],
    );
    const userContent = importText
      ? `自己紹介文を取り込みます:\n${importText}`
      : message;
    await insertMessage(user.id, "user", userContent);

    const result = await ai.profileChat({
      personality: getPersonality(user.personalityId),
      history: historyRows,
      userMessage: message || "取り込みお願いします",
      importText,
      currentProfile: user.profile,
    });

    user.profile = mergeProfile(user.profile, result.profilePatch);
    if (importText && !user.profile.selfIntro) {
      user.profile.selfIntro = importText.slice(0, 1200);
    }
    await upsertUser(user);
    await insertMessage(user.id, "assistant", result.reply);
    return c.json({
      reply: result.reply,
      profile: user.profile,
      provider: result.provider,
    });
  });

  app.post("/photos", async (c) => {
    const user = await requireUser(c);
    if (!user) return c.json({ error: "未ログイン" }, 401);
    if (user.photoUrls.length >= MAX_PHOTOS) {
      return c.json({ error: `写真は${MAX_PHOTOS}枚までです` }, 400);
    }
    const body = await c.req.json<{ dataUrl?: string; note?: string }>();
    if (!body.dataUrl?.startsWith("data:image/")) {
      return c.json({ error: "data:image/... 形式で送ってください" }, 400);
    }
    await mkdir(uploadsDir, { recursive: true });
    const ext = body.dataUrl.includes("png") ? "png" : "jpg";
    const id = newId("photo");
    const file = path.join(uploadsDir, `${id}.${ext}`);
    const base64 = body.dataUrl.split(",")[1] ?? "";
    await writeFile(file, Buffer.from(base64, "base64"));
    const url = `/uploads/${id}.${ext}`;
    const db = await getStore();
    await db.query(
      `insert into photos (id, user_id, url, sort_order) values ($1,$2,$3,$4)`,
      [id, user.id, url, user.photoUrls.length],
    );
    const impression = await ai.photoImpression(
      body.note ?? "カジュアルな日常写真",
    );
    user.photoUrls = [...user.photoUrls, url];
    user.profile = mergeProfile(user.profile, {
      photoNotes: [user.profile.photoNotes, impression].filter(Boolean).join(" / "),
    });
    await upsertUser(user);
    return c.json({ url, photoNotes: user.profile.photoNotes, user });
  });

  app.get("/proposals/today", async (c) => {
    const user = await requireUser(c);
    if (!user) return c.json({ error: "未ログイン" }, 401);
    const today = tokyoDate();
    const db = await getStore();
    const existing = await db.query<Record<string, unknown>>(
      `select * from daily_proposals where user_id = $1 and for_date = $2`,
      [user.id, today],
    );
    if (existing.length >= DAILY_CANDIDATE_COUNT) {
      const items = [];
      for (const row of existing) {
        const candidate = await getUser(String(row.candidate_id));
        if (!candidate) continue;
        items.push({
          id: row.id,
          status: row.status,
          score: row.score,
          reasons: parseJson(row.reasons, []),
          candidate: publicUser(candidate),
        });
      }
      return c.json({ date: today, items, reused: true });
    }

    const blocked = await listBlockedIds(user.id);
    const shown = await db.query<{ candidate_id: string; for_date: string }>(
      `select candidate_id, for_date::text as for_date from daily_proposals where user_id = $1`,
      [user.id],
    );
    const pool = await listUsersExcept(user.id, blocked);
    const picked = selectDailyCandidates(
      user,
      pool,
      shown.map((s) => ({ candidateId: s.candidate_id, shownOn: s.for_date })),
      { today, count: DAILY_CANDIDATE_COUNT },
    );

    const items = [];
    for (const suggestion of picked) {
      const id = newId("prop");
      await db.query(
        `insert into daily_proposals (id, user_id, candidate_id, for_date, score, reasons, status)
         values ($1,$2,$3,$4,$5,$6::jsonb,'pending')
         on conflict (user_id, candidate_id, for_date) do nothing`,
        [
          id,
          user.id,
          suggestion.user.id,
          today,
          suggestion.score,
          JSON.stringify(suggestion.reasons),
        ],
      );
      items.push({
        id,
        status: "pending" as ProposalStatus,
        score: suggestion.score,
        reasons: suggestion.reasons,
        candidate: publicUser(suggestion.user),
      });
    }
    return c.json({ date: today, items, reused: false });
  });

  app.post("/proposals/:id/interest", async (c) => {
    const user = await requireUser(c);
    if (!user) return c.json({ error: "未ログイン" }, 401);
    const proposal = await loadProposal(c.req.param("id"), user.id);
    if (!proposal) return c.json({ error: "提案が見つかりません" }, 404);
    const counterpart = await getUser(String(proposal.candidate_id));
    if (!counterpart) return c.json({ error: "相手が見つかりません" }, 404);

    const db = await getStore();
    await db.query(
      `update daily_proposals set status = 'interested' where id = $1`,
      [proposal.id],
    );

    const calendar = calendarFromEnv();
    const busy = await calendar.listBusy(
      new Date(),
      new Date(Date.now() + 14 * 86400000),
    );
    const slots = proposeTimeSlots(user.availability, new Date(), { busy });
    const area = pickMeetingArea(user.area, counterpart.area);
    const venue = suggestVenueSync(area);

    const meetingId = newId("meet");
    await db.query(
      `insert into meetings (id, initiator_id, counterpart_id, slots, venue, status)
       values ($1,$2,$3,$4::jsonb,$5::jsonb,'pending_approval')`,
      [
        meetingId,
        user.id,
        counterpart.id,
        JSON.stringify(slots),
        JSON.stringify(venue),
      ],
    );

    return c.json({
      meeting: {
        id: meetingId,
        status: "pending_approval",
        counterpart: publicUser(counterpart),
        slots,
        venue,
        notice:
          "日程とお店は提案です。あなたが確定するまで約束にはなりません。予約はしません。",
      },
    });
  });

  app.post("/proposals/:id/decline", async (c) => {
    const user = await requireUser(c);
    if (!user) return c.json({ error: "未ログイン" }, 401);
    const proposal = await loadProposal(c.req.param("id"), user.id);
    if (!proposal) return c.json({ error: "提案が見つかりません" }, 404);
    const counterpart = await getUser(String(proposal.candidate_id));
    const db = await getStore();
    await db.query(
      `update daily_proposals set status = 'declined' where id = $1`,
      [proposal.id],
    );
    const message = await ai.politeDecline({
      personality: getPersonality(user.personalityId),
      candidateName: counterpart?.displayName ?? "相手",
    });
    return c.json({ ok: true, message });
  });

  app.get("/meetings", async (c) => {
    const db = await getStore();
    const rows = await db.query<Record<string, unknown>>(
      `select * from meetings
       where initiator_id = $1 or counterpart_id = $1
       order by created_at desc`,
      [c.get("userId")],
    );
    const items = [];
    for (const row of rows) {
      const otherId =
        String(row.initiator_id) === c.get("userId")
          ? String(row.counterpart_id)
          : String(row.initiator_id);
      const other = await getUser(otherId);
      items.push({
        id: row.id,
        status: row.status,
        slots: parseJson<TimeSlot[]>(row.slots, []),
        selectedSlot: parseJson(row.selected_slot, null),
        venue: parseJson<VenueSuggestion>(row.venue, suggestVenueSync("渋谷")),
        declineMessage: row.decline_message,
        counterpart: other ? publicUser(other) : null,
      });
    }
    return c.json({ items });
  });

  app.post("/meetings/:id/approve", async (c) => {
    const user = await requireUser(c);
    if (!user) return c.json({ error: "未ログイン" }, 401);
    const body = await c.req.json<{ slotIndex?: number }>().catch(() => ({ slotIndex: undefined as number | undefined }));
    const db = await getStore();
    const rows = await db.query<Record<string, unknown>>(
      `select * from meetings where id = $1`,
      [c.req.param("id")],
    );
    const meeting = rows[0];
    if (!meeting) return c.json({ error: "約束案が見つかりません" }, 404);
    if (
      meeting.initiator_id !== user.id &&
      meeting.counterpart_id !== user.id
    ) {
      return c.json({ error: "権限がありません" }, 403);
    }
    const slots = parseJson<TimeSlot[]>(meeting.slots, []);
    const selected = slots[body.slotIndex ?? 0] ?? slots[0];
    await db.query(
      `update meetings
       set status = 'approved', selected_slot = $2::jsonb, decided_at = now()
       where id = $1`,
      [meeting.id, JSON.stringify(selected)],
    );
    return c.json({
      ok: true,
      status: "approved" as MeetingStatus,
      selectedSlot: selected,
      notice: "双方の最終承認が必要、という仕様に対し、MVPではログイン中のユーザー承認をもって確定します。",
    });
  });

  app.post("/meetings/:id/decline", async (c) => {
    const user = await requireUser(c);
    if (!user) return c.json({ error: "未ログイン" }, 401);
    const counterpartName = "相手";
    const message = await ai.politeDecline({
      personality: getPersonality(user.personalityId),
      candidateName: counterpartName,
    });
    const db = await getStore();
    await db.query(
      `update meetings set status = 'declined', decline_message = $2, decided_at = now()
       where id = $1`,
      [c.req.param("id"), message],
    );
    return c.json({ ok: true, message });
  });

  app.post("/users/:id/block", async (c) => {
    const db = await getStore();
    await db.query(
      `insert into blocks (id, user_id, target_id) values ($1,$2,$3)
       on conflict (user_id, target_id) do nothing`,
      [newId("block"), c.get("userId"), c.req.param("id")],
    );
    await db.query(
      `update daily_proposals set status = 'blocked'
       where user_id = $1 and candidate_id = $2`,
      [c.get("userId"), c.req.param("id")],
    );
    return c.json({ ok: true });
  });

  app.post("/users/:id/report", async (c) => {
    const body = await c.req.json<{ reason?: string }>().catch(() => ({ reason: undefined as string | undefined }));
    const db = await getStore();
    await db.query(
      `insert into reports (id, user_id, target_id, reason) values ($1,$2,$3,$4)`,
      [
        newId("rep"),
        c.get("userId"),
        c.req.param("id"),
        body.reason ?? "未記入",
      ],
    );
    return c.json({
      ok: true,
      notice: "運営への通報として記録しました（MVPはローカルDBのみ）。",
    });
  });

  app.get("/legal/age-verification", (c) =>
    c.json({
      stub: true,
      title: "年齢確認（未実装）",
      body: "法律上、18歳未満の利用防止と公的な年齢確認手段が必要です。MVPでは画面のみです。docs/LEGAL.md を参照してください。",
    }),
  );

  return app;
}

async function requireUser(c: { get: (k: "userId") => string }) {
  return getUser(c.get("userId"));
}

async function insertMessage(
  userId: string,
  role: string,
  content: string,
) {
  const db = await getStore();
  await db.query(
    `insert into chat_messages (id, user_id, role, content) values ($1,$2,$3,$4)`,
    [newId("msg"), userId, role, content],
  );
}

async function loadProposal(id: string, userId: string) {
  const db = await getStore();
  const rows = await db.query<Record<string, unknown>>(
    `select * from daily_proposals where id = $1 and user_id = $2`,
    [id, userId],
  );
  return rows[0];
}

function publicUser(user: Awaited<ReturnType<typeof getUser>>) {
  if (!user) return null;
  return {
    id: user.id,
    displayName: user.displayName,
    age: user.age,
    gender: user.gender,
    seeking: user.seeking,
    area: user.area,
    profile: user.profile,
    photoUrls: user.photoUrls,
  };
}

function tokyoDate(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}
