export type Gender = "male" | "female" | "nonbinary";

export type Personality = {
  id: string;
  name: string;
  tagline: string;
  description: string;
};

export type Profile = {
  occupation?: string;
  hometown?: string;
  hobbies: string[];
  values: string[];
  lifestyle?: string;
  lookingFor?: string;
  selfIntro?: string;
  photoNotes?: string;
};

export type User = {
  id: string;
  displayName: string;
  age: number;
  gender: Gender;
  seeking: Gender[];
  area: string;
  personalityId: string;
  availability: { weekdays: number[]; timeBand: string };
  profile: Profile;
  photoUrls: string[];
};

export type Proposal = {
  id: string;
  status: string;
  score: number;
  reasons: { label: string; detail: string }[];
  candidate: User;
};

export type Meeting = {
  id: string;
  status: string;
  slots: { startsAt: string; label: string }[];
  selectedSlot?: { label: string } | null;
  venue: {
    area: string;
    name: string;
    genre: string;
    url: string;
    note: string;
  };
  counterpart: User | null;
  declineMessage?: string | null;
  notice?: string;
};
