import { API_URL } from "./config";
import type {
  Meeting,
  Personality,
  Proposal,
  User,
} from "./types";

let userId = "user_demo";

export function setUserId(id: string) {
  userId = id;
}

export function getUserId() {
  return userId;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Demo-User-Id": userId,
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `API ${res.status}`);
  }
  return data;
}

export const api = {
  health: () => request<{ ok: boolean; ai: string; db: string }>("/health"),
  login: (id?: string) =>
    request<{ user: User; note: string }>("/auth/demo", {
      method: "POST",
      body: JSON.stringify({ userId: id ?? "user_demo" }),
    }),
  me: () => request<{ user: User }>("/me"),
  patchMe: (body: Record<string, unknown>) =>
    request<{ user: User }>("/me", { method: "PATCH", body: JSON.stringify(body) }),
  personalities: () =>
    request<{ personalities: Personality[] }>("/agent/personalities"),
  chatHistory: () =>
    request<{ messages: { role: string; content: string }[] }>("/chat/profile"),
  chat: (body: { message?: string; importText?: string }) =>
    request<{ reply: string; profile: User["profile"]; provider: string }>(
      "/chat/profile",
      { method: "POST", body: JSON.stringify(body) },
    ),
  today: () =>
    request<{ date: string; items: Proposal[] }>("/proposals/today"),
  interest: (id: string) =>
    request<{ meeting: Meeting }>(`/proposals/${id}/interest`, { method: "POST" }),
  declineProposal: (id: string) =>
    request<{ message: string }>(`/proposals/${id}/decline`, { method: "POST" }),
  meetings: () => request<{ items: Meeting[] }>("/meetings"),
  approveMeeting: (id: string, slotIndex: number) =>
    request<{ status: string; selectedSlot: { label: string } }>(
      `/meetings/${id}/approve`,
      { method: "POST", body: JSON.stringify({ slotIndex }) },
    ),
  declineMeeting: (id: string) =>
    request<{ message: string }>(`/meetings/${id}/decline`, { method: "POST" }),
  block: (id: string) => request(`/users/${id}/block`, { method: "POST" }),
  report: (id: string, reason: string) =>
    request(`/users/${id}/report`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  addPhoto: (dataUrl: string) =>
    request<{ url: string; photoNotes?: string }>("/photos", {
      method: "POST",
      body: JSON.stringify({ dataUrl, note: "アプリから追加した写真" }),
    }),
  ageVerification: () =>
    request<{ stub: boolean; title: string; body: string }>(
      "/legal/age-verification",
    ),
};
