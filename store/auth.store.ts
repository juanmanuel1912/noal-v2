import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

interface AuthState {
  token: string | null;
  hasCompletedOnboarding: boolean;
  isHydrated: boolean;

  setTokens: (access: string, refresh: string) => Promise<void>;
  setOnboardingComplete: () => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  hasCompletedOnboarding: false,
  isHydrated: false,

  setTokens: async (access, refresh) => {
    await SecureStore.setItemAsync("access_token", access);
    await SecureStore.setItemAsync("refresh_token", refresh);
    set({ token: access });
  },

  setOnboardingComplete: async () => {
    // Use both storages for reliability
    await AsyncStorage.setItem("onboarding_done", "true");
    await SecureStore.setItemAsync("onboarding_done", "true");
    set({ hasCompletedOnboarding: true });
  },

  logout: async () => {
    await SecureStore.deleteItemAsync("access_token");
    await SecureStore.deleteItemAsync("refresh_token");
    await SecureStore.deleteItemAsync("onboarding_done");
    await AsyncStorage.removeItem("onboarding_done");
    set({ token: null, hasCompletedOnboarding: false, isHydrated: false });
  },

  hydrate: async () => {
    try {
      const [token, onboardingSecure, onboardingAsync] = await Promise.all([
        SecureStore.getItemAsync("access_token"),
        SecureStore.getItemAsync("onboarding_done"),
        AsyncStorage.getItem("onboarding_done"),
      ]);

      const onboarding =
        onboardingSecure === "true" || onboardingAsync === "true";

      console.log(
        "Hydrated — token:",
        !!token,
        "secure:",
        onboardingSecure,
        "async:",
        onboardingAsync,
      );

      set({
        token: token ?? null,
        hasCompletedOnboarding: onboarding,
        isHydrated: true,
      });
    } catch (e) {
      console.error("Hydration failed:", e);
      set({ isHydrated: true });
    }
  },
}));
