// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface SendOtpRequest {
  phone: string;
}

export interface VerifyOtpRequest {
  phone: string;
  otp: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  isNewUser: boolean;
}

// ─── User / Profile ───────────────────────────────────────────────────────────

export type Gender = "male" | "female" | "non_binary" | "other";

export type RelationshipGoal =
  | "long_term"
  | "casual"
  | "friendship"
  | "figuring_out";

export type PersonalityTrait =
  | "introvert"
  | "extrovert"
  | "ambivert"
  | "adventurous"
  | "homebody"
  | "creative"
  | "analytical"
  | "empathetic"
  | "ambitious"
  | "spontaneous";

export interface UserProfile {
  id: string;
  phone: string;
  name: string;
  age: number;
  gender: Gender;
  bio: string;
  relationshipGoal: RelationshipGoal;
  personalityTraits: PersonalityTrait[];
  interests: string[];
  hasPhoto: boolean;
  isPhotoUnlocked: boolean;
  photoUrl?: string; // only present after mutual unlock
  createdAt: string;
  location: string;
}

// Shown on discover screen — no photo URL, no phone
export type DiscoverProfile = Pick<
  UserProfile,
  | "id"
  | "name"
  | "age"
  | "gender"
  | "bio"
  | "relationshipGoal"
  | "personalityTraits"
  | "interests"
  | "hasPhoto"
  | "location"
>;
// ─── Onboarding ───────────────────────────────────────────────────────────────

export interface OnboardingPayload {
  name: string;
  age: number;
  gender: Gender;
  bio: string;
  relationshipGoal: RelationshipGoal;
  personalityTraits: PersonalityTrait[];
  interests: string[];
  location: string;
}

// ─── Matching ─────────────────────────────────────────────────────────────────

export type SwipeAction = "like" | "pass";

export interface SwipeRequest {
  targetUserId: string;
  action: SwipeAction;
}

export interface Match {
  id: string;
  matchedUser: DiscoverProfile;
  matchedAt: string;
  isPhotoUnlocked: boolean;
  lastMessage?: string;
}

// ─── Photo Unlock ─────────────────────────────────────────────────────────────

export type PhotoRequestStatus = "pending" | "accepted" | "declined";

export interface PhotoUnlockRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: PhotoRequestStatus;
  createdAt: string;
}

// ─── Chat ─────────────────────────────────────────────────────────────────────

export interface Message {
  id: string;
  matchId: string;
  senderId: string;
  text: string;
  createdAt: string;
  seen: boolean;
}

export interface SendMessagePayload {
  matchId: string;
  text: string;
}

// ─── API Helpers ──────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  statusCode: number;
  message: string;
  error?: string;
}
