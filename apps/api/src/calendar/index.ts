import type { CalendarBusyBlock, CalendarProvider } from "@yorisou/shared";

/** Availability days entered in the app. Google Calendar can implement the same interface later. */
export const manualCalendarProvider: CalendarProvider = {
  id: "manual",
  async listBusy(): Promise<CalendarBusyBlock[]> {
    return [];
  },
};

/**
 * Placeholder for Google Calendar free/busy.
 * Wire OAuth + calendar.freebusy.query here; do not call Google until credentials exist.
 */
export const googleCalendarProviderStub: CalendarProvider = {
  id: "google",
  async listBusy(): Promise<CalendarBusyBlock[]> {
    throw new Error(
      "Google Calendar は未接続です。手動の空き曜日を使うか、後で OAuth を実装してください。",
    );
  },
};

export function calendarFromEnv(): CalendarProvider {
  if (process.env.GOOGLE_CALENDAR_CONNECTED === "true") {
    return googleCalendarProviderStub;
  }
  return manualCalendarProvider;
}
