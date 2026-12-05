export type Gender = "male" | "female" | "nonbinary";

export type AgentPersonalityId =
  | "concierge"
  | "buddy"
  | "straight"
  | "playful";

export type TimeBand = "lunch" | "evening" | "weekend_afternoon";

export type ProposalStatus =
  | "pending"
  | "interested"
  | "declined"
  | "blocked";

export type MeetingStatus =
  | "pending_approval"
  | "approved"
  | "declined"
  | "cancelled";

export type Availability = {
  weekdays: number[];
  timeBand: TimeBand;
  notes?: string;
};

export type StructuredProfile = {
  occupation?: string;
  hometown?: string;
  hobbies: string[];
  values: string[];
  lifestyle?: string;
  lookingFor?: string;
  selfIntro?: string;
  photoNotes?: string;
  extra: Record<string, string>;
};

export type User = {
  id: string;
  displayName: string;
  age: number;
  gender: Gender;
  seeking: Gender[];
  area: string;
  personalityId: AgentPersonalityId;
  availability: Availability;
  profile: StructuredProfile;
  photoUrls: string[];
  isDemoSeed?: boolean;
};

export type MatchReason = {
  label: string;
  detail: string;
};

export type CandidateSuggestion = {
  user: User;
  score: number;
  reasons: MatchReason[];
};

export type TimeSlot = {
  startsAt: string;
  label: string;
};

export type VenueSuggestion = {
  area: string;
  name: string;
  genre: string;
  url: string;
  note: string;
};

export type ChatRole = "user" | "assistant" | "system";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export const MAX_PHOTOS = 9;
export const DAILY_CANDIDATE_COUNT = 3;
export const TIME_SLOT_COUNT = 3;
