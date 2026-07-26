import { z } from "zod";

// Unit 1 (Auth): real schemas for registration and login.
// BR-AUTH-01: valid email format. BR-AUTH-03: password >= 8 chars, no other complexity rule.
export const registrationSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

// Unit 2 (Profile): age computed from birthDate at read/validation time,
// never stored (BR-PROF-09). Correct across month boundaries and leap years.
export function computeAge(birthDate: Date, today: Date = new Date()): number {
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }
  return age;
}

export const GENDERS = ["male", "female", "non_binary", "other"] as const;

// Unit 2 (Profile): onboarding schema (BR-PROF-01..08).
// PATCH /profile/me reuses profileSchema.partial() for partial edits (BR-PROF-11).
export const profileSchema = z.object({
  // BR-PROF-01: name required, non-empty
  name: z.string().trim().min(1, "Name is required"),
  // BR-PROF-02: birthDate required, age >= 18 (computed, never stored)
  birthDate: z.coerce
    .date({ invalid_type_error: "birthDate must be a valid date" })
    .refine((date) => computeAge(date) >= 18, {
      message: "You must be at least 18 years old",
    }),
  // BR-PROF-03: fixed gender enum
  gender: z.enum(GENDERS),
  // BR-PROF-04: 0+ hobby strings (exact-list matching is a UI concern for the MVP)
  hobbies: z.array(z.string()),
  // BR-PROF-05: bio optional, max 500 chars
  bio: z.string().max(500, "Bio must be at most 500 characters").optional(),
  // BR-PROF-06: city required
  city: z.string().trim().min(1, "City is required"),
  // BR-PROF-07: latitude/longitude mandatory together (location is required)
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  // Optional extra display field (not part of BR-PROF-01..08)
  profession: z.string().max(100).optional(),
  // BR-PROF-08: accepted but ignored — the server always sets a fixed placeholder
  photos: z.array(z.string()).optional(),
  // Direct/Targeted Invitations (BR-DIRECT-01/02): opt-in flag, editable any
  // time via PATCH /profile/me (profileSchema.partial(), same as every other
  // optional profile field). Optional here too so onboarding — which never
  // sends this field — is unaffected.
  openToInvite: z.boolean().optional(),
});

// Unit 3 (Invitations): BR-INV-01..04.
export const INVITATION_TYPES = ["LUNCH", "DINNER"] as const;

export const invitationSchema = z.object({
  // BR-INV-01: date required, strictly in the future at creation time
  date: z.coerce
    .date({ invalid_type_error: "date must be a valid date" })
    .refine((date) => date.getTime() > Date.now(), {
      message: "Invitation date must be in the future",
    }),
  // BR-INV-02: type required, LUNCH or DINNER
  type: z.enum(INVITATION_TYPES),
  // BR-INV-03: restaurantId required (existence checked server-side)
  restaurantId: z.string().min(1, "restaurantId is required"),
  // BR-INV-04: message optional, max 300 characters
  message: z
    .string()
    .max(300, "Message must be at most 300 characters")
    .optional(),
  // Direct/Targeted Invitations (BR-DIRECT-03..05): when present, this
  // invitation is targeted at one specific opted-in user instead of being
  // published to the open discovery feed.
  targetUserId: z.string().optional(),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type InvitationInput = z.infer<typeof invitationSchema>;
