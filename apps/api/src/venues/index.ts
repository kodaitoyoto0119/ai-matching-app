import {
  pickMeetingArea,
  suggestVenueSync,
  type VenueProvider,
  type VenueSuggestion,
} from "@yorisou/shared";

export const mockVenueProvider: VenueProvider = {
  id: "mock",
  async suggest(area: string): Promise<VenueSuggestion> {
    return suggestVenueSync(area);
  },
};

/**
 * HotPepper Gourmet / Google Places adapters should implement VenueProvider.
 * HotPepper terms require prior permission for paid apps — do not ship a live
 * key against a paid product without that permission.
 */
export const hotpepperVenueProviderStub: VenueProvider = {
  id: "hotpepper",
  async suggest(): Promise<VenueSuggestion> {
    throw new Error("HotPepper Gourmet API は未接続です（利用許可が必要）");
  },
};

export const googlePlacesVenueProviderStub: VenueProvider = {
  id: "google_places",
  async suggest(): Promise<VenueSuggestion> {
    throw new Error("Google Places API は未接続です");
  },
};

export { pickMeetingArea };
