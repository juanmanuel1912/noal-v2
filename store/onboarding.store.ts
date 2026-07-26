import { create } from "zustand";

// Unit 2 (Profile): onboarding data collected across the wizard screens,
// submitted as one PATCH /profile/onboard payload on the final screen.
export type Gender = "male" | "female" | "non_binary" | "other";

interface OnboardingState {
  name: string;
  birthDate: string | null; // ISO date string (YYYY-MM-DD)
  gender: Gender | "";
  hobbies: string[];
  bio: string;
  city: string;
  latitude: number | null;
  longitude: number | null;

  setName: (name: string) => void;
  setBirthDate: (birthDate: string | null) => void;
  setGender: (gender: Gender) => void;
  setHobbies: (hobbies: string[]) => void;
  toggleHobby: (hobby: string) => void;
  setBio: (bio: string) => void;
  setCity: (city: string) => void;
  setCoordinates: (latitude: number, longitude: number) => void;
  reset: () => void;
}

const initialState = {
  name: "",
  birthDate: null as string | null,
  gender: "" as const,
  hobbies: [] as string[],
  bio: "",
  city: "",
  latitude: null as number | null,
  longitude: null as number | null,
};

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  ...initialState,

  setName: (name) => set({ name }),
  setBirthDate: (birthDate) => set({ birthDate }),
  setGender: (gender) => set({ gender }),
  setHobbies: (hobbies) => set({ hobbies }),
  setBio: (bio) => set({ bio }),
  setCity: (city) => set({ city }),
  setCoordinates: (latitude, longitude) => set({ latitude, longitude }),

  toggleHobby: (hobby) => {
    const current = get().hobbies;
    if (current.includes(hobby)) {
      set({ hobbies: current.filter((h) => h !== hobby) });
    } else if (current.length < 8) {
      set({ hobbies: [...current, hobby] });
    }
  },

  reset: () => set({ ...initialState }),
}));
