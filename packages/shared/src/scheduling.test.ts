import { describe, expect, it } from "vitest";
import { hoursForBand, proposeTimeSlots, tokyoParts } from "./scheduling.js";

describe("proposeTimeSlots", () => {
  it("proposes three evening weekday slots in Asia/Tokyo", () => {
    const from = new Date("2026-04-01T00:00:00+09:00");
    const slots = proposeTimeSlots(
      { weekdays: [1, 2, 3, 4, 5], timeBand: "evening" },
      from,
    );
    expect(slots).toHaveLength(3);
    for (const slot of slots) {
      const p = tokyoParts(new Date(slot.startsAt));
      expect([1, 2, 3, 4, 5]).toContain(p.weekday);
      expect(p.hour).toBe(19);
    }
  });

  it("skips busy blocks from a calendar provider", () => {
    const from = new Date("2026-04-01T00:00:00+09:00");
    const firstEvening = proposeTimeSlots(
      { weekdays: [3], timeBand: "evening" },
      from,
      { count: 1, horizonDays: 10 },
    )[0];
    expect(firstEvening).toBeTruthy();
    const busyStart = new Date(firstEvening!.startsAt);
    const busyEnd = new Date(busyStart.getTime() + 3 * 60 * 60 * 1000);
    const slots = proposeTimeSlots(
      { weekdays: [3], timeBand: "evening" },
      from,
      {
        count: 1,
        horizonDays: 21,
        busy: [
          {
            startsAt: busyStart.toISOString(),
            endsAt: busyEnd.toISOString(),
          },
        ],
      },
    );
    expect(slots[0]?.startsAt).not.toBe(firstEvening!.startsAt);
  });

  it("maps lunch band to 12:00", () => {
    expect(hoursForBand("lunch", false)).toEqual([12]);
  });
});
