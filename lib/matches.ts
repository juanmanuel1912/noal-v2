import type { InvitationState } from "./invitations";
import { api } from "./api";

// Typed helpers for Unit 4 (Match) endpoints, following the
// lib/invitations.ts pattern.

export interface MatchUserSummary {
  id: string;
  name: string | null;
  age: number | null;
  photos: string[];
}

export interface MatchDetail {
  id: string;
  restaurant: { name: string; address: string };
  date: string;
  secondsUntil: number;
  // Post-Date Reviews: lets the client know when to swap the countdown for
  // the review prompt, and whether the viewer already submitted theirs.
  invitationState: InvitationState;
  canReview: boolean;
  hasReviewed: boolean;
  otherUser: MatchUserSummary;
}

export interface RespondResult {
  matchId: string | null;
  requestStatus: "ACCEPTED" | "REJECTED";
  invitationState: "CONFIRMED" | "AVAILABLE";
}

// Selected participant accepts/rejects the host's selection (BR-MATCH-01..05).
export async function respondToRequest(
  requestId: string,
  accept: boolean,
): Promise<RespondResult> {
  const { data } = await api.post<RespondResult>(
    `/requests/${requestId}/respond`,
    { accept },
  );
  return data;
}

export async function fetchMyMatches(): Promise<MatchDetail[]> {
  const { data } = await api.get<MatchDetail[]>("/matches/mine");
  return data;
}

export async function fetchMatch(id: string): Promise<MatchDetail> {
  const { data } = await api.get<MatchDetail>(`/matches/${id}`);
  return data;
}

// Live countdown label (BR-MATCH-08: computed client-side from the raw date).
export function countdownLabel(date: string | Date, now: Date = new Date()): string {
  const target = typeof date === "string" ? new Date(date) : date;
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return "It's time!";
  const totalMinutes = Math.floor(diffMs / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}