import { api } from "./api";

// Shape returned by GET /profile/me (backend never sends email/password/lat/lng).
export interface Profile {
  id: string;
  name: string | null;
  age: number | null;
  gender: string | null;
  hobbies: string[];
  bio: string | null;
  city: string | null;
  photos: string[];
  profession: string | null;
  isOnboarded: boolean;
  // Direct/Targeted Invitations (BR-DIRECT-01/02): opt-in flag, editable via
  // PATCH /profile/me.
  openToInvite: boolean;
}

export async function fetchProfile(): Promise<Profile> {
  const { data } = await api.get<Profile>("/profile/me");
  return data;
}
