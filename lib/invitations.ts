import { isAxiosError } from "axios";
import type { RatingSummary } from "./reviews";
import { api } from "./api";

// Typed helpers for Unit 3 (Invitations + Restaurants) endpoints,
// following the lib/profile.ts pattern.

export type InvitationType = "LUNCH" | "DINNER";
export type InvitationState =
  | "DRAFT"
  | "AVAILABLE"
  | "CLOSED"
  | "CONFIRMED"
  | "FINISHED"
  | "CANCELLED";
export type RequestStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";

export interface NearbyRestaurant {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
}

export interface CreatorSummary {
  id: string;
  name: string | null;
  age: number | null;
  photos: string[];
  bio: string | null;
  profession: string | null;
  hobbies: string[];
  // Post-Date Reviews (BR-REVIEW-07): absent/undefined is treated the same
  // as totalRatings: 0 — nothing is rendered.
  ratingSummary?: RatingSummary;
}

export interface InvitationCard {
  id: string;
  date: string;
  type: InvitationType;
  state: InvitationState;
  creator: CreatorSummary;
  restaurant: { id: string; name: string; address: string };
  distanceKm: number | null;
}

// Direct/Targeted Invitations (BR-DIRECT-08/09): "people" discovery card —
// deliberately the same shape as CreatorSummary plus distance, so the client
// can render it with minimal special-casing (functional design's OpenToInviteUser).
export interface OpenToInviteUser {
  id: string;
  name: string | null;
  age: number | null;
  photos: string[];
  bio: string | null;
  profession: string | null;
  hobbies: string[];
  distanceKm: number | null;
  // Post-Date Reviews (BR-REVIEW-07): absent/undefined is treated the same
  // as totalRatings: 0 — nothing is rendered.
  ratingSummary?: RatingSummary;
}

export interface MyInvitation {
  id: string;
  date: string;
  type: InvitationType;
  state: InvitationState;
  message: string | null;
  restaurant: { id: string; name: string; address: string };
  pendingRequestCount: number;
}

export interface InvitationDetail {
  id: string;
  date: string;
  type: InvitationType;
  state: InvitationState;
  message: string | null;
  isOwner: boolean;
  creator: CreatorSummary;
  restaurant: { id: string; name: string; address: string };
  distanceKm: number | null;
  pendingRequestCount: number;
  // isSelected: this viewer's request is the one the host currently selected
  // (Unit 4 — powers the "You were selected!" accept/reject state).
  myRequest: { id: string; status: RequestStatus; isSelected: boolean } | null;
}

export interface RequestSummary {
  requestId: string;
  requestedAt: string;
  // isSelected: this is the one candidate the owner has already locked in,
  // awaiting their accept/reject (mirrors InvitationDetail.myRequest.isSelected).
  isSelected: boolean;
  requester: {
    id: string;
    name: string | null;
    age: number | null;
    bio: string | null;
    hobbies: string[];
    photos: string[];
    // Post-Date Reviews (BR-REVIEW-07): absent/undefined is treated the same
    // as totalRatings: 0 — nothing is rendered.
    ratingSummary?: RatingSummary;
  };
}

// A request the current user made to join someone else's invitation
// (GET /requests/mine). isSelected mirrors InvitationDetail.myRequest.
// isDirect + creator.photos (BR-DIRECT-12): when true, this wasn't a request
// the user made — the invitation's "creator" is really the inviter who
// targeted them directly, and the client renders it distinctly.
export interface MyRequest {
  requestId: string;
  status: RequestStatus;
  isSelected: boolean;
  isDirect: boolean;
  invitation: {
    id: string;
    date: string;
    type: InvitationType;
    state: InvitationState;
    restaurant: { name: string; address: string };
    creator: { name: string | null; age: number | null; photos: string[] };
  };
  createdAt: string;
}

export interface CreateInvitationInput {
  date: string; // ISO string; must be in the future (BR-INV-01)
  type: InvitationType;
  restaurantId: string;
  message?: string;
  // Direct/Targeted Invitations (BR-DIRECT-03..05): when present, this
  // invitation is targeted at one specific opted-in user.
  targetUserId?: string;
}

// lat/lng omitted on purpose: the backend falls back to the authenticated
// user's stored profile coordinates (GET /profile/me never exposes them).
export async function fetchNearbyRestaurants(): Promise<NearbyRestaurant[]> {
  const { data } = await api.get<NearbyRestaurant[]>("/restaurants/nearby");
  return data;
}

export async function createInvitation(
  input: CreateInvitationInput,
): Promise<{ id: string }> {
  const { data } = await api.post<{ id: string }>("/invitations", input);
  return data;
}

export async function fetchAvailableInvitations(): Promise<InvitationCard[]> {
  const { data } = await api.get<InvitationCard[]>("/invitations/available");
  return data;
}

// Direct/Targeted Invitations (BR-DIRECT-08/09): "people" discovery feed —
// opted-in users the viewer can create a direct invitation for.
export async function fetchOpenToInvite(): Promise<OpenToInviteUser[]> {
  const { data } = await api.get<OpenToInviteUser[]>("/users/open-to-invite");
  return data;
}

export async function fetchMyInvitations(): Promise<MyInvitation[]> {
  const { data } = await api.get<MyInvitation[]>("/invitations/mine");
  return data;
}

export async function fetchMyRequests(): Promise<MyRequest[]> {
  const { data } = await api.get<MyRequest[]>("/requests/mine");
  return data;
}

export async function fetchInvitation(id: string): Promise<InvitationDetail> {
  const { data } = await api.get<InvitationDetail>(`/invitations/${id}`);
  return data;
}

export async function requestToJoin(
  id: string,
): Promise<{ id: string; status: RequestStatus; invitationState: InvitationState }> {
  const { data } = await api.post(`/invitations/${id}/requests`);
  return data;
}

export async function fetchInvitationRequests(
  id: string,
): Promise<RequestSummary[]> {
  const { data } = await api.get<RequestSummary[]>(`/invitations/${id}/requests`);
  return data;
}

export async function selectRequest(
  id: string,
  requestId: string,
): Promise<{ id: string; state: InvitationState; selectedRequestId: string }> {
  const { data } = await api.post(`/invitations/${id}/select`, { requestId });
  return data;
}

export async function cancelInvitation(
  id: string,
): Promise<{ id: string; state: InvitationState }> {
  const { data } = await api.post(`/invitations/${id}/cancel`);
  return data;
}

// UI helpers shared by the invitation screens.

export const STATE_LABELS: Record<InvitationState, string> = {
  DRAFT: "Draft",
  AVAILABLE: "Open",
  CLOSED: "Closed",
  CONFIRMED: "Confirmed",
  FINISHED: "Finished",
  CANCELLED: "Cancelled",
};

export const TYPE_LABELS: Record<InvitationType, string> = {
  LUNCH: "Lunch",
  DINNER: "Dinner",
};

export function formatInvitationDate(iso: string): string {
  const date = new Date(iso);
  const day = date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const time = date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day} · ${time}`;
}

export function apiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const message = (error.response?.data as { message?: unknown } | undefined)
      ?.message;
    if (typeof message === "string") return message;
  }
  return "Something went wrong. Please try again.";
}