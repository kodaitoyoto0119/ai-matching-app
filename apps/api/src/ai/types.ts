import type { AgentPersonality, ChatMessage, StructuredProfile } from "@yorisou/shared";

export type ProfileChatInput = {
  personality: AgentPersonality;
  history: ChatMessage[];
  userMessage: string;
  importText?: string;
  currentProfile: StructuredProfile;
  photoNotes?: string;
};

export type ProfileChatResult = {
  reply: string;
  profilePatch: Partial<StructuredProfile>;
  provider: string;
};

export type DeclineToneInput = {
  personality: AgentPersonality;
  candidateName: string;
};

export type AiProvider = {
  id: "mock" | "grok";
  profileChat(input: ProfileChatInput): Promise<ProfileChatResult>;
  politeDecline(input: DeclineToneInput): Promise<string>;
  photoImpression(captionHint: string): Promise<string>;
};
