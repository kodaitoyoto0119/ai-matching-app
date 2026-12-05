import type {
  Availability,
  Gender,
  StructuredProfile,
  User,
} from "@yorisou/shared";
import { emptyProfile } from "@yorisou/shared";
import { getStore } from "./db.js";

export async function upsertUser(user: User): Promise<void> {
  const db = await getStore();
  await db.query(
    `insert into users (
      id, display_name, age, gender, seeking, area, personality_id,
      availability, profile, is_demo_seed
    ) values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8::jsonb,$9::jsonb,$10)
    on conflict (id) do update set
      display_name = excluded.display_name,
      age = excluded.age,
      gender = excluded.gender,
      seeking = excluded.seeking,
      area = excluded.area,
      personality_id = excluded.personality_id,
      availability = excluded.availability,
      profile = excluded.profile,
      is_demo_seed = excluded.is_demo_seed`,
    [
      user.id,
      user.displayName,
      user.age,
      user.gender,
      JSON.stringify(user.seeking),
      user.area,
      user.personalityId,
      JSON.stringify(user.availability),
      JSON.stringify(user.profile),
      user.isDemoSeed ?? false,
    ],
  );
  await db.query(`delete from photos where user_id = $1`, [user.id]);
  for (const [i, url] of user.photoUrls.entries()) {
    await db.query(
      `insert into photos (id, user_id, url, sort_order) values ($1,$2,$3,$4)`,
      [`photo_${user.id}_${i}`, user.id, url, i],
    );
  }
}

export async function getUser(id: string): Promise<User | undefined> {
  const db = await getStore();
  const rows = await db.query<Record<string, unknown>>(
    `select * from users where id = $1`,
    [id],
  );
  const row = rows[0];
  if (!row) return undefined;
  const photos = await db.query<{ url: string }>(
    `select url from photos where user_id = $1 order by sort_order`,
    [id],
  );
  return mapUser(row, photos.map((p) => p.url));
}

export async function listUsersExcept(
  id: string,
  blockedIds: string[],
): Promise<User[]> {
  const db = await getStore();
  const rows = await db.query<Record<string, unknown>>(`select * from users`);
  const photos = await db.query<{ user_id: string; url: string }>(
    `select user_id, url from photos order by sort_order`,
  );
  const byUser = new Map<string, string[]>();
  for (const p of photos) {
    const list = byUser.get(p.user_id) ?? [];
    list.push(p.url);
    byUser.set(p.user_id, list);
  }
  return rows
    .map((row) => mapUser(row, byUser.get(String(row.id)) ?? []))
    .filter((u) => u.id !== id && !blockedIds.includes(u.id));
}

export async function listBlockedIds(userId: string): Promise<string[]> {
  const db = await getStore();
  const rows = await db.query<{ target_id: string }>(
    `select target_id from blocks where user_id = $1`,
    [userId],
  );
  return rows.map((r) => r.target_id);
}

export function mapUser(row: Record<string, unknown>, photoUrls: string[]): User {
  return {
    id: String(row.id),
    displayName: String(row.display_name),
    age: Number(row.age),
    gender: row.gender as Gender,
    seeking: parseJson(row.seeking, [] as Gender[]),
    area: String(row.area),
    personalityId: (row.personality_id as User["personalityId"]) ?? "concierge",
    availability: parseJson(row.availability, {
      weekdays: [6, 0],
      timeBand: "evening",
    } as Availability),
    profile: parseJson(row.profile, emptyProfile() as StructuredProfile),
    photoUrls,
    isDemoSeed: Boolean(row.is_demo_seed),
  };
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
