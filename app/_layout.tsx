import { fetchProfile } from '@/lib/profile'
import { useAuthStore } from '@/store/auth.store'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Stack, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import '../global.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 1000 * 60 * 5 },
  },
})

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#F9FAFB' },
        }}
      />
      <NavigationGuard />
    </QueryClientProvider>
  )
}

// Hydrate tokens from SecureStore on app start, then route once:
// not authenticated -> /welcome; authenticated -> check GET /profile/me
// for isOnboarded (Unit 2) and land on /onboarding/name or /(tabs).
function NavigationGuard() {
  const hydrate = useAuthStore((s) => s.hydrate)
  const isHydrated = useAuthStore((s) => s.isHydrated)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  useEffect(() => {
    hydrate()
  }, [hydrate])

  useEffect(() => {
    if (!isHydrated) return

    let cancelled = false
    function go(path: '/welcome' | '/onboarding/name' | '/(tabs)') {
      // requestAnimationFrame ensures the navigator is mounted before redirecting
      requestAnimationFrame(() => {
        if (!cancelled) router.replace(path)
      })
    }

    if (!isAuthenticated) {
      go('/welcome')
    } else {
      fetchProfile()
        .then((profile) => go(profile.isOnboarded ? '/(tabs)' : '/onboarding/name'))
        // Token invalid/expired or backend unreachable — fall back to welcome
        // instead of crashing or landing on a broken tabs screen.
        .catch(() => go('/welcome'))
    }

    return () => {
      cancelled = true
    }
    // Only run once, right after hydration — screens handle later navigation themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated])

  return null
}
