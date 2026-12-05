import type { Availability, TimeSlot } from "./types.js";
import { TIME_SLOT_COUNT } from "./types.js";

export const APP_TIME_ZONE = "Asia/Tokyo";

export type CalendarBusyBlock = {
  startsAt: string;
  endsAt: string;
};

/** Interface for a later Google Calendar free/busy adapter. */
export type CalendarProvider = {
  id: "manual" | "google";
  listBusy(from: Date, to: Date): Promise<CalendarBusyBlock[]>;
};

export function weekdayName(day: number): string {
  return ["日", "月", "火", "水", "木", "金", "土"][day] ?? "";
}

export function tokyoParts(date: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  weekday: number;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "0";
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    weekday: weekdayMap[get("weekday")] ?? 0,
  };
}

export function tokyoDate(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
): Date {
  const utcGuess = Date.UTC(year, month - 1, day, hour - 9, minute, 0);
  return new Date(utcGuess);
}

export function proposeTimeSlots(
  availability: Availability,
  from: Date,
  options?: {
    count?: number;
    busy?: CalendarBusyBlock[];
    horizonDays?: number;
  },
): TimeSlot[] {
  const count = options?.count ?? TIME_SLOT_COUNT;
  const horizon = options?.horizonDays ?? 14;
  const weekdays = new Set(
    availability.weekdays.length ? availability.weekdays : [6, 0],
  );
  const slots: TimeSlot[] = [];
  const start = tokyoParts(from);

  for (let i = 1; i <= horizon && slots.length < count; i++) {
    const cursor = addDays(start.year, start.month, start.day, i);
    const weekday = tokyoParts(cursor).weekday;
    const weekend = weekday === 0 || weekday === 6;
    const allowed =
      weekdays.has(weekday) ||
      (availability.timeBand === "weekend_afternoon" && weekend);

    if (!allowed) continue;
    const hours = hoursForBand(availability.timeBand, weekend);
    const p = tokyoParts(cursor);
    for (const hour of hours) {
      if (slots.length >= count) break;
      const startsAt = tokyoDate(p.year, p.month, p.day, hour);
      if (isBusy(startsAt, options?.busy ?? [])) continue;
      slots.push({
        startsAt: startsAt.toISOString(),
        label: formatSlotLabel(startsAt),
      });
    }
  }

  return slots;
}

export function hoursForBand(
  band: Availability["timeBand"],
  weekend: boolean,
): number[] {
  if (band === "lunch") return [12];
  if (band === "weekend_afternoon") return weekend ? [14] : [];
  return weekend ? [15] : [19];
}

function addDays(year: number, month: number, day: number, add: number): Date {
  return tokyoDate(year, month, day + add, 12);
}

function isBusy(starts: Date, busy: CalendarBusyBlock[]): boolean {
  const t = starts.getTime();
  const end = t + 2 * 60 * 60 * 1000;
  return busy.some((b) => {
    const s = Date.parse(b.startsAt);
    const e = Date.parse(b.endsAt);
    return t < e && end > s;
  });
}

function formatSlotLabel(d: Date): string {
  const p = tokyoParts(d);
  return `${p.month}/${p.day}（${weekdayName(p.weekday)}）${String(p.hour).padStart(2, "0")}:00`;
}
