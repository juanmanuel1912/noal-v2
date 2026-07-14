import type { Gender, PersonalityTrait, RelationshipGoal } from "@/types";
import { create } from "zustand";

interface OnboardingState {
  name: string;
  age: string;
  gender: Gender | "";
  relationshipGoal: RelationshipGoal | "";
  personalityTraits: PersonalityTrait[];
  interests: string[];
  bio: string;
  location: string;

  setName: (name: string) => void;
  setAge: (age: string) => void;
  setGender: (gender: Gender) => void;
  setRelationshipGoal: (goal: RelationshipGoal) => void;
  toggleTrait: (trait: PersonalityTrait) => void;
  toggleInterest: (interest: string) => void;
  setBio: (bio: string) => void;
  setLocation: (location: string) => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  name: "",
  age: "",
  gender: "",
  relationshipGoal: "",
  personalityTraits: [],
  interests: [],
  bio: "",
  location: "",

  setName: (name) => set({ name }),
  setAge: (age) => set({ age }),
  setGender: (gender) => set({ gender }),
  setRelationshipGoal: (goal) => set({ relationshipGoal: goal }),
  setBio: (bio) => set({ bio }),
  setLocation: (location) => set({ location }),

  toggleTrait: (trait) => {
    const current = get().personalityTraits;
    const exists = current.includes(trait);
    if (exists) {
      set({ personalityTraits: current.filter((t) => t !== trait) });
    } else if (current.length < 3) {
      set({ personalityTraits: [...current, trait] });
    }
  },

  toggleInterest: (interest) => {
    const current = get().interests;
    const exists = current.includes(interest);
    if (exists) {
      set({ interests: current.filter((i) => i !== interest) });
    } else if (current.length < 8) {
      set({ interests: [...current, interest] });
    }
  },

  reset: () =>
    set({
      name: "",
      age: "",
      gender: "",
      relationshipGoal: "",
      personalityTraits: [],
      interests: [],
      bio: "",
      location: "",
    }),
}));
